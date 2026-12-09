// Four looped noise spectra share the same velocity-sensitive envelope.
export function noiseKeyboard(bus: GainNode, first: number, attack: (hz:number, velocity:number)=>void) {
  const ctx=bus.context;
  const buffers=Array.from({length:4},(_,band)=>{
    const buffer=ctx.createBuffer(1,Math.round(ctx.sampleRate*1.4),ctx.sampleRate);
    const data=buffer.getChannelData(0);
    let previous=0,brown=0,a=0,b=0,c=0;
    for(let i=0;i<data.length;i++){
      const w=Math.random()*2-1;
      a=.997*a+.029*w;b=.963*b+.12*w;c=.57*c+.38*w;
      brown=(brown+.022*w)/1.022;
      data[i]=band===0?w*.6:band===1?(a+b+c+w*.16)*.7:band===2?(w-previous)*.44:brown*4;
      previous=w;
    }
    return buffer;
  });
  const voices=new Map<string,{gain:GainNode;source:AudioBufferSourceNode}>();
  function release(id:string){
    const voice=voices.get(id);if(!voice)return;
    voices.delete(id);const now=ctx.currentTime;
    voice.gain.gain.cancelAndHoldAtTime(now);
    voice.gain.gain.linearRampToValueAtTime(0,now+.032);
    voice.source.stop(now+.04);
  }
  function releaseFrom(prefix:string){for(const id of voices.keys())if(id.startsWith(prefix))release(id);}
  return {press(id:string,note:number,velocity:number){
    release(id);
    const band=Math.max(0,Math.min(3,Math.floor((note-first)/15)));
    const source=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
    source.buffer=buffers[band];source.loop=true;
    gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.55*velocity,now+.004);
    gain.gain.setTargetAtTime(.30*velocity,now+.02,.07);
    source.connect(gain).connect(bus);source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(now,Math.random()*source.buffer.duration);voices.set(id,{source,gain});
    attack(440*2**((note-69)/12),velocity);
  },release,releaseFrom,releaseAll:()=>releaseFrom(""),close:()=>releaseFrom("")};
}
