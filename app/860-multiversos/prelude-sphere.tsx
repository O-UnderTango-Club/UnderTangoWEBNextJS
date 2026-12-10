import { useEffect, useRef } from "react";
import { BUILD_BEATS, GEOMETRY_ENTRIES, geometryHue, geometryPoint, playGeometryHit } from "./pulse-geometry";
import { FUTURIST_TRANSITION_SECONDS } from "./show-score";

type Cue = { context: AudioContext; beginsAt: number };
type Point = { x: number; y: number; depth: number };
type Layer = { number: number; reveal: number; entry: number };
type Hit = { layer: number; detail: boolean };

const turn = 2 * Math.PI;
const contactRadius = .35;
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

function fitPlane(layer: number, edge: number, contact: number) {
  const apothem = .5 / Math.tan(Math.PI / (layer + 1));
  const scale = edge + (contactRadius / apothem - edge) * contact;
  // Move the plane's incenter onto the sphere's center. At full contact every side is tangent.
  return contours[layer].map(([x, y]) => ({
    radial: -y * scale - contactRadius * contact,
    axial: (.5 - x) * scale,
  }));
}

function drawSphere(ctx: CanvasRenderingContext2D, w: number, h: number, elapsed: number, seconds: number,
  pulse: number, beat: number, first: number, layers: Layer[], reduced: boolean, contact: number) {
  const radius = Math.min(w * .39, h * .365), cx = w / 2, cy = h * .49;
  const shell = 1 + (contactRadius - 1) * contact;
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
  ctx.ellipse(cx, cy, radius * shell * 1.03, radius * shell * 1.11, axisTilt, 0, turn);
  ctx.fillStyle = "rgba(97,153,233," + (.055 + .24 * contact) + ")";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#6396d2a0";
  ctx.stroke();
  for (const y of latitudes) {
    const r = Math.sqrt(1 - y * y);
    const ring = Array.from({ length: 49 }, (_, i) => {
      const angle = i * turn / 48;
      return project(Math.cos(angle) * r * shell, y * shell, Math.sin(angle) * r * shell);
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
    const plane = fitPlane(layer.number, edge, contact);
    const vertices = plane.map(({ radial, axial }) => project(radial * cos, axial, radial * sin));
    const touches = contact === 1 ? plane.map(({ radial, axial }, i) => {
      const next = plane[(i + 1) % plane.length];
      const middle = (radial + next.radial) / 2;
      return project(middle * cos, (axial + next.axial) / 2, middle * sin);
    }) : null;
    faces.push({ layer, vertices, touches, depth: vertices.reduce((sum, point) => sum + point.depth, 0) / vertices.length });
  }

  let triangleTip: Point | undefined;
  for (const { layer, vertices, touches } of faces.sort((a, b) => a.depth - b.depth)) {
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
    if (touches) for (const touch of touches) dot(ctx, touch, 2.1, touch.depth > 0 ? "#d0edffb3" : "#a9c4eb50");
    if (step >= layer.entry) {
      const phase = (step - layer.entry) % vertices.length;
      const from = vertices[phase], to = vertices[(phase + 1) % vertices.length];
      const f = reduced ? 0 : remainder;
      const marker = touches?.[phase] ?? { x: from.x + (to.x - from.x) * f, y: from.y + (to.y - from.y) * f, depth: from.depth };
      dot(ctx, marker, 2.3 + 2.3 * ringing, "hsla(" + hue + ",90%,80%," + (.8 + .2 * ringing) + ")");
    }
  }

  if (elapsed >= layers[1].reveal) {
    // Extend the common edge along its axis so both opposite directions remain legible.
    ctx.setLineDash([5, 6]);
    path(ctx, [project(0, shell, 0), project(0, -shell, 0)]);
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#a5c4f393";
    ctx.stroke();
    ctx.setLineDash([]);
    if (contact < 1) {
      ctx.globalAlpha = 1 - contact;
      path(ctx, [anchor, opposite]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#fff0b8";
      ctx.stroke();
      dot(ctx, opposite, 4.3, "#d6e8ff");
      ctx.globalAlpha = 1;
    }
  }

  if (contact < 1) {
    const pulseGlow = step >= 0 ? Math.exp(-remainder * beat * 8) : 0;
    ctx.globalAlpha = 1 - contact;
    dot(ctx, anchor, 5 + 1.6 * pulseGlow, "#fff0b8");
    ctx.globalAlpha = 1;
  }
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

export function PreludeSphere({ cue: { context, beginsAt }, seconds, paused, bpm, clock, output, previousSeconds }: {
  cue: Cue; seconds: number; paused: boolean; bpm: number; previousSeconds: number;
  clock: (context: AudioContext) => number; output: AudioNode | null;
}) {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current, ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx || seconds <= 0) return;

    const beat = 60 / bpm, origin = clock(context);
    const start = beginsAt - previousSeconds;
    const buildup = previousSeconds || seconds;
    const contraction = previousSeconds > 0;
    const approachSeconds = Math.min(3.2, (seconds - FUTURIST_TRANSITION_SECONDS) * .64);
    const firstBeat = origin + Math.ceil((start - origin) / beat - .000001) * beat;
    const first = firstBeat - start;
    const layers = GEOMETRY_ENTRIES.map((entry, number) => {
      const reveal = (entry - 1) / BUILD_BEATS * buildup * .72;
      return { number, reveal, entry: Math.max(0, Math.ceil((reveal - first) / beat - .000001)) };
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, previous = -Infinity;
    const held = context.currentTime;

    const paint = () => {
      if (width <= 0 || height <= 0) return;
      const elapsed = Math.min(seconds, Math.max(0, (paused ? held : context.currentTime) - beginsAt));
      const scoreTime = previousSeconds + elapsed;
      const contact = contraction ? smooth(elapsed / approachSeconds) : 0;
      drawSphere(ctx, width, height, scoreTime, buildup, (scoreTime - first) / beat, beat, first, layers, reduced.matches, contact);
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
      if (contraction) {
        const end = beginsAt + seconds, now = context.currentTime;
        const fadeAt = end - FUTURIST_TRANSITION_SECONDS;
        rhythm.gain.setValueAtTime(.72 * clamp((end - now) / FUTURIST_TRANSITION_SECONDS), now);
        if (now < fadeAt) rhythm.gain.setValueAtTime(.72, fadeAt);
        if (now < end) rhythm.gain.linearRampToValueAtTime(0, end);
      }
      rhythm.connect(output);
      bus = rhythm;
      let next = Math.max(0, Math.ceil((beginsAt - firstBeat) / beat - .000001));
      const schedule = () => {
        const now = context.currentTime;
        next = Math.max(next, Math.ceil((now - firstBeat - .018) / beat));
        while (firstBeat + next * beat < Math.min(beginsAt + seconds, now + .11)) {
          const at = firstBeat + next * beat;
          const progress = clamp((at - start) / buildup);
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
  }, [beginsAt, bpm, clock, context, output, paused, previousSeconds, seconds]);

  return <canvas ref={surface} className="live-set-drawing" role="img"
    aria-label={previousSeconds > 0 ? "Esfera en contacto con los lados de las figuras giratorias"
      : "Esfera 3D con las figuras planas del 1 al 11 alrededor de un eje común"} />;
}
