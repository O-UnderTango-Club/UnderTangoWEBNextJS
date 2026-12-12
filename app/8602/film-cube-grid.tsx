import { useEffect, useRef } from "react";
import { useProjectionSignals } from "./projection-signals";

const palette = [177, 199, 212, 227, 245, 258, 276, 296, 315, 335, 36, 162];
const life = 1.55;
const unit = (value:number) => Math.min(1, Math.max(0, value));

function square(g:CanvasRenderingContext2D, x:number, y:number, size:number, lift:number, hue:number, light:number, side:number) {
  const half = size * .5;
  if (lift > .25) {
    const vx = side * lift * .60, vy = -lift;
    g.beginPath();
    g.moveTo(x-half,y-half); g.lineTo(x-half+vx,y-half+vy); g.lineTo(x+half+vx,y-half+vy);
    g.lineTo(x+half,y-half); g.closePath();
    g.fillStyle = "hsla(" + hue + ",94%,75%," + (.30 + light * .61) + ")";
    g.fill(); g.stroke();
    const edge = x + half * side;
    g.beginPath();
    g.moveTo(edge,y-half); g.lineTo(edge+vx,y-half+vy); g.lineTo(edge+vx,y+half+vy);
    g.lineTo(edge,y+half); g.closePath();
    g.fillStyle = "hsla(" + hue + ",88%,44%," + (.31 + light * .56) + ")";
    g.fill(); g.stroke();
  }
  g.fillStyle = "hsla(" + hue + ",90%," + (16 + 35 * light) + "%," + (.40 + .51 * light) + ")";
  g.fillRect(x-half,y-half,size,size);
  g.strokeRect(x-half,y-half,size,size);
  if (light > .27) {
    g.strokeRect(x-half+size*.15,y-half+size*.15,size*.70,size*.70);
    g.fillStyle = "hsla(" + hue + ",100%,88%," + (.30 + .62 * light) + ")";
    g.fillRect(x-size*.085,y-size*.085,size*.17,size*.17);
  }
}

export function FilmCubeGrid({ paused }:{ paused:boolean }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  useEffect(() => {
    const canvas = surface.current, g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const view = canvas, context = g;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, previous = -Infinity;
    function paint(stamp:number) {
      if (!paused) frame = requestAnimationFrame(paint);
      if (stamp - previous < (reduced ? 55 : 25)) return;
      previous = stamp;
      const w = view.clientWidth, h = view.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio || 1, 1.5, 1520 / w);
      const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
      if (view.width !== pw || view.height !== ph) { view.width = pw; view.height = ph; }
      context.setTransform(pw / w, 0, 0, ph / h, 0, 0);
      context.clearRect(0, 0, w, h);

      const film = view.parentElement?.querySelector<HTMLVideoElement>("video.scene-film");
      const aspect = film?.videoWidth && film.videoHeight ? film.videoWidth / film.videoHeight : 9 / 16;
      const flank = (w - Math.min(w, aspect * h)) / 2;
      if (flank < 12) return;
      const now = stamp / 1000;
      const hits = (signals.midi.current?.notes ?? []).filter(hit => now - hit.at < life);
      const cols = Math.max(2, Math.min(9, Math.round(flank / 43)));
      const rows = Math.max(6, Math.min(14, Math.round(h / 46)));
      const dx = flank / cols, dy = h * .82 / rows;
      const ambient = unit(signals.current.rms * 1.8);
      for (const side of [-1, 1]) {
        const left = side === -1 ? 0 : w - flank, origin = left + flank / 2;
        context.save();
        context.beginPath(); context.rect(left,0,flank,h); context.clip();
        const veil = context.createLinearGradient(left,0,left+flank,0);
        veil.addColorStop(side === -1 ? 0 : 1, "rgba(6,26,49,.88)");
        veil.addColorStop(side === -1 ? 1 : 0, "rgba(23,11,47,.58)");
        context.fillStyle = veil; context.fillRect(left,0,flank,h);
        const sparks = hits.map(hit => {
          const key = hit.note - 36;
          return { x: Math.abs(key * 5 + (side === -1 ? 0 : 3)) % cols,
            y: (1 - unit(key / 65)) * (rows - 1), age: Math.max(0, now - hit.at),
            weight: hit.velocity * ((key % 2 === 0) === (side === -1) ? 1 : .80),
            hue: palette[hit.note % palette.length] };
        });
        for (const spark of sparks) {
          const opacity = spark.weight * Math.sin(Math.PI * unit(spark.age / life)) ** .72;
          const glow = context.createRadialGradient(origin,h*.12+spark.y*dy,0,origin,h*.12+spark.y*dy,Math.max(12,flank*.91));
          glow.addColorStop(0,"hsla(" + spark.hue + ",95%,62%," + opacity * .25 + ")");
          glow.addColorStop(1,"rgba(0,0,0,0)");
          context.fillStyle=glow; context.fillRect(left,0,flank,h);
        }
        for (let row = 0; row < rows; row++) {
          for (let column = 0; column < cols; column++) {
            let energy = 0, hue = side === -1 ? 192 + column * 7 : 265 + column * 7;
            for (const spark of sparks) {
              const d = Math.hypot(column - spark.x, (row - spark.y) * .72);
              const source = Math.exp(-d * 1.35) * Math.exp(-spark.age * 3.4);
              const ring = Math.exp(-((d - spark.age * 7.5) ** 2) / .91) * Math.exp(-spark.age * 2.5) * .64;
              const value = spark.weight * Math.max(source, ring);
              if (value > energy) { energy = value; hue = spark.hue; }
            }
            const stagger = row / Math.max(1, rows - 1);
            const x = origin + (column + .5 - cols / 2) * dx * (.77 + stagger * .19);
            const y = h * .101 + (row + .5) * dy;
            const light = unit(.045 + ambient * .14 + energy * 1.8);
            const size = Math.min(dx, dy) * (.61 + light * .31);
            context.strokeStyle = "hsla(" + hue + ",92%,80%," + (.14 + light * .81) + ")";
            context.lineWidth = Math.max(.7, Math.min(dx,dy) * (.016 + light * .042));
            const lift = Math.min(dx, dy) * light ** 1.5 * (reduced ? .30 : 1.1);
            square(context,x,y - lift * .38,size,lift,hue,light,side);
          }
        }
        context.restore();
      }
    }
    paint(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [paused, signals]);
  return <canvas className="live-set-drawing film-cube-grid" ref={surface} role="img" aria-label="Cuadrícula lateral que se despliega en cubos al tocar el teclado" />;
}
