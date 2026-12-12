import {DJ_MIDI_NAMES, isDjPad, type DjMidiMap, type DjMidiTarget} from "../860-multiversos/dj-midi";
import {filterForFader, type FilterFader} from "../860-multiversos/master-filters";

export const CONTROL_FILE = "Controles-860.json";
export const CONTROL_FORMAT = "undertango-860/controles-v1";
export const SETTINGS_PREFIX = "8602:ensayo:settings:v1:";
export const JOURNAL_KEY = "8602:ensayo:organon:v1";
export const RECOVERED_CONTROLS = "860-controles-recuperados";
export const MASTER_FADER = "-1";
export const SYNTH_FADER = "synth-volume";
export const VIDEO_VOLUME_FADER = "video-volume";
export const LOOP_VOLUME_FADER = "loop-volume";
export const KICK_VOLUME_FADER = "kick-volume";
export const SCENE_TEMPO = "scene-tempo";
export const LOOP_TEMPO = "loop-tempo";
export const DJ_TEMPO = "dj-tempo";
export const GENERAL_TEMPO = "general-tempo";
export const TEMPO_FADER_LABELS = {
  [SCENE_TEMPO]: "BPM de escena",
  [LOOP_TEMPO]: "BPM de samples",
  [DJ_TEMPO]: "BPM de la consola DJ",
  [GENERAL_TEMPO]: "BPM general",
} as const;
export const VOLUME_FADER_LABELS = {
  [MASTER_FADER]: "Máster",
  [SYNTH_FADER]: "Volumen del sintetizador",
  [VIDEO_VOLUME_FADER]: "Volumen del video",
  [LOOP_VOLUME_FADER]: "Volumen de la lupera",
  [KICK_VOLUME_FADER]: "Volumen del bombo",
} as const;
export type VolumeFader = keyof typeof VOLUME_FADER_LABELS;
export type TempoFader = keyof typeof TEMPO_FADER_LABELS;
export type FaderTarget = VolumeFader | FilterFader | TempoFader;

export function isVolumeFader(key: string): key is VolumeFader {
  return Object.hasOwn(VOLUME_FADER_LABELS, key);
}

export function isTempoFader(key: string): key is TempoFader {
  return Object.hasOwn(TEMPO_FADER_LABELS, key);
}

export function isFaderTarget(key: string): key is FaderTarget {
  return isVolumeFader(key) || isTempoFader(key) || !!filterForFader(key);
}

export const BANK_ACTIONS = { volume: "Volumen", stop: "Stop", play: "Play inmediato", once: "Fade automático", next: "Última vuelta en el 1", toggle: "Play / stop", select: "Elegir destino" } as const;
export const TRANSPORT_NAMES = {
  play: "Play general", pauseScene: "Pausa general", stopScene: "Stop general", record: "Grabar",
  recordNextPulse: "Grabar los golpes elegidos desde el próximo pulso",
  recordNextCycle: "Grabar los golpes elegidos desde la próxima vuelta",
  filterDestination: "Cambiar destino de filtros",
  toggleKick: "Silenciar o restaurar el bombo",
  playAll: "Reproducir todos los loops", stop: "Detener todos", clear: "Vaciar lupera",
} as const;
export type TransportAction = keyof typeof TRANSPORT_NAMES;
export const PIANO_KEYS: Record<string, number> = {
  a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72,
};
export const TOP_KEYS = ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period"];
export const FIXED_CONTROLS = {
  "Teclas del instrumento de la escena · MIDI 60 a 72": Object.keys(PIANO_KEYS).join(" ").toUpperCase(),
  "Escena 0 · Ruidos blanco, gris, rosa y marrón": "A S D F · Do Re Mi Fa (MIDI 60, 62, 64, 65)",
  "Escena 1 · Ataque del punto": "Desde la pregunta, piano MIDI o teclas A–K para tocar el bombo y revelar el universo",
  "Play general · Pantalla o MIDI asignado": "Inicia la obra o retoma la última escena tras recargar. Durante la marcha, pausa. En pausa, reanuda en el mismo punto.",
  "Banco de notas · cara frontal": "1 a 9",
  "Cubo · cara derecha": "Mayús + 1 a 9",
  "Cubo extendido · cara superior": TOP_KEYS.map(key => key.replace("Key", "").replace("Comma", ",").replace("Period", ".")).join(" "),
  "Sonido de escena": "Mantener P y soltar para cortar",
  "Rotación del objeto enfocado": "Flechas",
  "Grabar en la lupera": "R · En vivo, mantener y soltar. En capa manual, pulsar para empezar y volver a pulsar para terminar.",
  "Grabar con el botón enfocado": "Espacio o Intro",
  "Hercules · Play/Pausa A y B": "Nota 7 · canales 2 y 3",
  "Hercules · Cue A y B": "Nota 6 · canales 2 y 3",
  "Hercules · Cargar A y B": "Nota 13 · canales 2 y 3 · Prepara el otro pad del deck",
  "Hercules · Pad 1 izquierdo": "Modo Hot Cue · Nota 0, canal 7 · Asignación de fábrica con prioridad del aprendizaje MIDI",
  "Hercules · Pads 2, 3 y 4": "Modo Hot Cue · Notas 1, 2 y 3 · Canales 7 y 8 · Las asignaciones aprendidas tienen prioridad",
  "Hercules · Rueda de escenas": "CC 1 relativo · canal 1 · Horario → siguiente · Antihorario → anterior",
};

export type BankAssignment = {slot: number; action: keyof typeof BANK_ACTIONS; label: string; alias?: string};
export type CcBinding = {inputId: string; inputName?: string; cc: number; ccChannel?: number; bendChannel?: number};
type Settings = {
  djMidi: DjMidiMap;
  sampleBankMidi: Record<string, BankAssignment>;
  ccMap: Record<string, CcBinding>;
  generalPlayButton: string;
  generalPauseButton: string;
  generalStopButton: string;
  recordNextPulseButton: string;
  recordNextCycleButton: string;
  filterDestinationButton: string;
  kickMuteButton: string;
  mixerRecordButton: string;
  mixerLiveButton: string;
  mixerPlayAllButton: string;
  mixerStopButton: string;
  mixerClearButton: string;
  mixerTransportAliases: Partial<Record<TransportAction, string>>;
  midiLayouts: {numeric: boolean; tempered: boolean};
  cubeFirstMidi: number;
  splitNote: number;
};
const defaults: Settings = {
  djMidi: {}, sampleBankMidi: {}, ccMap: {}, generalPlayButton: "", generalPauseButton: "", generalStopButton: "", kickMuteButton: "", filterDestinationButton: "", recordNextPulseButton: "", recordNextCycleButton: "", mixerRecordButton: "", mixerLiveButton: "", mixerPlayAllButton: "", mixerStopButton: "", mixerClearButton: "",
  mixerTransportAliases: {}, midiLayouts: {numeric: false, tempered: true}, cubeFirstMidi: 36, splitNote: 60,
};
type SettingName = keyof Settings;
const settingNames = Object.keys(defaults) as SettingName[];
export const isControlSetting = (name: string): name is SettingName => Object.prototype.hasOwnProperty.call(defaults, name);
type Rows = Record<string, string>;
type Revision = { fecha: string; cambios: string[] };
export type ControlMap = {format: string; fecha: string; settings: Settings; asignaciones: Rows; coincidencias: string[]; tecladoYHercules: Rows; historial: Revision[]};
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const short = (v: unknown): v is string => typeof v === "string" && v.length <= 650;
const integer = (v: unknown, lo: number, hi: number): v is number => Number.isInteger(v) && Number(v) >= lo && Number(v) <= hi;

function signal(id: string): unknown[] {
  try { const parts: unknown = JSON.parse(id); return Array.isArray(parts) ? parts : []; } catch { return []; }
}
function validSignal(id: unknown, optional = false): boolean {
  if (!short(id)) return false;
  if (!id && optional) return true;
  const parts = signal(id);
  if (parts[0] === "name" && (parts.length === 5 || parts[2] === "transport")) parts.shift();
  return short(parts[0]) && !!parts[0] && ((parts.length === 3 && parts[1] === "transport" && (parts[2] === "play" || parts[2] === "stopScene")) ||
    (parts.length === 4 && integer(parts[1], 0, 15) && ["cc", "note", "bend"].includes(String(parts[2])) && integer(parts[3], 0, 127)));
}
function validSetting(name: SettingName, value: unknown): boolean {
  switch (name) {
    case "djMidi":
      return object(value) && Object.entries(value).every(([target,item])=>{
        if(!Object.hasOwn(DJ_MIDI_NAMES,target) || !object(item) || typeof item.id!=="string" ||
          !validSignal(item.id) || !short(item.label) || (item.alias!==undefined && !validSignal(item.alias,true)))return false;
        const parts=signal(item.id);
        const type=parts[0]==="name"?parts[3]:parts[2];
        return type==="cc" || type===(isDjPad(target as DjMidiTarget)?"note":"bend");
      });
    case "sampleBankMidi":
      return object(value) && Object.keys(value).length <= 9 * Object.keys(BANK_ACTIONS).length && Object.entries(value).every(([id, item]) =>
        validSignal(id) && object(item) && integer(item.slot, 0, 8) && short(item.action) && Object.hasOwn(BANK_ACTIONS, item.action) &&
        short(item.label) && (item.alias === undefined || validSignal(item.alias, true)));
    case "ccMap":
      return object(value) && Object.entries(value).every(([slot, b]) => (isFaderTarget(slot) || /^[0-8]$/.test(slot)) && object(b) &&
        short(b.inputId) && (b.inputName === undefined || short(b.inputName)) && integer(b.cc, -1, 127) &&
        (b.ccChannel === undefined || integer(b.ccChannel, 0, 15)) &&
        (b.bendChannel === undefined || integer(b.bendChannel, 0, 15)));
    case "mixerTransportAliases":
      return object(value) && Object.entries(value).every(([k, id]) => Object.hasOwn(TRANSPORT_NAMES, k) && validSignal(id, true));
    case "midiLayouts":
      return object(value) && typeof value.numeric === "boolean" && typeof value.tempered === "boolean";
    case "cubeFirstMidi":
    case "splitNote": return integer(value, 0, 127);
    default: return validSignal(value, true);
  }
}
function normalized(raw: unknown): Settings {
  if (!object(raw)) throw Error("Faltan las asignaciones del archivo.");
  const settings = { ...defaults };
  for (const key of settingNames) {
    if (!Object.hasOwn(raw, key)) continue;
    if (!validSetting(key, raw[key])) throw Error("Revisá el ajuste «" + key + "» del mapa.");
    Object.assign(settings, { [key]: raw[key] });
  }
  // Older versions stored port IDs only. Preserve them and add a portable alias
  // wherever the score actually recorded a device name.
  const devices = new Map<string, string | null>();
  const addDevice = (id: string, name: string) => {
    if (!devices.has(id)) devices.set(id, name);
    else if (devices.get(id) !== name) devices.set(id, null);
  };
  for (const b of Object.values(settings.ccMap)) if (b.inputName) addDevice(b.inputId, b.inputName);
  for (const [id, item] of Object.entries(settings.sampleBankMidi)) {
    const parts = signal(id);
    const device = /^(.*) · (?:CC \d+|Nota \d+|Pitch Bend) · canal \d+$/.exec(item.label)?.[1];
    if (device && parts.length === 4 && typeof parts[1] === "number") {
      addDevice(String(parts[0]), device);
      if (!item.alias) item.alias = JSON.stringify(["name", device, ...parts.slice(1)]);
    }
  }
  settings.mixerTransportAliases = { ...settings.mixerTransportAliases };
  const buttons = transportBindings(settings);
  for (const name of Object.keys(buttons) as (keyof typeof buttons)[]) {
    const parts = signal(buttons[name]);
    const device = devices.get(String(parts[0]));
    if (device && !settings.mixerTransportAliases[name]) settings.mixerTransportAliases[name] = JSON.stringify(["name", device, ...parts.slice(1)]);
  }
  return settings;
}
export function parseControlFile(text: string) {
  if (text.length > 524288) throw Error("El archivo supera los 512 KB.");
  const data = JSON.parse(text);
  if (data?.format !== CONTROL_FORMAT || !object(data.settings) || !["sampleBankMidi", "ccMap", "generalPlayButton"].some(k => Object.hasOwn(data.settings, k))) {
    throw Error("Elegí un archivo de controles exportado por 860.");
  }
  const history: Revision[] = Array.isArray(data.historial) ? data.historial.slice(-64).filter((r: unknown) =>
    object(r) && short(r.fecha) && Number.isFinite(Date.parse(r.fecha)) && Array.isArray(r.cambios) &&
    r.cambios.length <= 128 && r.cambios.every(v => typeof v === "string" && v.length <= 2200)) : [];
  return { settings: normalized(data.settings), history };
}
function labelSignal(id: string) {
  const parts = signal(id);
  if (parts[0] === "name" && (parts.length === 5 || parts[2] === "transport")) parts.shift();
  if (parts[1] === "transport") return parts[0] + (parts[2] === "stopScene" ? " · MIDI Stop" : " · MIDI Start / Continue");
  return parts[0] + " · " + (parts[2] === "bend" ? "Pitch Bend" : (parts[2] === "cc" ? "CC " : "Nota ") + parts[3]) + " · canal " + (Number(parts[1]) + 1);
}
const synth = ["NUBE", "VCO", "SUB", "CORTE", "Q", "PULSO", "DERIVA", "ECO", "ESPACIO"];
export function describeControls(s: Settings): Rows {
  const rows: Rows = {};
  for(const [target,binding] of Object.entries(s.djMidi)){
    rows["Consola DJ · "+DJ_MIDI_NAMES[target as DjMidiTarget]]=binding.label;
  }
  for (const item of Object.values(s.sampleBankMidi).sort((a, b) => a.slot - b.slot || a.action.localeCompare(b.action))) {
    rows["S" + (item.slot + 1) + " · " + BANK_ACTIONS[item.action]] = item.label;
  }
  for (const [slot, b] of Object.entries(s.ccMap)) {
    const filter=filterForFader(slot);
    rows[isVolumeFader(slot) ? VOLUME_FADER_LABELS[slot] : isTempoFader(slot) ? TEMPO_FADER_LABELS[slot]
      : filter ? "Filtros · " + filter.label : "Síntesis histórica · " + synth[Number(slot)]] =
      (b.inputName || b.inputId) + " · " + (b.cc < 0 ? "Pitch Bend · canal " + (Number(b.bendChannel) + 1) : "CC " + b.cc + (b.ccChannel === undefined ? "" : " · canal " + (b.ccChannel + 1)));
  }
  const buttons = transportBindings(s);
  for (const action of Object.keys(buttons) as TransportAction[]) {
    if (buttons[action]) rows[TRANSPORT_NAMES[action]] = labelSignal(s.mixerTransportAliases[action] || buttons[action]);
  }
  rows["División del teclado MIDI"] = "Nota " + s.splitNote;
  rows["Distribución MIDI"] = "Teclas consecutivas desde MIDI " + s.cubeFirstMidi + " · nueve por cara";
  return rows;
}
function transportBindings(s: Settings): Record<TransportAction, string> {
  return { play:s.generalPlayButton, pauseScene:s.generalPauseButton, stopScene:s.generalStopButton, record:s.mixerRecordButton || s.mixerLiveButton,
    recordNextPulse:s.recordNextPulseButton, recordNextCycle:s.recordNextCycleButton, filterDestination:s.filterDestinationButton, toggleKick:s.kickMuteButton, playAll:s.mixerPlayAllButton, stop:s.mixerStopButton, clear:s.mixerClearButton };
}
export function changes(before: Rows, after: Rows): string[] {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(k => before[k] !== after[k])
    .map(k => k + " · " + (before[k] || "Sin asignar") + " → " + (after[k] || "Sin asignar"));
}
function sharedFaders(settings: Settings): string[] {
  const found: string[] = [];
  for (const [id, a] of Object.entries(settings.sampleBankMidi)) {
    const key = signal(id);
    if (key.length === 5 && key[0] === "name") key.shift();
    if (key[2] !== "cc" && key[2] !== "bend") continue;
    for (const [slot, b] of Object.entries(settings.ccMap)) {
      const filter=filterForFader(slot);
      const destination = filter ? "el filtro " + filter.label :
        isVolumeFader(slot) ? "el " + VOLUME_FADER_LABELS[slot].toLowerCase() :
        isTempoFader(slot) ? "el " + TEMPO_FADER_LABELS[slot] : null;
      if (!destination) continue;
      const device = a.alias ? signal(a.alias)[1] : undefined;
      const sameDevice = device && b.inputName ? device===b.inputName : key[0]===b.inputId;
      const sameSignal = key[2] === "cc" ? b.cc === key[3] && (b.ccChannel===undefined || b.ccChannel===key[1]) : b.cc < 0 && b.bendChannel === key[1];
      if (sameDevice && sameSignal) found.push("S" + (a.slot + 1) + " · " + BANK_ACTIONS[a.action] + " comparte " + a.label +
        " con " + destination + ". El banco cede ese control.");
    }
  }
  return found;
}
function readSettings(last: ControlMap | null): Settings {
  const raw: Record<string, unknown> = {};
  for (const key of settingNames) {
    const stored = localStorage.getItem(SETTINGS_PREFIX + key);
    if (stored !== null) raw[key] = JSON.parse(stored);
    else if (last?.settings && Object.hasOwn(last.settings, key)) raw[key] = last.settings[key];
  }
  return normalized(raw);
}
function currentMap(): ControlMap {
  const last: ControlMap | null = JSON.parse(localStorage.getItem(JOURNAL_KEY) || "null");
  const settings = readSettings(last);
  const asignaciones = describeControls(settings);
  if (last && JSON.stringify(last.settings) === JSON.stringify(settings) && JSON.stringify(last.tecladoYHercules) === JSON.stringify(FIXED_CONTROLS)) return last;
  const fecha = new Date().toISOString();
  const edits = last ? [...changes(last.asignaciones, asignaciones), ...changes(last.tecladoYHercules, FIXED_CONTROLS)] : ["Primera lectura de este perfil"];
  const historial = [...(last?.historial ?? []), { fecha, cambios: edits.length ? edits : ["Actualización de los identificadores MIDI"] }].slice(-64);
  const map = { format: CONTROL_FORMAT, fecha, settings, asignaciones, coincidencias: sharedFaders(settings), tecladoYHercules: FIXED_CONTROLS, historial };
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(map));
  return map;
}
export function readControlSetting(name: SettingName, raw: string | null): unknown {
  // Old maps may have a reliable device name only in the sample label or synth binding.
  if (name === "sampleBankMidi" || name === "mixerTransportAliases") {
    try { return readSettings(JSON.parse(localStorage.getItem(JOURNAL_KEY) || "null"))[name]; }
    catch { /* Other unavailable settings should not prevent reading this individual binding. */ }
  }
  if (raw !== null) return JSON.parse(raw);
  return JSON.parse(localStorage.getItem(JOURNAL_KEY) || "null")?.settings?.[name];
}
export type Archive = {map: ControlMap; fileSaved: boolean};
let scheduled: Promise<Archive> | undefined;
let dirty = false;
// A single writer across tabs always re-reads the current assignments under the lock.
async function archive(): Promise<Archive> {
  let file: FileSystemFileHandle | undefined;
  let previous = "";
  try {
    const directory = await navigator.storage.getDirectory();
    file = await directory.getFileHandle(CONTROL_FILE, {create:true});
    previous = await (await file.getFile()).text();
  } catch { /* The journal and the portable download also work without the file API. */ }
  if (previous && !localStorage.getItem(JOURNAL_KEY)) {
    const backup = parseControlFile(previous);
    const saved = JSON.parse(previous);
    const last: ControlMap = { format: CONTROL_FORMAT, fecha: saved.fecha, settings: backup.settings,
      asignaciones: describeControls(backup.settings), coincidencias: sharedFaders(backup.settings),
      tecladoYHercules: saved.tecladoYHercules ?? FIXED_CONTROLS, historial: backup.history };
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(last));
    window.dispatchEvent(new Event(RECOVERED_CONTROLS));
  }
  const map = currentMap();
  let fileSaved = false;
  if (file) try {
    const content = JSON.stringify(map, null, 2);
    if (previous !== content) {
      const writer = await file.createWritable();
      await writer.write(content);
      await writer.close();
    }
    fileSaved = true;
  } catch { /* A manual export remains available when private file storage is unavailable. */ }
  return { map, fileSaved };
}
export function archiveControls(): Promise<Archive> {
  dirty = true;
  if (!scheduled) scheduled = Promise.resolve().then(async () => {
    let result: Archive;
    do {
      dirty = false;
      result = navigator.locks ? await navigator.locks.request(JOURNAL_KEY, archive) : await archive();
    } while (dirty);
    return result;
  }).finally(() => { scheduled = undefined; });
  return scheduled;
}
export async function restoreControls(input: ReturnType<typeof parseControlFile>, reviewedAt: string) {
  // Capture the pre-import state first. Preserve settings from outside the control map.
  const apply = () => {
    if (currentMap().fecha !== reviewedAt) throw Error("El mapa cambió durante la revisión. Volvé a elegir el archivo para comparar las últimas asignaciones.");
    const journal = localStorage.getItem(JOURNAL_KEY)!;
    const previous = settingNames.map(key => localStorage.getItem(SETTINGS_PREFIX + key));
    try {
      for (const key of settingNames) localStorage.setItem(SETTINGS_PREFIX + key, JSON.stringify(input.settings[key]));
      const updated = currentMap();
      if (input.history.length) {
        const entries = new Map([...input.history, ...updated.historial].map(r => [JSON.stringify(r), r]));
        updated.historial = [...entries.values()].sort((a,b) => Date.parse(a.fecha) - Date.parse(b.fecha)).slice(-64);
        localStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
      }
    } catch (error) {
      settingNames.forEach((key, i) => {
        if (previous[i] === null) localStorage.removeItem(SETTINGS_PREFIX + key);
        else localStorage.setItem(SETTINGS_PREFIX + key, previous[i]!);
      });
      localStorage.setItem(JOURNAL_KEY, journal);
      throw error;
    }
  };
  if (navigator.locks) await navigator.locks.request(JOURNAL_KEY, apply);
  else apply();
  return archiveControls();
}
