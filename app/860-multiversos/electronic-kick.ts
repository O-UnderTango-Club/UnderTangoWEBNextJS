import { useLayoutEffect, useRef } from "react";

export const DEFAULT_KICK_VOLUME = 60;
const STANDALONE_TRIM = .28;

/** The marked position is unity for the existing electronic entrance. */
export function kickLevels(volume: number) {
  const value = Number.isFinite(volume) ? Math.max(0, Math.min(100, volume)) : DEFAULT_KICK_VOLUME;
  const belowUnity = Math.min(1, value / DEFAULT_KICK_VOLUME);
  const aboveUnity = Math.max(0, value - DEFAULT_KICK_VOLUME) / (100 - DEFAULT_KICK_VOLUME);
  return { pulse: STANDALONE_TRIM * belowUnity + .40 * aboveUnity, entrance: belowUnity + .25 * aboveUnity };
}

const kicks = new WeakMap<BaseAudioContext, AudioBuffer>();
export function kickTake(context: BaseAudioContext) {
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


const rooms = new WeakMap<BaseAudioContext, AudioBuffer>();

function clubSpace(context: BaseAudioContext) {
  const previous = rooms.get(context);
  if (previous) return previous;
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
  rooms.set(context, room);
  return room;
}

export function createKickSpace(output: GainNode) {
  const context = output.context;
  const input = context.createGain();
  input.connect(output);
  const wash = context.createBiquadFilter();
  wash.type = "highpass";
  wash.frequency.value = 117;
  wash.Q.value = .62;
  const dark = context.createBiquadFilter();
  dark.type = "lowpass";
  dark.frequency.value = 1350;
  const send = context.createGain(), returnWet = context.createGain();
  input.connect(send).connect(wash).connect(dark);
  returnWet.connect(output);

  const delay = context.createDelay(4);
  const repeats = context.createGain(), echo = context.createGain();
  repeats.gain.value = .38;
  echo.gain.value = .56;
  dark.connect(delay).connect(echo).connect(returnWet);
  delay.connect(repeats).connect(delay);

  const reverb = context.createConvolver(), tail = context.createGain();
  reverb.buffer = clubSpace(context);
  tail.gain.value = .92;
  dark.connect(reverb).connect(tail).connect(returnWet);
  echo.connect(reverb);
  const nodes = [input, send, wash, dark, delay, repeats, echo, reverb, tail, returnWet];
  return {
    input,
    setDry(dry: boolean) {
      const time = context.currentTime;
      for (const node of [send, returnWet]) {
        const gain = node.gain;
        gain.cancelScheduledValues(time);
        gain.setValueAtTime(gain.value, time);
        gain.linearRampToValueAtTime(dry ? 0 : 1, time + .009);
      }
    },
    tempo(seconds: number) {
      delay.delayTime.setValueAtTime(Math.min(3.95, seconds * .75), context.currentTime);
    },
    dispose() { for (const node of nodes) node.disconnect(); },
  };
}

type Cue = { context: AudioContext; beginsAt: number };
type Phase = { context: BaseAudioContext; run: number; origin: number; seconds: number;
  time: number; releasedAt: number; paused: boolean };
type Track = { gate: GainNode; phase: Phase; space: ReturnType<typeof createKickSpace> };

function pulseBuffer(context: BaseAudioContext, seconds: number) {
  const hit = kickTake(context);
  const beat = context.createBuffer(1, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  const data = beat.getChannelData(0);
  const wave = hit.getChannelData(0);
  // Fold the decay into the next beat at faster tempos, as two real hits would overlap.
  for (let i = 0; i < wave.length; i++) data[i % data.length] += wave[i];
  return beat;
}

function nextBeat(origin: number, seconds: number, after: number) {
  return origin + Math.max(0, Math.ceil((after - origin) / seconds - 1e-7)) * seconds;
}

export function useKickTrack(output: GainNode | null, cue: Cue | null, bpm: number, guideEnd: number | undefined,
    run: number, paused: boolean, dry: boolean) {
  const latest = useRef({ cue, guideEnd, paused });
  latest.current = { cue, guideEnd, paused };
  const clock = useRef<Phase | null>(null);
  const track = useRef<Track | null>(null);
  const guide = useRef<{ context: BaseAudioContext; end: number } | null>(null);

  useLayoutEffect(() => {
    const current = latest.current.cue;
    if (!output || !current || output.context !== current.context) return;
    const context = current.context;
    const now = context.currentTime, seconds = 60 / bpm;
    const previous = clock.current;
    let origin = Math.max(current.beginsAt, now + .012);
    if (previous?.run === run) {
      const elapsed = previous.context === context ? now : previous.time +
        (previous.paused ? 0 : (performance.now() - previous.releasedAt) / 1000);
      const beat = (elapsed - previous.origin) / previous.seconds;
      origin = now - beat * seconds;
    }

    const phase: Phase = { context, run, origin, seconds, time: now, releasedAt: 0, paused: false };
    clock.current = phase;
    const source = context.createBufferSource(), gate = context.createGain(), release = context.createGain();
    source.buffer = pulseBuffer(context, seconds);
    source.loop = true;
    source.loopEnd = seconds;
    gate.gain.value = latest.current.guideEnd === undefined ? 1 : 0;
    gate.connect(release).connect(output);
    const space = createKickSpace(gate);
    space.tempo(seconds);
    source.connect(space.input);
    track.current = { gate, phase, space };
    // A looping source keeps the transport grid on the audio thread during renders and media loads.
    source.start(nextBeat(origin, seconds, Math.max(current.beginsAt, context.currentTime + .012)));

    return () => {
      track.current = null;
      phase.time = context.currentTime;
      phase.releasedAt = performance.now();
      phase.paused = context.state === "suspended" || latest.current.paused;
      const disconnect = () => { source.disconnect(); space.dispose(); gate.disconnect(); release.disconnect(); };
      if (context.state === "running") {
        const currentTime = context.currentTime, end = currentTime + .012;
        release.gain.setValueAtTime(1, currentTime);
        release.gain.linearRampToValueAtTime(0, end);
        source.onended = disconnect;
        source.stop(end);
      } else {
        source.stop();
        disconnect();
      }
    };
  }, [bpm, output, run]);

  useLayoutEffect(() => {
    const active = track.current;
    if (!active) {
      guide.current = null;
      return;
    }
    const { gate, phase: { context, origin, seconds } } = active;
    const now = context.currentTime, old = guide.current;
    if (guideEnd !== undefined) {
      guide.current = { context, end: guideEnd };
      if (typeof gate.gain.cancelAndHoldAtTime === "function") gate.gain.cancelAndHoldAtTime(now);
      else gate.gain.cancelScheduledValues(now);
      gate.gain.linearRampToValueAtTime(0, now + .009);
    } else if (old?.context === context) {
      guide.current = null;
      // Give the incoming deck its attack before the general pulse returns on its own grid.
      const handoff = Math.abs(now - old.end) < .16 ? Math.max(now, old.end) + .075 : now;
      gate.gain.cancelScheduledValues(now);
      gate.gain.setValueAtTime(0, now);
      gate.gain.setValueAtTime(1, nextBeat(origin, seconds, handoff + .012));
    }
  }, [guideEnd, output, bpm, run]);

  useLayoutEffect(() => {
    track.current?.space.setDry(dry);
  }, [dry, output, bpm, run]);
}
