import {useEffect,useRef} from "react";
import {CLIP_MILLISECONDS,type StageClip} from "../860-multiversos/audience-clips";
import {keyboardGesture} from "../860-multiversos/midi-projection";
import {useProjectionSignals} from "../8602/projection-signals";

const width=128,height=96,frames=10;
export type Portrait={id:string;strip:HTMLCanvasElement};

// Downsample each accepted take once. Never decode dozens of full-size clips
// on the first frame of the credits. Keep the strips only in this performance.
export async function makePortrait(clip:StageClip,alive:()=>boolean):Promise<Portrait|null>{
  const strip=document.createElement("canvas");
  strip.width=width*frames;strip.height=height;
  const g=strip.getContext("2d");
  if(!g)return null;
  let count=0;
  for(let n=0;n<frames && alive();n++){
    const image=new Image();
    image.src="data:image/jpeg;base64,"+clip.frames[Math.floor(n*clip.frames.length/frames)];
    try{await image.decode();}catch{continue;}
    if(!alive())return null;
    g.drawImage(image,count++*width,0,width,height);
    await new Promise<void>(resolve=>window.setTimeout(resolve,18));
  }
  if(!count || !alive())return null;
  for(let n=count;n<frames;n++)g.drawImage(strip,(n%count)*width,0,width,height,n*width,0,width,height);
  return {id:clip.id,strip};
}

export function AudienceMemory({portraits,scene,clock,beginsAt,duration,paused}:{
  portraits:Portrait[];scene:number;clock:AudioContext;beginsAt:number;duration:number;paused:boolean;
}){
  const ref=useRef<HTMLCanvasElement>(null);
  const signals=useProjectionSignals();
  const mosaic=scene===107;
  useEffect(()=>{
    const canvas=ref.current,g=canvas?.getContext("2d");
    if(!canvas||!g||!portraits.length)return;
    const quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame=0,last=-Infinity;
    const paint=(now:number)=>{
      if(!paused)frame=requestAnimationFrame(paint);
      if(now-last<(mosaic?125:50))return;
      last=now;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(1,1280/w);
      const cw=Math.round(w*scale),ch=Math.round(h*scale);
      if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
      g.setTransform(cw/w,0,0,ch/h,0,0);
      g.clearRect(0,0,w,h);
      const t=Math.max(0,clock.currentTime-beginsAt);
      const fade=Math.max(0,Math.min(1,t/.8,(duration-t)/1.1));
      const index=Math.floor(t*1000*frames/CLIP_MILLISECONDS)%frames;
      if(mosaic){
        const n=portraits.length;
        const cols=Math.min(n,Math.max(1,Math.ceil(Math.sqrt(n*w*.88/(h*.54)*.75))));
        const rows=Math.ceil(n/cols);
        const cell=Math.min(w*.88/cols,h*.54*4/(3*rows),w*.145,h*.23);
        const gap=cell*.046;
        g.globalAlpha=fade;
        for(let i=0;i<n;i++){
          const row=Math.floor(i/cols),count=Math.min(cols,n-row*cols);
          const x=w/2+(i%cols-count/2)*cell,y=h*.35+(row-rows/2)*cell*.75;
          g.drawImage(portraits[i].strip,((index+i)%frames)*width,0,width,height,
            x+gap/2,y+gap*.375,cell-gap,(cell-gap)*.75);
        }
        return;
      }
      const seq=[89,92,95,98,100,103].indexOf(scene);
      if(seq<0)return;
      const strip=portraits[(portraits.length-1-seq%portraits.length)].strip;
      const hit=keyboardGesture(signals.midi,now,3.2);
      const energy=quiet?0:Math.min(1,hit.strength+signals.current.rms*2);
      const size=Math.min(w*.27,h*.43)*(1+.035*energy);
      const x=(w-size)*.5,y=h*.45-size*.375;
      g.globalAlpha=fade*.87;
      g.drawImage(strip,index*width,0,width,height,x,y,size,size*.75);
      const water=y+size*.75;
      for(let i=0;i<24;i++){
        const u=i/24;
        const shift=quiet?0:Math.sin(t*2.4+u*21)*u*size*(.031+.052*energy);
        g.globalAlpha=fade*.44*(1-u)*(1-u);
        g.drawImage(strip,index*width,height-(i+1)*4,width,4,x+shift,water+u*size*.44,size,size*.44/24+1);
      }
    };
    frame=requestAnimationFrame(paint);
    return ()=>cancelAnimationFrame(frame);
  },[portraits,scene,clock,beginsAt,duration,paused,mosaic,signals]);
  if(!portraits.length || (!mosaic && ![89,92,95,98,100,103].includes(scene)))return null;
  return <canvas ref={ref} data-echo-portrait={mosaic?"mosaic":"water"} aria-hidden="true"
    style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:mosaic?12:5,
      filter:mosaic?"none":"saturate(.66) drop-shadow(0 0 18px #12385a)"}}/>;
}
