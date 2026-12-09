import {schedulePercussionHit,type PercussionVoice} from "./scene-instrument";

const house=[
  {voice:"kick",steps:[0,4,8,12]},
  {voice:"clap",steps:[4,12]},
  {voice:"hat",steps:[2,6,10,14]},
] as const;
const evenHats={voice:"hat",steps:[0,2,4,6,8,10,12,14]} as const;
export const PERCUSSION_PATTERNS = {
  15:house,
  32:[{voice:"kick",steps:[0,4,8,11,14]},{voice:"clap",steps:[4,12]},evenHats],
  67:[{voice:"kick",steps:[0,3,6,10]},{voice:"snare",steps:[4,12]},evenHats],
  72:[{voice:"kick",steps:[0,4,8,12]},{voice:"snare",steps:[3,6,11,14]},evenHats],
} satisfies Record<number,ReadonlyArray<{voice:PercussionVoice;steps:readonly number[]}>>;
export type PercussionScene=keyof typeof PERCUSSION_PATTERNS;
export function isPercussionScene(scene:number|null):scene is PercussionScene {
  return scene!==null && Object.hasOwn(PERCUSSION_PATTERNS,scene);
}
// The electronic battery take layers its voices against the score clock.
export function isPlayedPercussionScene(scene:number|null):scene is PercussionScene {
  return scene!==32 && isPercussionScene(scene);
}

type PercussionSequence = {context:BaseAudioContext; start:number; end:number; stepSeconds:number; points:readonly number[]};
export type PercussionCursor = {step:number|null; sequence?:PercussionSequence};
export type PercussionCapture = {current:{context:BaseAudioContext; start:number; end:number}|null};

export function percussionStep(cursor:PercussionCursor|null) {
  if(!cursor)return null;
  const sequence=cursor.sequence;
  if(!sequence)return cursor.step;
  const elapsed=Math.min(sequence.context.currentTime,sequence.end-.00001)-sequence.start;
  if(elapsed<0)return cursor.step;
  const position=elapsed/sequence.stepSeconds%16;
  for(let i=sequence.points.length-1;i>=0;i--){
    if(sequence.points[i]<=position+1e-6)return sequence.points[i];
  }
  return cursor.step;
}

function createPercussionOutput(output:GainNode) {
  const context=output.context;
  const bus=context.createGain();
  bus.gain.value=.62;
  bus.connect(output);
  const voices:{sound:ReturnType<typeof schedulePercussionHit>;at:number}[]=[];
  return {
    hit(scene:PercussionScene,voice:PercussionVoice,time:number,velocityScale=1) {
      while(voices.length && voices[0].at+.42<=context.currentTime) voices.shift();
      if(voices.length>=48) voices.shift()?.sound.mute();
      voices.push({sound:schedulePercussionHit(bus,scene,voice,time,velocityScale),at:time});
    },
    cancelFutureHits() {
      const now=context.currentTime;
      while(voices.length && voices[voices.length-1].at>now) voices.pop()?.sound.mute();
    },
    close() {
      for(const {sound} of voices) sound.mute();
      bus.disconnect();
    },
  };
}

export function createPlayedPercussion(scene:PercussionScene,output:GainNode,cursor:PercussionCursor,
    onAttack:(frequency:number,velocity:number)=>void, transport:()=>{bpm:number;origin:number}) {
  const context=output.context;
  const drums=createPercussionOutput(output);
  const layers:ReadonlyArray<{voice:PercussionVoice;steps:readonly number[]}>=PERCUSSION_PATTERNS[scene];
  const points=[...new Set(layers.flatMap(layer=>layer.steps))].sort((a,b)=>a-b);
  const held=new Set<string>();

  function playPoint(step:number,time:number,velocity:number) {
    for(const {voice,steps} of layers) {
      if(steps.includes(step)) drums.hit(scene,voice,time,velocity);
    }
  }

  let timer:number|undefined, next=0, period=0, anchor=0, strength=1;
  function queue(){
    if(context.state!=="running")return;
    const now=context.currentTime, {bpm,origin}=transport(), subdivision=15/bpm;
    if(subdivision!==period || origin!==anchor){
      drums.cancelFutureHits();period=subdivision;anchor=origin;
      next=Math.ceil((now-origin)/period-.00001);
      cursor.sequence={context,start:origin,end:Infinity,stepSeconds:period,points};
    }
    next=Math.max(next,Math.ceil((now-anchor-.006)/period));
    while(anchor+next*period<now+.075){
      playPoint((next%16+16)%16,Math.max(now,anchor+next*period),strength);next++;
    }
  }
  function stop(){
    if(timer!==undefined)window.clearInterval(timer);
    timer=undefined;cursor.step=percussionStep(cursor);delete cursor.sequence;
    drums.cancelFutureHits();period=0;
  }
  return {
    press(id:string,note:number,velocity:number) {
      if (scene===15 || scene===32 || velocity<=0 || context.state!=="running" || held.has(id)) return;
      held.add(id);
      const now=context.currentTime;
      if(scene===72){
        const index=(points.indexOf(cursor.step ?? -1)+1)%points.length;
        cursor.step=points[index];playPoint(cursor.step,now,velocity);
      }else if(timer===undefined){
        strength=velocity;queue();timer=window.setInterval(queue,20);
      }
      onAttack(440*2**((note-69)/12),velocity);
    },
    release(id:string) {
      held.delete(id);if(!held.size)stop();
    },
    releaseFrom(prefix:string) {
      for(const id of held) if(id.startsWith(prefix)) held.delete(id);
      if(!held.size)stop();
    },
    releaseAll() {
      held.clear();stop();
    },
    close() {
      held.clear();stop();
      drums.close();
    },
  };
}


export const HOUSE_TAKE_BEATS = 16;

// One audio-clock schedule drives the monitored pattern and the S1 capture.
export function playHouseTake(capture:GainNode,monitor:AudioNode,base:number,beat:number){
  const ctx=capture.context;
  const drums=ctx.createGain(), entrance=ctx.createGain();
  drums.connect(capture);
  drums.connect(entrance).connect(monitor);
  entrance.gain.setValueAtTime(.10,base);
  entrance.gain.linearRampToValueAtTime(1,base+beat*8);
  const stop=playPatternTake(drums,base,beat,HOUSE_TAKE_BEATS,15);
  return ()=>{stop();drums.disconnect();entrance.disconnect();};
}

export function playPatternTake(output:GainNode,base:number,beat:number,beats:number,scene:15|32|39){
  const drums=createPercussionOutput(output);
  const end=beats*4;
  const pattern:ReadonlyArray<{voice:PercussionVoice;steps:readonly number[]}>=scene===39 ? [
    {voice:"kick",steps:[0,10]}, {voice:"hat",steps:[2,6,10,14]}, {voice:"clap",steps:[4,12]},
    {voice:"tom",steps:[3,7,11,14]}, {voice:"metal",steps:[6,15]}
  ] : PERCUSSION_PATTERNS[scene];
  let next=0;
  function queue(){
    const now=output.context.currentTime;
    while(next<end && base+next*beat/4<=now+.16){
      const step=next%16, at=base+next++*beat/4;
      if(at<now-.015)continue;
      for(const layer of pattern){
        if((layer.steps as readonly number[]).includes(step))drums.hit(scene===39 ? 32 : scene,layer.voice,Math.max(at,now));
      }
    }
  }
  queue();
  const timer=window.setInterval(queue,25);
  return ()=>{window.clearInterval(timer);drums.close();};
}
