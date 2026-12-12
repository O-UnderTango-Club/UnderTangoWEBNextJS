import {useEffect,useRef} from "react";

type Drop={x:number; bend:number; hue:number; size:number; born:number; final:boolean};
const blend=(a:number,b:number)=>a+(((b-a+540)%360)-180)*.35;

export function PianoRain({scene,clock,beginsAt,paused}:{scene:number;clock:AudioContext;beginsAt:number;paused:boolean}){
  const surface=useRef<HTMLCanvasElement>(null);
  const settings=useRef({paused});
  settings.current={paused};
  useEffect(()=>{
    const canvas=surface.current, ctx=canvas?.getContext("2d");
    if(!canvas || !ctx)return;
    const drops:Drop[]=[];
    let final=false, time=0, last=performance.now(), frame=0, impact=-1;
    function strike(event:Event){
      const hit=(event as CustomEvent<{scene:number;note:number;velocity:number}>).detail;
      if(hit.scene!==scene || settings.current.paused || final)return;
      const x=.06+.88*Math.min(1,Math.max(0,(hit.note-21)/87));
      const drop={x,bend:Math.sin(hit.note*1.9)*.12,hue:202+(hit.note%12)*1.9,size:.008+.009*hit.velocity,born:time,final:clock.currentTime-beginsAt>=26.6};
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
      if (!final && !settings.current.paused && clock.currentTime-beginsAt>=27.2) {
        final=true;
        drops.push({x:.47,bend:.08,hue:212,size:.022,born:time,final:true});
      }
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
        pen.arc(x,y,Math.max(1,Math.min(w,h)*(d.size+(d.final?(window.b860?.019:.12)*t*t:0))),0,Math.PI*2);pen.fill();
        if(t===1){if(d.final)impact=time;drops.splice(i,1);}
      }
      if(impact>=0 && window.b860){
        const a=Math.min(1,(time-impact)/.92), size=Math.min(w,h), span=size*(.015+.19*(1-(1-a)**2));
        if(a<1){pen.save();pen.translate(w*.5,h*.5);
          for(let n=0;n<3;n++){pen.beginPath();pen.ellipse(0,0,span*(1-.22*n),span*(.47-.11*n),0,0,Math.PI*2);
            pen.strokeStyle="rgba(142,219,255,"+(1-a)*(1-n*.22)+")";pen.lineWidth=1+size*.002;pen.stroke()}
          pen.restore();}
      }else if(impact>=0){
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
  },[scene,clock,beginsAt]);
  return <canvas ref={surface} aria-label="Gotas del piano sobre vidrio" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:6}}/>;
}

type GlassDrop = {x:number;y:number;startX:number;startY:number;endX:number;endY:number;
  age:number;duration:number;radius:number;hue:number;bend:number;final:boolean;wobble:number;shape:number};

function paintWater(g:CanvasRenderingContext2D,x:number,y:number,r:number,d:GlassDrop,mirror:HTMLCanvasElement|null){
  const moving=Math.max(0,1-d.age/d.duration);
  const pulse=d.wobble*.26*Math.sin(d.wobble*42);
  g.save();g.translate(x,y);
  g.scale(r*(1+pulse-.09*moving),r*(1-pulse+.17*moving));
  const lean=.09*Math.sin(d.shape);
  const outline=new Path2D();
  outline.moveTo(lean,-.98);
  outline.bezierCurveTo(.55,-.99,.88,-.53,.96,.03);
  outline.bezierCurveTo(1.12,.62,.62,.99,.06,1);
  outline.bezierCurveTo(-.64,1.04,-1.06,.61,-.98,.06);
  outline.bezierCurveTo(-.91,-.55,-.63,-.94,lean,-.98);outline.closePath();
  g.save();g.translate(.06,.13);g.fillStyle="rgba(8,16,23,.25)";g.fill(outline);g.restore();
  if(mirror && mirror.width>0 && mirror.height>0){
    const side=Math.min(mirror.width,mirror.height)*.19;
    const sx=Math.max(0,Math.min(mirror.width-side,d.x*mirror.width-side*.5));
    const sy=Math.max(0,Math.min(mirror.height-side,d.y*mirror.height-side*.5));
    g.save();g.clip(outline);g.rotate(Math.PI);g.globalAlpha*=.84;
    g.drawImage(mirror,sx,sy,side,side,-1.08,-1.08,2.16,2.16);
    g.restore();
  }
  const lens=g.createRadialGradient(-.18,-.33,.04,.03,.04,1.08);
  lens.addColorStop(0,"rgba(242,252,255,.11)");
  lens.addColorStop(.52,"hsla("+d.hue+",82%,53%,.24)");
  lens.addColorStop(.83,"hsla("+d.hue+",98%,56%,.65)");
  lens.addColorStop(.94,"rgba(6,24,78,.64)");
  lens.addColorStop(1,"rgba(195,224,237,.58)");
  g.fillStyle=lens;g.fill(outline);
  g.clip(outline);
  const light=g.createRadialGradient(.16,.65,0,.12,.72,.82);
  light.addColorStop(0,"hsla("+d.hue+",88%,80%,.72)");
  light.addColorStop(.46,"hsla("+d.hue+",84%,65%,.24)");light.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=light;g.fillRect(-1.2,-1.2,2.4,2.4);
  g.lineCap="round";g.beginPath();g.moveTo(-.68,-.37);
  g.bezierCurveTo(-.58,-.66,-.34,-.78,-.11,-.79);
  g.lineWidth=.095;g.strokeStyle="rgba(251,255,255,.9)";g.stroke();
  g.beginPath();g.ellipse(-.43,-.49,.105,.045,-.6,0,Math.PI*2);
  g.fillStyle="rgba(255,255,255,.84)";g.fill();
  g.beginPath();g.moveTo(.27,.85);g.quadraticCurveTo(.61,.82,.78,.60);
  g.strokeStyle="rgba(219,247,255,.60)";g.lineWidth=.047;g.stroke();g.restore();
}

export function GlassRain({scene,paused}:{scene:number;paused:boolean}){
  const surface=useRef<HTMLCanvasElement>(null);
  const state=useRef({scene,paused});
  state.current={scene,paused};
  useEffect(()=>{
    const canvas=surface.current, pen=canvas?.getContext("2d");
    if(!canvas || !pen)return;
    const drops:GlassDrop[]=[];
    let frame=0, last=performance.now(),lastMirror=-Infinity;
    let mirror:HTMLCanvasElement|null=null;
    function strike(event:Event){
      const {scene,note,velocity}=(event as CustomEvent<{scene:number;note:number;velocity:number}>).detail;
      if(scene!==89 || state.current.paused)return;
      const x=.09+.82*Math.max(0,Math.min(1,(note-25)/78)),y=.06+.49*Math.random();
      if(drops.length>=40)drops.shift();
      drops.push({x,y,startX:x,startY:y,endX:x+.065*(Math.random()-.5),
        endY:y+.09+.19*velocity,age:0,duration:.84+.48*Math.random(),radius:.013+.019*velocity,
        hue:203+(note%12)*1.8,bend:.026*(Math.random()-.5),final:false,wobble:0,shape:Math.random()*6.28});
    }
    function draw(now:number){
      if(state.current.paused || now-last<32){last=state.current.paused?now:last;frame=requestAnimationFrame(draw);return;}
      const dt=Math.min(.08,(now-last)/1000);last=now;
      if(now-lastMirror>250 || (mirror && !mirror.isConnected)){
        const stage=canvas!.parentElement;
        mirror=stage?.querySelector<HTMLCanvasElement>("[data-echo-portrait]") ??
          stage?.querySelector<HTMLCanvasElement>(".audience-projection[data-live=true] canvas") ??
          stage?.querySelector<HTMLCanvasElement>(".show-reprise canvas") ?? null;
        lastMirror=now;
      }
      const w=canvas!.clientWidth,h=canvas!.clientHeight,unit=Math.min(w,h);
      if(canvas!.width!==w || canvas!.height!==h){canvas!.width=w;canvas!.height=h;}
      const g=pen!;g.clearRect(0,0,w,h);
      for(const d of drops){
        d.age+=dt;d.wobble=Math.max(0,d.wobble-dt);
        const t=Math.min(1,d.age/d.duration),p=t*(2-t);
        d.x=d.startX+(d.endX-d.startX)*p+d.bend*Math.sin(Math.PI*2*p);
        d.y=d.startY+(d.endY-d.startY)*p;
      }
      for(let i=drops.length-1;i>=0;i--){
        if(drops[i].age>=7)drops.splice(i,1);
      }
      for(let i=0;i<drops.length;i++){
        const a=drops[i];
        for(let j=drops.length-1;j>i;j--){
          const b=drops[j];
          if(b.final || a.final || Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)>(a.radius+b.radius)*unit)continue;
          const area=a.radius*a.radius+b.radius*b.radius,share=b.radius*b.radius/area;
          a.x+=(b.x-a.x)*share;a.y+=(b.y-a.y)*share;
          a.hue+=(((b.hue-a.hue+540)%360)-180)*share;
          a.wobble=.55;
          a.radius=Math.min(.115,Math.sqrt(area));
          a.startX=a.endX=a.x;a.startY=a.endY=a.y;a.bend=0;a.age=a.duration;
          drops.splice(j,1);
        }
        const r=unit*a.radius*Math.min(1,(7-a.age)/1.5);
        const x=Math.max(r,Math.min(w-r,a.x*w)),y=Math.max(r,Math.min(h-r,a.y*h));
        if(r>0) {
          const moving=Math.max(0,1-a.age/a.duration), tail=r*(1.15+2.1*moving);
          const shimmer=g.createLinearGradient(x,y-tail,x,y+r*.4);
          shimmer.addColorStop(0,"transparent");shimmer.addColorStop(.68,"rgba(49,135,241,.29)");
          shimmer.addColorStop(1,"rgba(147,216,255,.60)");
          g.beginPath();g.moveTo(x-r*.46,y-r*.09);g.quadraticCurveTo(x-r*.12,y-tail*.75,x,y-tail);
          g.quadraticCurveTo(x+r*.18,y-tail*.58,x+r*.53,y);g.fillStyle=shimmer;g.fill();
          const age=Math.min(1,a.age/1.26), ripple=r*(1.13+age*1.7);
          g.beginPath();g.ellipse(x,y+r*.47,ripple,Math.max(1,ripple*.23),0,0,Math.PI*2);
          g.strokeStyle="rgba(113,195,255,"+(.53*(1-age)) +")";g.lineWidth=Math.max(.8,r*.045);g.stroke();
          paintWater(g,x,y,r,a,mirror);
        }
      }
      frame=requestAnimationFrame(draw);
    }
    window.addEventListener("860-piano-drop",strike);frame=requestAnimationFrame(draw);
    return ()=>{window.removeEventListener("860-piano-drop",strike);cancelAnimationFrame(frame);};
  },[]);
  return <canvas ref={surface} data-glass-color="blue" data-rain-scene={scene} aria-label="Lluvia azul sobre el espejo" style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:6,transition:"opacity 1s",opacity:scene>100?(104-scene)/4:1}}/>;
}
