import {useCallback,useLayoutEffect,useRef,useState} from "react";
import {boothKey,boothSetting,isControlSetting,JOURNAL_KEY,SETTINGS_PREFIX} from "./control-map";

export function useSavedSetting<T>(name:string,initial:T|(()=>T)) {
  const learned=isControlSetting(name);
  const initialRef=useRef(initial);
  const read=useCallback(():T=>{
    const initialValue=initialRef.current;
    const fallback=typeof initialValue==="function"?(initialValue as ()=>T)():initialValue;
    try {
      const saved=boothSetting(name);
      if(saved===undefined)return fallback;
      if(Array.isArray(fallback))return Array.isArray(saved)&&saved.length===fallback.length?saved as T:fallback;
      if(fallback&&typeof fallback==="object")
        return saved&&typeof saved==="object"&&!Array.isArray(saved)?{...fallback,...saved}:fallback;
      return typeof saved===typeof fallback?saved as T:fallback;
    } catch {return fallback;}
  },[name]);
  // Pilot MIDI edits are in memory only. They never replace the booth's assignments.
  const [value,update]=useState<T>(read);
  useLayoutEffect(()=>{
    if(!learned)return;
    const refresh=(event:StorageEvent)=>{
      if(event.key===boothKey(name) || event.key===null ||
        (event.key===JOURNAL_KEY && localStorage.getItem(boothKey(name))===null)) update(()=>read());
    };
    window.addEventListener("storage",refresh);
    return ()=>window.removeEventListener("storage",refresh);
  },[learned,name,read]);
  useLayoutEffect(()=>{
    if(learned)return;
    try {localStorage.setItem(SETTINGS_PREFIX+name,JSON.stringify(value));}
    catch { /* Volatile preview. */ }
  },[learned,name,value]);
  return [value,update] as const;
}
