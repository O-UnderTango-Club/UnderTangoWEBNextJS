import {drawVideoFrame,type ReadCameraEnvironment} from "./camera-interaction";
import { animateCamera, cameraStage, createCameraSampler, unit } from "./camera-visuals";

const originalHues=[46,65,91,138,218];
const reflectedHues=[182,206,231,268,301];
const fieldSize = 3600;

function fraction(value: number) {
  return value - Math.floor(value);
}

function grain(index: number) {
  return fraction(Math.sin(index * 24.726 + 4.197) * 41721.164);
}

export function drawWindCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, read: ReadCameraEnvironment, reflected=false) {
  const hues=reflected?reflectedHues:originalHues;
  const g = canvas.getContext("2d");
  const energyLayer = document.createElement("canvas");
  const layer = energyLayer.getContext("2d");
  const sample = createCameraSampler(video);
  if (!g || !layer || !sample) return;
  let glow: ImageData | undefined;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const particles = Array.from({ length: reflected ? 1600 : fieldSize }, (_, index) => ({
    x: grain(index * 4), y: grain(index * 4 + 1),
    inertia: grain(index * 4 + 2), group: index % hues.length,
  }));

  return animateCamera(video, canvas, read, (w, h, time, dt, environment) => {
    const stage = cameraStage(w, h);
    const cols = 144, rows = Math.max(34, Math.min(135, Math.round(cols * stage.height / stage.width)));
    if (!glow || glow.height !== rows) {
      energyLayer.width = cols;
      energyLayer.height = rows;
      glow = layer.createImageData(cols, rows);
    }
    const { light, motion } = sample(stage.width, stage.height, cols, rows, dt);
    const rgba = glow.data;
    const pulse = environment.audio.low * environment.strength;
    const strike = environment.key.strength * environment.strength;
    const phase = reduced ? 0 : time * .64;
    for (let row = 0; row < rows; row++) {
      const height = (row + .5) / rows;
      const bow = Math.sin(height * 11 - phase) * .028 + Math.sin(height * 6.5 + phase * .83) * .024;
      for (let col = 0; col < cols; col++) {
        const across = (col + .5) / cols;
        const shift = reduced ? 0 : bow * Math.sin(across * Math.PI) * (1 + pulse * .64);
        const sx = Math.max(0, Math.min(cols - 1, Math.round(col + shift * cols)));
        const center = row * cols + sx;
        const dx = light[row * cols + Math.min(cols - 1, sx + 1)] - light[row * cols + Math.max(0, sx - 1)];
        const dy = light[Math.min(rows - 1, row + 1) * cols + sx] - light[Math.max(0, row - 1) * cols + sx];
        const edge = unit((Math.abs(dx) + Math.abs(dy)) * 3.3);
        const wake = motion[center], tone = light[center];
        const seam = unit(Math.min(across, height, 1 - across, 1 - height) * 13);
        const ink = (row * cols + col) * 4;
        rgba[ink] = 32 + 63 * wake + 106 * edge;
        rgba[ink + 1] = 50 + 154 * edge + 48 * tone;
        rgba[ink + 2] = 139 + 93 * edge;
        rgba[ink + 3] = 255 * seam * unit(.71 * edge + .46 * wake + .20 * tone * tone);
      }
    }
    layer.putImageData(glow, 0, 0);

    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(stage.x, stage.y);
    const night = g.createRadialGradient(stage.width * .56, stage.height * .48, 0,
      stage.width * .56, stage.height * .48, stage.width * .68);
    night.addColorStop(0, "#182d49");
    night.addColorStop(.48, "#111932");
    night.addColorStop(.79, "rgba(12,16,28,.86)");
    night.addColorStop(1, "rgba(8,12,25,0)");
    g.fillStyle = night;
    g.fillRect(0, 0, stage.width, stage.height);

    g.save();
    g.globalAlpha=reflected?.80:.65;
    g.translate(stage.width,0);g.scale(-1,1);
    drawVideoFrame(g,video,stage.width,stage.height,stage.width,stage.height);
    g.restore();

    const ribbons = hues.map(() => new Path2D());
    for (const particle of particles) {
      const { x, y, inertia, group } = particle;
      const col = Math.floor(x * cols), row = Math.floor(y * rows), cell = row * cols + col;
      const current = motion[cell];
      const contour = light[row * cols + Math.min(cols - 1, col + 1)] - light[row * cols + Math.max(0, col - 1)];
      const flutter = Math.sin(x * 5 - y * 7 + phase + inertia * .75);
      const vx = .041 + inertia * .065 + current * .10 + flutter * .024 + pulse * .016;
      const vy = flutter * (.052 + .053 * current) - contour * .23 + (y - .5) * .019;
      if (!reduced) {
        particle.x = fraction(x + vx * dt);
        particle.y = fraction(y + vy * dt);
      }
      const fade = unit(Math.min(x, y, 1 - x, 1 - y) * 12);
      const edge = Math.min(1,Math.abs(x-.5)*2.5+Math.abs(y-.44)*1.3);
      const length = fade * (.036 + .109 * inertia + .161 * current) * (.36+.72*edge);
      const horizontal = x * stage.width, vertical = y * stage.height;
      const streak = ribbons[group];
      streak.moveTo(horizontal, vertical);
      streak.lineTo(horizontal + vx * length * stage.width, vertical + vy * length * stage.height);
    }

    g.lineCap = "round";
    for (let i = 0; i < ribbons.length; i++) {
      const tint = hues[i] + (reduced ? 0 : Math.sin(phase * .45 + i * .44) * 15);
      g.strokeStyle = "hsla(" + tint + ",88%,71%," + (.39 + i * .038 + pulse * .12) + ")";
      g.lineWidth = Math.max(.65, Math.min(2.3, stage.height * (.0021 + i * .00014)));
      g.stroke(ribbons[i]);
    }
    g.imageSmoothingEnabled = true;
    g.globalCompositeOperation = "screen";
    g.drawImage(energyLayer, 0, 0, stage.width, stage.height);
    const dx = stage.width / cols, dy = stage.height / rows;
    g.font = Math.max(9, dx * 2.7) + "px ui-monospace, monospace";
    g.textAlign = "center";
    for (let row = 3; row < rows - 3; row += 3) {
      for (let col = 3; col < cols - 3; col += 3) {
        const i = row * cols + col;
        const density = unit(light[i] * .73 + motion[i] * .55);
        if (density < .25 || (Math.abs(col/cols-.5)<.17 && Math.abs(row/rows-.42)<.24 && motion[i]<.35)) continue;
        const hue = hues[(Math.floor(col / 18) + Math.floor(row / 12)) % hues.length] + strike * 46;
        const shift = reduced ? 0 : Math.sin(row * .47 - phase + col * .15) * (1.3 + strike * 3);
        g.fillStyle = "hsla(" + hue + ",86%,74%," + (.21 + density * .49) + ")";
        g.fillText(".:+*#%"[Math.floor(density * 5.99)], (col + shift) * dx, row * dy);
      }
    }
    g.restore();
  });
}
