import { drawVideoFrame, projectionLight, type CameraEnvironment, type ReadCameraEnvironment } from "./camera-interaction";
import { animateCamera, createCameraSampler, unit } from "./camera-visuals";

export const CAMERA_FIRST_SCENE = 60;

type Warp = "scan" | "split" | "pleats" | "tiles" | "ribbons" | "spiral" | "braid" | "panels";
type Profile = { name: string; warp: Warp; depth: number; ascii: number; cell: number; glyphs: string; hues: readonly number[] };

const sceneProfiles: Record<number, Profile> = {
  60: { name: "barrido", warp: "scan", depth: .27, ascii: 0, cell: 20, glyphs: " .-:+?8@", hues: [174, 206, 278, 42] },
  61: { name: "prisma", warp: "split", depth: .38, ascii: .24, cell: 23, glyphs: " .:x+?8X", hues: [156, 224, 312, 32] },
  62: { name: "pliegues", warp: "pleats", depth: .50, ascii: .45, cell: 21, glyphs: " ._:/?8#", hues: [196, 254, 324, 143] },
  63: { name: "teselas", warp: "tiles", depth: .63, ascii: .66, cell: 25, glyphs: " .:/x?8#", hues: [203, 280, 348, 37] },
  64: { name: "cintas", warp: "ribbons", depth: .75, ascii: .84, cell: 22, glyphs: " .:~+?8@", hues: [162, 204, 49, 325] },
  65: { name: "vórtice", warp: "spiral", depth: .90, ascii: 1, cell: 26, glyphs: " .:^/@8%", hues: [244, 296, 16, 177] },
  66: { name: "trenza", warp: "braid", depth: 1, ascii: 1, cell: 23, glyphs: " .:+%8@#", hues: [293, 187, 96, 37] },
  67: { name: "retícula", warp: "tiles", depth: .84, ascii: 1, cell: 19, glyphs: " .:x+?8#", hues: [126, 179, 258, 8] },
  68: { name: "paneles", warp: "panels", depth: .91, ascii: 1, cell: 26, glyphs: " .:#%8$@", hues: [316, 236, 175, 39] },
};
const defaultProfile: Profile = { name: "espectro", warp: "ribbons", depth: .44, ascii: .80, cell: 20, glyphs: " .:~+?8%", hues: [178, 221, 285, 42] };
const variations = [66, 65, 62, 61, 64, 63, 68, 60, 67].map(scene => sceneProfiles[scene]);

export function scoreCameraProfile(visible: number | null): Profile {
  if (visible === null) return defaultProfile;
  const programmed = sceneProfiles[visible];
  if (programmed) return programmed;
  const step = visible < CAMERA_FIRST_SCENE ? visible : visible - 69;
  const motif = variations[step % variations.length];
  const hueShift = step * 29 + Math.floor(step / variations.length) * 17;
  return {
    ...motif, depth: (visible < CAMERA_FIRST_SCENE ? .38 : .64) + (step % 4) * .07,
    ascii: visible < CAMERA_FIRST_SCENE ? .78 : 1,
    hues: motif.hues.map(hue => (hue + hueShift) % 360),
  };
}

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

export function drawScoreCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, read: ReadCameraEnvironment, profile: Profile, windowed: boolean) {
  const g = canvas.getContext("2d");
  const sample = createCameraSampler(video);
  const optical = document.createElement("canvas");
  const opticalInk = optical.getContext("2d");
  if (!g || !sample || !opticalInk) return;
  optical.width = 384;
  optical.height = 216;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let music = 0, exposure = 1;

  return animateCamera(video, canvas, read, (w, h, time, dt, env) => {
    const cols = Math.max(24, Math.min(70, Math.round(w / profile.cell)));
    const rows = Math.max(12, Math.min(36, Math.round(h / (w / cols) * .78)));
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
    g.fillStyle = "rgba(5,13,27," + (.20 + profile.ascii * .46) + ")";
    g.fillRect(0, 0, w, h);

    // Recognizable video gives way to the deformed glyph field by scene 65.
    if (profile.ascii < .99) {
      opticalInk.setTransform(-1, 0, 0, 1, optical.width, 0);
      drawVideoFrame(opticalInk, video, w, h, optical.width, optical.height);
      g.save();
      g.globalAlpha = .92 * (1 - profile.ascii);
      g.filter = "saturate(1.35) contrast(1.12) hue-rotate(" + (profile.hues[0] * .12 + tone * strike) + "deg)";
      const strips = 24;
      for (let strip = 0; strip < strips; strip++) {
        const v = (strip + .5) / strips;
        const [swing] = deform(profile.warp, .5, v, t, strike);
        const shift = (swing * warp * .17 + strike * .09 * Math.sin(v * 22 - t * 3)) * w;
        g.drawImage(optical, 0, strip * optical.height / strips, optical.width, optical.height / strips,
          shift - w * .065, strip * h / strips, w * 1.13, h / strips + 1);
      }
      g.restore();
    }

    if (profile.ascii === 0) return;
    const { light, motion } = sample(w, h, cols, rows, dt);
    let luminance = 0, samples = 0;
    for (let i = 0; i < light.length; i += 4) {
      luminance += light[i] * light[i];
      samples++;
    }
    const exposureGoal = Math.min(2.35, Math.max(.88, .54 / Math.max(.18, Math.sqrt(luminance / samples))));
    exposure += (exposureGoal - exposure) * (1 - Math.exp(-dt * 5));
    g.save();
    g.globalAlpha = Math.min(1, profile.ascii * 1.45);
    g.font = "700 " + Math.max(11, Math.min(dx * 1.31, dy * 1.20)) + "px ui-monospace, Consolas, monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const centerY = .83 - register * .66;
    const tint = (env.image?.tint ?? 0) * strength * .32;
    const inks = (hues: readonly number[]) => hues.map((hue, i) => Array.from({ length: 7 }, (_, n) =>
      "hsla(" + (hue + tint + strike * tone + i * high * strength * 15) +
      ",93%," + (53 + n * 5.5) + "%," + (.54 + n * .07) + ")"));
    const colors = inks(profile.hues);
    const windowColors = windowed ? inks([6, 119]) : colors;
    const inset = Math.min(w, h) * (.45 + music * .035);
    const { glyphs } = profile;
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
        const luma = unit(light[index] * exposure * (.78 + low * strength * .22) + edge * .68 + motion[index] * .38);
        const overlay = projectionLight(env.image, u, v) * strength;
        const density = unit(luma * .91 + .12 * band + .23 * noteWave + overlay * .18);
        const glyph = glyphs[Math.round(density * (glyphs.length - 1))];
        const grain = ((col * 37 + row * 67 + col * row * 3) % 101) / 101;
        const coverage = profile.ascii + density * (1 - profile.ascii) * .5 + .18 * noteWave;
        if (glyph === " " || grain > coverage) continue;
        const color = (Math.floor(u * 4 + v * 3 + luma * 2) + (profile.warp === "panels" ? panelCol : 0)) % colors.length;
        const x = u * w, y = v * h;
        const inside = windowed && Math.abs(x - w / 2) < inset / 2 && Math.abs(y - h / 2) < inset / 2;
        const palette = inside ? windowColors[luma > .52 ? 1 : 0] : colors[color];
        const intensity = unit(density * .76 + band * .38 + noteWave * .66 + mid * strength * .12);
        g.fillStyle = palette[Math.floor(intensity * 6.99)];
        const horizontal = sx * warp * (1.45 + profile.depth * 2.55 + band);
        const vertical = sy * warp * (1.55 + profile.depth * 1.5) + noteWave * Math.sin(u * 18 - t * 2) * 2.3;
        g.fillText(glyph, x + dx * horizontal, y + dy * vertical);
      }
    }
    g.restore();
    if (profile.warp === "panels") drawPanels(g, w, h, env, profile);
    if (windowed) {
      g.strokeStyle = "rgba(158,225,164,.72)";
      g.lineWidth = Math.max(1, dx * .08);
      g.strokeRect((w - inset) / 2, (h - inset) / 2, inset, inset);
    }
  });
}
