import { useLayoutEffect, useMemo, useRef } from "react";
import { ORIGINAL_NOTES } from "./frequency-tuning";

export const WEAVE_STARTS = [46, 49, 52] as const;
export function isWeaveCue(scene: number | null) {
  return scene !== null && scene >= WEAVE_STARTS[0] && scene <= 59;
}

type Cue = { context: AudioContext; beginsAt: number };
type Sine = { oscillator: OscillatorNode; envelope: GainNode };
export type WeaveNote = {
  pitch: number; frequency: number; velocity: number; started: number; released: number;
  meter: AnalyserNode; pad?: number;
};
export type WeaveVoice = { note: WeaveNote | null; released: number };
export type WeaveGesture = {
  voices: WeaveVoice[];
  press: (id: string, pitch: number, frequency: number, velocity: number, pad?: number) => AnalyserNode | undefined;
  release: (id: string) => void;
};

function hold(param: AudioParam, now: number) {
  if (typeof param.cancelAndHoldAtTime === "function") param.cancelAndHoldAtTime(now);
  else {
    const value = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(value, now);
  }
}

function makeSine(bus: GainNode): Sine {
  const oscillator = bus.context.createOscillator(), envelope = bus.context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = ORIGINAL_NOTES[2];
  envelope.gain.value = 0;
  oscillator.connect(envelope).connect(bus);
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  oscillator.start();
  return { oscillator, envelope };
}

function releaseSine(voice: Sine | null) {
  if (!voice) return;
  const { oscillator, envelope } = voice, ctx = envelope.context;
  if (ctx.state !== "running") {
    envelope.disconnect();
    oscillator.disconnect();
    if (ctx.state !== "closed") oscillator.stop();
    return;
  }
  hold(envelope.gain, ctx.currentTime);
  envelope.gain.linearRampToValueAtTime(0, ctx.currentTime + .08);
  oscillator.stop(ctx.currentTime + .085);
}

// A chord is ordered by the keys the player struck, before the patch transposes them.
// A short phrase of detached notes can be played as an arpeggio. The four labelled
// rehearsal pads keep their colours when auditioned individually.
function createVoicing() {
  const voices: WeaveVoice[] = Array.from({length:4}, () => ({note:null,released:0}));
  const held = new Map<string, WeaveNote>();
  const phrase = new Map<number, WeaveNote>();
  let lastRelease = -Infinity;

  function arrange(notes: Iterable<WeaveNote>, now: number) {
    const distinct = new Map<number, WeaveNote>();
    for (const note of notes) distinct.set(note.pitch, note);
    const pitches = [...distinct.values()].sort((a,b) => a.pitch-b.pitch);
    const next: (WeaveNote | undefined)[] = [];
    if (pitches.every(note => note.pad !== undefined)) {
      for (const note of pitches) {
        const pad = note.pad!;
        if (pad < 3 || pitches.length >= 4) next[pad] = note;
      }
    } else {
      for (let i=0; i<Math.min(pitches.length,4); i++) {
        next[i] = i===3 ? pitches[pitches.length-1] : pitches[i];
      }
    }
    for (let i=0; i<voices.length; i++) {
      const voice=voices[i], note=next[i];
      if (note) { voice.note=note; voice.released=note.released; }
      else voice.released=Math.min(voice.released,now);
    }
  }

  return {
    voices,
    add(id: string, note: WeaveNote) {
      const now=note.started;
      if (held.size) {
        phrase.clear();
        for (const down of held.values()) phrase.set(down.pitch,down);
      } else if (now-lastRelease>1.7 || (phrase.size>=4 && !phrase.has(note.pitch))) {
        phrase.clear();
      }
      held.set(id,note);
      phrase.set(note.pitch,note);
      arrange(phrase.values(),now);
      return voices.findIndex(voice => voice.note===note);
    },
    release(id: string) {
      const note=held.get(id);
      if (!note) return;
      const now=note.meter.context.currentTime;
      note.released=now;
      held.delete(id);
      lastRelease=now;
      arrange(held.values(),now);
    },
    reset() {
      held.clear();
      phrase.clear();
      lastRelease=-Infinity;
      for (const voice of voices) {voice.note=null; voice.released=0;}
    },
  };
}

export function useWeaveGesture(scene: number | null, cue: Cue | null, paused: boolean, armed: boolean, bus: GainNode | null) {
  const live=useRef({scene,cue,paused,armed,bus});
  const sine=useRef<Sine | null>(null);
  const voicing=useMemo(createVoicing,[]);
  const gesture=useMemo<WeaveGesture>(() => ({
    voices:voicing.voices, release:voicing.release,
    press(id,pitch,frequency,velocity,pad) {
      const {scene,paused,armed,bus}=live.current;
      if (scene===null || paused || !bus || bus.context.state!=="running" || frequency<=0 || velocity<=0) return;
      const ctx=bus.context, now=ctx.currentTime;
      const meter=ctx.createAnalyser();
      meter.fftSize=2048;
      const rank=voicing.add(id,{pitch,frequency,velocity,pad,started:now,released:Infinity,meter});
      if (rank===2 && armed) {
        const voice=sine.current ?? (sine.current=makeSine(bus));
        const gain=voice.envelope.gain, peak=.025*Math.min(1,velocity);
        hold(gain,now);
        gain.linearRampToValueAtTime(peak,now+.08);
        gain.setValueAtTime(peak,now+.17);
        gain.linearRampToValueAtTime(0,now+.72);
      }
      return meter;
    },
  }),[voicing]);

  useLayoutEffect(() => {
    const previous=live.current;
    const seek=scene===null || previous.scene===null || cue?.context!==previous.cue?.context ||
      scene<previous.scene || scene>previous.scene+1 || (scene===previous.scene && cue!==previous.cue);
    if (seek || paused || bus!==previous.bus) voicing.reset();
    if (seek || paused || !armed || bus!==previous.bus) {
      releaseSine(sine.current);
      sine.current=null;
    }
    live.current={scene,cue,paused,armed,bus};
  },[scene,cue,paused,armed,bus,voicing]);
  useLayoutEffect(() => () => {releaseSine(sine.current);sine.current=null;},[]);
  return gesture;
}
