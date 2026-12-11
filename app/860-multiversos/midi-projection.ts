type ProjectionCue = { context: AudioContext; beginsAt: number };

export type ProjectionMidiStrike = { note: number; velocity: number; at: number };
export type ProjectionMidiTake = { scene: number; cue: ProjectionCue; notes: ProjectionMidiStrike[] };
export type ProjectionMidiSource = { current: ProjectionMidiTake | null };

export function collectProjectionNote(take: ProjectionMidiTake | null, note: number, velocity: number) {
  if (!take) return;
  if (take.notes.length >= 32) take.notes.shift();
  take.notes.push({ note, velocity, at: performance.now() / 1000 });
}

export function keyboardGesture(source: ProjectionMidiSource | null, now: number, decay = 4) {
  const hit = source?.current?.notes.at(-1);
  const age = hit ? Math.max(0, now / 1000 - hit.at) : Infinity;
  return { note: hit?.note ?? 60, strength: hit ? hit.velocity * Math.exp(-age * decay) : 0 };
}

export function recentMidiStrikes(source: ProjectionMidiSource | undefined, scene: ProjectionMidiTake["scene"],
  clock: AudioContext, beginsAt: number, now: number, windowSeconds: number) {
  const take = source?.current;
  if (take?.scene !== scene || take.cue.context !== clock || take.cue.beginsAt !== beginsAt) return [];
  return take.notes.filter(hit => now - hit.at <= windowSeconds);
}
