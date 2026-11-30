import { useLayoutEffect, useRef } from "react";
import { ORIGINAL_NOTES } from "./frequency-tuning";
import { WEAVE_STARTS } from "./interlude-gesture";
import { useProjectionSignals } from "./projection-signals";

const turn = 2 * Math.PI;
const colors = ["#8af2c5", "#699fff", "#f6b875"] as const;

function rise(from: number, to: number, value: number) {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

type Point = { x: number; y: number };
type Ink = CanvasRenderingContext2D;

// Wide, inclined orbits share a centre. Their intersection becomes the warp of the weave.
function orbit(angle: number, tilt: number, radius: number, depth: number, bend: number): Point {
  const x = radius * Math.cos(angle);
  const y = radius * (depth * Math.sin(angle) + bend * Math.sin(3 * angle));
  return { x: x * Math.cos(tilt) - y * Math.sin(tilt), y: x * Math.sin(tilt) + y * Math.cos(tilt) };
}

function trace(g: Ink, color: string | CanvasGradient, opacity: number, width: number) {
  g.strokeStyle = color;
  g.globalAlpha = opacity * .12;
  g.lineWidth = width * 4;
  g.stroke();
  g.globalAlpha = opacity;
  g.lineWidth = width;
  g.stroke();
}

function dot(g: Ink, p: Point, radius: number, color: string, opacity: number) {
  g.fillStyle = color;
  g.globalAlpha = opacity;
  g.beginPath();
  g.arc(p.x, p.y, radius, 0, turn);
  g.fill();
}

type Props = { scene: number; seconds: number; cue: { context: AudioContext; beginsAt: number }; paused: boolean };

export function InterludeWeave({ scene, seconds, cue, paused }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  // Only the current passage holds memory. Its scored position also works on a cold entry or F5.
  const memory = useRef({ scene, position: scene, opening: [0, 0, 0], heard: [0, 0, 0], energy: [0, 0, 0], breath: 0,
    samples: new Uint8Array(193).fill(128) });
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const ink = g;
    const state = memory.current;
    const entry = scene + Math.max(0, Math.min(1, (cue.context.currentTime - cue.beginsAt) / seconds));
    if (entry < state.position - .02 || scene > state.scene + 1) {
      state.opening.fill(0);
      state.heard.fill(0);
      state.energy.fill(0);
      state.samples.fill(128);
      state.breath = 0;
    }
    state.scene = scene;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lastPaint = -Infinity;
    let pending = 0;
    const surface = canvas;
    function paint(now: number, resize = false) {
      const w = surface.clientWidth, h = surface.clientHeight;
      if (!w || !h || (!resize && now - lastPaint < (motion.matches ? 100 : 32))) return;
      const dt = Number.isFinite(lastPaint) ? Math.min(.15, (now - lastPaint) / 1000) : 1 / 30;
      lastPaint = now;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / w);
      const pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(h * scale));
      if (surface.width !== pw || surface.height !== ph) { surface.width = pw; surface.height = ph; }
      ink.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      ink.clearRect(0, 0, w, h);
      const signal = signals.current;
      // A boundary is an integer, even if the operator edited the preceding cue's duration.
      const position = scene + Math.max(0, Math.min(1, (cue.context.currentTime - cue.beginsAt) / seconds));
      state.position = position;
      const phase = (position - 46) * (motion.matches ? .21 : .85);
      const weave = rise(53, 55.6, position);
      const bloom = rise(55.5, 59.5, position);
      const span = Math.min(w * .40, h * .66);
      const pen = Math.max(1, Math.min(2.4, span / 170));
      for (let i = 0; i < ORIGINAL_NOTES.length; i++) {
        const pitch = signal.frequency > 0 ? Math.abs(12 * Math.log2(signal.frequency / ORIGINAL_NOTES[i])) : Infinity;
        const played = signal.attack * (1 - rise(.35, 1.1, pitch));
        const target = Math.max(played, signal.harmonics[i]);
        if (!paused && !resize) {
          state.energy[i] += (target - state.energy[i]) * (1 - Math.exp(-dt * (target > state.energy[i] ? 8 : 2.7)));
          const invitation = Math.max(signals.weave?.levels[i] ?? 0, position >= WEAVE_STARTS[i] ? target : 0);
          state.heard[i] = Math.max(state.heard[i], invitation);
          state.opening[i] += Math.max(0, state.heard[i] - state.opening[i]) * (1 - Math.exp(-dt * 3.2));
        }
        state.opening[i] = Math.max(state.opening[i], rise(WEAVE_STARTS[i], WEAVE_STARTS[i] + 2.5, position));
      }
      if (!paused && !resize) {
        for (let i = 0; i < state.samples.length; i++)
          state.samples[i] = signal.wave[Math.round(i * (signal.wave.length - 1) / (state.samples.length - 1))];
      }
      const [wave, blue, amber] = state.opening;
      const [fundamental, second, third] = state.energy;
      // The offbeat only accents sounding material. It follows the same beat as the sample grid.
      const offbeat = (1 - Math.cos(turn * signal.beat)) * .5;
      const accent = motion.matches ? 0 : offbeat * Math.min(1, signal.rms * 5 + signal.attack * .35);
      if (!paused) state.breath += (accent - state.breath) * (1 - Math.exp(-dt * 5));
      const sway = bloom * (.035 * Math.sin(phase) + .035 * state.breath);
      ink.translate(w / 2, h * .51);
      ink.lineCap = "round";
      ink.lineJoin = "round";

      const step = Math.max(24, Math.min(w, h) / 12);
      ink.beginPath();
      for (let x = 0; x < w / 2; x += step) {
        ink.moveTo(x, -h); ink.lineTo(x, h);
        if (x) { ink.moveTo(-x, -h); ink.lineTo(-x, h); }
      }
      for (let y = 0; y < h * .52; y += step) {
        ink.moveTo(-w / 2, y); ink.lineTo(w / 2, y);
        if (y) { ink.moveTo(-w / 2, -y); ink.lineTo(w / 2, -y); }
      }
      ink.strokeStyle = "#58778c"; ink.lineWidth = .65; ink.globalAlpha = .27; ink.stroke();

      const light = ink.createRadialGradient(0, 0, 0, 0, 0, span * .94);
      light.addColorStop(0, `rgb(${40 + bloom * 94}, ${108 - bloom * 12}, ${104 - bloom * 35})`);
      light.addColorStop(.45, "#28496c"); light.addColorStop(1, "transparent");
      ink.fillStyle = light; ink.globalAlpha = .12 + bloom * .12;
      ink.fillRect(-span, -span, 2 * span, 2 * span);

      // Fixed grains gather around the point; the same grains lift along the final wave.
      for (let i = 1; i <= 54; i++) {
        const a = i * 2.39996 + phase * .045;
        const r = Math.sqrt(i / 54) * span * (.11 + .43 * (1 - wave) + bloom * .84);
        const p = { x: Math.cos(a) * r, y: Math.sin(a) * r * .56 + bloom * Math.sin(a * 3 + phase) * span * .04 };
        dot(ink, p, pen * (.45 + (i % 4) * .12), i % 3 ? colors[0] : colors[2], .14 + .21 * (1 - wave + bloom));
      }

      const bluePoint = (a: number) => orbit(a, -.32 + sway, span * (.73 + second * .055 + bloom * .075 * Math.sin(3 * a + phase)), .35, .055 * weave);
      const amberPoint = (a: number) => orbit(a, .38 - sway, span * (.86 + third * .05 + bloom * .075 * Math.cos(2 * a - phase)), .29, -.065 * weave);
      if (weave > 0) {
        const count = 27;
        for (let i = 0; i < count; i++) {
          const coverage = rise(i / count - .08, (i + 1) / count, weave);
          if (!coverage) continue;
          const a = turn * i / count + phase * .13;
          const b = bluePoint(a), c = amberPoint(a + .65 + .24 * Math.sin(phase * .42));
          const midX = (b.x + c.x) * .36;
          const midY = (b.y + c.y) * .65 + Math.sin(a * 3 + phase) * span * (.04 + sway);
          ink.beginPath(); ink.moveTo(b.x, b.y);
          ink.quadraticCurveTo(midX, midY, c.x, c.y);
          const color = i % 3 === 0 ? colors[2] : colors[1];
          trace(ink, color, coverage * (.22 + .19 * bloom + .12 * second), pen * .7);
          if (bloom > 0 && i % 3 === 0) {
            const t = .5 + .48 * Math.sin(i + phase + state.breath * .4), u = 1 - t;
            const p = { x: u*u*b.x + 2*u*t*midX + t*t*c.x, y: u*u*b.y + 2*u*t*midY + t*t*c.y };
            const r = pen * (9 + 9 * third);
            const halo = ink.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
            halo.addColorStop(0, color); halo.addColorStop(1, "transparent");
            ink.globalAlpha = bloom * .44; ink.fillStyle = halo;
            ink.fillRect(p.x-r, p.y-r, 2*r, 2*r);
            dot(ink, p, pen * (1.1 + state.breath), "#ffda9e", bloom * .90);
          }
        }
      }
      function drawOrbit(amount: number, point: (a: number) => Point, color: string, energy: number, direction: number) {
        if (amount < .002) return;
        const origin = direction * phase * .17;
        const segments = Math.ceil(amount * 112);
        ink.beginPath();
        for (let i = 0; i <= segments; i++) {
          const p = point(origin + direction * turn * amount * i / segments);
          if (i) ink.lineTo(p.x, p.y); else ink.moveTo(p.x, p.y);
        }
        trace(ink, color, .70 + energy * .25, pen * (1.05 + energy * .44));
        dot(ink, point(origin + direction * turn * amount), pen * (2.1 + energy * 1.3), color, .94);
      }
      const mintPoint = (a: number) => orbit(a, -.14 + sway, span * (.24 + fundamental * .06), .48, .02 * weave);
      drawOrbit(wave * rise(.25, .95, wave), mintPoint, colors[0], fundamental, 1);
      drawOrbit(blue, bluePoint, colors[1], second, 1);
      drawOrbit(amber, amberPoint, colors[2], third, -1);

      const source = { x: 0, y: 0 };
      if (wave > .001) {
        const width = span * wave;
        const ribbon = ink.createLinearGradient(-width, 0, width, 0);
        ribbon.addColorStop(0, colors[1]); ribbon.addColorStop(.48, colors[0]); ribbon.addColorStop(1, colors[2]);
        // At the end the single trace fans into filaments, still anchored to its waveform.
        const flanks = bloom > 0 ? 5 : 0;
        for (let strand = -flanks; strand <= flanks; strand++) {
          ink.beginPath();
          for (let i = 0; i < state.samples.length; i++) {
            const u = i / (state.samples.length - 1), edge = Math.sin(Math.PI * u);
            const sample = (state.samples[i] - 128) / 128;
            const carrier = Math.sin(turn * (u * (2 + .65 * weave) - phase * .20));
            const spread = bloom * strand / 5 * (.14 + .13 * state.breath) * Math.sin(turn * u + phase * .6 + strand * .16);
            const y = edge * wave * span * (carrier * (.052 + .13 * fundamental) + sample * .12 + spread);
            if (strand === 0 && u === .5) source.y = y;
            const x = (u * 2 - 1) * width;
            if (i) ink.lineTo(x, y); else ink.moveTo(x, y);
          }
          if (strand === 0) trace(ink, colors[0], .89, pen * (1.1 + fundamental * .52));
          else trace(ink, ribbon, bloom * (.25 + .16 * fundamental), pen * .72);
        }
      }
      const core = pen * (2.55 + fundamental * 1.5 + state.breath * bloom * 1.7);
      dot(ink, source, core * 3.8, colors[0], .085);
      dot(ink, source, core * 1.8, colors[0], .21);
      dot(ink, source, core, "#d2ffe7", .96);
      ink.globalAlpha = 1;
    }
    function loop(now: number) { paint(now); pending = requestAnimationFrame(loop); }
    paint(performance.now(), true);
    if (!paused) pending = requestAnimationFrame(loop);
    const observer = new ResizeObserver(() => paint(performance.now(), true));
    observer.observe(canvas);
    return () => { cancelAnimationFrame(pending); observer.disconnect(); };
  }, [scene, seconds, cue, paused, signals]);
  return <canvas className="live-set-drawing interlude-weave" ref={canvasRef} role="img"
    aria-label="Trama de los interludios. Onda y órbita menta, órbitas azul y ámbar en respuesta al instrumento." />;
}
