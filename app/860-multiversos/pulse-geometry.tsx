"use client";
import { useEffect, useRef } from "react";

const entries = [1, 3, 7, 9, 10, 13, 14, 17, 18, 19, 20];
const pitches = [310, 580, 790, 135, 1170, 395, 980, 180, 660, 880, 1480];

export const BUILD_BEATS = entries[entries.length - 1];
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
        entries.forEach((entry,i) => {
          const age = next+1-entry;
          if (age<0 || age%(i+1)!==0) return;
          const voice = ctx.createOscillator(), env = ctx.createGain();
          const kick = i===3, tail = kick ? .25 : .09+i*.006;
          voice.type = i%3===1 ? "triangle" : "sine";
          voice.frequency.setValueAtTime(pitches[i],when);
          voice.frequency.exponentialRampToValueAtTime(kick ? 47 : pitches[i]*.76,when+tail);
          env.gain.setValueAtTime(.0001,when);
          env.gain.exponentialRampToValueAtTime(kick ? .36 : i===0 ? .09 : .125,when+.004);
          env.gain.exponentialRampToValueAtTime(.0001,when+tail);
          voice.connect(env); env.connect(bus);
          voice.onended=()=>{voice.disconnect();env.disconnect();};
          voice.start(when); voice.stop(when+tail+.01);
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
      entries.forEach((entry,i)=>{
        const age=t-entry, n=i+1;
        if(age<0)return;
        const phase=age%n, flash=Math.exp(-phase*beat*8);
        const color=i===0 ? "#fff7d1" : "hsl("+((36+i*37)%360)+" 84% 68%)";
        pen.strokeStyle=color; pen.fillStyle=color;
        const point=(j:number)=>{
          if (n===1 || j===0 || j===n) return [0,0];
          const half=Math.PI/n;
          const radius=side/(2*Math.sin(half));
          const x=radius*(Math.sin((2*j-1)*half)+Math.sin(half));
          const y=radius*(Math.cos((2*j-1)*half)-Math.cos(half));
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
