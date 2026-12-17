// Monophonic pitch recognition. No microphone samples leave the device.
export type Pitch = { midi: number; cents: number; confidence: number; hz: number };

// YIN difference function with cumulative normalization and parabolic refinement.
// Downsampling reduces work on mobile; averaging acts as a simple low-pass filter.
export function detectPitch(samples: Float32Array, sampleRate: number): Pitch | null {
  if (samples.length < 1024 || sampleRate < 8000) return null;
  const stride = Math.max(1, Math.floor(sampleRate / 14000));
  const rate = sampleRate / stride;
  const length = Math.floor(samples.length / stride);
  const signal = new Float32Array(length);
  let mean = 0;
  for (let i = 0; i < length; i++) {
    let value = 0;
    for (let j = 0; j < stride; j++) value += samples[i * stride + j];
    signal[i] = value / stride;
    mean += signal[i];
  }
  mean /= length;
  let sum = 0;
  for (let i = 0; i < length; i++) {
    signal[i] -= mean;
    sum += signal[i] * signal[i];
  }
  if (Math.sqrt(sum / length) < 0.0002) return null;
  const maxLag = Math.min(Math.floor(rate / 60), Math.floor(length / 2) - 1);
  const minLag = Math.max(2, Math.floor(rate / 1300));
  const window = length - maxLag - 1;
  if (maxLag <= minLag || window < 100) return null;
  const normalized = new Float32Array(maxLag + 1);
  normalized[0] = 1;
  let cumulative = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let diff = 0;
    for (let i = 0; i < window; i++) {
      const delta = signal[i] - signal[i + lag];
      diff += delta * delta;
    }
    cumulative += diff;
    normalized[lag] = cumulative > 0 ? diff * lag / cumulative : 1;
  }
  let chosen = -1;
  for (let lag = minLag; lag < maxLag; lag++) {
    if (normalized[lag] < 0.24) {
      while (lag + 1 <= maxLag && normalized[lag + 1] < normalized[lag]) lag++;
      chosen = lag;
      break;
    }
  }
  if (chosen < 0 || chosen >= maxLag) return null;
  const left = normalized[chosen - 1], mid = normalized[chosen], right = normalized[chosen + 1];
  const denominator = 2 * (2 * mid - left - right);
  const adjustment = denominator === 0 ? 0 : (right - left) / denominator;
  const hz = rate / (chosen + Math.max(-0.5, Math.min(0.5, adjustment)));
  const value = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(value), cents = 100 * (value - midi);
  // An uncertain/twanging sound is not treated as a student's mistake.
  if (hz < 60 || hz > 1300 || Math.abs(cents) > 42) return null;
  return { midi, cents, confidence: 1 - mid, hz };
}

export const FIVE_NOTES = [
  { name: "Do", midi: 60 }, { name: "Re", midi: 62 }, { name: "Mi", midi: 64 },
  { name: "Fa", midi: 65 }, { name: "Sol", midi: 67 },
] as const;
export const ROUNDS = [
  { name: "Un saludo", sequence: [0, 1, 2], bpm: 55 },
  { name: "Ida y vuelta", sequence: [0, 1, 2, 1, 0], bpm: 64 },
  { name: "Subimos un escalón", sequence: [0, 1, 2, 3, 2, 1, 0], bpm: 72 },
  { name: "Los cinco dedos", sequence: [0, 1, 2, 3, 4, 3, 2, 1, 0], bpm: 80 },
] as const;

// Tempo is as slow at the end as at the beginning. The schedule is in audio
// clock seconds, not wall-clock timers, and is only for accompaniment.
export function accompaniment(sequence: readonly number[], seconds = 40) {
  const result: { note: number; at: number; length: number; bpm: number }[] = [];
  let at = 0, i = 0;
  // Avoid repeating the same tonic at the seam of an up-and-down phrase.
  const pattern = sequence.length > 1 && sequence[0] === sequence[sequence.length - 1] ? sequence.slice(0, -1) : sequence;
  while (at < seconds && pattern.length) {
    // Reach the starting tempo again in the final two seconds.
    const fraction = Math.min(1, at / Math.max(1, seconds - 2));
    const bpm = Math.round(56 + 32 * Math.sin(Math.PI * fraction));
    const step = 60 / bpm;
    if (at + step > seconds + 0.002) break;
    result.push({ note: pattern[i++ % pattern.length], at, length: step * 0.73, bpm });
    at += step;
  }
  return result;
}
