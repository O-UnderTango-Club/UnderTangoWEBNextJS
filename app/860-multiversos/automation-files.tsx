import {useRef, useState} from "react";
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

export function AutomationFiles(){
  const picker=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  async function download(){
    setBusy(true);
    try {
      const {map}=await archiveControls();
      const settings:Record<string,unknown>={};
      for(const name of names){
        const raw=localStorage.getItem(SETTINGS_PREFIX+name);
        if(raw!==null)settings[name]=JSON.parse(raw);
      }
      const data=JSON.stringify({format,controls:map,settings},null,2);
      const url=URL.createObjectURL(new Blob([data],{type:"application/json"}));
      const link=document.createElement("a");
      link.href=url;link.download="Automatizaciones-860.json";link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1500);
      setMessage("Copia descargada.");
    } catch {setMessage("No se pudo exportar la configuración.");}
    finally{setBusy(false);}
  }

  async function attach(file:File){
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
      window.location.reload();
    }catch(error){setMessage(error instanceof Error ? error.message : "No se pudo importar la copia.");}
    finally{setBusy(false);}
  }

  return <div>
    <button type="button" disabled={busy} onClick={()=>void download()}>Exportar automatizaciones</button>{" "}
    <button type="button" disabled={busy} onClick={()=>picker.current?.click()}>Anexar automatizaciones</button>
    <input hidden type="file" ref={picker} accept=".json,application/json" onChange={e=>{
      const file=e.target.files?.[0];e.target.value="";if(file)void attach(file);
    }}/>
    <small>Al anexar, se aplican los ajustes en esta computadora y se reinicia la partitura.</small>
    <span role="status">{message}</span>
  </div>;
}
