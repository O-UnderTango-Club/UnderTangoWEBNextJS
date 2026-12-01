import { useEffect, useLayoutEffect, useRef } from "react";
import { ACTIVE_SCORE } from "./show-score";
import { createKickSpace, kickTake } from "./electronic-kick";

export type LeadInClock = { context: AudioContext; bpm: number; origin: number };
type Cue = { context: AudioContext; beginsAt: number };
export type LeadIn = { scene: number; bpm: number; phase: number };
export type LeadInPlan = { bpm: number; beginsAt: number; endsAt: number; origin: number; launchesNext: boolean };

export function leadInPlan(scene: number | null, cue: Cue | null, first: LeadIn | null,
    durations: number[]): LeadInPlan | null {
  if (scene === null || !cue || !first || !Number.isFinite(first.bpm) || first.bpm <= 0) return null;
  const index = ACTIVE_SCORE.findIndex(entry => entry.number === scene);
  const launch = ACTIVE_SCORE.findIndex(entry => entry.number === first.scene);
  const distance = launch - index;
  if (index < 0 || distance < 1 || distance > 3) return null;
  const duration = ACTIVE_SCORE.slice(index, launch).reduce((sum, entry) => sum + durations[entry.number], 0);
  const endsAt = cue.beginsAt + duration;
  return { bpm: first.bpm, beginsAt: cue.beginsAt, endsAt, origin: endsAt + first.phase, launchesNext: distance === 1 };
}

type Hit = { at: number; stop: () => void };

function createLeadIn(kickOutput: GainNode) {
  const context = kickOutput.context;
  const sample = kickTake(context);
  const kickStem = context.createGain();
  kickStem.connect(kickOutput);
  const space = createKickSpace(kickStem);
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

  function cancelAfter(at: number) {
    for (const hit of hits) if (hit.at > at) hit.stop();
  }

  return {
    tempo: space.tempo,
    beat(at: number, index: number) {
      const beat = ((index % 4) + 4) % 4;
      const strength = beat === 0 ? .97 : beat === 2 ? .85 : .79;
      const source = context.createBufferSource(), level = context.createGain();
      source.buffer = sample;
      level.gain.value = strength * .78;
      source.connect(level).connect(space.input);
      voice(source, level, at, at + sample.duration);
    },
    cancelAfter,
    close() {
      const disconnect = () => {
        for (const hit of hits) hit.stop();
        space.dispose();
        kickStem.disconnect();
      };
      if (context.state !== "running") { disconnect(); return; }
      const now = context.currentTime;
      cancelAfter(now);
      kickStem.gain.setTargetAtTime(0, now, .105);
      window.setTimeout(disconnect, 650);
    },
  };
}

export function useDjLeadIn(plan: LeadInPlan | null, kickOutput: GainNode | null, context: AudioContext | null,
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
    if (!active || !kickOutput || kickOutput.context !== context) return;
    const player = createLeadIn(kickOutput);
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
      scheduled = plan;
      next = Math.max(next, Math.ceil((now - .008 - plan.origin) / beat));
      // Preload and decoding of a track can briefly block the main thread, especially in the LAN bundle.
      const deadline = Math.min(plan.endsAt - .012, now + Math.max(1.7, Math.min(3.2, beat * 4)));
      for (let at = plan.origin + next * beat; at < deadline; at = plan.origin + ++next * beat) {
        if (at + .001 < plan.beginsAt) continue;
        last = Math.max(at, now);
        player.beat(last, next);
      }
    }
    schedule();
    const timer = window.setInterval(schedule, 20);
    return () => { window.clearInterval(timer); player.close(); };
  }, [active, context, kickOutput]);
}
