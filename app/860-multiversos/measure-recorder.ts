/** Keep the configured loop length; unused samples remain silent. */
const processor = `
class MeasureRecorder extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const { start, length, end } = options.processorOptions;
    this.end = end;
    this.port.onmessage = e => {
      if (e.data === "stop") this.stopped = true;
      else if (typeof e.data === "number") this.end = Math.min(this.end, e.data);
    };
    this.start = start;
    this.length = length;
    this.blockSize = 8192;
    this.blockStart = -1;
    this.channels = null;
  }
  flush() {
    if (!this.channels) return;
    this.port.postMessage({offset:this.blockStart, channels:this.channels}, this.channels.map(ch=>ch.buffer));
    this.channels = null;
  }
  process(inputs, outputs) {
    if (this.stopped) return false;
    const input = inputs[0], frames = outputs[0][0].length;
    for (let i = 0; i < frames; i++) {
      const frame = currentFrame + i, offset = frame - this.start;
      if (offset < 0 || offset >= this.length || frame >= this.end) continue;
      if (!this.channels || offset >= this.blockStart + this.blockSize) {
        this.flush();
        this.blockStart = offset;
        const size = Math.min(this.blockSize, this.length - offset);
        this.channels = [new Float32Array(size), new Float32Array(size)];
      }
      for (let ch = 0; ch < 2; ch++) this.channels[ch][offset-this.blockStart] = (input[ch] || input[0])?.[i] || 0;
    }
    if (currentFrame + frames >= this.end) {
      // A connected input can wake the processor again after process returns false.
      this.stopped = true;
      this.flush();
      this.port.postMessage(null);
      return false;
    }
    return true;
  }
}
registerProcessor("measure-recorder", MeasureRecorder);`;

const modules = new WeakMap<AudioContext, Promise<void>>();
export function prepareMeasureRecorder(ctx: AudioContext) {
  let ready = modules.get(ctx);
  if (!ready) {
    const url = URL.createObjectURL(new Blob([processor], { type: "application/javascript" }));
    ready = ctx.audioWorklet.addModule(url).catch(e => { modules.delete(ctx); throw e; })
      .finally(() => URL.revokeObjectURL(url));
    modules.set(ctx, ready);
  }
  return ready;
}

const readyContexts = new WeakSet<AudioContext>();
// Exercise the actual capture path once while the audio engine starts.
function primeRecorder(ctx: AudioContext) {
  const frames = 8192 + 128;
  const start = Math.ceil(ctx.currentTime * ctx.sampleRate);
  const silence = ctx.createConstantSource();
  silence.offset.value = 0;
  const capture = captureFactory(ctx)(start, frames, start + frames, cleanup);
  let closed = false;
  function cleanup() {
    if (closed) return;
    closed = true;
    window.clearTimeout(timeout);
    silence.disconnect();
    capture.stop();
  }
  const timeout = window.setTimeout(cleanup, 2000);
  silence.connect(capture.node);
  capture.node.connect(ctx.destination);
  silence.start();
  silence.stop((start + frames) / ctx.sampleRate);
}

export function warmRecorder(ctx: AudioContext) {
  if (!ctx.audioWorklet || readyContexts.has(ctx)) return;
  return new Promise<void>(resolve => {
    // Keep the existing capture fallback available if the browser stalls loading the module.
    const timer = window.setTimeout(resolve, 1000);
    prepareMeasureRecorder(ctx).then(() => {
      if (readyContexts.has(ctx)) return;
      readyContexts.add(ctx);
      primeRecorder(ctx);
    }).catch(() => {}).finally(() => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}
export function captureFactory(ctx: AudioContext) {
  if (readyContexts.has(ctx)) {
    return (start: number,length: number,end:number,onLoop:(data:Float32Array[])=>void) => {
      // Keep full-take allocations off the real-time audio rendering thread.
      const channels = [new Float32Array(length), new Float32Array(length)];
      const node = new AudioWorkletNode(ctx,"measure-recorder",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2],processorOptions:{start,length,end}});
      node.port.onmessage=e=>{
        if (e.data) {
          const block = e.data as {offset:number; channels:Float32Array[]};
          block.channels.forEach((samples,ch)=>channels[ch].set(samples,block.offset));
          return;
        }
        node.port.onmessage=null;
        onLoop(channels);
      };
      return {node,finish:(frame:number)=>node.port.postMessage(frame),stop:()=>{node.port.onmessage=null;node.port.postMessage("stop");node.port.close();node.disconnect();}};
    };
  } else {
    return (start:number,length:number,end:number,onLoop:(data:Float32Array[])=>void) => {
      const node=ctx.createScriptProcessor(1024,2,2);
      const channels=[new Float32Array(length),new Float32Array(length)];
      let offset:number|null=null, sent=false;
      node.onaudioprocess=e=>{
        if(offset===null)offset=Math.round(ctx.currentTime*ctx.sampleRate)-start;
        for(let ch=0;ch<2;ch++){
          const out=e.outputBuffer.getChannelData(ch), input=e.inputBuffer.getChannelData(ch);
          for(let i=0;i<out.length;i++){
            const j=offset+i;
            if(j>=0 && j+start<end)channels[ch][j]=input[i];
          }
        }
        offset+=e.outputBuffer.length;
        if(!sent && offset+start>=end){sent=true;onLoop(channels);}
      };
      return {node,finish:(frame:number)=>{end=Math.min(end,frame);},stop:()=>{node.onaudioprocess=null;node.disconnect();}};
    };
  }
}
