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
  return isPercussionScene(scene);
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
      if (velocity<=0 || context.state!=="running" || held.has(id)) return;
      held.add(id);
      const now=context.currentTime;
      if(scene===15){
        const countIn=new CustomEvent(HOUSE_TAP,{detail:{context,time:now},cancelable:true});
        const step=((cursor.step ?? -1)+1)%16;
        cursor.step=step;
        if (!window.dispatchEvent(countIn)) drums.hit(scene,"kick",now,velocity);
        else playPoint(step,now,velocity);
      }else if(scene===72){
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


export const HOUSE_TAP = "860-house-tap";

export function measuredHouseBpm(taps: readonly number[], fallback: number) {
  const intervals = taps.slice(1).map((at,i)=>at-taps[i]).sort((a,b)=>a-b);
  const middle = intervals[1];
  if (intervals.length!==3 || middle<=0 || intervals.some(gap=>Math.abs(gap-middle)>middle*.2)) return fallback;
  const bpm=Math.round(180/(taps[3]-taps[0]));
  return bpm>=1 && bpm<=240 ? bpm : fallback;
}
