export type DeckSide = "A" | "B";
export type DjCommand =
  | { action: "scene"; step: -1 | 1 }
  | { action: "load" | "play" | "cue"; side: DeckSide }
  | { action: "pad"; pad: DjPad };
export const DJ_FADERS = {cross:"Crossfader A/B",volumeA:"Volumen deck A",volumeB:"Volumen deck B"} as const;
// padA3 is a persisted preset/MIDI key from the original deck A assignment.
export const DJ_PADS = ["pad1","pad2","pad3","pad4","padA3","padFinal"] as const;
const FACTORY_PADS = ["pad1","pad2","pad3","pad4"] as const;
export const DJ_MIDI_NAMES = {...DJ_FADERS, pad1:"Pad 1", pad2:"Pad 2", pad3:"Pad 3", pad4:"Pad 4", padA3:"5", padFinal:"Pad 3 A"} as const;
export type DjPad = typeof DJ_PADS[number];
export type DjMidiTarget = keyof typeof DJ_MIDI_NAMES;
export type DjBinding = {id:string;alias?:string;label:string};
export type DjMidiMap = Partial<Record<DjMidiTarget,DjBinding>>;
export type DjMidiMessage = DjBinding & {type:"cc"|"bend"|"note";value:number};
export const isDjPad = (target:DjMidiTarget):target is DjPad => DJ_PADS.some(pad=>pad===target);
export const DJ_MIDI = "860-dj-midi";

export const DJ_CONTROL = "860-dj-control";
export const isInpulse200 = (name?: string) => /inpulse[\s_-]*200[\s_-]*mk[\s_-]*3/i.test(name ?? "");

// Input messages from DJUCED's factory DJControl Inpulse 200 Mk3 map.
export function herculesCommand(inputId: string, data: ArrayLike<number>, held: Set<string>) {
  const [status, control, value] = Array.from(data);
  const send = (detail: DjCommand) => window.dispatchEvent(new CustomEvent(DJ_CONTROL, {detail}));
  if (status === 0xb0 && control === 1) {
    if (value > 0 && value !== 64) send({action:"scene", step:value < 64 ? 1 : -1});
    return true;
  }
  const channel = status & 15, kind = status & 0xf0;
  if (kind !== 0x90 && kind !== 0x80) return false;
  const transport = control === 7 ? "play" : control === 6 ? "cue" : control === 13 ? "load" : null;
  const pad = channel === 6 && control === 2 ? "padFinal" : channel === 7 && control === 2 ? "padA3" : channel === 6 || (channel === 7 && control > 0) ? FACTORY_PADS[control] : undefined;
  const command: DjCommand | null = pad ? {action:"pad", pad}
    : transport && (channel === 1 || channel === 2) ? {action:transport, side:channel === 1 ? "A" : "B"} : null;
  if (!command) return false;
  const key = JSON.stringify([inputId, channel, control]);
  if (kind === 0x80 || !value) held.delete(key);
  else if (!held.has(key)) { held.add(key); send(command); }
  return true;
}
