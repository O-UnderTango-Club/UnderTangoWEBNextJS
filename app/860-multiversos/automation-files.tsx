import {useEffect, useRef, useState} from "react";
import {archiveControls, CONTROL_FORMAT, isControlSetting, parseControlFile, restoreControls, SETTINGS_PREFIX} from "./control-map";

const format = "undertango-860/automatizaciones-v1";
const names = [
  "a4",
  "amounts",
  "audiovisualSettings",
  "autoCaptureBeats",
  "bandoneonPaper",
  "ccMap",
  "crossSamplingMs",
  "cubeFirstMidi",
  "djDeckPadsV2",
  "djDeckVolumeA",
  "djDeckVolumeB",
  "djMidi",
  "djPadPresetsV4",
  "djTrackBpms",
  "electronicKickVolume",
  "filterDestinationButton",
  "fourPoles",
  "garageStarPair",
  "generalPauseButton",
  "generalPlayButton",
  "generalStopButton",
  "goaFolds",
  "interferenceTunnel",
  "interludeWeave",
  "kickMuteButton",
  "liveInstrumentVolume",
  "loopOrbits",
  "loopVolume",
  "masterBpm",
  "masterFilters",
  "masterVolume",
  "mixerBars",
  "mixerClearButton",
  "mixerLiveButton",
  "mixerLiveEnabled",
  "mixerMatrixEnabled",
  "mixerMeter",
  "mixerPlayAllButton",
  "mixerRecordButton",
  "mixerStopButton",
  "mixerTransportAliases",
  "noisePair",
  "numberStudyBeats",
  "numberStudyMetronome",
  "openingVideoHitTarget",
  "percussionTempoMode",
  "rainNotes",
  "recordNextCycleButton",
  "recordNextPulseButton",
  "restFraction111",
  "sampleBankMidi",
  "sceneSecondsBlackout",
  "scoredTakeBeatsV2",
  "selected",
  "sharedTakeBeats16to29",
  "showAudiovisuals",
  "showStopwatch",
  "showSubtitles",
  "splitNote",
  "stringsFlower",
  "timeSamplingMs",
  "videoVolume"
].filter(name=>!isControlSetting(name));

const endpoint="/api/860/organon";
const publishedLink="/860-multiversos?organon=publicado";
const deviceKey="860-multiversos:organon-emisor";
async function snapshot(){
      const {map}=await archiveControls();
      const settings:Record<string,unknown>={};
      for(const name of names){
        const raw=localStorage.getItem(SETTINGS_PREFIX+name);
        if(raw!==null)settings[name]=JSON.parse(raw);
      }
  return {format,controls:map,settings};
}
function hex(bytes:Uint8Array){return Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");}

export function AutomationFiles(){
  const picker=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  const [device,setDevice]=useState("");
  const [pairCode,setPairCode]=useState("");
  const importing=useRef(false);
  useEffect(()=>{
    const local=localStorage.getItem(deviceKey);
    if(local)setDevice(local);
    if(new URLSearchParams(location.search).get("organon")!=="publicado" || importing.current)return;
    importing.current=true;
    if(local){setMessage("Esta es la PC emisora. Se conserva su configuración.");return;}
    void (async()=>{
      try{
        const response=await fetch(endpoint,{cache:"no-store"});
        if(!response.ok)throw Error("No se pudo cargar el Órganon publicado. Volvé a abrir el enlace.");
        await attach(new File([await response.blob()],"Automatizaciones-860.json"),true);
      }catch(error){setMessage(error instanceof Error ? error.message : "No se pudo cargar.");}
    })();
  },[]);
  async function pair(){
    const secret=localStorage.getItem(deviceKey) || hex(crypto.getRandomValues(new Uint8Array(32)));
    localStorage.setItem(deviceKey,secret);
    const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));
    setPairCode(hex(new Uint8Array(digest)));setDevice(secret);
  }
  useEffect(()=>{
    if(!device)return;
    let active=true, fingerprint="",timer=0;
    async function sync(){
      try{
        const revision=Array.from({length:localStorage.length},(_,i)=>localStorage.key(i))
          .filter((k):k is string=>!!k && k.startsWith(SETTINGS_PREFIX)).sort()
          .map(k=>[k,localStorage.getItem(k)]);
        const current=JSON.stringify(revision);
        if(!active || current===fingerprint)return;
        const data=await snapshot();
        if(!active)return;
        const result=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json","x-860-publisher":device},body:JSON.stringify(data)});
        if(!active)return;
        if(result.ok){fingerprint=current;setPairCode("");setMessage("Órganon publicado y actualizado.");}
        else setMessage(result.status===403 ? "Este navegador necesita autorización para publicar." : "Publicación pendiente. Se reintentará.");
      }catch{if(active)setMessage("Publicación pendiente. Se reintentará.");}
    }
    async function tick(){
      try{if(navigator.locks)await navigator.locks.request("860-organon-publicar",sync);else await sync();}
      finally{if(active)timer=window.setTimeout(tick,5000);}
    }
    void tick();
    return ()=>{active=false;window.clearTimeout(timer);};
  },[device]);

  async function download(){
    setBusy(true);
    try {
      const data=JSON.stringify(await snapshot(),null,2);
      const url=URL.createObjectURL(new Blob([data],{type:"application/json"}));
      const link=document.createElement("a");
      link.href=url;link.download="Automatizaciones-860.json";link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1500);
      setMessage("Copia descargada.");
    } catch {setMessage("No se pudo exportar la configuración.");}
    finally{setBusy(false);}
  }

  async function attach(file:File, published=false){
    setBusy(true);
    try {
      if(file.size>8*1024*1024)throw Error("El archivo supera los 8 MB.");
      const raw=await file.text();
      const data=JSON.parse(raw);
      const full=data?.format===format;
      if(!full && data?.format!==CONTROL_FORMAT)throw Error("Elegí una copia exportada por 860.");
      if(full && (!data.settings || typeof data.settings!=="object" || Array.isArray(data.settings)))throw Error("La copia tiene ajustes inválidos.");
      const controls=parseControlFile(full ? JSON.stringify(data.controls) : raw);
      const {map}=await archiveControls();
      const previous=new Map<string,string|null>();
      try{
        for(const name of names){
          if(!full || !Object.hasOwn(data.settings,name))continue;
          const key=SETTINGS_PREFIX+name;
          const old=localStorage.getItem(key);
          const value=data.settings[name];
          if(old!==null){
            const reference=JSON.parse(old);
            if(typeof value!==typeof reference || Array.isArray(value)!==Array.isArray(reference) || (value===null)!==(reference===null))
              throw Error("Ajuste incompatible: "+name);
          }
          previous.set(key,old);
          localStorage.setItem(key,JSON.stringify(value));
        }
        await restoreControls(controls,map.fecha);
      }catch(error){
        for(const [key,value] of previous){
          if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);
        }
        throw error;
      }
      if(published){const url=new URL(location.href);url.searchParams.delete("organon");history.replaceState(null,"",url);}
      window.location.reload();
    }catch(error){setMessage(error instanceof Error ? error.message : "No se pudo importar la copia.");}
    finally{setBusy(false);}
  }

  return <div>
    <a href={publishedLink}>Usar el Órganon publicado</a>{" "}
    <button type="button" onClick={()=>void pair()}>Vincular esta PC para publicar</button>
    {pairCode && <output>Identificador público de esta PC: {pairCode}</output>}

    <button type="button" disabled={busy} onClick={()=>void download()}>Exportar automatizaciones</button>{" "}
    <button type="button" disabled={busy} onClick={()=>picker.current?.click()}>Anexar automatizaciones</button>
    <input hidden type="file" ref={picker} accept=".json,application/json" onChange={e=>{
      const file=e.target.files?.[0];e.target.value="";if(file)void attach(file);
    }}/>
    <small>Al anexar, se aplican los ajustes en esta computadora y se reinicia la partitura.</small>
    <span role="status">{message}</span>
  </div>;
}
