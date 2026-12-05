import { harmonicFrequencyAt } from "./frequency-tuning";

const faceFrequencies = (face: number) =>
  Array.from({ length: 9 }, (_, index) => harmonicFrequencyAt(face * 9 + index));

export const NOTE_FACE_FREQUENCIES = {
  front: faceFrequencies(0),
  right: faceFrequencies(1),
  top: faceFrequencies(2),
} as const;
export const NOTE_FREQUENCIES = NOTE_FACE_FREQUENCIES.front;
export type NoteFace = keyof typeof NOTE_FACE_FREQUENCIES;
export type NoteFrequency = number;

const GRID_KEYS = [2, 3, 4, 8, 9, 1, 5, 6, 7] as const;

export const NOTE_SCENES = {
  ten: { number: 10, keys: [1], next: "eleven" },
  eleven: { number: 11, keys: [1, 9], next: "twelve" },
  twelve: { number: 12, keys: GRID_KEYS, next: "thirteen" },
  thirteen: { number: 13, keys: GRID_KEYS, next: "fourteen" },
  fourteen: { number: 14, keys: GRID_KEYS, next: null },
} as const;
export type NoteScene = keyof typeof NOTE_SCENES;
export const NOTE_SCENE_IDS = Object.keys(NOTE_SCENES) as NoteScene[];
export const FIRST_MIDI_NOTE = 60;

export function isNoteScene(mode: string): mode is NoteScene {
  return Object.prototype.hasOwnProperty.call(NOTE_SCENES, mode);
}

export function hasNoteCube(scene: NoteScene | null) {
  return scene === "thirteen" || scene === "fourteen";
}

export function noteSceneFrequency(scene: NoteScene, index: number, splitIndex = 4, face: NoteFace = "front"): NoteFrequency | undefined {
  if (scene === "ten") return NOTE_FREQUENCIES[0];
  if (scene === "eleven") return index < splitIndex ? NOTE_FREQUENCIES[0] : NOTE_FREQUENCIES[8];
  if (hasNoteCube(scene)) return NOTE_FACE_FREQUENCIES[face][index];
  return NOTE_FREQUENCIES[index];
}

export type PerformanceInput = {
  midiNote: (inputId: string, channel: number, note: number, velocity: number) => void;
  sustainMidi?: (inputId: string, channel: number, down: boolean) => void;
  releaseMidi: (inputId: string, channel?: number) => void;
  computerNote: (key: string, note: number, pressed: boolean) => void;
  releaseAll?: () => void;
};

export type NoteStrike = (frequency: NoteFrequency, time: number, velocity?: number) => void;

export function createPerformanceNotes(output: GainNode, onChange: (frequencies: NoteFrequency[]) => void, onStrike?: NoteStrike, totalLevel = 0.55, useGridBass = false, tonalRegisters = false) {
  const context = output.context;
  // The fundamental stays at the score pitch. Upper partials fade like a plucked string.
  const bassWave = useGridBass ? context.createPeriodicWave(
    new Float32Array(5), Float32Array.of(0, 1, .28, .16, .07)
  ) : null;
  const registerWaves = tonalRegisters ? [
    [0, 1, .35, .17, .07], [0, 1, .13, .25, .09, .045], [0, 1, .12, .035],
  ].map(partials => context.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials))) : null;
  const held = new Map<string, { frequency: NoteFrequency; velocity: number }>();
  const voices = new Map<NoteFrequency, { oscillator: OscillatorNode; level: GainNode }>();

  const keepLevel = (level: AudioParam, time: number) => {
    if (typeof level.cancelAndHoldAtTime === "function") level.cancelAndHoldAtTime(time);
    else {
      const current = level.value;
      level.cancelScheduledValues(time);
      level.setValueAtTime(current, time);
    }
  };

  const update = (retrigger?: NoteFrequency) => {
    const gains = new Map<NoteFrequency, number>();
    for (const { frequency, velocity } of held.values()) gains.set(frequency, Math.max(velocity, gains.get(frequency) ?? 0));
    const now = context.currentTime;
    if (context.state !== "closed") {
      for (const [frequency, voice] of voices) {
        if (gains.has(frequency)) continue;
        voices.delete(frequency);
        keepLevel(voice.level.gain, now);
        voice.level.gain.linearRampToValueAtTime(0, now + 0.08);
        voice.oscillator.stop(now + 0.085);
      }

      const headroom = Math.min(0.22, totalLevel / Math.max(1, gains.size));
      for (const [frequency, velocity] of gains) {
        const existing = voices.get(frequency);
        if (existing) {
          keepLevel(existing.level.gain, now);
          if (frequency === retrigger) existing.level.gain.linearRampToValueAtTime(0, now + (tonalRegisters ? .0015 : .006));
          existing.level.gain.linearRampToValueAtTime(headroom * velocity, now + (tonalRegisters ? .006 : .022));
          continue;
        }
        const oscillator = context.createOscillator(), level = context.createGain();
        const bass = bassWave && NOTE_FREQUENCIES.includes(frequency);
        if (bass) oscillator.setPeriodicWave(bassWave);
        else if (registerWaves) oscillator.setPeriodicWave(registerWaves[frequency < 250 ? 0 : frequency < 880 ? 1 : 2]);
        else oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        level.gain.setValueAtTime(0, now);
        level.gain.linearRampToValueAtTime(headroom * velocity, now + (tonalRegisters ? .004 : .014));
        const body = bass || registerWaves ? context.createBiquadFilter() : null;
        if (body) {
          body.type = "lowpass";
          body.Q.value = .65;
          body.frequency.setValueAtTime(Math.min(context.sampleRate * .45, frequency * (4 + 4 * velocity)), now);
          body.frequency.exponentialRampToValueAtTime(Math.min(context.sampleRate * .45, frequency * 1.7), now + .32);
          oscillator.connect(body).connect(level);
        } else oscillator.connect(level);
        level.connect(output);
        oscillator.onended = () => { oscillator.disconnect(); body?.disconnect(); level.disconnect(); };
        oscillator.start(now);
        voices.set(frequency, { oscillator, level });
      }
    } else voices.clear();
    onChange([...gains.keys()].sort((a, b) => a - b));
  };

  const release = (id: string) => {
    if (held.delete(id)) update();
  };
  const releaseFrom = (prefix: string) => {
    let removed = false;
    for (const id of held.keys()) {
      if (id.startsWith(prefix)) removed = held.delete(id) || removed;
    }
    if (removed) update();
  };
  return {
    press(id: string, frequency: NoteFrequency, velocity: number) {
      if (context.state !== "running") return;
      const time = context.currentTime;
      held.set(id, { frequency, velocity: Math.max(0.10, Math.min(1, velocity)) });
      update(frequency);
      onStrike?.(frequency, time, velocity);
    },
    release,
    releaseFrom,
  };
}

export type PerformanceNotes = ReturnType<typeof createPerformanceNotes>;
