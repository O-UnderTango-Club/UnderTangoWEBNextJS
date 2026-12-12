"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { CLIP_FRAME_COUNT, CLIP_HEIGHT, CLIP_MILLISECONDS, CLIP_WIDTH, decodeClip, frameAt } from "../860-multiversos/audience-clips";
import { asciiGrid, configureAscii, portraitGlyphs } from "../860-multiversos/ascii-grid";
import { drawOptics, drawPanels, drawTraces, scoreCameraProfile } from "./camera-sequence";
import { unit } from "./camera-visuals";
import { keyboardGesture } from "../860-multiversos/midi-projection";
import { useProjectionSignals, type ProjectionSignals } from "./projection-signals";

type Clip = {id: string; frames: readonly string[]};
type Props = {
  clips: readonly Clip[];
  scene: number | null; // Visible number in the score, not the stable ID.
  clock: AudioContext | null;
  paused: boolean;
  interaction?: number;
  windowed?: boolean;
  accented?: boolean;
  onFinish: (id:string) => void;
};
type Display = Omit<Props, "clips"> & {signals: ProjectionSignals};
type Ink = CanvasRenderingContext2D;
const w = CLIP_WIDTH, h = CLIP_HEIGHT;
const turns = 3, limit = 3;
const breeze = [46,65,91,138,218], reflection = [182,206,231,268,301];
const winds = (scene:number|null) => scene === 76 || scene === 83 || scene === 86;
const angle = Math.PI * 2;
const geometry = new Map([[78,"cobalto"],[79,"cristal"],[80,"papel"],[82,"flor"]]);

function lookName(scene:number|null) {
  if (winds(scene)) return scene === 83 ? "viento" : "viento de luz";
  return geometry.get(scene ?? 0) ?? scoreCameraProfile(scene).name;
}

// The scene's camera is off in these four cues. Carry the animated motif
// around the border of the submitted image instead of obscuring the face.
function trim(g:Ink, scene:number|null, t:number, power:number) {
  g.save();
  g.lineWidth = 1.7;
  for (let k=0;k<16;k++) {
    const side = k%2, x = (side ? w-1 : 1), y = (Math.floor(k/2)+.5)*h/8;
    const s = .5+.5*Math.cos(t*1.7+k*.73), r = 4+7*s+6*power;
    g.save();
    g.translate(x,y); if(side) g.scale(-1,1);
    g.strokeStyle = "hsla("+((scene===82?315:scene===80?42:204)+k*3)+",87%,75%,.85)";
    g.beginPath();
    if(scene===78) {
      g.moveTo(0,-11);g.lineTo(r,-11);g.lineTo(r,1);g.lineTo(2*r,1);g.lineTo(2*r,10);
    } else if(scene===80) {
      g.moveTo(0,-18);g.lineTo(2*r,-13);g.lineTo(3,1);g.lineTo(2*r,11);g.lineTo(0,18);
    } else if(scene===79) {
      for(let i=0;i<=6;i++) g.lineTo(8+r*Math.cos(i*angle/6),r*Math.sin(i*angle/6));
    } else {
      for(let i=0;i<5;i++) {
        g.moveTo(4,0);g.ellipse(4+r*.7,0,r*.7,3.4,0,0,angle);g.rotate(angle/5);
      }
    }
    g.stroke();
    g.restore();
  }
  g.restore();
}

function buffer(width:number,height:number,reading=false) {
  const canvas=document.createElement("canvas");
  canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext("2d",{willReadFrequently:reading});
  if (!ctx) throw new Error("El navegador no pudo preparar la imagen");
  return ctx;
}

// One optical buffer per clip, and a small luminance sample per new JPEG.
// No MediaStream or camera is opened. Playback runs from the score clock.
function makePainter(g:Ink) {
  const source=buffer(w,h), trail=buffer(w,h);
  const grid=asciiGrid(w,h,7.3);
  const {cols,rows,dx,dy}=grid, sampler=buffer(cols,rows,true);
  const light=new Float32Array(cols*rows), motion=new Float32Array(cols*rows);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let previous:HTMLImageElement|null=null;
  let music=0, last=0, priorScene:number|null=null, profile=scoreCameraProfile(null);
  return (image:HTMLImageElement, stamp:number, elapsed:number, display:Display) => {
    const {scene,signals,windowed}=display;
    const accented=display.accented ?? (window as Window & {b860?:boolean}).b860 ?? true;
    if (scene!==priorScene) {profile=scoreCameraProfile(scene);priorScene=scene;}
    if (previous!==image) {
      if (previous) trail.drawImage(source.canvas,0,0);
      source.drawImage(image,0,0,w,h);
      if (!previous) trail.drawImage(source.canvas,0,0);
      sampler.drawImage(image,0,0,cols,rows);
      const rgb=sampler.getImageData(0,0,cols,rows).data;
      for (let i=0,p=0;i<light.length;i++,p+=4) {
        const luminance=(.2126*rgb[p]+.7152*rgb[p+1]+.0722*rgb[p+2])/255;
        motion[i]=previous ? unit(Math.abs(luminance-light[i])*3.2) : 0;
        light[i]=luminance;
      }
      previous=image;
    }
    const audio=signals.current, key=keyboardGesture(signals.midi,stamp,3.7);
    const strength=unit((display.interaction ?? 60)/100);
    const wind=winds(scene), hues=wind ? scene===83 ? breeze : reflection : profile.hues;
    const t=reduced ? .6 : elapsed*.001;
    const dt=Math.min(.12,(elapsed-last)/1000); last=elapsed;
    music+=(unit(audio.rms*2.8+audio.low*.44)-music)*(1-Math.exp(-dt*7.5));
    const gesture=unit(strength*(.54*music+.65*key.strength+.22*audio.attack));
    const drive=reduced ? .24 : unit((accented ? .42 : .24)+(accented ? 1.12 : 1)*gesture);
    const ink=hues[0]+(key.note%12)*7*key.strength*strength;
    const ascii=Math.min(.68, windowed ? Math.max(.58,profile.ascii) : profile.ascii);
    const look={...profile,ascii};
    g.fillStyle="#070c19";g.fillRect(0,0,w,h);
    drawOptics(g,source.canvas,trail.canvas,w,h,t,look,drive,ink);
    if (profile.optic==="panels") drawPanels(g,w,h,{audio,key,strength,image:null},look);
    if (profile.optic==="ribbons" || profile.optic==="contour")
      drawTraces(g,light,motion,grid,t,look,drive,ink);
    if (wind) {
      // Sparse, contour-guided version of the wind field for 384 x 288 tiles.
      g.save();g.lineCap="round";g.globalCompositeOperation="screen";
      for(let group=0;group<hues.length;group++) {
        g.beginPath();
        for (let i=cols+1+group;i<light.length-cols-1;i+=hues.length) {
          const col=i%cols, row=Math.floor(i/cols);
          if(!col || col===cols-1) continue;
          const edge=light[i+1]-light[i-1], v=motion[i];
          const drift=Math.sin(col*.39+row*.82-t*1.9);
          const x=col*dx+drift*3, y=row*dy-drift*3;
          if (Math.abs(x/w-.5)<.22 && Math.abs(y/h-.45)<.26) continue;
          const length=(.35+Math.abs(edge)+v)*(.7+drive)*dx*2.2;
          g.moveTo(x,y);g.lineTo(x+length,y+length*(drift*.3-edge*.88));
        }
        g.strokeStyle="hsla("+hues[group]+",88%,71%,"+(.39+.23*drive)+")";
        g.lineWidth=1+.5*drive;g.stroke();
      }
      g.restore();
    }
    if (ascii>0) {
      g.save();configureAscii(g,dx,dy);
      g.globalAlpha=accented ? .85 : .72;
      const inks=hues.map(hue=>Array.from({length:8},(_,n)=>
        "hsl("+(hue+ink-hues[0])+","+(70+n*3)+"%,"+(32+n*8.2)+"%)"));
      for(let row=0;row<rows;row++) for(let col=0;col<cols;col++) {
        const u=(col+.5)/cols, v=(row+.5)/rows, i=row*cols+col;
        const level=unit(light[i]+motion[i]*.055+strength*audio.spectrum[Math.floor(u*audio.spectrum.length)]*.09);
        if (level<.09 || (col*37+row*67+col*row*3)%101>100*ascii+15*level) continue;
        const shift=reduced ? 0 : Math.sin(v*19+t*1.8+u*3)*dx*(.09+drive*.27);
        g.fillStyle=inks[Math.floor(u*3+v*2+level*1.4)%hues.length][Math.min(7,Math.floor(level*8))];
        g.fillText(portraitGlyphs[Math.round(level*(portraitGlyphs.length-1))],u*w+shift,v*h);
      }
      if (windowed) {
        g.strokeStyle="#93e8b7";g.lineWidth=1.6;
        g.strokeRect(w*.5-h*.24,h*.26,h*.48,h*.48);
      }
      g.restore();
    }
    if (geometry.has(scene ?? 0)) trim(g,scene,t,drive);
  };
}

function Slot({clip,display}:{clip:Clip;display:Display}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const badge=useRef<HTMLSpanElement>(null);
  const tile=useRef<HTMLDivElement>(null);
  const live=useRef(display);
  useLayoutEffect(()=>{live.current=display;});
  // Reordering the FIFO or advancing a scene must not restart the clip.
  const initial=useRef(clip);
  useEffect(()=>{
    const {id,frames}=initial.current;
    let disposed=false, raf=0, done=false;
    const box=tile.current, count=badge.current;
    function finish() {
      if (done || disposed) return;
      done=true;
      if (box) box.style.visibility="hidden";
      live.current.onFinish(id);
    }
    async function start() {
      const g=canvas.current?.getContext("2d",{alpha:false});
      if (!g || !box || !count || frames.length!==CLIP_FRAME_COUNT) {finish();return;}
      const images=await decodeClip(frames);
      if(disposed)return;
      const paint=makePainter(g);
      const delay=matchMedia("(prefers-reduced-motion: reduce)").matches ? 95 : 42;
      let elapsed=0, lastDraw=-Infinity, left=0, previous=0;
      let source=live.current.clock, started=false, wasHeld=false;
      const frame=(stamp:number)=>{
        if(disposed || done) return;
        const state=live.current;
        const now=state.clock ? state.clock.currentTime*1000 : stamp;
        if (started && !state.paused && !wasHeld && source===state.clock)
          elapsed+=Math.max(0,now-previous);
        previous=now; source=state.clock; wasHeld=state.paused;
        if (elapsed>=turns*CLIP_MILLISECONDS) {finish();return;}
        if(!started || (!state.paused && stamp-lastDraw>=delay)) {
          const turn=turns-Math.floor(elapsed/CLIP_MILLISECONDS);
          const index=frameAt(elapsed%CLIP_MILLISECONDS,images.length);
          try {paint(images[index],stamp,elapsed,state);}
          catch {finish();return;}
          if (turn!==left) {
            left=turn;
            box.dataset.turns=String(turn);
            count.textContent=String(turn);
          }
          if(!started) {box.style.visibility="visible";started=true;}
          lastDraw=stamp;
        }
        raf=requestAnimationFrame(frame);
      };
      raf=requestAnimationFrame(frame);
    }
    void start().catch(finish);
    return ()=>{disposed=true;cancelAnimationFrame(raf);};
  },[]);
  return <div ref={tile} data-clip-id={clip.id} data-camera-profile={lookName(display.scene)}
    style={{position:"relative",width:"var(--auto-width)",aspectRatio:"4 / 3",overflow:"hidden",
      borderRadius:"2.5%",background:"#070c19",boxShadow:"0 0 0 1px #a6d7ff66,0 .5rem 1.5rem #02071399",visibility:"hidden"}}>
    <canvas width={w} height={h} ref={canvas} data-audience-clip="true" style={{display:"block",width:"100%",height:"100%"}}/>
    <span ref={badge} style={{position:"absolute",bottom:"6%",right:"4%",display:"grid",placeItems:"center",
      borderRadius:"50%",width:"1.6em",height:"1.6em",background:"#050a14e8",color:"#fff",
      boxShadow:"0 0 0 1px #e4faffab",font:"700 var(--auto-font)/1 system-ui,sans-serif",fontVariantNumeric:"tabular-nums"}}/>
  </div>;
}

export function AutoClipStage({clips,...props}:Props) {
  const signals=useProjectionSignals();
  const group=useRef<HTMLDivElement>(null);
  const count=Math.min(clips.length,limit);
  useLayoutEffect(()=>{
    const wall=group.current, stage=wall?.parentElement;
    if (!wall || !stage || count===0) return;
    const arrange=()=>{
      const rect=stage.getBoundingClientRect();
      const qr=stage.querySelector<HTMLElement>(".show-audience-qr")?.getBoundingClientRect();
      const words=stage.querySelector<HTMLElement>("[data-stage-words]")?.getBoundingClientRect();
      if(!rect.width || !rect.height) return;
      const gap=Math.max(4,Math.min(rect.width,rect.height)*.022);
      const edge=qr && qr.width>0 ? qr.left-rect.left-gap : rect.width-gap;
      const width=Math.max(1,edge-gap);
      const top=rect.height*.14;
      const height=Math.max(1,Math.min(rect.height*.85,words ? words.top-rect.top-2*gap : rect.height)-top);
      let size=0;
      for(let cols=1;cols<=count;cols++) {
        const rows=Math.ceil(count/cols);
        size=Math.max(size,Math.min((width-gap*(cols-1))/cols, (height-gap*(rows-1))*4/(3*rows)));
      }
      size=Math.max(1,Math.floor(Math.min(size,rect.height*.82)));
      wall.style.left=gap+"px";
      wall.style.width=width+"px";
      wall.style.top=top+"px";
      wall.style.height=height+"px";
      wall.style.gap=gap+"px";
      wall.style.setProperty("--auto-width",size+"px");
      wall.style.setProperty("--auto-font",Math.max(11,Math.round(size*.083))+"px");
    };
    const observer=new ResizeObserver(arrange);
    function watch() {
      observer.disconnect();
      observer.observe(stage!);
      stage!.querySelectorAll(".show-audience-qr,[data-stage-words]").forEach(el=>observer.observe(el));
      arrange();
    }
    const children=new MutationObserver(watch);
    children.observe(stage,{childList:true});
    watch();
    return ()=>{children.disconnect();observer.disconnect();};
  },[count,props.scene]);
  if(!count) return null;
  const display={...props,signals};
  return <div ref={group} data-auto-clips={count} aria-hidden="true" style={{position:"absolute",zIndex:8,
    display:"flex",flexWrap:"wrap",justifyContent:"center",alignContent:"center",alignItems:"center",pointerEvents:"none"}}>
    {clips.slice(0,limit).map(clip=><Slot key={clip.id} clip={clip} display={display}/>)}
  </div>;
}

