import { useEffect, useRef } from "react";

type Vector = [number, number, number];
type Point = { x: number; y: number; depth: number };
type Cue = { context: AudioContext; beginsAt: number };

const turn = 2 * Math.PI;
const cycle = 2.8;
const separateAt = 3 * cycle;
const studyDuration = 5 * cycle;
const planes: { ink: Vector; tilt: number; azimuth: number; elevation: number; delay: number }[] = [
  { ink: [255, 98, 78], tilt: .08, azimuth: -.96, elevation: -.24, delay: 0 },
  { ink: [84, 167, 255], tilt: 1.48, azimuth: .12, elevation: .34, delay: .20 },
  { ink: [152, 175, 255], tilt: -.82, azimuth: .93, elevation: -.06, delay: .39 },
];
const circle = Array.from({ length: 73 }, (_, index) => {
  const angle = index * turn / 72;
  return [Math.cos(angle), Math.sin(angle)] as const;
});

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const scale = ([x, y, z]: Vector, factor: number): Vector => [x * factor, y * factor, z * factor];
const add = ([x, y, z]: Vector, [a, b, c]: Vector): Vector => [x + a, y + b, z + c];
const cross = ([x, y, z]: Vector, [a, b, c]: Vector): Vector => [y * c - z * b, z * a - x * c, x * b - y * a];
const unit = (vector: Vector): Vector => scale(vector, 1 / Math.hypot(...vector));
const rgba = ([r, g, b]: Vector, opacity: number) => "rgba(" + [r, g, b, opacity].join(",") + ")";
const orbitPoint = (u: Vector, v: Vector, angle: number) => add(scale(u, Math.cos(angle)), scale(v, Math.sin(angle)));

function path(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
}

function drawRing(ctx: CanvasRenderingContext2D, points: Point[], ink: Vector, strong: boolean) {
  for (const front of [false, true]) {
    ctx.beginPath();
    for (let index = 1; index < points.length; index++) {
      const a = points[index - 1], b = points[index];
      if ((a.depth + b.depth > 0) !== front) continue;
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.lineWidth = strong && front ? 2 : 1;
    ctx.strokeStyle = rgba(ink, (front ? .73 : .17) * (strong ? 1 : .55));
    ctx.stroke();
  }
}

function drawSphere(ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number, reduced: boolean) {
  const transition = clamp((elapsed - separateAt) / 1.45);
  const separation = transition * transition * (3 - 2 * transition);
  const radius = Math.min(width * .37, height * .34);
  const cx = width / 2, cy = height * .49;
  const yaw = .58 + (reduced ? 0 : Math.sin(elapsed * .24) * .22);
  const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(-.2), sinPitch = Math.sin(-.2);

  function project([x, y, z]: Vector): Point {
    const rx = x * cosYaw + z * sinYaw;
    const rz = -x * sinYaw + z * cosYaw;
    const shellY = y * 1.16;
    const ry = shellY * cosPitch - rz * sinPitch;
    const depth = shellY * sinPitch + rz * cosPitch;
    const perspective = radius * 4.65 / (4.65 - depth);
    return { x: cx + rx * perspective, y: cy - ry * perspective, depth };
  }

  const atmosphere = ctx.createRadialGradient(cx - radius * .14, cy - radius * .32, radius * .08, cx, cy, radius * 1.55);
  atmosphere.addColorStop(0, "#152a4e");
  atmosphere.addColorStop(.58, "#0c1831");
  atmosphere.addColorStop(1, "#050914");
  ctx.fillStyle = atmosphere;
  ctx.fillRect(0, 0, width, height);

  const shell = ctx.createRadialGradient(cx - radius * .23, cy - radius * .35, Math.min(1, radius * .1), cx, cy, radius * 1.2);
  shell.addColorStop(0, "rgba(97,153,233,.17)");
  shell.addColorStop(.84, "rgba(19,39,74,.25)");
  shell.addColorStop(1, "rgba(104,174,255,.14)");
  ctx.beginPath();
  ctx.ellipse(cx, cy, radius * 1.04, radius * 1.18, -.045, 0, turn);
  ctx.fillStyle = shell;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = "#4f83ba8e";
  ctx.stroke();
  for (const y of [-.72, -.4, .4, .72]) {
    const latitude = Math.sqrt(1 - y * y);
    drawRing(ctx, circle.map(([cos, sin]) => project([cos * latitude, y, sin * latitude])), [93, 157, 234], false);
  }

  ctx.setLineDash([4, 7]);
  path(ctx, [project([0, -1.11, 0]), project([0, 1.11, 0])]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#8bb5e784";
  ctx.stroke();
  ctx.setLineDash([]);

  const center = project([0, 0, 0]);
  const impacts: { point: Point; ink: Vector; age: number }[] = [];
  const markers = planes.map(({ ink, tilt, azimuth, elevation, delay }) => {
    const longitude = azimuth * separation, latitude = elevation * separation;
    const target: Vector = [Math.cos(longitude) * Math.cos(latitude), Math.sin(latitude), Math.sin(longitude) * Math.cos(latitude)];
    const tangent = unit(cross([0, 1, 0], target));
    const up = unit(cross(target, tangent));
    const plane = add(scale(tangent, Math.cos(tilt)), scale(up, Math.sin(tilt)));
    const orbit = circle.map(([cos, sin]) => project(add(scale(target, cos), scale(plane, sin))));
    path(ctx, orbit);
    ctx.closePath();
    ctx.fillStyle = rgba(ink, .041);
    ctx.fill();
    drawRing(ctx, orbit, ink, true);

    const rotations = elapsed / cycle - delay * separation;
    const fraction = rotations - Math.floor(rotations);
    const angle = (fraction - .72) * turn;
    const point = orbitPoint(target, plane, angle);
    const forward = orbitPoint(target, plane, angle + Math.PI / 2);
    const normal = unit(cross(target, plane));
    const tip = project(point);
    const rear = add(point, scale(forward, -.23));
    const shoulder = add(point, scale(forward, -.1));
    const corners = [tip, project(add(shoulder, scale(normal, .081))), project(add(rear, scale(normal, .063))),
      project(add(rear, scale(normal, -.063))), project(add(shoulder, scale(normal, -.081)))];
    const age = (fraction - .72) * cycle;
    if (age >= 0 && age < .52) impacts.push({ point: project(target), ink, age: age / .52 });
    return { tip, corners, ink };
  });

  for (const { tip, corners, ink } of markers.sort((a, b) => a.tip.depth - b.tip.depth)) {
    path(ctx, [center, tip]);
    ctx.strokeStyle = rgba(ink, tip.depth > 0 ? .51 : .23);
    ctx.lineWidth = 1;
    ctx.stroke();
    path(ctx, corners);
    ctx.closePath();
    ctx.fillStyle = rgba(ink, tip.depth > 0 ? .76 : .43);
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = rgba(ink, .92);
    ctx.stroke();
  }

  for (const { point, ink, age } of impacts) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, 4 + age * radius * .14, 0, turn);
    ctx.strokeStyle = rgba(ink, .87 * (1 - age) ** 2);
    ctx.lineWidth = 2.25;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(point.x, point.y, 3.5 + 3 * (1 - age), 0, turn);
    ctx.fillStyle = rgba([255, 228, 204], .86 * (1 - age));
    ctx.fill();
  }
}

export function PreludeSphere({ cue: { context, beginsAt }, seconds, paused }: { cue: Cue; seconds: number; paused: boolean }) {
  const surface = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = surface.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const heldTime = context.currentTime;
    let width = 0, height = 0, frame = 0, previous = -Infinity;

    function paint() {
      if (!ctx || width <= 0 || height <= 0) return;
      const time = paused ? heldTime : context.currentTime;
      // Fit both movements into the cue without changing the transport or the Preludio.
      const elapsed = clamp((time - beginsAt) / Math.max(.001, seconds)) * studyDuration;
      drawSphere(ctx, width, height, elapsed, reduced.matches);
    }
    function resize() {
      if (!canvas || !ctx) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint();
    }
    function tick(stamp: number) {
      frame = requestAnimationFrame(tick);
      if (stamp - previous < 1000 / 32) return;
      previous = stamp;
      paint();
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    if (!paused) frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [beginsAt, context, paused, seconds]);

  return <canvas ref={surface} className="live-set-drawing" role="img"
    aria-label="Esfera 3D con planos giratorios que convergen sobre su superficie" />;
}
