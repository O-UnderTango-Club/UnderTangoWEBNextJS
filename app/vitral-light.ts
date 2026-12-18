import { pulse } from "./vitral-score";

// Bounds in the master plate, light centre, frequency band and MIDI note.
export const zones = [
  [0,0,148,158,78,79,0,45], [148,0,96,80,202,26,2,81],
  [244,0,206,105,371,41,2,79], [148,80,144,145,208,182,1,62],
  [292,105,158,136,355,164,2,74], [0,158,148,160,84,270,1,69],
  [148,225,144,93,209,269,1,65], [0,318,116,180,66,421,0,50],
  [116,318,96,180,165,391,0,57], [212,318,56,180,234,421,1,60],
  [268,241,182,176,331,351,2,77], [268,417,182,81,349,462,1,72],
  [0,498,450,64.5,225,526,0,38]
];
const colors=["#ffae4a","#ffe5a6","#54eaff"];
export type Hit={x:number;y:number;at:number;index:number};

export function lightEngine(canvas:HTMLCanvasElement){
  const ctx=canvas.getContext("2d")!;
  ctx.setTransform(2,0,0,2,0,0);
  const bins=new Uint8Array(1024);
  const energy=[0,0,0];
  function glow(x:number,y:number,r:number,color:string,strength:number){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(.32,color+"80");
    g.addColorStop(1,color+"00");
    ctx.fillStyle=g;
    ctx.globalAlpha=Math.min(1,strength);
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  return (time:number,now:number,input:AnalyserNode|null,hits:Hit[],still:boolean)=>{
    ctx.clearRect(0,0,450,563);
    if(input)input.getByteFrequencyData(bins);
    const frame=Math.floor(time*30)%1440;
    const hz=input?input.context.sampleRate/input.fftSize:1;
    const live=[0,0,0];
    if(input)for(let i=1;i<bins.length;i++){
      const b=i*hz<160?0:i*hz<2300?1:2;
      live[b]=Math.max(live[b],bins[i]/255);
    }
    const external=Math.max(...live)>.09;
    for(let i=0;i<3;i++){
      const level=external?Math.pow(live[i],2):pulse[frame*3+i];
      energy[i]+=(level-energy[i])*(level>energy[i] ? .65 : .23);
    }
    const [bass,mid,high]=energy;
    if(!still){
      zones.forEach(([,,,,x,y,b],i)=>{
        const level=energy[b];
        glow(x,y,32+level*51,colors[b],level*(i===3 ? .42 : .66));
      });
      // Glints follow the record grooves, the folds, the pads and falling water.
      for(let i=0;i<4;i++){
        const a=time*1.7+i*1.55;
        glow(78+58*Math.cos(a),79+58*Math.sin(a),4+bass*12,"#fff3c0",.24+bass);
      }
      for(let i=0;i<9;i++){
        const v=energy[i%3];
        const x=122+i*10;
        ctx.fillStyle=i%2?"#ff4a33":"#ffae4a";
        ctx.globalAlpha=v*v*.66;
        ctx.beginPath();ctx.moveTo(x,359);ctx.lineTo(x+4,363);
        ctx.lineTo(x-4,470);ctx.lineTo(x-8,473);ctx.fill();
      }
      for(let i=0;i<6;i++)for(let j=0;j<8;j++){
        const v=energy[i%3];
        if(j/9>v)continue;
        ctx.fillStyle=i%2?"#4bfbff":"#fff1bb";
        ctx.globalAlpha=v*.93;
        ctx.fillRect(39+i*9-j*.5,442+i*3-j*8,6,6);
      }
      for(let i=0;i<32;i++){
        const x=275+i*37%147,y=367-(x-275)*.61+(time*78+i*39)%90;
        glow(x,y,2+high*8,"#85eaff",.14+high*.8);
      }
      if(high>.45)for(const x of [321,343])glow(x,345,7,"#d2ffff",high);
    }
    for(const hit of hits){
      const t=(now-hit.at)/850;
      if(t<0||t>=1)continue;
      const [,,,,x,y,band]=zones[hit.index];
      glow(x,y,75,colors[band],1-t);
      glow(hit.x,hit.y,46,"#ffffff",(1-t)**2);
      if(still)continue;
      ctx.strokeStyle=colors[band];ctx.lineWidth=1.6;ctx.globalAlpha=(1-t)**2;
      ctx.beginPath();ctx.arc(hit.x,hit.y,5+64*t,0,2*Math.PI);ctx.stroke();
      for(let k=0;k<12;k++){
        const angle=k*Math.PI/6+t*.4,r=(32+13*(k%4))*t;
        glow(hit.x+Math.cos(angle)*r,hit.y+Math.sin(angle)*r,5,colors[band],1-t);
      }
    }
    ctx.globalAlpha=1;
  };
}
