import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useSavedSetting } from "./saved-setting";
import { GENERAL_TEMPO, type TempoFader, SETTINGS_PREFIX } from "./control-map";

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

export function sceneTempo(settings:Settings,_scene:number|null) {
  return fitBpm(settings.general);
}

export function applyTempo(settings:Settings,_target:TempoFader,value:number,_scene:number|null):Settings {
  const bpm=fitBpm(value,settings.general);
  return {general:bpm,defaultScene:bpm,loops:bpm,dj:bpm,scenes:{}};
}

export function createTempoClock() {
  const contexts=new WeakMap<BaseAudioContext,Phase>();
  return (ctx:BaseAudioContext,_grid:Grid,bpm:number, downbeat?:number) => {
    if (downbeat !== undefined) contexts.set(ctx,{origin:downbeat,bpm});
    const now=ctx.currentTime;
    let phase=contexts.get(ctx);
    if(!phase){phase={origin:now,bpm};contexts.set(ctx,phase);}
    if(phase.bpm!==bpm){
      const beats=(now-phase.origin)*phase.bpm/60;
      phase.origin=now-beats*60/bpm;
      phase.bpm=bpm;
    }
    return phase.origin;
  };
}

function useTransport() {
  const [master,setMaster]=useSavedSetting("masterBpm",()=>{
    try {
      for(const key of ["temposIndependientes","tempos","mixerBpm"]){
        const old=JSON.parse(localStorage.getItem(SETTINGS_PREFIX+key) ?? "null");
        const value=typeof old==="number" ? old : old?.general;
        if(typeof value==="number" && Number.isFinite(value)) return fitBpm(value);
      }
    } catch { /* Start at the score tempo if storage is unavailable. */ }
    return DEFAULT_BPM;
  });
  const generalBpm=fitBpm(master);
  const settings=useMemo<Settings>(()=>({general:generalBpm,defaultScene:generalBpm,loops:generalBpm,dj:generalBpm,scenes:{}}),[generalBpm]);
  const [tempoMode,setTempoMode]=useSavedSetting("percussionTempoMode",true);
  const [locked,setLockedState]=useState(false);
  const lock=useRef(false);
  const setLocked=useCallback((value:boolean)=>{
    lock.current=value;
    setLockedState(value);
  },[]);
  const changeTempo=useCallback((_target:TempoFader,value:number,_scene:number|null)=>{
    if(lock.current || !Number.isFinite(value) || value<=0) return false;
    setMaster(fitBpm(value));
    return true;
  },[setMaster]);
  const [grid]=useState(createTempoClock);
  const [clockRevision,setClockRevision]=useState(0);
  const startMeasuredTempo=useCallback((ctx:BaseAudioContext,bpm:number,downbeat:number)=>{
    const value=fitBpm(bpm);
    grid(ctx,"general",value,downbeat);
    currentBpm.current=value;
    setMaster(value);
    setClockRevision(previous=>previous+1);
  },[grid,setMaster]);
  const generalClock=useCallback((ctx:BaseAudioContext)=>grid(ctx,"general",generalBpm),[grid,generalBpm,clockRevision]);
  const currentBpm=useRef(generalBpm);
  currentBpm.current=generalBpm;
  const loopClock=useCallback((ctx:BaseAudioContext,_bpm:number)=>grid(ctx,"general",currentBpm.current),[grid]);
  return useMemo(()=>({settings,grid,generalClock,loopClock,startMeasuredTempo,changeTempo,locked,setLocked,tempoMode,setTempoMode}),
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
  const {settings,generalClock,changeTempo}=transport;
  const bpm=settings.general;
  const setBpm=useCallback((value:number)=>changeTempo(GENERAL_TEMPO,value,scene),[changeTempo,scene]);
  return {...transport,bpm,clock:generalClock,setBpm,loopBpm:bpm,generalBpm:bpm,djBpm:bpm};
}
