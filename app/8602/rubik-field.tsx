import {useEffect,useRef} from "react";
import {MATRIX_ORDER,type CubeKey} from "../860-multiversos/extended-scenes";
import {useProjectionSignals} from "./projection-signals";
import {cubeConnections,cubeNoteHue,drawCubeConnections,rememberCubeAnchor,type CubeAnchors} from "../860-multiversos/rubik-connections";

type V = [number,number,number];
type Tile = {center:V; corners:V[]; normal:V; address:number; color:number};
const palette=["#f3e8cb","#ef5532","#f2bd32","#218969","#326dba","#bd3746"];
const faces:V[]=[[0,0,1],[1,0,0],[0,1,0],[0,0,-1],[-1,0,0],[0,-1,0]];
const moves=[[0,1,1],[1,-1,-1],[2,1,1],[1,1,1]] as const;
function rotate(v:V,axis:number,angle:number):V {
  const out:V=[...v], i=(axis+1)%3,j=(axis+2)%3;
  out[i]=v[i]*Math.cos(angle)-v[j]*Math.sin(angle);
  out[j]=v[i]*Math.sin(angle)+v[j]*Math.cos(angle);
  return out;
}
function solved():Tile[] {
  return faces.flatMap((n,face)=>Array.from({length:9},(_,k)=>{
    const axis=n.findIndex(x=>x!==0), u=(axis+1)%3,v=(axis+2)%3;
    const point=(dx:number,dy:number):V=>{
      const p:V=[0,0,0]; p[axis]=1.5*n[axis]; p[u]=k%3-1+dx; p[v]=Math.floor(k/3)-1+dy; return p;
    };
    return {center:point(0,0),normal:n,corners:[point(-.5,-.5),point(.5,-.5),point(.5,.5),point(-.5,.5)],
      address:(face%3)*9+MATRIX_ORDER[k],color:face};
  }));
}
function turn(tiles:Tile[],index:number,amount:number) {
  const [axis,side,sign]=moves[index];
  return tiles.map(t=>{
    if(t.center[axis]*side<.9)return t;
    const spin=(p:V)=>rotate(p,axis,amount*sign*Math.PI/2);
    return {...t,center:spin(t.center),normal:spin(t.normal),corners:t.corners.map(spin)};
  });
}
const stages=[solved()];
for(let i=0;i<moves.length;i++)stages.push(turn(stages[i],i,1));
const project=(p:V)=>[(p[0]-p[2])*.866,(p[0]+p[2])*.5-p[1]];
export type RubikNotes = {keys:CubeKey[][][]; live:{current:number[][]}};
export type RubikExit = {cue:{context:AudioContext;beginsAt:number}; at:number; duration:number};
export function RubikField({keys,live,playback,paused,clock,cueNumber,exit,onEnd,exiting,crystal=false,enchanted=false}:RubikNotes & {playback:(now:number)=>Set<number>;paused:boolean;clock:AudioContext;cueNumber:number; exit:RubikExit|null; exiting:boolean; crystal?:boolean; enchanted?:boolean; onEnd:()=>void}){
  const ref=useRef<HTMLCanvasElement>(null);
  const elapsedTime=useRef(0);
  const {current:audio}=useProjectionSignals();
  const look=cubeConnections(cueNumber);
  const current=useRef({keys,live,playback,paused,exit,onEnd,look});
  current.current={keys,live,playback,paused,exit,onEnd,look};
  useEffect(()=>{
    const canvas=ref.current,ctx=canvas?.getContext("2d",{alpha:false});
    if(!canvas||!ctx)return;
    const sheets=Array.from({length:3},()=>document.createElement("canvas"));
    for(const sheet of sheets){sheet.width=192;sheet.height=208;}
    const pens=sheets.map(s=>s.getContext("2d")!);
    const finishes=pens.map(pen=>{
      if(!crystal)return palette;
      return ["#5894b7","#858fb5","#69acb8","#68849d","#aa9aba","#78a997"].map(tint=>{
        const sheen=pen.createLinearGradient(45,25,147,183);
        if(enchanted){sheen.addColorStop(0,"#0a1220");sheen.addColorStop(.32,"#243346");sheen.addColorStop(.42,tint);sheen.addColorStop(.45,"#edfaff");sheen.addColorStop(.49,"#344156");sheen.addColorStop(.8,"#152136");sheen.addColorStop(1,tint);return sheen;}
        sheen.addColorStop(0,"#273748");sheen.addColorStop(.37,tint);
        sheen.addColorStop(.49,"#e2f6ff");sheen.addColorStop(.55,tint);sheen.addColorStop(1,"#334454");
        return sheen;
      });
    });
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let dirty=true;
    let sounding=new Set<number>();
    const sparks:{x:number;y:number;at:number;hue:number}[]=[];
    const resize=()=>{
      dirty=true;
      const box=canvas.getBoundingClientRect();
      const scale=Math.min(1,1280/Math.max(1,box.width),800/Math.max(1,box.height));
      canvas.width=Math.max(1,Math.round(box.width*scale)); canvas.height=Math.max(1,Math.round(box.height*scale));
    };
    const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
    let frame=0,last=-100,previous=clock.currentTime;
    let lastNotes:RubikNotes["live"]["current"]|undefined, lastKeys:typeof keys|undefined, lastLook:typeof look;
    let lastPaused=false, energy=0;
    const draw=(stamp:number)=>{
      frame=requestAnimationFrame(draw);
      if(document.hidden || stamp-last<1000/26)return;
      last=stamp;
      const now=clock.currentTime;
      const {keys,live,look,playback,paused,exit:fade,onEnd}=current.current;
      const played=live.current;
      const opacity=fade ? Math.max(0,Math.min(1,1-(now-fade.at)/fade.duration)) : 1;
      canvas.style.opacity=String(opacity);
      if(opacity===0){cancelAnimationFrame(frame);onEnd();return;}
      if(!paused)elapsedTime.current+=Math.max(0,now-previous);
      previous=now;
      if(paused && lastPaused && !dirty && lastNotes===played && lastKeys===keys && lastLook===look)return;
      dirty=false;lastNotes=played;lastKeys=keys;lastLook=look;lastPaused=paused;
      const sound=look?.power && !paused ? Math.min(1,audio.rms*4.8+audio.attack*.42) : 0;
      energy+=(sound-energy)*.31;
      const phase=reduced.matches?0:(elapsedTime.current%5.4)/5.4;
      // Start scattered, settle in unison, then unwind into the next cycle.
      const spread=phase<.48?(1+Math.cos(Math.PI*phase/.48))/2:
        phase<.66?0:(1-Math.cos(Math.PI*(phase-.66)/.34))/2;
      const progress=spread*moves.length, stage=Math.min(moves.length-1,Math.floor(progress));
      const tiles=turn(stages[stage],stage,progress-stage).filter(t=>
        t.normal[0]+t.normal[1]+t.normal[2]>.001).sort((a,b)=>
        a.center[0]+a.center[1]+a.center[2]-b.center[0]-b.center[1]-b.center[2]);
      const replay=playback(now);
      const spectral=look?.palette==="spectrum";
      const colorPitch=spectral ? played.flat().at(-1) ?? replay.values().next().value : undefined;
      const tint=colorPitch===undefined ? null : `hsl(${cubeNoteHue(colorPitch)} 95% 67% / ${.1+.2*energy})`;
      const lit: {hz:number;x:number;y:number}[][]=[[],[],[]];
      for(let track=0;track<3;track++){
        const pen=pens[track], notes=played[track];
        pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,192,208);
        pen.setTransform(29,0,0,29,96,104);pen.lineJoin="round";
        for(const t of tiles){
          const frequency=keys[track][Math.floor(t.address/9)][t.address%9].frequency;
          const active=notes.includes(frequency) || replay.has(frequency);
          pen.beginPath();t.corners.forEach((p,i)=>{const [x,y]=project(p);if(i===0)pen.moveTo(x,y);else pen.lineTo(x,y);});pen.closePath();
          if(active && (look || enchanted)){const [x,y]=project(t.center);lit[track].push({hz:frequency,x,y});}
          if(active){
            pen.fillStyle=spectral ? `hsl(${cubeNoteHue(frequency)} 100% ${71+energy*15}%)` :
              enchanted ? `hsl(${(frequency*.7+elapsedTime.current*62)%360} 96% 84%)` : crystal ? "#edffff" : "#ffffdb";
          } else pen.fillStyle=finishes[track][(t.color+track*2)%6];
          pen.fill();
          if(!active && (tint || notes.length)){
            pen.fillStyle=tint ?? (crystal?"rgba(196,245,255,.17)":"rgba(255,237,172,.22)");pen.fill();
          }
          pen.strokeStyle=crystal?(active?"#c7ffff":"#90b0c2"):(active?"#ffd34d":"#11141a");pen.lineWidth=active?.11:.07;pen.stroke();
        }
      }
      const w=canvas.width,h=canvas.height, unit=Math.max(w/7,h/5);
      ctx.fillStyle="#14151c";ctx.fillRect(0,0,w,h);
      const anchors:CubeAnchors=new Map();
      const sparkAnchors=new Map<number,{x:number;y:number;distance:number}>();
      for(let row=-3;row<=3;row++)for(let col=-4;col<=4;col++){
        const track=((col+row)%3+3)%3;
        const x=w/2+(col+(Math.abs(row)%2)*.5)*unit;
        const y=h/2+row*unit*.86;
        const seed=col*2.18+row*3.76;
        ctx.save();ctx.translate(x+Math.sin(seed)*unit*.55*spread,y+Math.cos(seed)*unit*.48*spread);
        ctx.rotate(Math.sin(seed+track)*.43*spread);
        const width=unit*1.27;
        ctx.drawImage(sheets[track],-width/2,-width*104/192,width,width*208/192);
        if(lit[track].length){
          const matrix=ctx.getTransform();
          for(const tile of lit[track]){
            const px=tile.x*29*width/192, py=tile.y*29*width/192;
            const sx=matrix.a*px+matrix.c*py+matrix.e, sy=matrix.b*px+matrix.d*py+matrix.f;
            if(sx<0 || sy<0 || sx>w || sy>h)continue;
            if(look)rememberCubeAnchor(anchors,tile.hz,(row+3)*9+col+4,sx,sy,w,h);
            if(enchanted){
              const distance=(sx-w/2)**2+(sy-h/2)**2;
              if(distance<(sparkAnchors.get(tile.hz)?.distance??Infinity))sparkAnchors.set(tile.hz,{x:sx,y:sy,distance});
            }
          }
        }
        ctx.restore();
      }
      if(enchanted){
        const t=elapsedTime.current;
        for(const [hz,p] of sparkAnchors)if(!sounding.has(hz))sparks.push({x:p.x/w,y:p.y/h,at:t,hue:hz*.7});
        sounding=new Set(sparkAnchors.keys());
        while(sparks.length && (t-sparks[0].at>.8 || sparks.length>32))sparks.shift();
        ctx.save();ctx.globalCompositeOperation="lighter";
        for(const spark of sparks){
          const age=t-spark.at,life=1-age/.8;
          for(let k=0;k<(reduced.matches?1:12);k++){
            const angle=k*2.4+spark.hue,rad=reduced.matches?0:unit*(.035+age*(.15+(k%4)*.075));
            const x=spark.x*w+Math.cos(angle)*rad,y=spark.y*h+Math.sin(angle)*rad-age*unit*.12;
            ctx.fillStyle=`hsla(${spark.hue+k*24+age*80} 100% 80% / ${life})`;
            const radius=(1+k%3)*life;ctx.fillRect(x-radius,y,radius*2,1.4);ctx.fillRect(x,y-radius,1.4,radius*2);
          }
        }
        ctx.restore();
      }
      if(look)drawCubeConnections(ctx,look,anchors,elapsedTime.current,energy,reduced.matches);
    };
    frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();};
  },[audio,clock,crystal,enchanted]);
  return <canvas ref={ref} role="img" aria-label="Mosaico de cubos de Rubik que se arman y responden a las notas" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:exiting?4:0}}/>;
}
