import { detectPitch } from "./pianoPitch";

export type Reading = { level: number; midi: number | null; attack: number | null };

// Keep the last stable note latched until a new note or silence. This is
// deliberately independent of the model tempo and the animation frame rate.
export function createNoteReader() {
  let candidate = -1, count = 0, held = -1, quiet = 0;
  function reset() {
    candidate = -1; count = 0; held = -1; quiet = 0;
  }
  function read(buffer: Float32Array, sampleRate: number): Reading {
    let sum = 0, mean = 0;
    for (let i = 0; i < buffer.length; i++) {
      mean += buffer[i]; sum += buffer[i] * buffer[i];
    }
    const rms = Math.sqrt(Math.max(0, sum / buffer.length - (mean / buffer.length) ** 2));
    const level = Math.min(100, Math.max(0, Math.round((20 * Math.log10(rms || 1e-9) + 84) * 1.45)));
    const pitch = rms >= 0.00022 ? detectPitch(buffer, sampleRate) : null;
    if (!pitch) {
      candidate = -1; count = 0;
      if (++quiet >= 3) held = -1;
      return { level, midi: null, attack: null };
    }
    quiet = 0;
    const key = pitch.midi % 12;
    if (key === candidate) count++;
    else { candidate = key; count = 1; }
    if (count < 2) return { level, midi: null, attack: null };
    const attack = held !== key ? pitch.midi : null;
    held = key;
    return { level, midi: pitch.midi, attack };
  }
  return { read, reset };
}

export function micMessage(reason: unknown) {
  switch ((reason as { name?: string } | null)?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "No tenemos permiso. Permití el micrófono en los ajustes del sitio y en la privacidad del sistema. Después recargá la página.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No encontramos esa entrada de audio. Conectá un micrófono o elegí otro y volvé a probar.";
    case "NotReadableError":
    case "AbortError":
      return "El micrófono no está disponible. Cerrá otras aplicaciones que lo estén usando y volvé a probar.";
    default:
      return "No pudimos iniciar el audio. Probá abrir esta página directamente en Chrome o Safari, o usá las teclas de pantalla.";
  }
}
