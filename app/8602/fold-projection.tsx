import { useEffect, useRef } from "react";
import { keyboardGesture } from "../860-multiversos/midi-projection";
import { useProjectionSignals } from "./projection-signals";

const inks = ["#9bf7ff", "#bbaaff", "#f785c7", "#61ffbc"];
const tiles = ["#bc3766", "#16877d", "#bb8138", "#48589d"];
// Two ordinary cubes joined by the fourth axis: 16 vertices and 32 edges.
const vertices = Array.from({ length:16 }, (_,i) => Array.from({ length:4 }, (_,axis) => (i & (1 << axis)) ? 1 : -1));
const edges = vertices.flatMap((_,i) => inks.flatMap((_,axis) => {
  const j = i ^ (1 << axis);
  return j > i ? [{ from:i, to:j, axis }] : [];
}));

export function FoldProjection({ paused, meter }:{ paused:boolean; meter:number }) {
  const surface = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  const state = useRef({ opening:0, energy:0, twist:0, firstBar:null as number|null });
  useEffect(() => {
    const canvas = surface.current, g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    let frame = 0, last = -Infinity;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const update = (stamp:number) => {
      if (!paused) frame = requestAnimationFrame(update);
      if (stamp - last < (reduced ? 70 : 32)) return;
      const dt = Math.min(.11, (stamp - last) / 1000);
      last = stamp;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio || 1, 1.5, 1600 / w);
      const pw = Math.round(w * scale), ph = Math.round(h * scale);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      g.setTransform(pw/w,0,0,ph/h,0,0);
      const f = signals.current, s = state.current;
      const strike = keyboardGesture(signals.midi, stamp, 2.7);
      if (!paused) {
        const sound = Math.min(1, f.rms * 3 + f.low * .58 + f.mid * .23);
        s.energy += (sound - s.energy) * (1 - Math.exp(-dt * 6));
        s.opening += (strike.strength - s.opening) * (1 - Math.exp(-dt * 16));
        s.twist += ((strike.note % 12 / 11 - .5) * s.opening - s.twist) * (1 - Math.exp(-dt * 9));
      }
      const limit = reduced ? .38 : 1;
      const t = reduced ? .72 : f.time * .24 + .72;
      const size = Math.min(w * .23, h * .305) * (1 + s.energy * .17);
      const cx = w * .50, cy = h * .49;
      const backdrop = g.createRadialGradient(cx,cy,0,cx,cy,Math.max(w,h)*.65);
      backdrop.addColorStop(0, "rgb(" + Math.round(11+s.energy*20) + ",19,44)");
      backdrop.addColorStop(1,"#060811");
      g.fillStyle = backdrop; g.fillRect(0,0,w,h);

      const transportBar = f.beats / Math.max(1,meter);
      if (s.firstBar === null && f.bpm > 0) s.firstBar = Math.floor(transportBar);
      const bar = transportBar - (s.firstBar ?? transportBar);
      g.save();
      g.translate(cx,cy);
      g.scale(size,size);
      for (let k = 0; k < tiles.length; k++) {
        const reveal = Math.max(0, Math.min(1, bar - k + .3));
        g.fillStyle=tiles[k]; g.globalAlpha=(.27+s.energy*.21)*reveal;
        const x=[-1.47,.57,-.91,.29][k], y=[-.73,-1.03,.36,.55][k];
        for (let row=0; row<6; row++) for (let col=0; col<10; col++) {
          if (col+row<3 || col+row>12 || (row*13+col*7+k)%17===0) continue;
          g.fillRect(x+col*.075,y+row*.075,.067,.067);
        }
      }
      g.restore();

      const a = t*.77 + .3 + s.twist*2.1*limit;
      const b = t*.53 - .45 + s.opening*.65*limit;
      const c = t*.40 + .33 - s.twist*.82*limit;
      const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c);
      const points = vertices.map(([x,y,z,q]) => {
        const xx = x*ca-q*sa, qq = (x*sa+q*ca)*cb+z*sb;
        const zz = z*cb-(x*sa+q*ca)*sb;
        const yy = y*cc-zz*sc, depth = y*sc+zz*cc;
        const perspective = .84 / (1.55 - (.24+.13*s.opening*limit)*qq - .18*depth);
        return [cx + xx*size*perspective, cy + yy*size*perspective];
      });
      const strokes = inks.map(() => new Path2D());
      for (const { from, to, axis } of edges) {
        const path = strokes[axis], [x,y] = points[from], [tx,ty] = points[to];
        path.moveTo(x,y); path.lineTo(tx,ty);
      }
      g.lineCap="round"; g.lineJoin="round";
      strokes.forEach((path, axis) => {
        const width = Math.max(2.3, Math.min(w,h)*.0056) * (1 + s.energy*.44 + s.opening*(axis===3 ? .64 : .27));
        g.strokeStyle=inks[axis]; g.globalAlpha=.14+s.energy*.11;
        g.lineWidth=width*3.3; g.stroke(path);
        g.globalAlpha=.75 + .24 * Math.max(s.energy,s.opening); g.lineWidth=width; g.stroke(path);
      });
      g.globalAlpha=1;
    };
    update(performance.now());
    return () => cancelAnimationFrame(frame);
  }, [signals, paused, meter]);
  return <canvas className="live-set-drawing goa-folds" ref={surface} aria-label="Teseracto luminoso con respuesta a la música y el teclado" role="img" />;
}
