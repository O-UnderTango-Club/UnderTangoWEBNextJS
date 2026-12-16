// Stable score ID. The operator sees scene 84, Arrastre.
export const VITRAL_CUE = 85;
export const VITRAL_TITLE = "Vitral XV · Entre surcos";
export const VITRAL_ID = "vitral-xv";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);

// Time belongs to the live score. Keep the colour readable between attacks.
export function vitralLight(elapsed: number, seconds: number, energy: number,
    dt: number, signal: {low: number; rms: number; attack: number}, reduced: boolean) {
  const target = clamp(.76 * signal.low + 1.5 * signal.rms + .35 * signal.attack);
  const tau = target > energy ? .08 : .32;
  const next = reduced ? .55 : energy + (target - energy) * (1 - Math.exp(-dt / tau));
  const edge = Math.min(.65, seconds * .2);
  const envelope = edge > 0 ? smooth(clamp(Math.min(elapsed, seconds - elapsed) / edge)) : 1;
  return {energy: next, light: envelope * (.74 + .26 * next)};
}
