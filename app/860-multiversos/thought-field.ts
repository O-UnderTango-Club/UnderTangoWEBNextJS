import type { ProjectionMidiStrike } from "./midi-projection";

const turn = Math.PI * 2;
const colors = [192, 220, 259, 305, 331, 29];
type Point = { x: number; y: number };

function trace(start: Point, bend: Point, end: Point, amount: number): Point {
  const rest = 1 - amount;
  return {
    x: rest * rest * start.x + 2 * rest * amount * bend.x + amount * amount * end.x,
    y: rest * rest * start.y + 2 * rest * amount * bend.y + amount * amount * end.y,
  };
}

export function drawThoughtField(g: CanvasRenderingContext2D, w: number, h: number,
  time: number, now: number, reduced: boolean, notes: readonly ProjectionMidiStrike[]) {
  const unit = Math.min(w, h);
  const ambient = g.createRadialGradient(w * .52, h * .48, unit * .07, w * .52, h * .48, Math.max(w, h) * .64);
  ambient.addColorStop(0, "#13182f");
  ambient.addColorStop(.48, "#10192c");
  ambient.addColorStop(1, "#050711");
  g.fillStyle = ambient;
  g.fillRect(0, 0, w, h);

  const gestures = notes.slice(-12).map(({ note, velocity, at }) => {
    const age = (now - at) / 1.38;
    const register = Math.max(-1, Math.min(1, (note - 60) / 26));
    const side = register >= 0 ? 1 : -1;
    const pitch = note % 12;
    const tone = colors[(note * 5 + Math.floor(note / 12)) % colors.length];
    const y = h * (.28 + .44 * pitch / 11);
    const start = { x: w * (.49 - side * .064), y };
    const bend = { x: w * (.56 + side * (.14 + Math.abs(register) * .06)),
      y: y + h * (pitch % 2 === 0 ? -.48 : .46) };
    const end = { x: w * (.5 + side * .51), y: h * (.17 + .62 * ((pitch + 5) % 12) / 11) };

    return { start, bend, end, tone, age, side,
      energy: velocity * Math.max(0, 1 - age) ** 1.35,
      exit: 1 - (1 - age) ** 2.1 };
  });

  // The grid bends around each note. The pale geometry stays behind the lettering.
  const drift = reduced ? 0 : time * .36;
  const spacing = Math.max(10, Math.min(19, w / 80));
  const rows = Math.ceil(h / spacing);
  const nearby = gestures.slice(-7);
  g.beginPath();
  for (let row = 0; row <= rows; row++) {
    const ratio = row / Math.max(1, rows);
    const signed = 2 * ratio - 1, depth = Math.abs(signed);
    const y = h * (.5 + Math.sign(signed) * .5 * depth ** 1.42);
    const space = spacing * (.68 + depth * .68);
    for (let column = -Math.ceil(w / (2 * space)); column <= Math.ceil(w / (2 * space)); column++) {
      const x = w * .5 + column * space + Math.sin(drift + ratio * 8) * space * .25;
      let offsetX = 0, offsetY = 0, glow = 0;
      for (const { start, age, energy } of nearby) {
        const dx = x - start.x, dy = y - start.y;
        const distance = Math.hypot(dx, dy);
        const wave = unit * (.08 + .54 * age);
        const edge = Math.max(0, 1 - Math.abs(distance - wave) / (unit * .081)) * energy;
        if (!reduced) {
          offsetX += dx * edge * .18;
          offsetY += dy * edge * .24;
        }
        glow = Math.max(glow, edge);
      }
      const dot = 1 + 1.4 * depth + 2.8 * glow;
      g.rect(x + offsetX, y + offsetY, dot, dot * (.70 + depth * .30));
    }
  }
  g.fillStyle = "#76a8dc4a";
  g.fill();

  g.save();
  g.globalCompositeOperation = "screen";
  g.lineCap = "round";
  for (const { start, bend, end, tone, age, energy, exit, side } of gestures) {
    const tail = Math.max(0, exit - .42 - age * .12);
    const head = trace(start, bend, end, exit);
    const path = new Path2D();
    for (let point = 0; point <= 18; point++) {
      const t = tail + (exit - tail) * point / 18;
      const p = trace(start, bend, end, t);
      if (point === 0) path.moveTo(p.x, p.y);
      else path.lineTo(p.x, p.y);
    }
    if (!reduced) {
      g.lineWidth = (5 + 29 * energy) * unit / 650;
      g.strokeStyle = `hsl(${tone} 100% 58% / ${energy * .20})`;
      g.stroke(path);
      g.lineWidth = (1.5 + 7 * energy) * unit / 650;
      g.strokeStyle = `hsl(${tone} 100% 75% / ${energy * .85})`;
      g.stroke(path);
      g.lineWidth = 1;
      g.strokeStyle = `hsl(${tone + 21} 100% 91% / ${energy * .8})`;
      g.stroke(path);
    }

    g.fillStyle = `hsl(${tone} 100% 76% / ${Math.min(.91, energy * 1.28)})`;
    for (let i = 0; i < 22; i++) {
      const t = tail + (exit - tail) * (i + 1) / 22;
      const p = trace(start, bend, end, t);
      const gap = reduced ? 0 : Math.sin(i * 4.13) * unit * .039 * age;
      const size = 1.4 + 4.1 * energy * (.52 + .48 * Math.sin(i * 8) ** 2);
      g.fillRect(p.x + gap * side, p.y + gap, size * 1.36, size);
    }
    const sparkle = unit * (.005 + .018 * energy);
    g.beginPath();
    g.moveTo(head.x - sparkle, head.y);
    g.lineTo(head.x, head.y - sparkle * .22);
    g.lineTo(head.x + sparkle, head.y);
    g.lineTo(head.x, head.y + sparkle * .22);
    g.closePath();
    g.fillStyle = `hsl(${tone + 25} 100% 88% / ${energy})`;
    g.fill();
  }
  g.restore();

  const mask = g.createRadialGradient(w / 2, h / 2, unit * .10, w / 2, h / 2, unit * .68);
  mask.addColorStop(0, "rgba(4,6,15,.70)");
  mask.addColorStop(.54, "rgba(4,6,15,.33)");
  mask.addColorStop(1, "rgba(4,6,15,0)");
  g.fillStyle = mask;
  g.fillRect(0, 0, w, h);
}
