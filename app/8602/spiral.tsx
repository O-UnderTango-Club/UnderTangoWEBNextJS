import { useEffect, useRef } from "react";
import { recentMidiStrikes, type ProjectionMidiSource } from "../860-multiversos/midi-projection";
import { drawOpticBands } from "./reference-visuals";

export function SpiralProjection({clock,notes,attack,analyser}: {
  analyser: { current: AnalyserNode | null };
  attack: { current: { count: number; frequency: number; velocity: number } };
  clock: AudioContext; notes: number[];
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pitches = useRef(notes);
  useEffect(() => { pitches.current = notes; }, [notes]);
  useEffect(() => {
    const surface = canvas.current, ctx = surface?.getContext("2d");
    if (!surface || !ctx) return;
    let frame = 0, energy = 0, last = clock.currentTime, previous = "", seen = attack.current.count;
    const waveform = new Float32Array(1024);
    let loudness = 0;
    const rings: number[] = [];
    const paint = () => {
      const w = surface.clientWidth, h = surface.clientHeight, d = Math.min(devicePixelRatio, 2);
      if (surface.width !== Math.round(w * d) || surface.height !== Math.round(h * d)) {
        surface.width = Math.round(w * d);
        surface.height = Math.round(h * d);
      }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      const time = clock.currentTime, dt = Math.min(.1, Math.max(0, time - last));
      last = time;
      const keys = pitches.current, signature = keys.join(",");
      if (seen !== attack.current.count || (signature !== previous && keys.length)) {
        energy = Math.max(.4, attack.current.velocity);
        rings.push(time);
      }
      seen = attack.current.count;
      previous = signature;
      energy *= Math.exp(-dt * 1.8);
      const meter = analyser.current;
      if (meter && dt > 0) {
        meter.getFloatTimeDomainData(waveform);
        let power = 0;
        for (const sample of waveform) power += sample * sample;
        const rms = Math.sqrt(power / waveform.length);
        const target = Math.min(1, Math.sqrt(Math.max(0, rms - .0008) * 4));
        if (target > loudness + .08 && time - (rings[rings.length - 1] ?? -1) > .18) rings.push(time);
        loudness += (target - loudness) * (1 - Math.exp(-dt * (target > loudness ? 28 : 6)));
      }
      ctx.fillStyle = "#160f25";
      ctx.fillRect(0, 0, w, h);
      const bound = Math.hypot(w, h) / 2;
      while (rings.length && time - rings[0] > 5) rings.shift();
      for (const age of [time % 5, ...rings.map(t => time - t)]) {
        ctx.strokeStyle = "rgba(224,161,255," + Math.max(0, 1 - age / 5) + ")";
        ctx.lineWidth = 1 + energy * 3 + loudness * 4;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 2 + age * bound / 5, 0, 2 * Math.PI);
        ctx.stroke();
      }
      frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [clock, attack, analyser]);

  return <canvas className="extended-generative" ref={canvas} role="img" aria-label="Ondas concéntricas reactivas" />;
}

type Square = { x: number; y: number; size: number; angle: number; tone: number };
const cellMarks = ["0", "#", "Ø", "∞"];

function squarePath({ x, y, size, angle }: Square) {
  const shape = new Path2D();
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const half = size / 2;
  const corners = [[-half, -half], [half, -half], [half, half], [-half, half]];
  corners.forEach(([a, b], i) => {
    const px = x + a * cos - b * sin, py = y + a * sin + b * cos;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  });
  shape.closePath();
  return shape;
}

function drawCells(g: CanvasRenderingContext2D, side: number, time: number, pitch: number, energy: number) {
  const phase = time * .58 + pitch * .65 + energy * .48;
  const cell = side / 21;
  g.font = Math.max(5, cell * .39) + "px monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const limit = side * .82;
  const count = Math.ceil((limit / cell / .51) ** 2);
  for (let i = 0; i < count; i++) {
    const arc = Math.sqrt(i) * .51;
    const r = arc * cell * (1 + .12 * energy);
    if (r > limit) break;
    const theta = arc - phase + Math.sin(arc * .5 - phase) * .25 * energy;
    const x = Math.round(r * Math.cos(theta) / cell) * cell;
    const y = Math.round(r * Math.sin(theta) / cell) * cell;
    if (Math.abs(x) > side * .49 || Math.abs(y) > side * .49) continue;
    const light = Math.sin(arc * 7 + pitch * 3) > .1 - .32 * energy;
    g.fillStyle = light ? `hsl(${322 + 19 * pitch} 89% 66% / ${.47 + .17 * energy})` : "#141122";
    const size = cell * (.79 + .42 * energy);
    g.fillRect(x - size / 2, y - size / 2, size, size);
    if (light && i % 5 === 0) {
      g.fillStyle = "rgba(255,240,250,.65)";
      g.fillText(cellMarks[i % cellMarks.length], x, y);
    }
  }
}

function drawPanel(g: CanvasRenderingContext2D, panel: Square, shape: Path2D,
  time: number, energy: number, register: number, reduced: boolean, optical: boolean) {
  const { x, y, size, angle, tone } = panel;
  const half = size / 2;
  g.save();
  g.clip(shape);
  g.translate(x, y);
  g.rotate(angle);

  const glass = g.createLinearGradient(-half, -half, half, half);
  glass.addColorStop(0, `hsl(${tone} 67% 24% / .81)`);
  glass.addColorStop(.51, "rgba(12,13,31,.83)");
  glass.addColorStop(1, `hsl(${tone + 23} 70% 28% / .48)`);
  g.fillStyle = glass;
  g.fillRect(-half, -half, size, size);

  if (optical) {
    drawOpticBands(g, {t: time - register * .7 + energy * 1.18, p: 1,
      low: energy * .76, high: energy * .77, reduced}, size * (.395 + energy * .05), true);
  } else {
    drawCells(g, size, time, register, energy);
  }

  // Two nested chrome edges keep each square legible inside the overlap.
  g.strokeStyle = `hsl(${tone} 98% 81% / ${.69 + .21 * energy})`;
  g.lineWidth = 1.5 + 2.7 * energy;
  g.strokeRect(-half + 3, -half + 3, size - 6, size - 6);
  g.strokeStyle = `hsl(${tone + 22} 97% 75% / .37)`;
  g.lineWidth = 1;
  g.strokeRect(-half + 9, -half + 9, size - 18, size - 18);
  g.restore();
}

export function InterlockedSpirals({ clock, beginsAt, paused, midi }: {
  clock: AudioContext; beginsAt: number; paused: boolean; midi: ProjectionMidiSource;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current;
    const g = surface?.getContext("2d", { alpha: false });
    if (!surface || !g) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let painted = false, hadNotes = false;

    const draw = () => {
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h) return;
      const density = Math.min(window.devicePixelRatio || 1, 1.65);
      const resized = surface.width !== Math.round(w * density) || surface.height !== Math.round(h * density);
      const now = performance.now() / 1000;
      const hits = recentMidiStrikes(midi, 45, clock, beginsAt, now, .9);
      if (paused && painted && !resized && !hits.length && !hadNotes) return;
      hadNotes = hits.length > 0;
      painted = true;
      if (resized) {
        surface.width = Math.round(w * density);
        surface.height = Math.round(h * density);
      }
      g.setTransform(density, 0, 0, density, 0, 0);

      const t = Math.max(0, clock.currentTime - beginsAt);
      let impulse = 0, position = 0;
      for (const { note, at, velocity } of hits) {
        const decay = velocity * Math.exp(-(now - at) * 5.1);
        impulse += decay;
        position += Math.max(-1, Math.min(1, (note - 60) / 24)) * decay;
      }
      const energy = Math.min(1, impulse);
      const register = impulse > 0 ? position / impulse : 0;
      const motion = reduced ? 0 : energy;
      // Leave room for the diagonal at the strongest attack, even on a narrow projection.
      const side = Math.min(w * .49, h * .55);
      const x = w / 2, y = h / 2;
      const offset = side * (.19 - .124 * motion);
      const drift = reduced ? 0 : Math.sin(t * .71) * .024;
      const left = {
        x: x - offset + register * side * .046 * motion, y: y - side * (.065 - .08 * motion),
        size: side * (1 + (.16 + .068 * -register) * motion),
        angle: -.17 + drift - (.29 + .21 * -register) * motion, tone: 322 + 15 * register,
      };
      const right = {
        x: x + offset + register * side * .046 * motion, y: y + side * (.065 - .08 * motion),
        size: side * (1 + (.16 + .068 * register) * motion),
        angle: .17 - drift + (.29 + .21 * register) * motion, tone: 191 + 25 * register,
      };

      const aura = g.createRadialGradient(x, y, side * .21, x, y, Math.max(w, h) * .65);
      aura.addColorStop(0, "#291a3a");
      aura.addColorStop(.52, "#121229");
      aura.addColorStop(1, "#060714");
      g.fillStyle = aura;
      g.fillRect(0, 0, w, h);

      g.beginPath();
      for (let row = h * .13; row < h; row += Math.max(13, h * .075)) {
        for (let col = w * .06; col < w; col += Math.max(14, w * .044)) {
          g.rect(col, row, 1.4, 1.4);
        }
      }
      g.fillStyle = "#9e9cce54";
      g.fill();

      const leftShape = squarePath(left), rightShape = squarePath(right);
      drawPanel(g, left, leftShape, t, energy, register, reduced, false);
      drawPanel(g, right, rightShape, t, energy, register, reduced, true);

      g.save();
      g.clip(leftShape);
      g.clip(rightShape);
      g.globalCompositeOperation = "screen";
      const cross = g.createRadialGradient(x + register * side * .085, y, 0, x, y, side * .7);
      cross.addColorStop(0, `hsl(${255 - 62 * register} 100% 67% / ${.14 + .42 * energy})`);
      cross.addColorStop(.38, `hsl(${311 - 42 * register} 100% 58% / ${.04 + .23 * energy})`);
      cross.addColorStop(1, "transparent");
      g.fillStyle = cross;
      g.fillRect(x - side, y - side, side * 2, side * 2);
      if (!reduced && energy > .015) {
        g.strokeStyle = `hsl(${211 + register * 59} 100% 88% / ${energy * .72})`;
        g.lineWidth = 1.1 + energy * 1.6;
        for (let i = -2; i <= 2; i++) {
          const f = i * side * .10;
          g.beginPath();
          g.moveTo(x - side * .68, y + side * .43 + f);
          g.quadraticCurveTo(x + register * side * .4, y + side * .22 + f, x + side * .68, y - side * .51 + f);
          g.stroke();
        }
      }
      g.restore();
    };

    const tick = () => { draw(); frame = requestAnimationFrame(tick); };
    draw();
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [beginsAt, clock, midi, paused]);

  return <canvas ref={canvas} className="extended-generative" data-overlap role="img"
    aria-label="Espirales de celdas y discos en cuadrados superpuestos que reaccionan al MIDI" />;
}
