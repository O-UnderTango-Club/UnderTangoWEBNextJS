import { useEffect, useLayoutEffect, useRef } from "react";
import { ACTIVE_SCORE } from "./show-score";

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

const kicks = new WeakMap<BaseAudioContext, AudioBuffer>();

function kickTake(context: BaseAudioContext) {
  const previous = kicks.get(context);
  if (previous) return previous;
  const take = context.createBuffer(1, Math.ceil(.48 * context.sampleRate), context.sampleRate);
  const data = take.getChannelData(0);
  let phase = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    phase += 2 * Math.PI * (51 + 134 * Math.exp(-t / .023)) / context.sampleRate;
    const skin = Math.tanh(1.7 * Math.sin(phase) + .19 * Math.sin(2 * phase));
    const punch = Math.sin(3 * phase) * .21 * Math.exp(-t / .017);
    const decay = .7 * Math.exp(-t / .066) + .3 * Math.exp(-t / .154);
    const edges = Math.min(1, t / .003, (.48 - t) / .055);
    data[i] = (skin * decay + punch) * .34 * Math.max(0, edges);
  }
  kicks.set(context, take);
  return take;
}

function clubSpace(context: BaseAudioContext) {
  const room = context.createBuffer(2, Math.round(context.sampleRate * 2), context.sampleRate);
  let seed = 860;
  for (let c = 0; c < room.numberOfChannels; c++) {
    const wave = room.getChannelData(c);
    let reflection = 0;
    for (let i = Math.ceil(.026 * context.sampleRate); i < wave.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      reflection = .74 * reflection + .26 * (seed / 0x80000000 - 1);
      wave[i] = reflection * (1 - i / wave.length) ** 2.45;
    }
  }
  return room;
}

type Hit = { at: number; stop: () => void };

function createLeadIn(output: GainNode, dryOutput: GainNode) {
  const context = output.context;
  const sample = kickTake(context);
  const input = context.createGain();
  const mix = context.createGain();
  input.connect(mix).connect(output);
  const dry = context.createGain();
  dry.connect(dryOutput);

  const wash = context.createBiquadFilter();
  wash.type = "highpass";
  wash.frequency.value = 117;
  wash.Q.value = .62;
  input.connect(wash);
  const dark = context.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 1350;
  wash.connect(dark);

  const delay = context.createDelay(4);
  const repeats = context.createGain(), echo = context.createGain();
  repeats.gain.value = .38;
  echo.gain.value = .56;
  dark.connect(delay).connect(echo).connect(mix);
  delay.connect(repeats).connect(delay);
  const reverb = context.createConvolver(), tail = context.createGain();
  reverb.buffer = clubSpace(context);
  tail.gain.value = .92;
  dark.connect(reverb).connect(tail).connect(mix);
  echo.connect(reverb);

  const toneBus = context.createBiquadFilter();
  toneBus.type = "lowpass";
  toneBus.frequency.value = 1080;
  toneBus.connect(mix);
  const nodes = [input, wash, dark, delay, repeats, echo, reverb, tail, toneBus, mix, dry];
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
      const gain = mix.gain;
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
    tempo(seconds: number) {
      const now = context.currentTime;
      delay.delayTime.setValueAtTime(Math.min(3.95, seconds * .75), now);
    },
    beat(at: number, index: number, plan: LeadInPlan) {
      const quarter = 60 / plan.bpm;
      const layers = plan.layers + plan.transitions.filter(time => time <= at).length;
      const beat = ((index % 4) + 4) % 4;
      const strength = beat === 0 ? .97 : beat === 2 ? .85 : .79;
      const clean = plan.focus && at >= plan.focus.start - .001 && at < plan.focus.end - .001;
      const source = context.createBufferSource(), level = context.createGain();
      source.buffer = sample;
      level.gain.value = strength * (clean ? .78 : .78 + .1 * layers);
      source.connect(level).connect(clean ? dry : input);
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
        nodes.forEach(node => node.disconnect());
      };
      if (context.state !== "running") { disconnect(); return; }
      const now = context.currentTime;
      cancelAfter(now);
      mix.gain.cancelScheduledValues(now);
      mix.gain.setTargetAtTime(0, now, .105);
      dry.gain.setTargetAtTime(0, now, .012);
      window.setTimeout(disconnect, 650);
    },
  };
}

export function useDjLeadIn(plan: LeadInPlan | null, output: GainNode | null, dryOutput: GainNode | null, context: AudioContext | null,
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
    if (!active || !output || !dryOutput || output.context !== context || dryOutput.context !== context) return;
    const player = createLeadIn(output, dryOutput);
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
  }, [active, context, output, dryOutput]);
}
