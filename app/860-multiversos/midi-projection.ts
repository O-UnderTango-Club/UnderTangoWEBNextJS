type ProjectionCue = { context: AudioContext; beginsAt: number };

export type ProjectionMidiStrike = { note: number; velocity: number; at: number };
export type ProjectionMidiTake = { scene: 45 | 53; cue: ProjectionCue; notes: ProjectionMidiStrike[] };
export type ProjectionMidiSource = { current: ProjectionMidiTake | null };

export function collectProjectionNote(take: ProjectionMidiTake | null, note: number, velocity: number) {
  if (!take) return;
  if (take.notes.length >= 32) take.notes.shift();
  take.notes.push({ note, velocity, at: performance.now() / 1000 });
}

export function recentMidiStrikes(source: ProjectionMidiSource | undefined, scene: ProjectionMidiTake["scene"],
  clock: AudioContext, beginsAt: number, now: number, windowSeconds: number) {
  const take = source?.current;
  if (take?.scene !== scene || take.cue.context !== clock || take.cue.beginsAt !== beginsAt) return [];
  return take.notes.filter(hit => now - hit.at <= windowSeconds);
}
