"use client";
import {useEffect,useRef} from "react";

const ink="#202634", paper="#f7f2e6", accent="#bc5836";
const concepts=["Programación","Música","Visuales","Inteligencia artificial","Interacción"];
const icons=["</>","♫","◉","✣","↔"];
const captions=["Percusión ancestral","Ritual extraterrestre","Banda animal","Orquesta submarina","Ensamble mecánico"];
const names=["El pensador","¿Arte + tecnología?","Elementos en órbita","Interfaz web","Controladores","Lupera","Condiciones iniciales","Cinco mundos","Resonancias","Un pulso compartido"];
export function ThoughtScore({scene,cue,bpm,seconds,paused}:{scene:number;cue:{context:AudioContext;beginsAt:number};bpm:number;seconds:number;paused:boolean}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current, g=canvas?.getContext("2d");
    if(!canvas||!g)return;
    const atlas=new Image();atlas.src="/860/pensamiento-atlas.png";
    let frame=0;
    function paint(){
      if(!canvas||!g)return;
      const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
      if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
      const panel=scene>=34 && w < (canvas.parentElement?.clientWidth ?? w)*.95;
      const panelWidth=scene===35 ? 910 : 640;
      const unit=panel ? Math.min(w/panelWidth,h/410) : Math.min(w/1000,h/600);
      g.setTransform(d,0,0,d,0,0);g.fillStyle=paper;g.fillRect(0,0,w,h);
      g.translate(w/2,h/2);g.scale(unit,unit);
      const t=Math.max(0,cue.context.currentTime-cue.beginsAt),beat=t*bpm/60;
      const progress=Math.min(1,t/Math.max(1,seconds)),pulse=Math.exp(-6*(beat%1));
      function label(s:string,x:number,y:number,size=24,color=ink){g!.fillStyle=color;g!.font=size+"px Georgia, serif";g!.textAlign="center";g!.textBaseline="middle";g!.fillText(s,x,y);}
      function path(points:number[][],color=ink,width=2){g!.beginPath();points.forEach(([x,y],i)=>i?g!.lineTo(x,y):g!.moveTo(x,y));g!.strokeStyle=color;g!.lineWidth=width;g!.stroke();}
      function circle(x:number,y:number,r:number,color:string){g!.beginPath();g!.arc(x,y,r,0,2*Math.PI);g!.fillStyle=color;g!.fill();}
      function box(x:number,y:number,bw:number,bh:number,fill:string){g!.fillStyle=fill;g!.fillRect(x,y,bw,bh);g!.strokeStyle=ink;g!.lineWidth=2;g!.strokeRect(x,y,bw,bh);}
      function tile(id:number,x:number,y:number,bw:number,bh:number){
        if(!atlas.complete||!atlas.naturalWidth)return;
        const sw=atlas.naturalWidth/3,sh=atlas.naturalHeight/2;
        g!.drawImage(atlas,(id%3)*sw,Math.floor(id/3)*sh,sw,sh,x,y,bw,bh);
      }
      if(scene<=32){
        tile(0,-230,-62,460,345);
        const zoom=scene===31?0:Math.min(1,progress*2.2);
        const ease=zoom*zoom*(3-2*zoom);
        const bw=255+(w/unit+12-255)*ease,bh=104+(h/unit+12-104)*ease,y=-145*(1-ease);
        circle(-40,-64,7,"#fff");circle(-22,-80,11,"#fff");
        box(-bw/2,y-bh/2,bw,bh,"#fff");
        if(scene===32)label(progress<.55?"∅":"¿Arte + tecnología?",0,y,progress<.55?52:58);
      }else if(scene===33||scene===34){
        const merge=scene===34?Math.min(1,t/3):0;
        if(scene===34){box(-295,-162,590,324,"#fff");box(-295,-162,590,38,"#e6dfd0");label("860 · interfaz web",0,-142,19);}
        else label("¿Arte + tecnología?",0,0,35);
        concepts.forEach((c,i)=>{
          const a=i*2*Math.PI/5+t*.22;
          const x=(1-merge)*332*Math.cos(a)+merge*((i%3)-1)*168,y=(1-merge)*172*Math.sin(a)+merge*(Math.floor(i/3)*99-43);
          circle(x,y,27,ink);label(icons[i],x,y,24,paper);label(c,x,y+43,20);
        });
      }else if(scene===35){
        box(-440,-87,320,174,"#dad5c8");
        for(let i=0;i<14;i++){box(-432+i*22,-55,21,116,Math.floor(beat)%14===i?"#efbd7c":"#fff");}
        for(let i=0;i<13;i++)if(![2,6].includes(i%7))box(-417+i*22,-55,12,68,ink);
        box(-97,-87,181,174,"#e3ddce");for(let i=0;i<6;i++){const x=-77+i*27;path([[x,-60],[x,57]]);box(x-8,Math.sin(t+i)*40,16,10,accent);}
        box(107,-87,330,174,ink);for(const x of [186,357]){circle(x,0,63,"#59616b");circle(x,0,41,"#242a33");path([[x,0],[x+36*Math.cos(t),36*Math.sin(t)]],paper,3);}
        label("▶", -42,161,42,beat%8<4?accent:ink);label("●",42,161,42,beat%8>=4?accent:ink);
      }else if(scene===36){
        for(let i=0;i<9;i++){const x=(i%3-1)*178,y=(Math.floor(i/3)-1)*98;
          box(x-78,y-36,156,72,"#fff");label("S"+(i+1),x-52,y,20);
          const active=(Math.floor(beat/2)+i*5)%9<4;
          path(Array.from({length:49},(_,k)=>[x-25+k*1.9,y+(active?Math.sin(k*.4+t+i)*Math.cos(k*.17)*20:0)]),active?accent:ink,3);}
      }else if(scene===37){
        const pole=panel ? 272 : 335, rail=pole-50;
        label("Condiciones iniciales",0,-178,44);label("−",-pole,-22,52);label("+",pole,-22,52);
        path([[-rail,-22],[rail,-22]],ink,3);const x=(rail-5)*(2*((beat/4)%1)-1);circle(x,-22,12,accent);label("e⁻",x,-55,22);
        label("0     1     0     0     1     1     0     1",0,52,27);
        ["Electricidad","Electrónica","Programación","Inteligencia"].forEach((s,i)=>label(s,(i-1.5)*(panel?150:218),153,panel?21:26,Math.floor(beat/2)%4===i?accent:ink));
      }else if(scene===38){
        captions.forEach((caption,i)=>{
          if (panel) {
            const center=i<3 ? (i-1)*198 : (i-3.5)*198;
            const top=i<3 ? -167 : 15;
            tile(i+1,center-88,top,176,137);
            label(caption,center,top+156,17);
          } else {
            const x=-490+i*197;
            tile(i+1,x,-104,190,184);
            label(caption,x+95,112,17);
          }
        });
      }else{
        const gathering=scene===40?progress:0;
        for(let i=0;i<5;i++){const a=i*2*Math.PI/5-Math.PI/2,rad=(panel?148:190)*(1-gathering);
          const x=Math.cos(a)*rad*1.55,y=Math.sin(a)*rad;path([[0,0],[x,y]],"#b99d78",2);
          const size=68*(1-gathering);if(size>2)tile(i+1,x-size,y-size*.75,size*2,size*1.5);}
        circle(0,0,9+11*pulse,accent);
      }
      if(!paused)frame=requestAnimationFrame(paint);
    }
    atlas.onload=()=>{if(paused)paint();};paint();
    const resize = paused && scene>=34 ? new ResizeObserver(paint) : null;
    resize?.observe(canvas);
    return ()=>{cancelAnimationFrame(frame);resize?.disconnect();atlas.onload=null;};
  },[scene,cue,bpm,seconds,paused]);
  return <canvas ref={ref} className="thought-score" role="img" aria-label={names[scene-31]}/>;
}
