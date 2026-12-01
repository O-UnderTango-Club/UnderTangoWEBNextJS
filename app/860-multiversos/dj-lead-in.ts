import { useEffect, useLayoutEffect, useRef } from "react";
import { ACTIVE_SCORE } from "./show-score";
import { createKickSpace, kickTake } from "./electronic-kick";

export type LeadInClock = { context: AudioContext; bpm: number; origin: number };
type Cue = { context: AudioContext; beginsAt: number };
export const FOCUS_CUE = 58; // Foco is numbered 57 at the console.
type FocusWindow = { start: number; end: number };
export type LeadIn = { scene: number; bpm: number; phase: number; root?: number };
export type LeadInPlan = { bpm: number; beginsAt: number; endsAt: number; origin: number; layers: number; transitions: number[]; focus?: FocusWindow; root?: number };

export function leadInPlan(scene: number | null, cue: Cue | null, first: LeadIn | null,
    durations: number[]): LeadInPlan | null {
  if (scene === null || !cue || !first || !Number.isFinite(first.bpm) || first.bpm <= 0) return null;
  const index = ACTIVE_SCORE.findIndex(entry => entry.number === scene);
  const launch = ACTIVE_SCORE.findIndex(entry => entry.number === first.scene);
  const distance = launch - index;
  if (index < 0 || distance < 1 || distance > 3) return null;
  let endsAt = cue.beginsAt;
  const transitions: number[] = [];
  let focus: FocusWindow | undefined;
  for (const entry of ACTIVE_SCORE.slice(index, launch)) {
    const start = endsAt;
    endsAt += durations[entry.number];
    if (entry.number === FOCUS_CUE) focus = { start, end: endsAt };
    if (entry.number !== ACTIVE_SCORE[launch - 1].number) transitions.push(endsAt);
  }
  return { bpm: first.bpm, beginsAt: cue.beginsAt, endsAt, origin: endsAt + first.phase,
    layers: 3 - distance, transitions, focus, root: first.root };
}

type Hit = { at: number; stop: () => void };

function createLeadIn(kickOutput: GainNode, scoreOutput: GainNode) {
  const context = kickOutput.context;
  const sample = kickTake(context);
  const wet = context.createGain();
  const dry = context.createGain();
  wet.connect(kickOutput);
  dry.connect(kickOutput);
  const space = createKickSpace(wet);

  const toneBus = context.createBiquadFilter();
  toneBus.type = "lowpass";
  toneBus.frequency.value = 1080;
  const tones = context.createGain();
  toneBus.connect(tones).connect(scoreOutput);
  const hits = new Set<Hit>();

  function voice(source: AudioScheduledSourceNode, gain: GainNode, at: number, endsAt: number) {
    function release() {
      source.disconnect();
      gain.disconnect();
      hits.delete(hit);
    }
    const hit = { at, stop() { source.onended = null; source.stop(); release(); } };
    hits.add(hit);
    source.onended = release;
    source.start(at);
    source.stop(endsAt);
  }

  function tone(root: number, offset: number, at: number, seconds: number, level: number, bass = false) {
    if (seconds < .03) return;
    const oscillator = context.createOscillator(), envelope = context.createGain();
    oscillator.type = bass ? "sine" : "triangle";
    oscillator.frequency.value = 440 * 2 ** ((root + offset - 69) / 12);
    const attack = Math.min(seconds * .28, bass ? .028 : .16);
    const release = Math.min(seconds * .54, bass ? .1 : .38);
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.setValueAtTime(level * .82, at + seconds - release);
    envelope.gain.linearRampToValueAtTime(0, at + seconds);
    oscillator.connect(envelope).connect(toneBus);
    voice(oscillator, envelope, at, at + seconds + .004);
  }

  function cancelAfter(at: number) {
    for (const hit of hits) if (hit.at > at) hit.stop();
  }

  return {
    setFocus(focus?: FocusWindow) {
      const now = context.currentTime;
      const gain = wet.gain;
      gain.cancelScheduledValues(now);
      if (!focus || now >= focus.end) {
        gain.setTargetAtTime(1, now, .012);
      } else if (now >= focus.start) {
        gain.setValueAtTime(0, now);
        gain.setValueAtTime(1, focus.end);
      } else {
        gain.setValueAtTime(1, Math.max(now, focus.start - .055));
        gain.linearRampToValueAtTime(0, focus.start);
        gain.setValueAtTime(1, focus.end);
      }
    },
    tempo: space.tempo,
    beat(at: number, index: number, plan: LeadInPlan) {
      const quarter = 60 / plan.bpm;
      const layers = plan.layers + plan.transitions.filter(time => time <= at).length;
      const beat = ((index % 4) + 4) % 4;
      const strength = beat === 0 ? .97 : beat === 2 ? .85 : .79;
      const clean = plan.focus && at >= plan.focus.start - .001 && at < plan.focus.end - .001;
      const source = context.createBufferSource(), level = context.createGain();
      source.buffer = sample;
      level.gain.value = strength * .78;
      source.connect(level).connect(clean ? dry : space.input);
      voice(source, level, at, at + sample.duration);
      if (clean || plan.root === undefined || layers === 0) return;
      const bar = Math.floor(index / 4);
      const turnaround = ((bar % 4) + 4) % 4 === 2;
      const bassAt = at + quarter * .52;
      const duration = (start: number, length: number) => Math.min(length, plan.endsAt - start);
      tone(plan.root, beat === 3 && turnaround ? 7 : 0, bassAt, duration(bassAt, quarter * .46), .103);
      if (beat !== 0 || layers < 2) return;
      const notes = turnaround ? [12, 20, 24, 25] : [12, 15, 19, 26];
      for (const note of notes) tone(plan.root, note, at, duration(at, quarter * 3.83), .022);
    },
    cancelAfter,
    close() {
      const disconnect = () => {
        for (const hit of hits) hit.stop();
        space.dispose();
        for (const node of [wet, dry, toneBus, tones]) node.disconnect();
      };
      if (context.state !== "running") { disconnect(); return; }
      const now = context.currentTime;
      cancelAfter(now);
      wet.gain.cancelScheduledValues(now);
      wet.gain.setTargetAtTime(0, now, .105);
      tones.gain.setTargetAtTime(0, now, .105);
      dry.gain.setTargetAtTime(0, now, .012);
      window.setTimeout(disconnect, 650);
    },
  };
}

export function useDjLeadIn(plan: LeadInPlan | null, kickOutput: GainNode | null, scoreOutput: GainNode | null, context: AudioContext | null,
    clock: { current: LeadInClock | null }) {
  const current = useRef(plan);
  current.current = plan;
  const active = plan !== null;
  const bpm = plan?.bpm, origin = plan?.origin;
  useLayoutEffect(() => {
    clock.current = context && bpm && origin !== undefined ? { context, bpm, origin } : null;
    return () => { clock.current = null; };
  }, [bpm, clock, context, origin]);

  useEffect(() => {
    if (!active || !kickOutput || !scoreOutput || kickOutput.context !== context || scoreOutput.context !== context) return;
    const player = createLeadIn(kickOutput, scoreOutput);
    let scheduled: LeadInPlan | null = null;
    let next = 0, last = -Infinity;
    function schedule() {
      const plan = current.current;
      if (!plan || context?.state !== "running") return;
      const now = context.currentTime, beat = 60 / plan.bpm;
      if (scheduled?.bpm !== plan.bpm || Math.abs(scheduled.origin - plan.origin) > .0001) {
        player.cancelAfter(now);
        if (last > now) last = -Infinity;
        next = Math.ceil((Math.max(now + .012, plan.beginsAt, last + beat * .68) - plan.origin) / beat);
        player.tempo(beat);
      }
      if (!scheduled || plan.focus?.start !== scheduled.focus?.start || plan.focus?.end !== scheduled.focus?.end) {
        player.setFocus(plan.focus);
      }
      scheduled = plan;
      next = Math.max(next, Math.ceil((now - .008 - plan.origin) / beat));
      // Preload and decoding of a track can briefly block the main thread, especially in the LAN bundle.
      const deadline = Math.min(plan.endsAt - .012, now + Math.max(1.7, Math.min(3.2, beat * 4)));
      for (let at = plan.origin + next * beat; at < deadline; at = plan.origin + ++next * beat) {
        if (at + .001 < plan.beginsAt) continue;
        last = Math.max(at, now);
        player.beat(last, next, plan);
      }
    }
    schedule();
    const timer = window.setInterval(schedule, 20);
    return () => { window.clearInterval(timer); player.close(); };
  }, [active, context, kickOutput, scoreOutput]);
}
