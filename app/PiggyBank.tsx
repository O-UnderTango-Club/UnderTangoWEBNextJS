"use client";

import {useEffect,useRef} from "react";

type Vec=[number,number,number];
type Face={v:Vec[];n:Vec;color:Vec};
const faces:Face[]=[];
const gold:Vec=[210,159,67],jade:Vec=[44,155,121],lightJade:Vec=[76,195,153],ink:Vec=[6,22,19];
function ellipse(center:Vec,r:Vec,color:Vec,rows=12,cols=18){
  const point=(a:number,b:number):Vec=>[center[0]+r[0]*Math.cos(a)*Math.cos(b),center[1]+r[1]*Math.sin(a),center[2]+r[2]*Math.cos(a)*Math.sin(b)];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a1=-Math.PI/2+Math.PI*j/rows,a2=-Math.PI/2+Math.PI*(j+1)/rows,b1=2*Math.PI*i/cols,b2=2*Math.PI*(i+1)/cols;
    const a=(a1+a2)/2,b=(b1+b2)/2;
    faces.push({v:[point(a1,b1),point(a2,b1),point(a2,b2),point(a1,b2)],n:[Math.cos(a)*Math.cos(b)/r[0],Math.sin(a)/r[1],Math.cos(a)*Math.sin(b)/r[2]],color});
  }
}
// A small original three-dimensional piggy bank, constructed from ellipsoid meshes.
ellipse([-.22,0,0],[.83,.58,.53],jade);
ellipse([.51,.12,0],[.46,.42,.39],lightJade);
ellipse([.87,.05,0],[.25,.23,.29],lightJade);
for(const z of [-.14,.14])ellipse([1.075,.075,z],[.055,.055,.048],ink,6,10);
for(const z of [-.32,.32]){
  ellipse([.59,.28,z],[.066,.075,.045],ink,7,12);
  ellipse([.62,.31,z*1.105],[.017,.018,.012],[230,253,222],5,8);
  ellipse([.38,.49,z*.70],[.15,.27,.105],lightJade,8,12);
  ellipse([.43,.52,z*.90],[.09,.16,.050],jade,7,10);
  for(const x of [-.66,.27])ellipse([x,-.48,z*.85],[.15,.27,.15],jade,8,12);
}
ellipse([-.32,.57,0],[.28,.023,.082],ink,6,18);
// Raised gold rim and hovering contribution coin.
ellipse([-.33,.83,0],[.185,.185,.042],gold,9,24);
ellipse([-.33,.83,.035],[.125,.125,.014],[255,216,120],8,20);
ellipse([-.33,.83,-.035],[.125,.125,.014],[255,216,120],8,20);
// A curled tail, built from overlapping little beads.
for(let i=0;i<12;i++){const a=i/11*Math.PI*1.9;ellipse([-1.02-.13*Math.sin(a),.03+.15*Math.cos(a),.11+.10*i/11],[.053,.053,.053],jade,5,8);}

export default function PiggyBank(){
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const node=canvas.current;if(!node)return;
    const ctx=node.getContext("2d");if(!ctx)return;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible=false,frame=0,last=0,angle=-.55;
    const draw=(rotation:number)=>{
      const W=node.width,H=node.height,scale=W*.235,ox=W*.50,oy=H*.57;
      const cos=Math.cos(rotation),sin=Math.sin(rotation),cc=Math.cos(.16),ss=Math.sin(.16);
      function rot(v:Vec):Vec{const x=v[0]*cos+v[2]*sin,z=-v[0]*sin+v[2]*cos;return [x,v[1]*cc-z*ss,v[1]*ss+z*cc];}
      ctx.clearRect(0,0,W,H);
      const glow=ctx.createRadialGradient(ox,H*.52,0,ox,H*.52,W*.46);
      glow.addColorStop(0,"rgba(143,244,204,.23)");glow.addColorStop(.68,"rgba(143,244,204,.06)");glow.addColorStop(1,"rgba(143,244,204,0)");
      ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
      ctx.fillStyle="rgba(0,0,0,.3)";ctx.beginPath();ctx.ellipse(ox,H*.80,W*.26,H*.045,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(143,244,204,.38)";ctx.lineWidth=W*.004;ctx.beginPath();ctx.ellipse(ox,H*.81,W*.30,H*.055,0,0,Math.PI*2);ctx.stroke();
      const rendered=faces.map(face=>{const n=rot(face.n),vs=face.v.map(rot),z=vs.reduce((x,v)=>x+v[2],0)/vs.length;return {n,vs,z,color:face.color};}).filter(f=>f.n[2]>0).sort((a,b)=>a.z-b.z);
      for(const f of rendered){
        const length=Math.hypot(...f.n)||1,nd=(f.n[0]*-.36+f.n[1]*.70+f.n[2]*.60)/length;
        const diffuse=.43+.66*Math.max(0,nd),shine=Math.pow(Math.max(0,nd),14)*65;
        const rgb=f.color.map(c=>Math.round(Math.min(255,c*diffuse+shine)));
        ctx.fillStyle=ctx.strokeStyle="rgb("+rgb.join(",")+")";ctx.lineWidth=.65;
        ctx.beginPath();f.vs.forEach((p,i)=>{const x=ox+p[0]*scale,y=oy-p[1]*scale;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.fill();ctx.stroke();
      }
      for(let i=0;i<8;i++){
        const a=i*2.399+rotation*.14,r=W*(.29+.07*(i%3)),x=ox+Math.cos(a)*r,y=H*.47+Math.sin(a)*r*.78;
        const pulse=.45+.5*(.5+.5*Math.sin(i*1.8+rotation*2)),sz=W*(.006+.005*(i%3));
        ctx.strokeStyle="rgba(249,225,146,"+pulse+")";ctx.lineWidth=Math.max(1,W*.003);ctx.beginPath();ctx.moveTo(x-sz,y);ctx.lineTo(x+sz,y);ctx.moveTo(x,y-sz);ctx.lineTo(x,y+sz);ctx.stroke();
      }
    };
    const tick=(now:number)=>{
      if(!visible||reduced.matches){frame=0;return;}
      if(now-last>=45){angle+=.031;draw(angle);last=now;}
      frame=requestAnimationFrame(tick);
    };
    const sync=()=>{if(frame)cancelAnimationFrame(frame);frame=0;draw(angle);if(visible&&!reduced.matches)frame=requestAnimationFrame(tick);};
    draw(angle);
    const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();},{threshold:.05});
    observer.observe(node);
    reduced.addEventListener("change",sync);
    return()=>{observer.disconnect();reduced.removeEventListener("change",sync);if(frame)cancelAnimationFrame(frame);};
  },[]);
  return <canvas ref={canvas} width={360} height={360} aria-hidden="true"/>;
}
