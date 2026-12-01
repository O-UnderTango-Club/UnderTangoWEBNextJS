type Note = { pitch: number; frequency: number; velocity: number; time: number };
export type LoopGesture = Omit<Note, "time"> & { start: number; duration: number };

export function loopPhase(time: number, duration: number) {
  const wrapped = time % duration;
  const phase = wrapped < 0 ? wrapped + duration : wrapped;
  return phase < 1e-9 || duration - phase < 1e-9 ? 0 : phase;
}

export type LoopPhase = { phaseTime: number; phaseOffset: number; rate: number; duration: number };
export function loopPosition(voice: LoopPhase, now: number) {
  return loopPhase(voice.phaseOffset + Math.max(0, now - voice.phaseTime) * voice.rate, voice.duration);
}

export function createLoopGestureSource() {
  const active = new WeakMap<BaseAudioContext, Map<string, Note>>();
  type Observer = (id: string, time: number, note?: Note) => void;
  const observers = new WeakMap<BaseAudioContext, Set<Observer>>();
  return {
    press(context: BaseAudioContext, id: string, pitch: number, frequency: number, velocity: number) {
      let held = active.get(context);
      if (!held) active.set(context, held = new Map());
      const note = { pitch, frequency, velocity, time: context.currentTime };
      held.set(id, note);
      for (const notify of observers.get(context) ?? []) notify(id, note.time, note);
    },
    release(context: BaseAudioContext, id: string) {
      if (!active.get(context)?.delete(id)) return;
      for (const notify of observers.get(context) ?? []) notify(id, context.currentTime);
    },
    held(context: BaseAudioContext) {
      return active.get(context)?.values() ?? [];
    },
    capture(context: BaseAudioContext, start: number, end: number, cycle: number, offset: number) {
      const held = new Map(active.get(context));
      const notes: LoopGesture[] = [];
      let listeners = observers.get(context);
      if (!listeners) observers.set(context, listeners = new Set());
      function finishNote(id: string, time: number) {
        const note = held.get(id);
        if (!note) return;
        held.delete(id);
        const from = Math.max(start, note.time), to = Math.min(end, time);
        if (to <= from) return;
        const { pitch, frequency, velocity } = note;
        notes.push({ pitch, frequency, velocity, start: loopPhase(offset + from - start, cycle), duration: to - from });
      }
      const observe: Observer = (id, time, note) => {
        finishNote(id, time);
        if (note) held.set(id, note);
      };
      listeners.add(observe);
      const detach = () => { listeners.delete(observe); };
      return {
        finish(time = end) {
          detach();
          for (const id of held.keys()) finishNote(id, time);
          return notes;
        },
        cancel: detach,
      };
    },
  };
}
export type LoopGestureSource = ReturnType<typeof createLoopGestureSource>;

export function loopWave(buffer: AudioBuffer) {
  const bins = new Float32Array(Math.min(256, buffer.length));
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const audio = buffer.getChannelData(channel);
    for (let i = 0; i < bins.length; i++) {
      const from = Math.floor(i * audio.length / bins.length);
      const to = Math.floor((i + 1) * audio.length / bins.length);
      let power = 0;
      for (let at = from; at < to; at++) power += audio[at] ** 2;
      bins[i] = Math.max(bins[i], Math.sqrt(power / (to - from)));
    }
  }
  return bins;
}

export function gestureAt(gesture: LoopGesture, position: number, cycle: number) {
  return loopPhase(position - gesture.start, cycle) < gesture.duration;
}

export function haloBreath(position: number, cycle: number) {
  return .5 - .5 * Math.cos(2 * Math.PI * position / cycle);
}
