import {useEffect} from "react";
import {schedulePercussionHit,type PercussionVoice} from "./scene-instrument";
import {useTempo} from "./tempo";

const house=[
  {voice:"kick",steps:[0,4,8,12]},
  {voice:"clap",steps:[4,12]},
  {voice:"hat",steps:[2,6,10,14]},
] as const;
const evenHats={voice:"hat",steps:[0,2,4,6,8,10,12,14]} as const;
export const PERCUSSION_PATTERNS = {
  34:house,
  64:house,
  66:[{voice:"kick",steps:[0,4,8,11,14]},{voice:"clap",steps:[4,12]},evenHats],
  67:[{voice:"kick",steps:[0,3,6,10]},{voice:"snare",steps:[4,12]},evenHats],
  72:[{voice:"kick",steps:[0,4,8,12]},{voice:"snare",steps:[3,6,11,14]},evenHats],
} satisfies Record<number,ReadonlyArray<{voice:PercussionVoice;steps:readonly number[]}>>;
export type PercussionScene=keyof typeof PERCUSSION_PATTERNS;
export function isPercussionScene(scene:number|null):scene is PercussionScene {
  return scene!==null && Object.hasOwn(PERCUSSION_PATTERNS,scene);
}
// The electronic battery take layers its voices against the score clock.
export function isPlayedPercussionScene(scene:number|null):scene is Exclude<PercussionScene,34> {
  return isPercussionScene(scene) && scene!==34;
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
    hit(scene:PercussionScene|57|58|59,voice:PercussionVoice,time:number,velocityScale=1) {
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

export function createPlayedPercussion(scene:Exclude<PercussionScene,34>,output:GainNode,cursor:PercussionCursor,
    onAttack:(frequency:number,velocity:number)=>void,
    tempo?:()=>{bpm:number; capture?:NonNullable<PercussionCapture["current"]>}) {
  const context=output.context;
  const drums=createPercussionOutput(output);
  const layers:ReadonlyArray<{voice:PercussionVoice;steps:readonly number[]}>=PERCUSSION_PATTERNS[scene];
  const points=[...new Set(layers.flatMap(layer=>layer.steps))].sort((a,b)=>a-b);
  const held=new Set<string>();
  let repeatTimer:number|undefined;

  function playPoint(step:number,time:number,velocity:number) {
    for(const {voice,steps} of layers) {
      if(steps.includes(step)) drums.hit(scene,voice,time,velocity);
    }
  }

  function stopSequence() {
    window.clearInterval(repeatTimer);
    repeatTimer=undefined;
    cursor.step=percussionStep(cursor);
    delete cursor.sequence;
  }

  function stopReleasedSequence() {
    // Matriz records a complete take on its own clock.
    if(held.size || cursor.sequence?.end!==Infinity)return;
    stopSequence();
    drums.cancelFutureHits();
  }

  function startSequence(velocity:number,now:number) {
    const previous=cursor.sequence;
    if(previous && now<previous.end)return false;
    const {bpm,capture}=tempo!();
    const stepSeconds=60/bpm/4, bar=16*stepSeconds;
    const ready=now+.008;
    // Matriz and the instrument use the same downbeat and recording subdivisions.
    const start=capture && ready<capture.end ?
      capture.start+Math.max(0,Math.ceil((ready-capture.start)/stepSeconds))*stepSeconds : ready;
    const end=capture && start<capture.end ? capture.end : Infinity;
    cursor.step=percussionStep(cursor);
    cursor.sequence={context,start,end,stepSeconds,points};
    function queueBar(at:number) {
      for(const step of points) {
        const time=at+step*stepSeconds;
        if(time<end && time>=context.currentTime)playPoint(step,time,velocity);
      }
    }
    queueBar(start);
    window.clearInterval(repeatTimer);
    let next=start+bar;
    if(next<end) repeatTimer=window.setInterval(()=>{
      if(context.state!=="running")return;
      const now=context.currentTime;
      const currentBar=Math.floor(Math.max(0,now-start)/bar);
      next=Math.max(next,start+currentBar*bar);
      while(next<end && next<now+.28){queueBar(next);next+=bar;}
      if(next>=end)window.clearInterval(repeatTimer);
    },24);
    return true;
  }

  return {
    press(id:string,note:number,velocity:number) {
      if (velocity<=0 || context.state!=="running" || held.has(id)) return;
      held.add(id);
      const now=context.currentTime;
      if(tempo){
        if(!startSequence(velocity,now))return;
      } else {
        const index=(points.indexOf(cursor.step ?? -1)+1)%points.length;
        cursor.step=points[index];
        playPoint(cursor.step,now,velocity);
      }
      onAttack(440*2**((note-69)/12),velocity);
    },
    release(id:string) {
      held.delete(id);
      stopReleasedSequence();
    },
    releaseFrom(prefix:string) {
      for(const id of held) if(id.startsWith(prefix)) held.delete(id);
      stopReleasedSequence();
    },
    releaseAll() {
      held.clear();
      stopReleasedSequence();
    },
    close() {
      stopSequence();
      drums.close();
    },
  };
}

export const rhythmLayerVisible=(scene:PercussionScene,layer:number,elapsedBeats:number)=>
  scene!==34 || elapsedBeats>=layer*4;

export function useScorePercussion(scene:number|null,cue:{context:AudioContext;beginsAt:number}|null,
    paused:boolean,output:GainNode|null) {
  const {bpm,clock}=useTempo(scene);
  useEffect(()=>{
    if((scene!==34 && scene!==57 && scene!==58 && scene!==59) || !cue || !output || paused || output.context!==cue.context)return;
    const {context,beginsAt}=cue;
    const origin=clock(context), stepSeconds=60/bpm/4;
    const drums=createPercussionOutput(output);
    let next=Math.max(0,Math.ceil((Math.max(beginsAt,context.currentTime)-origin)/stepSeconds-1e-6));
    const schedule=()=>{
      if(context.state!=="running")return;
      const now=context.currentTime;
      next=Math.max(next,Math.ceil((now-origin-.006)/stepSeconds));
      while(origin+next*stepSeconds<now+.085){
        const stepAt=origin+next*stepSeconds;
        const elapsed=(stepAt-beginsAt)/stepSeconds/4;
        if(scene===34) {
          for(const [layer,{voice,steps}] of PERCUSSION_PATTERNS[scene].entries()){
            if(rhythmLayerVisible(scene,layer,elapsed+1e-6) && (steps as readonly number[]).includes(next%16)){
              drums.hit(scene,voice,Math.max(now,stepAt));
            }
          }
        } else {
          // Pulso en blancas, luego negras. Ascenso acentúa el primer tiempo.
          const spacing=scene===57 ? 8 : 4;
          if(next%spacing===0) {
            const strength=scene===57 ? .82 : scene===58 ? .98 : next%16===0 ? 1.3 : 1.12;
            drums.hit(scene,"kick",Math.max(now,stepAt),strength);
          }
        }
        next++;
      }
    };
    schedule();
    const timer=window.setInterval(schedule,20);
    return ()=>{
      window.clearInterval(timer);
      drums.close();
    };
  },[bpm,clock,cue,output,paused,scene]);
}
