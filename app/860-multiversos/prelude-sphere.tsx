import { useEffect, useRef } from "react";
import { BUILD_BEATS, GEOMETRY_ENTRIES, geometryHue, geometryPoint, playGeometryHit } from "./pulse-geometry";

type Cue = { context: AudioContext; beginsAt: number };
type Point = { x: number; y: number; depth: number };
type Layer = { number: number; reveal: number; entry: number };
type Hit = { layer: number; detail: boolean };

const turn = 2 * Math.PI;
const contours = GEOMETRY_ENTRIES.map((_, i) =>
  Array.from({ length: i + 1 }, (_, corner) => geometryPoint(i + 1, corner)));
const edgeScale = .89 / Math.max(...contours.flat().map(([x, y]) => Math.hypot(x - .5, y)));
const latitudes = [-.55, 0, .55];
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const unit = clamp(value);
  return unit * unit * (3 - 2 * unit);
};

function strikes(step: number, layers: Layer[], separated: boolean): Hit[] {
  const hits: Hit[] = [];
  const details: number[] = [];
  for (const { number, entry } of layers) {
    const age = step - entry;
    if (age < 0) continue;
    if (age % (number + 1) === 0) hits.push({ layer: number, detail: false });
    else if (separated && number >= 2) details.push(number);
  }
  if (details.length) hits.push({ layer: details[step % details.length], detail: true });
  return hits;
}

function path(ctx: CanvasRenderingContext2D, points: Point[], closed = false) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  if (closed) ctx.closePath();
}

function dot(ctx: CanvasRenderingContext2D, point: Point, radius: number, color: string) {
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, turn);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawSphere(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number, seconds: number,
  pulse: number, beat: number, first: number, layers: Layer[], reduced: boolean) {
  const radius = Math.min(w * .39, h * .365), cx = w / 2, cy = h * .49;
  const pitch = -.24, axisTilt = -.19;
  const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
  const cosTilt = Math.cos(axisTilt), sinTilt = Math.sin(axisTilt);
  function project(x: number, y: number, z: number): Point {
    const height = y * 1.08;
    const vertical = height * cosPitch - z * sinPitch;
    const depth = height * sinPitch + z * cosPitch;
    const size = radius * 4.8 / (4.8 - depth);
    return { x: cx + (x * cosTilt - vertical * sinTilt) * size,
      y: cy - (x * sinTilt + vertical * cosTilt) * size, depth };
  }

  const backdrop = ctx.createRadialGradient(cx - radius * .12, cy - radius * .25, radius * .07, cx, cy, radius * 1.5);
  backdrop.addColorStop(0, "#192f56");
  backdrop.addColorStop(.56, "#0e1b34");
  backdrop.addColorStop(1, "#050914");
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, w, h);

  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius * 1.03, radius * 1.11, axisTilt, 0, turn);
  ctx.fillStyle = "rgba(97,153,233,.055)";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#6396d2a0";
  ctx.stroke();
  for (const y of latitudes) {
    const r = Math.sqrt(1 - y * y);
    const ring = Array.from({ length: 49 }, (_, i) => {
      const angle = i * turn / 48;
      return project(Math.cos(angle) * r, y, Math.sin(angle) * r);
    });
    path(ctx, ring);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#5f87bc36";
    ctx.stroke();
  }

  // The first edge in every 2D contour becomes the same segment on the inner axis.
  const studyProgress = clamp(elapsed / (seconds * .58));
  const edge = edgeScale * (1 + .72 * (1 - smooth(studyProgress)));
  const anchor = project(0, edge / 2, 0);
  const opposite = project(0, -edge / 2, 0);
  const step = Math.floor(pulse);
  const remainder = pulse - step;
  const separated = first + step * beat >= seconds * .44;
  const hitLayers = new Set(strikes(step, layers, separated).map(({ layer }) => layer));
  const rotation = reduced ? .18 : .24 + (elapsed - layers[2].reveal) * .86;
  const faces = [];
  for (const layer of layers.slice(2)) {
    if (elapsed < layer.reveal) continue;
    const angle = rotation + (layer.number - 2) * Math.PI / (contours.length - 2);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const vertices = contours[layer.number].map(([x, y]) => {
      const radial = -y * edge;
      return project(radial * cos, (.5 - x) * edge, radial * sin);
    });
    faces.push({ layer, vertices, depth: vertices.reduce((sum, point) => sum + point.depth, 0) / vertices.length });
  }

  let triangleTip: Point | undefined;
  for (const { layer, vertices } of faces.sort((a, b) => a.depth - b.depth)) {
    const hue = geometryHue(layer.number);
    const reveal = .45 + .55 * smooth((elapsed - layer.reveal) / .2);
    const active = hitLayers.has(layer.number);
    const ringing = active ? Math.exp(-remainder * beat * 8) : 0;
    path(ctx, vertices, true);
    ctx.fillStyle = "hsla(" + hue + ",85%,56%," + (reveal * (.08 + .11 * ringing)) + ")";
    ctx.fill();
    ctx.strokeStyle = "hsla(" + hue + ",88%,72%," + (reveal * (.74 + .26 * ringing)) + ")";
    ctx.lineWidth = 1.9 + 1.2 * ringing;
    ctx.stroke();

    if (layer.number === 2) triangleTip = vertices[2];
    if (step >= layer.entry) {
      const phase = (step - layer.entry) % vertices.length;
      const from = vertices[phase], to = vertices[(phase + 1) % vertices.length];
      const f = reduced ? 0 : remainder;
      dot(ctx, { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, depth: from.depth },
        2.3 + 2.3 * ringing, "hsla(" + hue + ",90%,80%," + (.8 + .2 * ringing) + ")");
    }
  }

  if (elapsed >= layers[1].reveal) {
    // Extend the common edge along its axis so both opposite directions remain legible.
    ctx.setLineDash([5, 6]);
    path(ctx, [project(0, 1, 0), project(0, -1, 0)]);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#a5c4f393";
    ctx.stroke();
    ctx.setLineDash([]);
    path(ctx, [anchor, opposite]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fff0b8";
    ctx.stroke();
    dot(ctx, opposite, 4.3, "#d6e8ff");
  }

  const pulseGlow = step >= 0 ? Math.exp(-remainder * beat * 8) : 0;
  dot(ctx, anchor, 5 + 1.6 * pulseGlow, "#fff0b8");
  if (faces.length <= 3) {
    ctx.font = "600 " + Math.max(13, radius * .051) + "px system-ui";
    ctx.fillStyle = "#fff0b8";
    ctx.fillText("1", anchor.x - 18, anchor.y - 7);
    if (elapsed >= layers[1].reveal) {
      ctx.fillStyle = "#d6e8ff";
      ctx.fillText("2", opposite.x - 18, opposite.y + 12);
    }
    if (triangleTip) {
      dot(ctx, triangleTip, 3, "#eae9ff");
      ctx.fillStyle = "#eae9ff";
      ctx.fillText("3", triangleTip.x + 7, triangleTip.y - 6);
    }
  }
}

export function PreludeSphere({ cue: { context, beginsAt }, seconds, paused, bpm, clock, output }: {
  cue: Cue; seconds: number; paused: boolean; bpm: number;
  clock: (context: AudioContext) => number; output: AudioNode | null;
}) {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current, ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx || seconds <= 0) return;

    const beat = 60 / bpm, origin = clock(context);
    const firstBeat = origin + Math.ceil((beginsAt - origin) / beat - .000001) * beat;
    const first = firstBeat - beginsAt;
    const layers = GEOMETRY_ENTRIES.map((entry, number) => {
      const reveal = (entry - 1) / BUILD_BEATS * seconds * .72;
      return { number, reveal, entry: Math.max(0, Math.ceil((reveal - first) / beat - .000001)) };
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, previous = -Infinity;
    const held = context.currentTime;

    const paint = () => {
      if (width <= 0 || height <= 0) return;
      const elapsed = Math.min(seconds, Math.max(0, (paused ? held : context.currentTime) - beginsAt));
      drawSphere(ctx, width, height, elapsed, seconds, (elapsed - first) / beat, beat, first, layers, reduced.matches);
    };
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    };
    const tick = (stamp: number) => {
      frame = requestAnimationFrame(tick);
      if (stamp - previous < 1000 / 32) return;
      previous = stamp;
      paint();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (!paused) frame = requestAnimationFrame(tick);

    let timer: number | undefined, bus: GainNode | undefined;
    if (!paused && output?.context === context) {
      const rhythm = context.createGain();
      rhythm.gain.value = .72;
      rhythm.connect(output);
      bus = rhythm;
      let next = 0;
      const schedule = () => {
        const now = context.currentTime;
        next = Math.max(next, Math.ceil((now - firstBeat - .018) / beat));
        while (firstBeat + next * beat < Math.min(beginsAt + seconds, now + .11)) {
          const at = firstBeat + next * beat;
          const progress = clamp((at - beginsAt) / seconds);
          const hits = strikes(next, layers, progress >= .44);
          const weight = .9 / Math.sqrt(Math.max(1, hits.filter(hit => !hit.detail).length));
          for (const hit of hits) {
            playGeometryHit(context, rhythm, hit.layer, Math.max(now, at),
              hit.detail ? .34 : weight, smooth(progress));
          }
          next++;
        }
      };
      schedule();
      timer = window.setInterval(schedule, 25);
    }

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      if (timer !== undefined) window.clearInterval(timer);
      bus?.disconnect();
    };
  }, [beginsAt, bpm, clock, context, output, paused, seconds]);

  return <canvas ref={surface} className="live-set-drawing" role="img"
    aria-label="Esfera 3D con las figuras planas del 1 al 11 alrededor de un eje común" />;
}
