// Import only pure helpers. Nothing here can publish, archive or restore the booth's map.
import {CONTROL_FILE, JOURNAL_KEY, SETTINGS_PREFIX as boothPrefix, parseControlFile, readControlSetting, isControlSetting} from "../860-multiversos/control-map";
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
