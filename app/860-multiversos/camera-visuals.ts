import { drawVideoFrame, type CameraEnvironment, type ReadCameraEnvironment } from "./camera-interaction";

export type CameraPainter = (width: number, height: number, seconds: number, dt: number, environment: CameraEnvironment) => void;

export function animateCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, readEnvironment: ReadCameraEnvironment, paint: CameraPainter) {
  let frame = 0;
  let last = -Infinity;
  let start: number | undefined;
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    if (now - last < 32 || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    start ??= now;
    const dt = Math.min(.08, (now - last) / 1000);
    last = now;
    paint(w, h, (now - start) / 1000, dt, readEnvironment(now, w, h));
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}

export const unit = (number: number) => Math.max(0, Math.min(1, number));

export function cameraStage(w: number, h: number) {
  return { x: w * .041, y: h * .10, width: w * .918, height: h * .76 };
}

export function createCameraSampler(video: HTMLVideoElement) {
  const sampler = document.createElement("canvas");
  const pixels = sampler.getContext("2d", { willReadFrequently: true });
  let light = new Float32Array(0);
  let motion = new Float32Array(0);
  let first = true;
  if (!pixels) return null;

  return (w: number, h: number, cols: number, rows: number, dt: number) => {
    if (sampler.width !== cols || sampler.height !== rows || !light.length) {
      sampler.width = cols;
      sampler.height = rows;
      light = new Float32Array(cols * rows);
      motion = new Float32Array(cols * rows);
      first = true;
    }
    drawVideoFrame(pixels, video, w, h, cols, rows);
    const rgba = pixels.getImageData(0, 0, cols, rows).data;
    const settle = 1 - Math.exp(-dt * 10);
    const ease = 1 - Math.exp(-dt * 6);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const p = (y * cols + cols - x - 1) * 4;
        const luma = (.2126 * rgba[p] + .7152 * rgba[p + 1] + .0722 * rgba[p + 2]) / 255;
        if (first) light[i] = luma;
        const difference = luma - light[i];
        motion[i] += (unit(Math.abs(difference) * 4.2) - motion[i]) * ease;
        light[i] += difference * settle;
      }
    }
    first = false;
    return { light, motion };
  };
}

const signs = ["·", "﹣", "八", "8", "∞"];
export function drawHachiCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, read: ReadCameraEnvironment) {
  const g = canvas.getContext("2d");
  const sample = createCameraSampler(video);
  if (!sample || !g) return;
  const calmer = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return animateCamera(video, canvas, read, (w, h, time, dt, environment) => {
    const stage = cameraStage(w, h);
    const cols = Math.max(18, Math.min(57, Math.round(stage.width / 15)));
    const rows = Math.max(10, Math.min(46, Math.round(stage.height / (stage.width / cols) / 1.15)));
    const { light, motion } = sample(stage.width, stage.height, cols, rows, dt);
    const dx = stage.width / cols, dy = stage.height / rows;

    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(stage.x, stage.y);
    const bed = g.createRadialGradient(stage.width * .52, stage.height * .50, 0, stage.width * .52, stage.height * .5, stage.width * .64);
    bed.addColorStop(0, "rgba(21,18,48,.83)");
    bed.addColorStop(.67, "rgba(7,11,28,.68)");
    bed.addColorStop(1, "rgba(6,8,20,0)");
    g.fillStyle = bed;
    g.fillRect(0, 0, stage.width, stage.height);

    g.font = Math.max(8, Math.min(dx, dy) * .83) + 'px "Yu Gothic UI", "Segoe UI Symbol", monospace';
    g.textAlign = "center";
    g.textBaseline = "middle";
    const air = environment.audio.high * environment.strength;
    const key = environment.key.strength * environment.strength;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const i = row * cols + col;
        const v = light[i], movement = motion[i];
        const knit = col / cols, weft = row / rows;
        const rim = Math.min(1, Math.min(knit, 1 - knit, weft, 1 - weft) * 13);
        const wave = Math.sin(time * 1.65 + weft * 8 + knit * 6);
        const wake = calmer ? 0 : (movement + key * .72) * wave;
        const hue = 160 + v * 217 + movement * 53 + knit * 27 + air * 18 + key * (environment.key.note % 12) * 10;
        const luma = 55 + 28 * v + 13 * movement;
        const density = Math.floor(unit(v + movement * .28 + ((col + row) % 3) * .045) * (signs.length - .001));
        const glyph = density >= 2 && (col + 2 * row) % 5 < 2 ? "八"
          : (col + row) % 4 === 0 ? ".:+#%"[density] : signs[density];
        g.fillStyle = "hsla(" + hue + ",89%," + luma + "%," + (rim * unit(.32 + .55 * v + .25 * movement)) + ")";
        g.fillText(glyph, (col + .5) * dx + dx * .45 * wake, (row + .57) * dy - dy * .28 * wake);
      }
    }
    g.restore();
  });
}
