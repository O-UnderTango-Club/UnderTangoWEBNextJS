import {useEffect,useRef,useState} from "react";
import {BlueLightThreads} from "./blue-light-threads";
import {FoldProjection} from "./fold-projection";
import {InterludeCharge} from "./interlude-charge";
import {ReactiveStudy} from "./reactive-studies";
import {ReferenceVisual} from "./reference-visuals";
import {drawFlower} from "../860-multiversos/strings-flower";
import {drawPaper} from "./bandoneon-paper";
import {keyboardGesture} from "../860-multiversos/midi-projection";
import {useProjectionSignals} from "./projection-signals";

const lead=["anillos","hilos","mosaico","pliegues","flor","papel","prisma"] as const;
const coda=["hilos","pliegues","mosaico","papel","prisma","anillos","trama","flor",
  "optica","pliegues","hilos","mosaico","flor","prisma","papel","flor","anillos","papel","flor","anillos","flor","papel"] as const;
type Motif=typeof coda[number];
const sectionSeconds=9;
const style=[
  ".show-reprise{position:absolute;inset:0;z-index:1;overflow:hidden;pointer-events:none;background:radial-gradient(ellipse at 46% 44%,#101e33,#050813 80%);}",
  ".show-reprise .reprise-motion{position:absolute;inset:0;animation:reprise-enter .8s ease-out both;}",
  ".show-reprise .reprise-motion>canvas{position:absolute;inset:0;width:100%;height:100%;}",
  ".show-reprise[data-reprise-credits=true] .reprise-motion{animation:none;}",
  "@keyframes reprise-enter{from{opacity:.23}to{opacity:1}}",
  "@media(prefers-reduced-motion:reduce){.show-reprise .reprise-motion{animation:none}}",
].join("");

function PaintedReprise({motif,paused}:{motif:"flor"|"papel";paused:boolean}) {
  const ref=useRef<HTMLCanvasElement>(null);
  const signals=useProjectionSignals();
  useEffect(()=>{
    const canvas=ref.current,g=canvas?.getContext("2d");
    if(!canvas||!g)return;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame=0,last=-Infinity;
    const paint=(stamp:number)=>{
      if(!paused)frame=requestAnimationFrame(paint);
      if(stamp-last<(reduced?80:32))return;
      last=stamp;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(devicePixelRatio||1,1.4,1450/w);
      const ww=Math.round(w*scale),hh=Math.round(h*scale);
      if(canvas.width!==ww||canvas.height!==hh){canvas.width=ww;canvas.height=hh;}
      g.setTransform(ww/w,0,0,hh/h,0,0);g.clearRect(0,0,w,h);
      const audio=signals.current,key=keyboardGesture(signals.midi,stamp,3);
      const level=Math.min(1,audio.rms*5+audio.sampleRms*3+audio.attack*.41);
      const draw=motif==="flor"?drawFlower:drawPaper;
      draw(g,w,h,audio.time,level,key,reduced);
    };
    paint(performance.now());
    return ()=>cancelAnimationFrame(frame);
  },[motif,paused,signals]);
  return <canvas ref={ref} aria-hidden="true"/>;
}

export function ShowReprise({scene,clock,beginsAt,duration,paused}:{
  scene:number;clock:AudioContext;beginsAt:number;duration:number;paused:boolean;
}) {
  const getPhase=()=>scene===88?Math.floor(Math.max(0,clock.currentTime-beginsAt)/sectionSeconds):0;
  const [phase,setPhase]=useState(getPhase);
  useEffect(()=>{
    const sync=()=>setPhase(scene===88?Math.floor(Math.max(0,clock.currentTime-beginsAt)/sectionSeconds):0);
    sync();
    if(scene!==88||paused)return;
    const timer=window.setInterval(sync,175);
    return ()=>clearInterval(timer);
  },[scene,clock,beginsAt,paused]);
  const motif:Motif=scene===88?lead[phase%lead.length]:coda[Math.max(0,Math.min(coda.length-1,scene-89))];
  const anchor=beginsAt+(scene===88?phase*sectionSeconds:0);
  const length=scene===88?sectionSeconds:duration;
  return <div className="show-reprise" data-reprise={motif} data-num={scene} data-reprise-phase={phase}
    data-reprise-credits={scene>=104} aria-hidden="true">
    <style>{style}</style>
    <div className="reprise-motion" key={scene+":"+phase} style={{opacity:scene>=108?Math.max(.04,(111-scene)*.065):scene===107?.15:scene>=104?.32:1,animationPlayState:paused?"paused":"running"}}>
      {motif==="hilos" && <BlueLightThreads paused={paused}/>}
      {motif==="pliegues" && <FoldProjection paused={paused} meter={4}/>}
      {motif==="mosaico" && <ReactiveStudy study="mosaico-caleidoscopico" paused={paused}/>}
      {motif==="trama" && <ReactiveStudy study="trama-de-pulso" paused={paused}/>}
      {motif==="prisma" && <ReactiveStudy study="camara-prismatica" paused={paused}/>}
      {(motif==="flor"||motif==="papel") && <PaintedReprise motif={motif} paused={paused}/>}
      {motif==="optica" && <ReferenceVisual scene={45} clock={clock} beginsAt={anchor} duration={length} paused={paused}/>}
      {motif==="anillos" && <InterludeCharge scene={56} clock={clock} beginsAt={anchor} duration={length} paused={paused}/>}
    </div>
  </div>;
}
