import {useEffect,useRef} from "react";

type Drop={x:number; bend:number; hue:number; size:number; born:number; final:boolean};
const blend=(a:number,b:number)=>a+(((b-a+540)%360)-180)*.35;

export function PianoRain({scene,target,paused}:{scene:number;target:number;paused:boolean}){
  const surface=useRef<HTMLCanvasElement>(null);
  const settings=useRef({target,paused});
  settings.current={target,paused};
  useEffect(()=>{
    const canvas=surface.current, ctx=canvas?.getContext("2d");
    if(!canvas || !ctx)return;
    const drops:Drop[]=[];
    let count=0, final=false, time=0, last=performance.now(), frame=0, impact=-1;
    function strike(event:Event){
      const hit=(event as CustomEvent<{scene:number;note:number;velocity:number}>).detail;
      if(hit.scene!==scene || settings.current.paused || final)return;
      const x=.06+.88*Math.min(1,Math.max(0,(hit.note-21)/87));
      const drop={x,bend:Math.sin(hit.note*1.9)*.12,hue:(hit.note%12)*30,size:.008+.009*hit.velocity,born:time,final:++count>=settings.current.target};
      for(const neighbor of drops){
        if(time-neighbor.born>.45 || Math.abs(neighbor.x-x)>.18)continue;
        const original=drop.hue;
        drop.hue=blend(original,neighbor.hue);
        neighbor.hue=blend(neighbor.hue,original);
      }
      final=drop.final; drops.push(drop);
    }
    function draw(now:number){
      if(!settings.current.paused)time+=Math.min(.1,(now-last)/1000);
      last=now;
      const w=canvas!.clientWidth,h=canvas!.clientHeight;
      if(canvas!.width!==w || canvas!.height!==h){canvas!.width=w;canvas!.height=h;}
      const pen=ctx!;
      pen.clearRect(0,0,w,h);
      for(let i=drops.length-1;i>=0;i--){
        const d=drops[i], age=time-d.born, t=Math.min(1,age/1.45);
        const dest=d.final?.5:d.x+d.bend;
        const point=(p:number)=>[(d.x+(dest-d.x)*p+d.bend*Math.sin(Math.PI*2*p)*(1-p))*w,(-.03+(d.final?.53:1.10)*p*p)*h];
        const [x,y]=point(t);
        pen.beginPath();
        for(let k=0;k<=18;k++){
          const [px,py]=point(Math.max(0,t-(18-k)*.016));
          if(k)pen.lineTo(px,py);else pen.moveTo(px,py);
        }
        pen.strokeStyle="hsla("+d.hue+",88%,69%,.6)";pen.lineWidth=Math.max(2,w*.003);pen.stroke();
        pen.fillStyle="hsl("+d.hue+",90%,72%)";pen.beginPath();
        pen.arc(x,y,Math.max(1,Math.min(w,h)*(d.size+(d.final?.12*t*t:0))),0,Math.PI*2);pen.fill();
        if(t===1){if(d.final)impact=time;drops.splice(i,1);}
      }
      if(impact>=0){
        const age=time-impact, fade=Math.max(0,1-age/2);
        pen.fillStyle="rgba(20,110,255,"+fade*.92+")";pen.fillRect(0,0,w,h);
        pen.strokeStyle="rgba(195,237,255,"+fade+")";pen.lineWidth=2;
        for(let k=0;k<19;k++){
          const a=k*2.39996, span=Math.min(1,age*3+.06);
          pen.beginPath();pen.moveTo(w/2,h/2);
          for(let j=1;j<=5;j++){
            const theta=a+.065*Math.sin(j*7+k);
            pen.lineTo(w*(.5+Math.cos(theta)*j*.15*span),h*(.5+Math.sin(theta)*j*.15*span));
          }
          pen.stroke();
        }
      }
      frame=requestAnimationFrame(draw);
    }
    window.addEventListener("860-piano-drop",strike);
    frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("860-piano-drop",strike);};
  },[scene]);
  return <canvas ref={surface} aria-label="Gotas del piano sobre vidrio" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:3}}/>;
}
