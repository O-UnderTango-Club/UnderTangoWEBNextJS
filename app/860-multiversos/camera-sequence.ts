import { drawVideoFrame, projectionLight, type CameraEnvironment, type ReadCameraEnvironment } from "./camera-interaction";
import { animateCamera, createCameraSampler, unit } from "./camera-visuals";

type Warp = "scan" | "split" | "pleats" | "tiles" | "ribbons" | "spiral" | "braid" | "panels";
type Profile = { name: string; warp: Warp; depth: number; ascii: number; hues: readonly number[] };

const sceneProfiles: Record<number, Profile> = {
  60: { name: "barrido", warp: "scan", depth: .17, ascii: .40, hues: [181, 206, 272, 41] },
  61: { name: "prisma", warp: "split", depth: .27, ascii: .50, hues: [172, 223, 310, 32] },
  62: { name: "pliegues", warp: "pleats", depth: .40, ascii: .60, hues: [194, 246, 285, 161] },
  63: { name: "teselas", warp: "tiles", depth: .52, ascii: .71, hues: [201, 289, 350, 35] },
  64: { name: "cintas", warp: "ribbons", depth: .67, ascii: .82, hues: [168, 203, 47, 325] },
  65: { name: "vórtice", warp: "spiral", depth: .82, ascii: .91, hues: [255, 306, 16, 177] },
  66: { name: "trenza", warp: "braid", depth: 1, ascii: 1, hues: [298, 189, 98, 38] },
  68: { name: "paneles", warp: "panels", depth: .80, ascii: .86, hues: [316, 236, 175, 38] },
};
const defaultProfile: Profile = { name: "espectro", warp: "ribbons", depth: .40, ascii: .78, hues: [178, 221, 285, 42] };
export const scoreCameraProfile = (visible: number | null) => sceneProfiles[visible ?? -1] ?? defaultProfile;

const glyphs = " .-:~+*/x#%@";
const panelColumns = 6, panelRows = 4;

function deform(warp: Warp, u: number, v: number, time: number, key: number) {
  const x = u - .5, y = v - .5;
  switch (warp) {
    case "scan": return [.40 * Math.sin(v * 17 - time * 1.7), .17 * Math.sin(u * 11 + time)];
    case "split": return [(.24 + .32 * Math.sin(v * 13 - time)) * (Math.floor(v * 13) % 2 ? 1 : -1), x * .38];
    case "pleats": return [.56 * Math.sin(u * 24 + v * 6 + time), .31 * Math.cos(u * 18 - time)];
    case "tiles": {
      const column = Math.floor(u * 11), row = Math.floor(v * 8);
      return [.58 * Math.sin(row * 2 + column + time), .34 * Math.cos(column * 1.7 - row - time)];
    }
    case "ribbons": return [.83 * Math.sin(v * 16 - time * 1.3), .44 * Math.sin(u * 12 + v * 4 + time)];
    case "spiral": {
      const radius = Math.hypot(x, y);
      const twist = .80 * Math.sin(radius * 12 - time + key * 4);
      return [-y * twist * 2, x * twist * 2];
    }
    case "braid": return [Math.sin(v * 34 - time * 1.8 + u * 4), .74 * Math.sin(u * 17 + v * 10 + time)];
    case "panels": {
      const column = Math.floor(u * panelColumns), row = Math.floor(v * panelRows);
      return [.53 * Math.sin(row * 1.9 + column * .7 + time), .37 * Math.cos(column * 1.7 + row - time)];
    }
  }
}

function drawPanels(g: CanvasRenderingContext2D, w: number, h: number, env: CameraEnvironment, profile: Profile) {
  const dx = w / panelColumns, dy = h / panelRows;
  g.lineWidth = Math.max(1, Math.min(dx, dy) * .013);
  for (let row = 0; row < panelRows; row++) {
    for (let col = 0; col < panelColumns; col++) {
      const index = row * panelColumns + col;
      const band = env.audio.spectrum[(index * 5 + row) % env.audio.spectrum.length];
      const level = unit(env.audio.rms * 1.4 + band * .74) * env.strength;
      const hue = profile.hues[(row + col) % profile.hues.length];
      const inset = Math.min(dx, dy) * (.103 - .061 * level);
      g.strokeStyle = "hsla(" + hue + ",91%,72%," + (.24 + .56 * level) + ")";
      g.strokeRect(col * dx + inset, row * dy + inset, dx - inset * 2, dy - inset * 2);
    }
  }
}

export function drawScoreCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, read: ReadCameraEnvironment, profile: Profile) {
  const g = canvas.getContext("2d");
  const sample = createCameraSampler(video);
  const optical = document.createElement("canvas");
  const opticalInk = optical.getContext("2d");
  if (!g || !sample || !opticalInk) return;
  optical.width = 384;
  optical.height = 216;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let music = 0;

  return animateCamera(video, canvas, read, (w, h, time, dt, env) => {
    const cols = Math.max(24, Math.min(70, Math.round(w / 16)));
    const rows = Math.max(12, Math.min(36, Math.round(h / (w / cols) * .78)));
    const { light, motion } = sample(w, h, cols, rows, dt);
    const { low, mid, high, rms, spectrum } = env.audio;
    music += (unit(rms * 3.1 + low * .47) - music) * (1 - Math.exp(-dt * 7.5));
    const strength = env.strength;
    const strike = env.key.strength * strength;
    const register = unit((env.key.note - 36) / 66);
    const tone = (env.key.note % 12) * 8;
    const warp = profile.depth * (reduced ? .32 : 1) * (.67 + .42 * music * strength + .38 * strike);
    const t = reduced ? .6 : time * (.7 + profile.depth * .52);
    const dx = w / cols, dy = h / rows;
    g.clearRect(0, 0, w, h);
    g.fillStyle = "rgba(5,13,27," + (.22 + profile.ascii * .32) + ")";
    g.fillRect(0, 0, w, h);

    // Recognizable video gives way to the deformed glyph field by scene 66.
    if (profile.ascii < .99) {
      opticalInk.setTransform(-1, 0, 0, 1, optical.width, 0);
      drawVideoFrame(opticalInk, video, w, h, optical.width, optical.height);
      g.save();
      g.globalAlpha = (1 - profile.ascii) * .88;
      g.filter = "saturate(1.32) contrast(1.12)";
      const strips = 24;
      for (let strip = 0; strip < strips; strip++) {
        const v = (strip + .5) / strips;
        const [swing] = deform(profile.warp, .5, v, t, strike);
        const shift = (swing * warp * .11 + strike * .09 * Math.sin(v * 22 - t * 3)) * w;
        g.drawImage(optical, 0, strip * optical.height / strips, optical.width, optical.height / strips,
          shift - w * .065, strip * h / strips, w * 1.13, h / strips + 1);
      }
      g.restore();
    }

    g.font = "600 " + Math.max(9, Math.min(dx * 1.35, dy * 1.06)) + "px ui-monospace, Consolas, monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const centerY = .83 - register * .66;
    const tint = (env.image?.tint ?? 0) * strength * .32;
    const colors = profile.hues.map((hue, i) => Array.from({ length: 7 }, (_, n) =>
      "hsla(" + (hue + tint + strike * tone + i * high * strength * 15) +
      ",93%," + (49 + n * 6) + "%," + (.41 + n * .085) + ")"));
    for (let row = 0; row < rows; row++) {
      const v = (row + .5) / rows;
      const noteWave = Math.exp(-Math.abs(v - centerY) * 6) * strike;
      for (let col = 0; col < cols; col++) {
        const u = (col + .5) / cols;
        const [sx, sy] = deform(profile.warp, u, v, t, strike);
        const panelCol = Math.floor(u * panelColumns), panelRow = Math.floor(v * panelRows);
        const bandIndex = profile.warp === "panels" ? (panelCol * 5 + panelRow * 7) % spectrum.length
          : (Math.floor(u * spectrum.length) + Math.floor(v * 4)) % spectrum.length;
        const band = spectrum[bandIndex] * strength;
        const sampleX = Math.floor(unit(u + sx * warp * .18 + noteWave * .08 * Math.sin(v * 13 - t)) * (cols - 1));
        const sampleY = Math.floor(unit(v + sy * warp * .17 + noteWave * .05 * Math.sin(u * 20 + t)) * (rows - 1));
        const index = sampleY * cols + sampleX;
        const edge = Math.abs(light[index] - light[sampleY * cols + Math.min(cols - 1, sampleX + 1)]);
        const luma = unit(light[index] * (.87 + low * strength * .22) + edge * .52 + motion[index] * .38);
        const overlay = projectionLight(env.image, u, v) * strength;
        const density = unit(luma * .91 + .12 * band + .23 * noteWave + overlay * .18);
        const glyph = glyphs[Math.round(density * (glyphs.length - 1))];
        if (glyph === " ") continue;
        const color = (Math.floor(u * 4 + v * 3 + luma * 2) + (profile.warp === "panels" ? panelCol : 0)) % colors.length;
        g.fillStyle = colors[color][Math.floor(unit(density * .76 + band * .38 + noteWave * .66 + mid * strength * .12) * 6.99)];
        g.fillText(glyph, u * w + dx * sx * warp * (1.3 + band), v * h + dy * (sy * warp * 1.5 + noteWave * Math.sin(u * 18 - t * 2) * 2.3));
      }
    }
    if (profile.warp === "panels") drawPanels(g, w, h, env, profile);
  });
}
