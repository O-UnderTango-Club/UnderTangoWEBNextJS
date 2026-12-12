import {stagePortName} from "../860-multiversos/midi-inputs";
import {isFaderTarget} from "../860-multiversos/control-map";
// Import only pure helpers. Nothing here can publish, archive or restore the booth's map.
import {CONTROL_FORMAT,describeControls,CONTROL_FILE, JOURNAL_KEY, SETTINGS_PREFIX as boothPrefix, parseControlFile, readControlSetting, isControlSetting} from "../860-multiversos/control-map";
export {
  BANK_ACTIONS, GENERAL_TEMPO, isFaderTarget, isTempoFader, isVolumeFader, KICK_VOLUME_FADER,
  LOOP_VOLUME_FADER, VIDEO_VOLUME_FADER, MASTER_FADER, PIANO_KEYS, SYNTH_FADER, TEMPO_FADER_LABELS,
  VOLUME_FADER_LABELS, TOP_KEYS, TRANSPORT_NAMES, isControlSetting, JOURNAL_KEY,
  type CcBinding, type FaderTarget, type VolumeFader, type TempoFader, type BankAssignment, type TransportAction,
} from "../860-multiversos/control-map";

export const SETTINGS_PREFIX = "860:partitura:settings:v1:";
export const boothKey = (name:string) => boothPrefix+name;
let backup:ReturnType<typeof parseControlFile>["settings"]|undefined;

export async function loadLocalBackup(){
  try {
    if(localStorage.getItem(JOURNAL_KEY)!==null) return;
    const root=await navigator.storage.getDirectory();
    const handle=await root.getFileHandle(CONTROL_FILE,{create:false});
    const file=await handle.getFile();
    if(file.size<=524288) backup=parseControlFile(await file.text()).settings;
  } catch { /* OPFS may be absent, unavailable or empty. Never create a file. */ }
}

function portableAlias(raw:unknown) {
  if(typeof raw!=="string" || !raw) return raw;
  try{
    const tuple=JSON.parse(raw);
    if(!Array.isArray(tuple)||tuple[0]!=="name"||typeof tuple[1]!=="string")return raw;
    tuple[1]=stagePortName(tuple[1]);
    return JSON.stringify(tuple);
  } catch {return raw;}
}

// Port IDs can change when a USB hub is inserted. The dispatcher's alias
// is only emitted for a unique port. Never guess a different device by CC.
function portable(name:string,value:unknown){
  if(!value||typeof value!=="object")return value;
  if(name==="mixerTransportAliases")return Object.fromEntries(Object.entries(value).map(([key,v])=>[key,portableAlias(v)]));
  if(name==="sampleBankMidi"||name==="djMidi")return Object.fromEntries(Object.entries(value).map(([key,v])=>
    [name==="sampleBankMidi"?portableAlias(key):key,v?.alias?{...v,alias:portableAlias(v.alias)}:v]));
  return value;
}
export function boothSetting(name:string):unknown{
  return portable(name,readSetting(name));
}
function readSetting(name:string):unknown{
  if(selected && isControlSetting(name))return selected[name];
  const raw=localStorage.getItem(boothKey(name));
  if(isControlSetting(name)){
    // Direct keys include the latest MIDI learn, even before the journal is flushed.
    // Explicitly cleared assignments ({}, "") must win over an older backup.
    const journal=localStorage.getItem(JOURNAL_KEY);
    if(raw===null && journal===null && backup) return backup[name];
    return readControlSetting(name,raw);
  }
  const value=raw??localStorage.getItem(SETTINGS_PREFIX+name);
  return value===null?undefined:JSON.parse(value);
}

// File overrides exist only in this tab's JS heap. They never enter storage or a network request.
type MidiMap=ReturnType<typeof parseControlFile>["settings"];
let selected:MidiMap|undefined;
export const MAP_CHANGED="860:partitura:mapa-elegido";
export const fileIsActive=()=>selected!==undefined;
function count(map:MidiMap){
  // The note split and keyboard layout are labels present even on a blank profile.
  const rows=describeControls({...map,ccMap:Object.fromEntries(Object.entries(map.ccMap).filter(([k])=>isFaderTarget(k)))});
  delete rows["División del teclado MIDI"];
  delete rows["Distribución MIDI"];
  return Object.keys(rows).length;
}
export function assignmentCount(){
  if(selected)return count(selected);
  try{
    const settings:Record<string,unknown>={ccMap:{}};
    const template=parseControlFile(JSON.stringify({format:CONTROL_FORMAT,settings})).settings;
    for(const name of Object.keys(template)){
      const value=boothSetting(name);
      if(value!==undefined)settings[name]=value;
    }
    return count(parseControlFile(JSON.stringify({format:CONTROL_FORMAT,settings})).settings);
  }catch{return 0;}
}
export function importMap(raw:string){
  const source=JSON.parse(raw.replace(/^\uFEFF/,""));
  const full=source?.format==="undertango-860/automatizaciones-v1";
  if(!full && source?.format!==CONTROL_FORMAT)throw Error("Elegí Automatizaciones-860.json exportado desde 860.");
  // Load the MIDI assignments only. A file cannot start media or change the running score.
  const section=full?source.controls:source;
  if(!section || typeof section!=="object") throw Error("La copia no incluye el mapa de controles.");
  // A long edit history is not required to operate this performance.
  const settings=parseControlFile(JSON.stringify({format:section.format,settings:section.settings})).settings;
  const n=count(settings);
  if(!n)throw Error("Esta copia tiene 0 asignaciones MIDI. Exportá la copia desde el Chrome donde funciona el fader.");
  const volumes:Record<string,number>={};
  if(full && source.settings && typeof source.settings==="object"){
    for(const name of ["masterVolume","electronicKickVolume","liveInstrumentVolume","loopVolume","videoVolume","djDeckVolumeA","djDeckVolumeB"]){
      const value=source.settings[name];
      if(typeof value==="number" && Number.isFinite(value) && value>=0 && value<=100)volumes[name]=value;
    }
  }
  selectedVolumes=volumes;
  selected=settings;
  window.dispatchEvent(new CustomEvent("860-midi-learn",{detail:"import"}));
  window.dispatchEvent(new Event(MAP_CHANGED));
  return n;
}
export function releaseMap(){
  selectedVolumes={};
  selected=undefined;
  window.dispatchEvent(new CustomEvent("860-midi-learn",{detail:"import"}));
  window.dispatchEvent(new Event(MAP_CHANGED));
}


export const currentValues=new Map<string,unknown>();


let selectedVolumes:Record<string,number>={};
export const hasVolumes=()=>Object.keys(selectedVolumes).length>0;
export const APPLY_VOLUMES="860:partitura:volumenes";
export function applyVolumes(){
  if(selected && hasVolumes()) window.dispatchEvent(new CustomEvent(APPLY_VOLUMES,{detail:selectedVolumes}));
}
export function activeCount(){
  const settings:Record<string,unknown>={ccMap:{}};
  for(const [name,value] of currentValues)if(isControlSetting(name))settings[name]=value;
  try {return count(parseControlFile(JSON.stringify({format:CONTROL_FORMAT,settings})).settings);}
  catch {return assignmentCount();}
}
