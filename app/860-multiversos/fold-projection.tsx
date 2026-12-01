import {useEffect,useRef} from "react";
import {useProjectionSignals} from "./projection-signals";

const inks=["#a3e9ef","#a7adff","#f18cca","#52d3b2","#efb06c"];
const tiles=["#bc3766","#16877d","#bb8138","#48589d"];
// First eight vertices form an ordinary cube. The next two binary axes
// duplicate and join it, yielding the 32 vertices and 80 edges of a 5-cube.
const corners=Array.from({length:32},(_,i)=>Array.from({length:5},(_,axis)=>(i>>axis)&1 ? 1 : -1));

export function FoldProjection({paused,meter}:{paused:boolean;meter:number}) {
  const surface=useRef<HTMLCanvasElement>(null);
  const signals=useProjectionSignals();
  const state=useRef({last:-1,notes:0,opening:0,firstBar:null as number|null});
  useEffect(()=>{
    const canvas=surface.current, g=canvas?.getContext("2d");
    if(!canvas || !g || paused)return;
    let raf=0,lastPaint=-Infinity;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const paint=(stamp:number)=>{
      raf=requestAnimationFrame(paint);
      if(stamp-lastPaint<(reduced?90:33))return;
      const dt=Math.min(.12,(stamp-lastPaint)/1000);
      lastPaint=stamp;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w || !h)return;
      const scale=Math.min(devicePixelRatio||1,1.5,1600/w);
      const pw=Math.round(w*scale),ph=Math.round(h*scale);
      if(canvas.width!==pw || canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      g.setTransform(pw/w,0,0,ph/h,0,0);
      g.fillStyle="#070910";g.fillRect(0,0,w,h);
      const f=signals.current,s=state.current;
      if(s.last>=0)s.notes=Math.min(4,s.notes+Math.max(0,f.noteCount-s.last));
      s.last=f.noteCount;
      s.opening+=(s.notes*.5-s.opening)*(1-Math.exp(-dt*3));
      const t=reduced?.72:f.time*.19+.72;
      const unit=Math.min(w*.19,h*.275);
      g.translate(w*.47,h*.49);g.scale(unit,unit);
      const transportBar=f.beats/Math.max(1,meter);
      if(s.firstBar===null && f.bpm>0)s.firstBar=Math.floor(transportBar);
      const bar=transportBar-(s.firstBar??transportBar);
      for(let k=0;k<4;k++){
        const phase=bar-k;
        const strength=Math.max(0,Math.min(1,phase));
        g.fillStyle=tiles[k];g.globalAlpha=.62*strength;
        const x=[-1.34,.48,-.87,.24][k],y=[-.69,-.93,.35,.45][k];
        for(let row=0;row<6;row++)for(let col=0;col<10;col++){
          if(col+row<3 || col+row>12 || (row*13+col*7+k)%17===0)continue;
          g.fillRect(x+col*.073,y+row*.073,.071,.071);
        }
      }
      g.globalAlpha=.55;g.fillStyle="#8082a2";
      for(let i=0;i<105;i++){const x=(i%15)*.12-.85,y=Math.floor(i/15)*.12-.44;g.fillRect(x,y,.01,.01);}
      const points=corners.map(([x,y,z,u,v])=>{
        const a=t*.7+.3,b=t*.53-.45,c=t*.36+.33;
        const xx=x*Math.cos(a)-u*Math.sin(a),uu=x*Math.sin(a)+u*Math.cos(a);
        const yy=y*Math.cos(b)-v*Math.sin(b),vv=y*Math.sin(b)+v*Math.cos(b);
        const zz=z*Math.cos(c)-xx*Math.sin(c);
        const depth=.63/(1.23-.13*uu-.12*vv-.13*zz);
        return [(xx*Math.cos(c)+z*Math.sin(c)) * depth,(yy*.88+zz*.28)*depth,zz];
      });
      for(let i=0;i<32;i++)for(let axis=0;axis<5;axis++){
        const j=i^(1<<axis);if(j<=i)continue;
        const layer=j>=16?2:j>=8?1:0;
        const reveal=layer?Math.max(0,Math.min(1,s.opening-layer+1)):1;
        if(reveal<.005)continue;
        const a=points[i],b=points[j];
        g.globalAlpha=reveal*Math.min(.98,.66+.1*(a[2]+b[2]));
        g.strokeStyle=inks[axis];g.lineWidth=(axis>=3?1.8:1.35)/unit;
        g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();
      }
      g.globalAlpha=1;
    };
    raf=requestAnimationFrame(paint);return ()=>cancelAnimationFrame(raf);
  },[signals,paused,meter]);
  return <canvas className="live-set-drawing goa-folds" ref={surface} aria-label="Pliegues del arpegio" role="img"/>;
}
