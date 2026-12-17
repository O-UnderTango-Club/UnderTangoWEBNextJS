"use client";

import { useEffect, useRef, useState } from "react";
import s from "./studio.module.css";

export default function Waves({labels}:{labels:readonly [string,string]}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const [play,setPlay]=useState(false);
  const time=useRef(0);
  useEffect(()=>{
    const pref=matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>setPlay(!pref.matches);
    update();
    pref.addEventListener("change",update);
    return ()=>pref.removeEventListener("change",update);
  },[]);
  useEffect(()=>{
    const el=canvas.current;
    const ctx=el?.getContext("2d");
    if(!el || !ctx) return;
    let frame=0,last=0,visible=true,w=0,h=0,target=0,y=0;
    const pix=Math.min(1.5,window.devicePixelRatio||1);
    let seed=860;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const sparks=Array.from({length:520},()=>[random(),random(),random(),random()]);
    function paint(c:CanvasRenderingContext2D,t:number){
      c.clearRect(0,0,w,h);
      const curve=(u:number,v:number)=>
        h*(.71+.112*Math.sin(7.7*u-3.45+.38*Math.sin(t))+
          (.116+.072*Math.cos(9*u-1+t*.43))*v*Math.sin(5.75*u+.42*t)+
          .042*Math.sin(11*u-1.4*t+v*2)+y*Math.sin(Math.PI*u));
      const wave=c.createLinearGradient(0,0,w,0);
      wave.addColorStop(0,"#18efad00");wave.addColorStop(.26,"#0ec59c");
      wave.addColorStop(.47,"#7bffe0");wave.addColorStop(.62,"#ffdf9c");
      wave.addColorStop(.71,"#ff9255");wave.addColorStop(.88,"#50f2cb");wave.addColorStop(1,"#1ce8ab");
      c.strokeStyle=wave;c.fillStyle=wave;c.globalCompositeOperation="lighter";
      for(let n=0;n<46;n++){
        const v=n/22.5-1;
        c.beginPath();
        for(let q=0;q<=115;q++){
          const u=q/115;
          c.lineTo(w*u,curve(u,v));
        }
        c.globalAlpha=n%11===0?.59:.16+.11*Math.cos(n*.32+t);
        c.lineWidth=n%11===0?1.1:.78;
        c.stroke();
      }
      for(const [x,a,b,d] of sparks){
        const u=(x+t*.013*(1+a))%1;
        const py=curve(u,2*b-1)+(a-.5)*h*.56*d;
        c.globalAlpha=.24+.56*Math.pow(Math.sin(a*9+t),2);
        const r=.6+2*a*a;
        c.fillRect(u*w,py,r,r);
      }
      c.globalAlpha=1;
    }
    function tick(ms:number){
      if(!visible || !play)return;
      if(ms-last>=40){
        time.current+=Math.min(64,ms-last)*.00062;last=ms;
        y+=(target-y)*.1;paint(ctx!,time.current);
      }
      frame=requestAnimationFrame(tick);
    }
    const resize=()=>{
      w=el.clientWidth;h=el.clientHeight;
      el.width=Math.round(w*pix);el.height=Math.round(h*pix);
      ctx.setTransform(pix,0,0,pix,0,0);
      paint(ctx,time.current);
    };
    const move=(e:PointerEvent)=>{target=(e.clientY/innerHeight-.5)*.29};
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;cancelAnimationFrame(frame);
      if(visible && play)frame=requestAnimationFrame(tick);
    });
    const size=new ResizeObserver(resize);
    resize();observer.observe(el);size.observe(el);
    if(play)window.addEventListener("pointermove",move);
    return ()=>{observer.disconnect();size.disconnect();cancelAnimationFrame(frame);window.removeEventListener("pointermove",move)};
  },[play]);
  return <>
    <canvas ref={canvas} className={s.wave} aria-hidden="true"/>
    <button type="button" className={s.motion} aria-label={labels[+play]} title={labels[+play]} onClick={()=>setPlay(!play)}>
      <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true"><path d={play?"M4 2h2.5v12H4zM9.5 2H12v12H9.5z":"M4 2L14 8L4 14Z"}/></svg>
    </button>
  </>;
}
