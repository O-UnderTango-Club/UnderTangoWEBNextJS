import {useLayoutEffect, useRef} from "react";
import {keyboardGesture} from "../860-multiversos/midi-projection";
import {useProjectionSignals} from "./projection-signals";

const motifs = {
  51: "grain", 52: "mesh", 55: "field", 56: "pulse", 57: "swell", 58: "focus", 59: "ascent",
} as const;
type Scene = keyof typeof motifs;
type Motif = typeof motifs[Scene];
const turn = Math.PI * 2;
const clamp = (value:number) => Math.max(0, Math.min(1, value));
const ease = (value:number) => value * value * (3 - 2 * value);
const fraction = (value:number) => value - Math.floor(value);

export function hasInterludeCharge(scene:number|null): scene is Scene {
  return scene !== null && Object.prototype.hasOwnProperty.call(motifs,scene);
}

type Field = {left?:number;factor?:number;w:number; h:number; t:number; low:number; high:number; pitch:number; key:number; light:number; hue:number};
type Ink = CanvasRenderingContext2D;

function trace(g:Ink, f:Field, color:number, strength:number, width:number) {
  g.lineWidth = width * 3.4;
  g.strokeStyle = "hsla(" + color + ",91%,57%," + strength * .25 * f.light + ")";
  g.stroke();
  g.lineWidth = width;
  g.strokeStyle = "hsla(" + color + ",91%,76%," + strength * f.light + ")";
  g.stroke();
}

function grain(g:Ink, f:Field) {
  const magnetic = .12 + .35 * f.key;
  for (let family = 0; family < 3; family++) {
    g.fillStyle = "hsla(" + (f.hue + family * 22) + ",95%,76%," + f.light * (.43 + family * .16) + ")";
    g.beginPath();
    for (let i = family; i < 186; i += 3) {
      const u = fraction(Math.sin(i * 18.41 + 11) * 31827);
      const v = fraction(Math.sin(i * 42.77 + 73) * 12791);
      const angle = u * turn + f.t * .14;
      const radius = .18 + v * .39;
      const x = (u - .5) * f.w * (1 - magnetic) + Math.cos(angle) * f.w * radius * magnetic;
      const y = (v - .5) * f.h * .94 + Math.sin(angle * 3 + f.t) * f.h * (.028 + f.low * .052);
      const r = 1 + family * .46 + f.high * 1.3 + f.key * v * 2;
      g.moveTo(x + r, y); g.arc(x, y, r, 0, turn);
    }
    g.fill();
  }
}

function mesh(g:Ink, f:Field) {
  for (let strand = -7; strand <= 7; strand++) {
    g.beginPath();
    for (let col = -12; col <= 12; col++) {
      const u = col / 12;
      const fold = Math.sin(u * 5 + f.t * .7 + strand * .36);
      const y = (strand * .047 + fold * (.054 + f.low * .073) + .11 * u) * f.h;
      const x = (u * .47 + f.key * .055 * Math.sin(strand * .88 - f.pitch * 5)) * f.w;
      if (col === -12) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    trace(g, f, f.hue + strand * 3, .52 + Math.abs(strand / 7) * .27, 1.45 + f.key * 1.1);
  }
}

function field(g:Ink, f:Field) {
  for (let band = -6; band <= 6; band++) {
    const lean = band / 6;
    const cusp = Math.sin(lean * 1.6 + f.t * .46) * (.72 + f.low * .27);
    const pinch = (f.pitch - .5) * f.key * f.w * .26;
    g.beginPath();
    g.moveTo(-f.w * .48, f.h * (lean * .31 - .08));
    g.bezierCurveTo(-f.w * .16 + pinch, f.h * (.36 * cusp), f.w * .16 + pinch, f.h * (-.38 * cusp), f.w * .48, f.h * (-lean * .31 + .08));
    trace(g, f, f.hue + band * 7, .78, 1.55 + f.low + f.key);
  }
}

function pulse(g:Ink, f:Field) {
  const span = Math.min(f.w * .46, f.h * .62);
  for (let ring = 0; ring < 12; ring++) {
    const left=f.left??12;
    if(ring>=left)break;
    const phase = f.left!==undefined ? .48+(.5-.5*Math.cos((ring/12+f.t*.29)*turn)-.48)*Math.min(1,(left-1)/4) : fraction(ring / 12 + f.t * .29);
    const radius = (f.factor??1) * span * (.10 + phase * (.78 + f.low * .17));
    g.beginPath();
    for (let step = 0; step <= 48; step++) {
      const angle = step / 48 * turn;
      const crest = 1 + (.073 + f.key * .14) * Math.sin(5 * angle + f.t * 1.3 + f.pitch * turn);
      const x = radius * crest * Math.cos(angle) + (.5 - f.pitch) * f.key * span;
      const y = radius * crest * Math.sin(angle) * .57;
      if (step === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    trace(g, f, f.hue + phase * 72, .86 * Math.sin(phase * Math.PI)*Math.min(1,left-ring), 1.65 + f.low * 1.8);
  }
}

function swell(g:Ink, f:Field) {
  for (let strand = 0; strand < 16; strand++) {
    const phase = strand * .36 + f.t * .95;
    g.beginPath();
    for (let column = 0; column <= 42; column++) {
      const u = column / 42 - .5;
      const wall = Math.sin((u - (f.pitch - .5) * f.key * .54) * 9 + phase);
      const wake = Math.sin(u * 19 - phase * .64 + f.t);
      const crest = (wall * (.083 + f.low * .128) + wake * (.022 + f.high * .056)) * f.h;
      const y = (strand - 7.5) * f.h * .029 + crest;
      if (column === 0) g.moveTo(u * f.w, y);
      else g.lineTo(u * f.w, y);
    }
    trace(g, f, f.hue + strand * 5, .68 + f.key * .3, 1.55 + f.low * 1.65);
  }
}

function focus(g:Ink, f:Field) {
  const centerX = (f.pitch - .5) * f.key * f.w * .46;
  const centerY = f.h * (.08 - f.low * .12);
  for (let spoke = 0; spoke < 20; spoke++) {
    const angle = spoke * turn / 20 + f.t * .17;
    const inward = fraction(spoke * .18 - f.t * .56);
    const sweep = .14 + f.key * .3;
    const w = f.w * .48, h = f.h * .37;
    g.beginPath();
    g.moveTo(Math.cos(angle) * w, Math.sin(angle) * h);
    g.quadraticCurveTo(Math.cos(angle + sweep) * w * .40, Math.sin(angle + sweep) * h * .40,
      centerX + Math.cos(angle) * w * inward * .23, centerY + Math.sin(angle) * h * inward * .23);
    trace(g, f, f.hue + spoke * 3, .50 + inward * .50, 1.4 + f.key * 2.4);
  }
  const halo = Math.min(f.w,f.h) * (.085 + f.low * .045 + f.key * .09);
  const glow = g.createRadialGradient(centerX,centerY,0,centerX,centerY,halo);
  glow.addColorStop(0,"hsla(" + f.hue + ",92%,84%," + f.light * (.15 + .40 * f.key) + ")");
  glow.addColorStop(1,"transparent");
  g.fillStyle = glow;
  g.fillRect(centerX - halo,centerY - halo,2 * halo,2 * halo);
}

function ascent(g:Ink, f:Field) {
  for (let rail = 0; rail < 15; rail++) {
    const u = (rail - 7) / 7;
    const root = u * f.w * .49;
    const peak = (u * .105 + (f.pitch - .5) * f.key * .47) * f.w;
    const bend = Math.sin(rail * .84 + f.t * 1.2) * f.w * (.026 + f.low * .073);
    g.beginPath();
    g.moveTo(root, f.h * .43);
    g.quadraticCurveTo(root * .40 + bend, f.h * .13, peak, -f.h * .37);
    trace(g, f, f.hue + rail * 5, .67 + f.high * .32, 1.6 + f.key * 2);
    const phase = fraction(rail * .29 + f.t * .47);
    const relax = 1 - phase;
    const tipX = relax * relax * root + 2 * phase * relax * (root * .40 + bend) + phase * phase * peak;
    const tipY = (relax * relax * .43 + 2 * phase * relax * .13 - phase * phase * .37) * f.h;
    g.beginPath();
    g.arc(tipX, tipY, 2 + 2 * f.high + 2 * f.key, 0, turn);
    g.fillStyle = "hsla(" + (f.hue + rail * 5) + ",94%,83%," + f.light * .89 + ")";
    g.fill();
  }
}

const draw:Record<Motif,(g:Ink,f:Field)=>void> = {grain,mesh,field,pulse,swell,focus,ascent};

export function InterludeCharge({scene,clock,beginsAt,duration,paused}:{
  scene:Scene;clock:AudioContext;beginsAt:number;duration:number;paused:boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  const memory = useRef({low:0,high:0,pitch:.5,key:0});
  const motif = motifs[scene];

  useLayoutEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, last = -Infinity;

    function paint(stamp:number, resize = false) {
      if (!resize && stamp - last < (reduced ? 95 : 31)) return;
      const w = canvas!.clientWidth, h = canvas!.clientHeight;
      if (!w || !h) return;
      last = stamp;
      const elapsed = Math.max(0, clock.currentTime - beginsAt);
      const p = clamp(elapsed / Math.max(1, duration));
      const drive = signals.current;
      const hit = keyboardGesture(signals.midi, stamp, 3.1);
      const state = memory.current;
      if (!paused) {
        state.low += (clamp(drive.low * .84 + drive.rms * 2.3) - state.low) * .18;
        state.high += (clamp(drive.high * .71 + drive.mid * .37) - state.high) * .18;
        if (hit.strength > .03) state.pitch += (clamp((hit.note - 36) / 60) - state.pitch) * .30;
        state.key += ((reduced ? .32 : 1) * hit.strength - state.key) * .35;
      }
      const scale = Math.min(devicePixelRatio || 1, 1.4, 1500 / w);
      const pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(h * scale));
      if (canvas!.width !== pw || canvas!.height !== ph) {
        canvas!.width = pw;
        canvas!.height = ph;
      }
      const art = g!;
      art.setTransform(pw / w,0,0,ph / h,pw * .5,ph * .49);
      art.clearRect(-w / 2,-h / 2,w,h);
      art.lineJoin = "round";
      art.lineCap = "round";
      const quote=window.b860 && motif==="pulse" && canvas!.closest(".show-reprise");
      const cue=quote ? Number(document.querySelector(".zero-layout")?.getAttribute("data-actual")):0;
      const breath= !quote?1:cue===94 ? (1-ease(clamp(p*1.35))) : cue===88 ? .035+.85*state.key+.22*state.low : cue>=108 ? .01 : .23+.56*state.key;
      const amount=clamp(breath);
      const intensity = .50 + (scene - 51) * .05 + p * .08;
      const entry = .46 + .54 * ease(clamp(elapsed / .85));
      const exit = scene === 59 ? .70 + .30 * ease(clamp((duration - elapsed) / .85)) : 1;
      draw[motif](art, {
        left:quote?1+11*amount:undefined, factor:quote?.17+.83*amount:1,
        w,h,t:elapsed * (reduced ? .2 : .72 + (scene - 51) * .08),
        low:state.low,high:state.high,pitch:state.pitch,key:state.key,
        light:(quote?.44+amount*.56:1) * clamp((intensity + .19 * state.low + .15 * state.key) * entry * exit),
        hue:184 + (scene - 51) * 17 + state.key * (32 + state.pitch * 32),
      });
    }

    function animate(stamp:number) {
      paint(stamp);
      frame = requestAnimationFrame(animate);
    }
    const resize = new ResizeObserver(() => paint(performance.now(), true));
    resize.observe(canvas);
    paint(performance.now(), true);
    if (!paused) frame = requestAnimationFrame(animate);
    return () => {cancelAnimationFrame(frame); resize.disconnect();};
  }, [beginsAt,clock,duration,motif,paused,scene,signals]);

  return <canvas ref={ref} data-interlude-visual={motif} aria-hidden="true"
    style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none"}} />;
}
