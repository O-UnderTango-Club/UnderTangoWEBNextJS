import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useSavedSetting } from "./saved-setting";
import { DJ_TEMPO, GENERAL_TEMPO, LOOP_TEMPO, SCENE_TEMPO, type TempoFader, SETTINGS_PREFIX } from "./control-map";

export const MIN_BPM = 1;
export const MAX_BPM = 240;
const DEFAULT_BPM = 111;

export function fitBpm(value:number|undefined, fallback=DEFAULT_BPM) {
  return typeof value==="number" && Number.isFinite(value)
    ? Math.min(MAX_BPM,Math.max(MIN_BPM,Math.round(value))) : fallback;
}

export const midiBpm = (value:number) => Math.round(60 + Math.max(0,Math.min(1,value))*120);

type Settings = {general:number; defaultScene:number; scenes:Record<number,number>; loops:number; dj:number};
type Grid = "scene" | "loops" | "general";
type Phase = {origin:number; bpm:number};

export function sceneTempo(settings:Settings,scene:number|null) {
  const fallback=fitBpm(settings.defaultScene);
  return scene===null ? fallback : fitBpm(settings.scenes?.[scene],fallback);
}

export function applyTempo(settings:Settings,target:TempoFader,value:number,scene:number|null):Settings {
  const bpm=fitBpm(value);
  switch(target) {
    case SCENE_TEMPO:
      if((scene===null ? settings.defaultScene : settings.scenes?.[scene])===bpm)return settings;
      return scene===null ? {...settings,defaultScene:bpm} : {...settings,scenes:{...settings.scenes,[scene]:bpm}};
    case LOOP_TEMPO:
      return settings.loops===bpm ? settings : {...settings,loops:bpm};
    case DJ_TEMPO: {
      const dj=value===0 ? 0 : bpm;
      return settings.dj===dj ? settings : {...settings,dj};
    }
    case GENERAL_TEMPO: {
      if(settings.general===bpm && settings.defaultScene===bpm && sceneTempo(settings,scene)===bpm) return settings;
      const scenes=scene===null || sceneTempo(settings,scene)===bpm ? settings.scenes : {...settings.scenes,[scene]:bpm};
      return {...settings,general:bpm,defaultScene:bpm,scenes};
    }
  }
}

export function createTempoClock() {
  const contexts=new WeakMap<BaseAudioContext,{origin:number; phases:Partial<Record<Grid,Phase>>}>();
  return (ctx:BaseAudioContext,grid:Grid,bpm:number) => {
    const now=ctx.currentTime;
    let timing=contexts.get(ctx);
    if(!timing){timing={origin:now,phases:{}};contexts.set(ctx,timing);}
    const phase=timing.phases[grid] ?? (timing.phases[grid]={origin:timing.origin,bpm});
    if(phase.bpm!==bpm){
      const beats=(now-phase.origin)*phase.bpm/60;
      phase.origin=now-beats*60/bpm;
      phase.bpm=bpm;
    }
    return phase.origin;
  };
}

function useTransport() {
  const [legacy]=useSavedSetting("mixerBpm",DEFAULT_BPM);
  const [settings,setSettings]=useSavedSetting<Settings>("temposIndependientes",()=>{
    const bpm=fitBpm(legacy);
    const defaults={general:bpm,defaultScene:bpm,loops:bpm,dj:0,scenes:{}};
    try {
      const old=JSON.parse(localStorage.getItem(SETTINGS_PREFIX+"tempos") ?? "null");
      if(old && typeof old==="object"){
        // The old general control wrote its value into both decks without a DJ gesture.
        return {...defaults,...old,dj:old.dj>0 && old.dj!==old.general ? fitBpm(old.dj) : 0};
      }
    } catch { /* Fresh settings when the previous transport cannot be read. */ }
    return defaults;
  });
  const [tempoMode,setTempoMode]=useSavedSetting("percussionTempoMode",true);
  const [locked,setLockedState]=useState(false);
  const lock=useRef(false);
  const setLocked=useCallback((value:boolean)=>{
    lock.current=value;
    setLockedState(value);
  },[]);
  const changeTempo=useCallback((target:TempoFader,value:number,scene:number|null)=>{
    if(lock.current && (target===SCENE_TEMPO || target===GENERAL_TEMPO)) return false;
    setSettings(current=>applyTempo(current,target,value,scene));
    return true;
  },[setSettings]);
  const [grid]=useState(createTempoClock);
  const generalBpm=fitBpm(settings.general);
  const generalClock=useCallback((ctx:BaseAudioContext)=>grid(ctx,"general",generalBpm),[grid,generalBpm]);
  const loopClock=useCallback((ctx:BaseAudioContext,bpm:number)=>grid(ctx,"loops",bpm),[grid]);
  return useMemo(()=>({settings,grid,generalClock,loopClock,changeTempo,locked,setLocked,tempoMode,setTempoMode}),
    [settings,grid,generalClock,loopClock,changeTempo,locked,setLocked,tempoMode,setTempoMode]);
}
const Tempo=createContext<ReturnType<typeof useTransport>|null>(null);
export function TempoProvider({children}:{children:ReactNode}){
  return <Tempo.Provider value={useTransport()}>{children}</Tempo.Provider>;
}
function useTransportContext(){
  const transport=useContext(Tempo);
  if(!transport)throw new Error("Falta el reloj de la partitura");
  return transport;
}
export function useTempo(scene:number|null=null){
  const transport=useTransportContext();
  const {settings,grid,changeTempo}=transport;
  const bpm=sceneTempo(settings,scene);
  const clock=useCallback((ctx:BaseAudioContext)=>grid(ctx,"scene",bpm),[grid,bpm]);
  const setBpm=useCallback((value:number)=>changeTempo(SCENE_TEMPO,value,scene),[changeTempo,scene]);
  return {...transport,bpm,clock,setBpm,loopBpm:fitBpm(settings.loops),
    generalBpm:fitBpm(settings.general),djBpm:settings.dj>0 ? fitBpm(settings.dj) : 0};
}
