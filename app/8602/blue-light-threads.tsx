"use client";
import {useEffect,useRef} from "react";
import {useProjectionSignals} from "./projection-signals";

type Envelope = {floor:number; previous:number; last:number};
function detectAttack(env:Envelope,level:number,now:number) {
  const trigger=level>.009 && level>env.floor*1.45+.004 &&
    level-env.previous>Math.max(.003,env.floor*.15) && now-env.last>110;
  env.previous=level;
  env.floor+=(level-env.floor)*(level>env.floor?.11:.25);
  if(trigger)env.last=now;
  return trigger;
}

export function BlueLightThreads({paused}:{paused:boolean}) {
  const surface=useRef<HTMLCanvasElement>(null);
  const signals=useProjectionSignals();
  useEffect(()=>{
    const canvas=surface.current, ctx=canvas?.getContext("2d");
    if(!canvas || !ctx || paused)return;
    const glow=document.createElement("canvas");
    glow.width=glow.height=32;
    const brush=glow.getContext("2d");
    if(!brush)return;
    const halo=brush.createRadialGradient(16,16,0,16,16,16);
    halo.addColorStop(0,"#e5fcff");halo.addColorStop(.13,"#8cdeff");
    halo.addColorStop(.30,"#289dff");halo.addColorStop(1,"rgba(4,64,255,0)");
    brush.fillStyle=halo;brush.fillRect(0,0,32,32);
    const resize=()=>{
      const scale=Math.min(1,900/Math.max(1,canvas.clientWidth),600/Math.max(1,canvas.clientHeight));
      canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale));
      canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale));
    };
    resize();
    const observer=new ResizeObserver(resize);observer.observe(canvas);
    const starts=new Float64Array(8).fill(-Infinity), strengths=new Float32Array(8);
    const env:Envelope={floor:0,previous:signals.current.rms,last:-Infinity};
    let slot=0;
    function draw(){
      if(!canvas || !ctx)return;
      const now=performance.now(), frame=signals.current;
      if(frame.hasAudio && detectAttack(env,frame.rms,now)){
        starts[slot]=now;strengths[slot]=Math.min(1,.48+frame.rms*3);slot=(slot+1)%starts.length;
      }
      const w=canvas.width,h=canvas.height;
      ctx.clearRect(0,0,w,h);ctx.globalAlpha=1;
      ctx.beginPath();
      for(let i=0;i<24;i++){
        const x=w*(i+.5)/24;ctx.moveTo(x,0);ctx.lineTo(x,h);
      }
      ctx.strokeStyle="rgba(54,148,255,.22)";ctx.lineWidth=.7;ctx.stroke();
      for(let k=0;k<starts.length;k++){
        const age=(now-starts[k])/950;
        if(age<0 || age>1.18)continue;
        for(let i=0;i<24;i++){
          const p=age-.15*Math.abs(i-11.5)/11.5;
          if(p<0 || p>1)continue;
          const x=w*(i+.5)/24, y=h*(1-p), size=Math.max(6,w/43);
          ctx.globalAlpha=strengths[k]*Math.min(1,p*35,(1-p)*5);
          ctx.drawImage(glow,x-size/2,y-size/2,size,size);
          ctx.globalAlpha*=.36;ctx.drawImage(glow,x-size/4,y+size*.5,size/2,size/2);
        }
      }
      ctx.globalAlpha=1;
    }
    draw();const timer=window.setInterval(draw,1000/30);
    return ()=>{window.clearInterval(timer);observer.disconnect();};
  },[signals,paused]);
  return <canvas ref={surface} aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:2}}/>;
}
