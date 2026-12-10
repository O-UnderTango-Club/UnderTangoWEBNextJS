import { displaySceneNumber, SEVEN_STUDY_CUE, TONAL_FIRST_CUE } from "./show-score";

type ConnectionLook = {
  palette: "gold" | "amber" | "spectrum" | "crystal";
  links: number;
  power: number;
};

const spectrum: ConnectionLook = { palette: "spectrum", links: 11, power: 1.25 };
const looks: Partial<Record<number, ConnectionLook>> = {
  18: { palette: "gold", links: 6, power: 0 },
  19: { palette: "amber", links: 8, power: .8 },
  20: spectrum,
  21: spectrum,
  23: { palette: "crystal", links: 12, power: 1.4 },
  24: { palette: "crystal", links: 14, power: 1.7 },
  25: { palette: "crystal", links: 17, power: 2.0 },
  26: { palette: "crystal", links: 20, power: 2.4 },
};

export function showsRubikField(cue: number | null): cue is number {
  return cue !== null && cue >= TONAL_FIRST_CUE && cue <= SEVEN_STUDY_CUE;
}

export function cubeConnections(cue: number | null) {
  return cue === null ? undefined : looks[displaySceneNumber(cue)];
}

const columns = 3;
const rows = 3;
// Connect the outer parts of the mosaic first, then weave in the middle.
const paths = [
  [0, 1], [2, 5], [6, 3], [8, 7], [3, 4], [4, 5], [1, 2], [7, 6], [0, 3], [5, 8],
  [1, 4], [4, 7], [0, 4], [2, 4], [4, 6], [4, 8], [0, 2], [6, 8], [1, 7], [3, 5],
] as const;

type Anchor = { x: number; y: number; cube: number; distance: number };
type Places = (Anchor | undefined)[];
export type CubeAnchors = Map<number, Places>;

export function rememberCubeAnchor(anchors: CubeAnchors, frequency: number, cube: number, x: number, y: number, width: number, height: number) {
  const cellX = x / width * columns, cellY = y / height * rows;
  const column = Math.min(columns - 1, Math.floor(cellX)), row = Math.min(rows - 1, Math.floor(cellY));
  const region = row * columns + column;
  const distance = (cellX - column - .5) ** 2 + (cellY - row - .5) ** 2;
  let places = anchors.get(frequency);
  if (!places) anchors.set(frequency, places = []);
  if (distance < (places[region]?.distance ?? Infinity)) places[region] = { x, y, cube, distance };
}

function nearRegion(places: Places, region: number, width: number, height: number, excludedCube?: number) {
  const x = ((region % columns) + .5) / columns, y = (Math.floor(region / columns) + .5) / rows;
  let nearest: Anchor | undefined, best = Infinity;
  for (const place of places) {
    if (!place || place.cube === excludedCube) continue;
    const distance = (place.x / width - x) ** 2 + (place.y / height - y) ** 2;
    if (distance < best) {
      nearest = place;
      best = distance;
    }
  }
  return nearest;
}

export function cubeNoteHue(frequency: number) {
  return ((Math.round(12 * Math.log2(frequency / 440)) + 96) * 39) % 360;
}

export function drawCubeConnections(ctx: CanvasRenderingContext2D, look: ConnectionLook, anchors: CubeAnchors,
    time: number, energy: number, reduced: boolean) {
  const notes = [...anchors.keys()].sort((a, b) => a - b);
  const intervals = notes.length - 1;
  if (intervals < 1) return;

  const { width, height } = ctx.canvas;
  const used = new Set<string>();
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  for (let i = 0; i < look.links; i++) {
    const index = intervals <= look.links ? i % intervals : Math.floor(i * intervals / look.links);
    const lower = notes[index], upper = notes[index + 1];
    const [from, to] = paths[i];
    const a = nearRegion(anchors.get(lower)!, from, width, height);
    const b = a && nearRegion(anchors.get(upper)!, to, width, height, a.cube);
    if (!a || !b) continue;

    const identity = `${lower}:${a.cube}:${upper}:${b.cube}`;
    if (used.has(identity)) continue;
    used.add(identity);

    const dx = b.x - a.x, dy = b.y - a.y;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    if (look.palette === "gold") {
      ctx.quadraticCurveTo(a.x + dx * .5 - dy * .055, a.y + dy * .5 + dx * .055, b.x, b.y);
      ctx.strokeStyle = "rgba(242,161,63,.24)";
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,231,153,.9)";
      ctx.lineWidth = 1.45;
      ctx.stroke();
      continue;
    }

    const pitchHue = cubeNoteHue(lower);
    const hue = look.palette === "spectrum" ? pitchHue + i * 12 :
      look.palette === "crystal" ? 177 + pitchHue * .33 : 32 + pitchHue * .06;
    const length = Math.hypot(dx, dy);
    const bend = Math.min(11 * look.power, length * .13) * (.35 + .9 * energy);
    const phase = reduced ? 0 : time * 6.5;
    const seed = i * 2.7 + lower * .031;
    for (let point = 1; point < 7; point++) {
      const fraction = point / 7;
      const ripple = Math.sin(seed + point * 3.6 + phase) + .35 * Math.sin(seed + point * 1.9 - phase * .72);
      const offset = bend * Math.sin(Math.PI * fraction) * ripple / Math.max(1, length);
      ctx.lineTo(a.x + dx * fraction - dy * offset, a.y + dy * fraction + dx * offset);
    }
    ctx.lineTo(b.x, b.y);
    const core = (.9 + look.power * .9) * (1 + .44 * energy);
    ctx.strokeStyle = `hsl(${hue} 100% 56% / ${.13 + .056 * look.power + .08 * energy})`;
    ctx.lineWidth = core * 4.1;
    ctx.stroke();
    ctx.strokeStyle = `hsl(${hue} 100% ${63 + 9 * energy}% / .83)`;
    ctx.lineWidth = core * 1.7;
    ctx.stroke();
    ctx.strokeStyle = `hsl(${hue} 100% 91% / .93)`;
    ctx.lineWidth = core * .64;
    ctx.stroke();
  }
  ctx.restore();
}
