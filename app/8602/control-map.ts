// Import only pure helpers. Nothing here can publish, archive or restore the booth's map.
import {CONTROL_FORMAT,describeControls,CONTROL_FILE, JOURNAL_KEY, SETTINGS_PREFIX as boothPrefix, parseControlFile, readControlSetting, isControlSetting} from "../860-multiversos/control-map";
export {
  BANK_ACTIONS, GENERAL_TEMPO, isFaderTarget, isTempoFader, isVolumeFader, KICK_VOLUME_FADER,
  LOOP_VOLUME_FADER, VIDEO_VOLUME_FADER, MASTER_FADER, PIANO_KEYS, SYNTH_FADER, TEMPO_FADER_LABELS,
  VOLUME_FADER_LABELS, TOP_KEYS, TRANSPORT_NAMES, isControlSetting, JOURNAL_KEY,
  type CcBinding, type FaderTarget, type VolumeFader, type TempoFader, type BankAssignment, type TransportAction,
} from "../860-multiversos/control-map";

export const SETTINGS_PREFIX = "8602:ensayo:settings:v1:";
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

export function boothSetting(name:string):unknown{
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
export const MAP_CHANGED="8602:mapa-elegido";
export const fileIsActive=()=>selected!==undefined;
function count(map:MidiMap){
  // The note split and keyboard layout are labels present even on a blank profile.
  const rows=describeControls(map);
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
  const settings=parseControlFile(full?JSON.stringify(source.controls??null):raw).settings;
  const n=count(settings);
  if(!n)throw Error("Esta copia tiene 0 asignaciones MIDI. Exportá la copia desde el Chrome donde funciona el fader.");
  selected=settings;
  window.dispatchEvent(new Event(MAP_CHANGED));
  return n;
}
export function releaseMap(){
  selected=undefined;
  window.dispatchEvent(new Event(MAP_CHANGED));
}

