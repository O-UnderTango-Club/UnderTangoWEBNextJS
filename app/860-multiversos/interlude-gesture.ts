import { useLayoutEffect, useMemo, useRef } from "react";
import { ORIGINAL_NOTES } from "./frequency-tuning";

export const WEAVE_STARTS = [46, 49, 52] as const;
export function isWeaveCue(scene: number | null) {
  return scene !== null && scene >= WEAVE_STARTS[0] && scene <= 59;
}

type Cue = { context: AudioContext; beginsAt: number };
type Sine = { oscillator: OscillatorNode; envelope: GainNode };
export type WeaveGesture = { levels: number[]; strike: (frequency: number, velocity: number) => void };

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

// Observe the instrument's actual note-on. The audio option and the amber ink use the
// same accepted gesture; spectral energy or a change of cue cannot start the oscillator.
export function useWeaveGesture(scene: number | null, cue: Cue | null, paused: boolean, armed: boolean, bus: GainNode | null) {
  const live = useRef({ scene, cue, paused, armed, bus });
  const sine = useRef<Sine | null>(null);
  const gesture = useMemo<WeaveGesture>(() => {
    const levels = [0, 0, 0];
    return { levels, strike(frequency, velocity) {
      const { scene, paused, armed, bus } = live.current;
      if (scene === null || paused || !bus || bus.context.state !== "running" || frequency <= 0 || velocity <= 0) return;
      const i = ORIGINAL_NOTES.findIndex(hz => Math.abs(12 * Math.log2(frequency / hz)) < .7);
      if (i < 0) return;
      const invited = scene >= WEAVE_STARTS[i] || i === 0 || scene > WEAVE_STARTS[i-1] || levels[i-1] > .35;
      if (!invited) return;
      levels[i] = Math.max(levels[i], velocity);
      if (i !== 2 || !armed) return;
      const voice = sine.current ?? (sine.current = makeSine(bus));
      const gain = voice.envelope.gain, now = bus.context.currentTime;
      const peak = .025 * Math.min(1, velocity);
      hold(gain, now);
      gain.linearRampToValueAtTime(peak, now + .08);
      gain.setValueAtTime(peak, now + .17);
      gain.linearRampToValueAtTime(0, now + .72);
    } };
  }, []);

  useLayoutEffect(() => {
    const previous = live.current;
    const seek = scene === null || previous.scene === null || cue?.context !== previous.cue?.context ||
      scene < previous.scene || scene > previous.scene + 1 || (scene === previous.scene && cue !== previous.cue);
    if (seek) gesture.levels.fill(0);
    if (seek || paused || !armed || bus !== previous.bus) {
      releaseSine(sine.current);
      sine.current = null;
    }
    live.current = { scene, cue, paused, armed, bus };
  }, [scene, cue, paused, armed, bus, gesture]);
  useLayoutEffect(() => () => { releaseSine(sine.current); sine.current = null; }, []);
  return gesture;
}
