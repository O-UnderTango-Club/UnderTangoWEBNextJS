import { useEffect, useRef } from "react";
import { gridNumber } from "./diagonal-study";
import { FOUR_STUDY_CUE, FIVE_STUDY_CUE, IDENTITY_CUE } from "./show-score";

// A single period is sufficient even when the percussion and the transport bar are coprime.
export function pulseLoop(ctx:AudioContext,bpm:number,period:4|5|7) {
  const rate=ctx.sampleRate, beat=rate*60/bpm;
  const buffer=ctx.createBuffer(1,Math.round(beat*period),rate), data=buffer.getChannelData(0);
  const start=Math.round((period-1)*beat);
  const count=Math.min(data.length-start,Math.round(rate*(period===7?.19:period===4?.105:.28)));
  let seed=3701, previous=0;
  for(let i=0;i<count;i++){
    const t=i/rate;
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const noise=seed/2147483648-1, high=(noise-previous)*.5;
    previous=noise;
    let value:number;
    if(period===7){
      // A rounded wooden tap with a low, quickly settling pitch.
      value=.26*Math.sin(2*Math.PI*(252*t+1.7*(1-Math.exp(-t/.018))))*Math.exp(-t/.042)
        +.07*Math.sin(2*Math.PI*615*t)*Math.exp(-t/.019);
    } else {
      const closed=period===4;
      const metal=Math.sin(2*Math.PI*3299*t+2.2*Math.sin(2*Math.PI*2207*t))
        +.65*Math.sin(2*Math.PI*5573*t+1.8*Math.sin(2*Math.PI*1783*t));
      value=(closed ? .17*high+.065*metal : .075*high+.09*metal)*Math.exp(-t/(closed?.022:.071));
    }
    data[start+i]=value*Math.min(1,i/(rate*.0014))*Math.min(1,(count-i-1)/(rate*.008));
  }
  return buffer;
}

const mod=(n:number,m:number)=>((n%m)+m)%m;
const colors=["#b8b6bd","#fff7ea","#f1cc56","#ed9b50","#70cee8","#b995e3","#ee7168","#77bb8d","#101119"];
const axes=[[1,0],[-1,-1],[0,-1],[1,-1]] as const;
const symbol=(n:number)=>n===0?"Ø":String(n);

function paint(canvas:HTMLCanvasElement,scene:number,beat:number) {
  const w=canvas.width, h=canvas.height, g=canvas.getContext("2d");
  if(!g || !w || !h)return;
  const portrait=w<h, dx=w/(portrait?9:17), dy=Math.min(h/11,dx*.85);
  const cx=w/2,cy=h*.48, rows=Math.ceil(h/dy),cols=Math.ceil(w/dx/2)+1;
  const unit=Math.min(dx,dy), font=unit*.48;
  const residue=(n:number)=>mod(n,9);
  const x=(c:number)=>cx+c*dx, y=(r:number)=>cy+r*dy;
  const line=(c:number,r:number,ec:number,er:number,color:string,width:number,alpha=1)=>{
    g.globalAlpha=alpha;g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    g.moveTo(x(c),y(r));g.lineTo(x(ec),y(er));g.stroke();g.globalAlpha=1;
  };
  const ring=(c:number,r:number,color:string,width:number)=>{
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.arc(x(c),y(r),unit*.39,0,2*Math.PI);g.stroke();
  };
  g.clearRect(0,0,w,h);
  const top=h*.1,bottom=h*.81;
  g.save();g.beginPath();g.rect(0,top,w,bottom-top);g.clip();
  line(-cols,0,cols,0,"#ac9ca2",unit*.027,.8);
  const diagonal=scene===FOUR_STUDY_CUE || scene===FIVE_STUDY_CUE;
  const period=scene===FOUR_STUDY_CUE?4:5;
  const step=Math.floor((beat+1)/period)-1, stamp=Math.max(0,beat)+1;
  const zero=beat>=0 && residue(stamp)===0;
  const pairIndex=Math.floor(mod(beat-8,16)/2);
  if(diagonal && step>=0){
    const sign=period===4?1:-1;
    for(let r=-rows;r<=rows;r++)for(let c=-cols;c<=cols;c++){
      const number=gridNumber(r,c), idx=mod((number*(period===4?7:2))-1,9);
      if(idx<=step && (idx>0 || step>=9))
        line(c,r,c-sign,r+sign,colors[period],unit*.045,.53);
    }
  } else if(scene===IDENTITY_CUE && beat>=8){
    axes.forEach(([c,r],i)=>{
      if(i!==pairIndex && pairIndex<4)return;
      line(c,r,0,0,colors[i+1],unit*.09);
      line(0,0,-c,-r,i===0?"#aba8b6":colors[8-i],unit*.09);
      ring(c,r,colors[i+1],unit*.055);ring(-c,-r,i===0?"#aba8b6":colors[8-i],unit*.055);
    });
  } else if(!diagonal && scene!==IDENTITY_CUE && beat>=0){
    // Plane fronts are perpendicular to travel in lattice coordinates. Repeat at the matrix period.
    for(let k=-rows-cols-9;k<=rows+cols+9;k++){
      if(mod(k+stamp,3)===0)line(-cols,k,cols,k,colors[3],unit*.12,.77);
      if(mod(k-stamp,3)===0)line(-cols,k+.12,cols,k+.12,colors[6],unit*.09,.77);
      for(const n of [2,7,4,5]){
        const rising=n===4 || n===5;
        const phase=(n===7 || n===4 ? 2 : -2)*stamp;
        if(residue(k-phase)!==0)continue;
        const slope=rising?1:-1;
        // c-r=k for 4/5, c+r=k for 2/7.
        const offset=residue(stamp)===0 && (n===5 || n===7) ? .13 : 0;
        line(-cols,slope*(-cols-k)+offset,cols,slope*(cols-k)+offset,colors[n],unit*.094,.76);
      }
    }
    for(let c=-cols;c<=cols;c++){
      const white=residue(c-stamp)===0, black=residue(c+stamp)===0;
      if(!white && !black)continue;
      if(black && !white)line(c,-rows,c,rows,"#a6a0ae",unit*.30,.76);
      line(c,-rows,c,rows,white&&black?"#9999a0":white?colors[1]:colors[8],unit*.24);
    }
  }
  g.textAlign="center";g.textBaseline="middle";g.font="400 "+font+"px Georgia,serif";
  for(let r=-rows;r<=rows;r++)for(let c=-cols;c<=cols;c++){
    if(y(r)<top-unit || y(r)>bottom+unit)continue;
    const n=gridNumber(r,c);
    const marked=diagonal && step>=0 && n===residue((step+1)*period);
    if(marked)ring(c,r,colors[period],unit*.043);
    g.fillStyle=r===0?"#fbefdf":"#c4b9c9";
    if(marked)g.fillStyle=colors[period];
    g.strokeStyle="#201c28";g.lineWidth=font*.16;g.strokeText(symbol(n),x(c),y(r));
    g.fillText(symbol(n),x(c),y(r));
  }
  g.restore();
  g.textAlign="center";g.textBaseline="middle";
  let caption:string, detail:string;
  if(diagonal){
    const active=residue((step+1)*period), previous=residue(step*period)||9;
    caption=period===4?"4   ↗   La diagonal ascendente":"5   ↙   La diagonal descendente";
    detail=step<0?"Primer golpe en el pulso "+period:(step===0?"Desde el "+period:previous+" + "+period+" → "+(active||9))+"     ·     pulso "+(mod(beat,period===4?16:32)+1);
  } else if(scene===IDENTITY_CUE){
    const n=mod(Math.max(0,beat),8)+1;
    caption=beat<8?"Sumar 0 o 9 conserva el número":"Los opuestos se unen a través de 0/9";
    detail=beat<8 ? n+" + 0 = "+n+"       "+n+" + 9 = "+(n+9)+" → "+n
      : pairIndex<4 ? (pairIndex+1)+" + "+(8-pairIndex)+" = 9" : "1 + 8     ·     2 + 7     ·     3 + 6     ·     4 + 5";
    if(beat>=8)ring(0,0,colors[0],unit*.055);
  } else {
    caption="Ocho direcciones";
    detail=zero?"1 y 8 coinciden en 0/9":"1 →   8 ←      3 ↑   6 ↓      2 ↖   7 ↘      4 ↗   5 ↙";
  }
  g.fillStyle="#f8eddd";g.font="400 "+Math.min(w*.046,h*.048)+"px Georgia,serif";
  g.fillText(caption,cx,h*.87,w*.94);
  g.fillStyle="#dfcfbf";g.font="400 "+Math.min(w*.036,h*.032)+"px system-ui,sans-serif";
  g.fillText(detail,cx,h*.934,w*.94);
}

type Props={scene:number;cue:{context:AudioContext};startBeat:number|null;bpm:number;
  clock:(ctx:BaseAudioContext,bpm:number)=>number;output:GainNode;paused:boolean;audible:boolean};

export function ClosingStudy({scene,cue,startBeat,bpm,clock,output,paused,audible}:Props){
  const ref=useRef<HTMLCanvasElement>(null),live=useRef({bpm,paused,audible});
  live.current={bpm,paused,audible};
  useEffect(()=>{
    const canvas=ref.current;if(!canvas)return;
    let lastBeat=-2,lastClick=-1,frame=0;
    const ctx=cue.context;
    function draw(){
      const {bpm,paused,audible}=live.current;
      const duration=60/bpm, origin=clock(ctx,bpm);
      const elapsed=startBeat===null?-1:(ctx.currentTime-origin)/duration-startBeat;
      const beat=paused?Math.max(-1,lastBeat):Math.max(-1,Math.floor(elapsed));
      const ratio=Math.min(window.devicePixelRatio||1,2);
      const w=Math.round(canvas!.clientWidth*ratio),h=Math.round(canvas!.clientHeight*ratio);
      if(beat!==lastBeat || canvas!.width!==w || canvas!.height!==h){
        if(canvas!.width!==w || canvas!.height!==h){canvas!.width=w;canvas!.height=h;}
        paint(canvas!,scene,beat);lastBeat=beat;
        canvas!.dataset.beat=String(beat+1);
      }
      const tick=Math.floor(elapsed+.032/duration);
      if(!paused && startBeat!==null && ctx.state==="running" && tick>=0 && tick>lastClick){
        lastClick=tick;
        if(audible){
          const click=ctx.createOscillator(),env=ctx.createGain(),at=Math.max(ctx.currentTime,origin+(startBeat+tick)*duration);
          click.frequency.value=1400;env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(.14,at+.002);
          env.gain.exponentialRampToValueAtTime(.0001,at+.045);click.connect(env).connect(output);
          click.start(at);click.stop(at+.05);click.onended=()=>{click.disconnect();env.disconnect();};
        }
      }
      frame=requestAnimationFrame(draw);
    }
    draw();return ()=>cancelAnimationFrame(frame);
  },[scene,cue,startBeat,clock,output]);
  return <canvas ref={ref} role="img" aria-label={scene===FOUR_STUDY_CUE?"Diagonal del 4 hacia arriba a la derecha":scene===FIVE_STUDY_CUE?"Diagonal del 5 hacia abajo a la izquierda":scene===IDENTITY_CUE?"Identidad y pares complementarios alrededor de 0/9":"Matriz de las ocho direcciones por pulso"} style={{position:"absolute",inset:0,width:"100%",height:"100%",background:"radial-gradient(ellipse at 50% 48%,#342a39,#15111d 78%)",pointerEvents:"none"}}/>;
}
