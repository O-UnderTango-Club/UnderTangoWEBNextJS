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

type GlassDrop = {x:number;y:number;startX:number;startY:number;endX:number;endY:number;
  age:number;duration:number;radius:number;hue:number;bend:number;final:boolean};
export function GlassRain({target,paused,onComplete}:{target:number;paused:boolean;onComplete:()=>void}){
  const surface=useRef<HTMLCanvasElement>(null);
  const state=useRef({target,paused,onComplete});
  state.current={target,paused,onComplete};
  useEffect(()=>{
    const canvas=surface.current, pen=canvas?.getContext("2d");
    if(!canvas || !pen)return;
    const drops:GlassDrop[]=[];
    let count=0, closing=false, impact=-1, frame=0, last=performance.now();
    function strike(event:Event){
      const {scene,note,velocity}=(event as CustomEvent<{scene:number;note:number;velocity:number}>).detail;
      if(scene!==89 || state.current.paused || closing)return;
      closing=++count>=state.current.target;
      const x=.12+.76*Math.random(), y=.08+.54*Math.random();
      drops.push({x,y,startX:x,startY:y,endX:closing?.5:Math.max(.12,Math.min(.88,x+.16*(Math.random()-.5))),
        endY:closing?.5:y+.08+.18*Math.random(),age:0,duration:.8+.55*Math.random(),radius:.012+.01*velocity,
        hue:260-250*Math.min(1,Math.max(0,note/127)),bend:.035*(Math.random()-.5),final:closing});
    }
    function draw(now:number){
      const dt=state.current.paused?0:Math.min(.05,(now-last)/1000);last=now;
      const w=canvas!.clientWidth,h=canvas!.clientHeight,unit=Math.min(w,h);
      if(canvas!.width!==w || canvas!.height!==h){canvas!.width=w;canvas!.height=h;}
      const g=pen!;g.clearRect(0,0,w,h);
      for(const d of drops){
        d.age+=dt;
        const t=Math.min(1,d.age/d.duration),p=t*(2-t);
        d.x=d.startX+(d.endX-d.startX)*p+d.bend*Math.sin(Math.PI*2*p);
        d.y=d.startY+(d.endY-d.startY)*p;
        if(d.final && t===1 && impact<0)impact=0;
      }
      for(let i=0;i<drops.length;i++){
        const a=drops[i];
        for(let j=drops.length-1;j>i;j--){
          const b=drops[j];
          if(b.final || a.final || Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)>(a.radius+b.radius)*unit)continue;
          const area=a.radius*a.radius+b.radius*b.radius,share=b.radius*b.radius/area;
          a.x+=(b.x-a.x)*share;a.y+=(b.y-a.y)*share;
          a.hue+=(((b.hue-a.hue+540)%360)-180)*share;
          a.radius=Math.min(.115,Math.sqrt(area));
          a.startX=a.endX=a.x;a.startY=a.endY=a.y;a.bend=0;a.age=a.duration;
          drops.splice(j,1);
        }
        const r=unit*(a.radius+(a.final?.11*Math.min(1,a.age/a.duration):0));
        const x=Math.max(r,Math.min(w-r,a.x*w)),y=Math.max(r,Math.min(h-r,a.y*h));
        g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle="hsla("+a.hue+",85%,58%,.82)";g.fill();
        g.beginPath();g.arc(x-r*.23,y-r*.26,r*.19,0,2*Math.PI);g.fillStyle="rgba(235,249,255,.75)";g.fill();
      }
      if(impact>=0){
        impact+=dt;const fade=Math.max(0,1-impact/.85);
        g.fillStyle="rgba(15,104,255,"+(.18+.72*fade)+")";g.fillRect(0,0,w,h);
        g.strokeStyle="rgba(203,239,255,"+fade+")";g.lineWidth=2;
        for(let k=0;k<19;k++){
          g.beginPath();g.moveTo(w/2,h/2);
          for(let j=1;j<=5;j++){const angle=k*2.39996+.07*Math.sin(j*7+k),reach=j*.16*Math.min(1,.08+impact*4);
            g.lineTo(w*(.5+reach*Math.cos(angle)),h*(.5+reach*Math.sin(angle)));}
          g.stroke();
        }
        if(impact>=.85 && !state.current.paused){state.current.onComplete();return;}
      }
      frame=requestAnimationFrame(draw);
    }
    window.addEventListener("860-piano-drop",strike);frame=requestAnimationFrame(draw);
    return ()=>{window.removeEventListener("860-piano-drop",strike);cancelAnimationFrame(frame);};
  },[]);
  return <canvas ref={surface} aria-label="Gotas de El último café" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:3}}/>;
}
