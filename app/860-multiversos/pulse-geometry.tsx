"use client";
import { useEffect, useRef } from "react";

export const GEOMETRY_ENTRIES = [1, 3, 7, 9, 10, 13, 14, 17, 18, 19, 20] as const;
const pitches = [310, 580, 790, 135, 1170, 395, 980, 180, 660, 880, 1480];

export const BUILD_BEATS = GEOMETRY_ENTRIES[GEOMETRY_ENTRIES.length - 1];
export const geometryHue = (layer: number) => (36 + layer * 37) % 360;

export function geometryPoint(sides: number, vertex: number, side = 1): [number, number] {
  if (sides === 1 || vertex === 0 || vertex === sides) return [0, 0];
  const half = Math.PI / sides;
  const radius = side / (2 * Math.sin(half));
  const angle = (2 * vertex - 1) * half;
  return [radius * (Math.sin(angle) + Math.sin(half)), radius * (Math.cos(angle) - Math.cos(half))];
}

function strike(ctx: AudioContext, output: AudioNode, type: OscillatorType, frequency: number,
  end: number, peak: number, at: number, tail: number) {
  const voice = ctx.createOscillator(), env = ctx.createGain();
  voice.type = type;
  voice.frequency.setValueAtTime(frequency, at);
  voice.frequency.exponentialRampToValueAtTime(end, at + tail);
  env.gain.setValueAtTime(.0001, at);
  env.gain.exponentialRampToValueAtTime(peak, at + .004);
  env.gain.exponentialRampToValueAtTime(.0001, at + tail);
  voice.connect(env);
  env.connect(output);
  voice.onended = () => { voice.disconnect(); env.disconnect(); };
  voice.start(at);
  voice.stop(at + tail + .01);
}

export function playGeometryHit(ctx: AudioContext, output: AudioNode, layer: number, at: number,
  strength = 1, resonance = 0) {
  const pitch = pitches[layer], kick = layer === 3;
  const peak = kick ? .36 : layer === 0 ? .09 : .125;
  strike(ctx, output, layer % 3 === 1 ? "triangle" : "sine", pitch,
    kick ? 47 : pitch * .76, peak * strength, at, kick ? .25 : .09 + layer * .006);

  if (resonance < .025) return;
  const body = kick ? 79 : pitch * 1.42;
  const ring = kick ? 147 : pitch * 2.08;
  const color = strength * resonance;
  strike(ctx, output, "sine", body, body * .93, .061 * color, at, .16 + .065 * resonance);
  strike(ctx, output, "sine", ring, ring * .86, .031 * color, at, .062 + .039 * resonance);
}
export const FAN_BEATS = 32;
export function geometryStart(at: number, origin: number, beat: number) {
  return origin + Math.ceil((at-origin)/(16*beat)-0.00001)*16*beat;
}

export function PulseGeometry({cue, bpm, clock, output, paused, fan}: {
  cue: {context: AudioContext; beginsAt: number}; bpm: number;
  clock: (context: AudioContext) => number; output: AudioNode | null; paused: boolean; fan: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const surface = canvas.current;
    const pen = surface?.getContext("2d");
    if (!surface || !pen || paused || !output) return;
    const ctx = cue.context, beat = 60 / bpm, origin = clock(ctx);
    const start = fan ? origin + (Math.round((cue.beginsAt-origin)/beat)-BUILD_BEATS)*beat : geometryStart(cue.beginsAt,origin,beat);
    const bus = ctx.createGain();
    bus.connect(output);
    let next = Math.max(fan ? BUILD_BEATS : 0, Math.ceil((ctx.currentTime-start-.04)/beat));
    function schedule() {
      next = Math.max(next, Math.ceil((ctx.currentTime-start-.04)/beat));
      while ((fan || next<BUILD_BEATS) && start+next*beat < ctx.currentTime+.12) {
        const when = Math.max(ctx.currentTime,start+next*beat);
        GEOMETRY_ENTRIES.forEach((entry,i) => {
          const age = next+1-entry;
          if (age<0 || age%(i+1)!==0) return;
          playGeometryHit(ctx, bus, i, when);
        });
        next++;
      }
    }
    schedule();
    const timer = window.setInterval(schedule,25);
    let frame = 0;
    function draw() {
      if (!surface || !pen) return;
      const w=surface.clientWidth, h=surface.clientHeight, scale=Math.min(window.devicePixelRatio||1,2);
      if(surface.width!==Math.round(w*scale)||surface.height!==Math.round(h*scale)){
        surface.width=Math.round(w*scale); surface.height=Math.round(h*scale);
      }
      pen.setTransform(scale,0,0,scale,w*scale/2,h*scale/2);
      pen.globalAlpha=1; pen.shadowBlur=0; pen.lineJoin="round"; pen.lineCap="round";
      pen.fillStyle="#080b14"; pen.fillRect(-w/2,-h/2,w,h);
      const t=(ctx.currentTime-start)/beat+1, side=Math.min(w,h)*.126;
      GEOMETRY_ENTRIES.forEach((entry,i)=>{
        const age=t-entry, n=i+1;
        if(age<0)return;
        const phase=age%n, flash=Math.exp(-phase*beat*8);
        const color=i===0 ? "#fff7d1" : "hsl("+geometryHue(i)+" 84% 68%)";
        pen.strokeStyle=color; pen.fillStyle=color;
        const point=(j:number)=>{
          const [x,y]=geometryPoint(n,j,side);
          const open=fan ? (1-Math.cos(2*Math.PI*(t-1-BUILD_BEATS)/FAN_BEATS))/2 : 0;
          const angle=(i-1)*2*Math.PI/10*open;
          return [x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle)];
        };
        pen.beginPath(); pen.moveTo(0,0);
        for(let j=1;j<=n;j++){const p=point(j);pen.lineTo(p[0],p[1]);}
        pen.shadowColor=color; pen.shadowBlur=3+24*flash;
        pen.globalAlpha=.72+.28*flash; pen.lineWidth=Math.max(3.5,side*.045)+5*flash; pen.stroke();
        if(n>2 && flash>.1){pen.globalAlpha=.20*flash;pen.fill();}
        const j=Math.floor(phase), f=phase-j, a=point(j), b=point(j+1);
        pen.globalAlpha=1;pen.beginPath();
        pen.arc(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,(i===0?7:4)+6*flash,0,2*Math.PI);pen.fill();
      });
      frame=requestAnimationFrame(draw);
    }
    draw();
    return ()=>{clearInterval(timer);cancelAnimationFrame(frame);bus.disconnect();};
  },[cue,bpm,clock,output,paused,fan]);
  return <canvas ref={canvas} aria-label="Polirritmia geométrica de uno a once" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:2}}/>;
}
