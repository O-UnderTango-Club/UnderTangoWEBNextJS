import { useEffect, useRef, useState } from "react";

const mod = (n:number, m:number) => ((n % m) + m) % m;

// The natural brushed-metal scrape belongs to S2.
export function guiroLoop(ctx: AudioContext, bpm:number) {
  const rate=ctx.sampleRate, beat=rate*60/bpm;
  const length=Math.round(Math.min(.49*rate,beat*.96));
  const scrape=new Float32Array(length);
  const contact=Math.min(.145,length/rate*.44);
  // Inharmonic partials of thin metal, with a little low body below the shimmer.
  const modes=[
    [1187,.046,.045],[2609,.13,.16],[3779,.21,.21],
    [4967,.17,.15],[6581,.11,.10],[8243,.069,.045]
  ].filter(([hz])=>hz<rate*.44).map(([hz,decay,gain])=>{
    const phase=2*Math.PI*hz/rate, damping=Math.exp(-1/(rate*decay));
    return {a:2*damping*Math.cos(phase),b:damping*damping,
      drive:gain*Math.sin(phase),last:0,previous:0};
  });
  let seed=71;
  const noise=()=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/2147483648-1;
  };
  let nextRidge=0, ridgeGain=0, ridgeAge=0, lastNoise=0, peak=0;
  for(let i=0;i<length;i++){
    const t=i/rate, progress=Math.min(1,t/contact);
    if(t<contact && i>=nextRidge){
      ridgeAge=0;
      ridgeGain=(1-progress)**1.35*(i===0?1:.58+.14*noise());
      nextRidge=i+Math.round(rate*(.009+.010*progress)*(1+.22*noise()));
    }
    const white=noise(), air=(white-lastNoise)*.5;
    lastNoise=white;
    const strike=ridgeAge===0?ridgeGain:0;
    const brush=air*ridgeGain*Math.exp(-ridgeAge/(.0022*rate));
    ridgeAge++;
    let sample=.12*brush;
    for(const mode of modes){
      const ringing=mode.a*mode.last-mode.b*mode.previous+mode.drive*(strike+.11*brush);
      mode.previous=mode.last;mode.last=ringing;sample+=ringing;
    }
    const fade=Math.min(1,(length-1-i)/(.038*rate));
    const attack=1+.95*Math.exp(-t/.012);
    scrape[i]=sample*attack*fade*fade;
    if(Math.abs(scrape[i])>Math.abs(scrape[peak]))peak=i;
  }
  const gain=.27/Math.max(.001,Math.abs(scrape[peak]));
  for(let i=0;i<length;i++)scrape[i]*=gain;
  const loop=ctx.createBuffer(1,Math.round(2*beat),rate), out=loop.getChannelData(0);
  out.set(scrape);
  return loop;
}

// Columns advance by one. Each row down subtracts three, so the rows repeat in threes.
export function gridNumber(row:number,col:number) {
  return mod(col - 3*row, 9);
}

function diagonalCycle(addend:number) {
  return Array.from({length:9}, (_, i) => mod((i+1)*addend, 9));
}

const forwardCycle=diagonalCycle(2), reverseCycle=diagonalCycle(7);

function drawGrid(canvas:HTMLCanvasElement, elapsed:number, inverse:boolean, step:number) {
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if(!w || !h)return;
  const ratio=Math.min(window.devicePixelRatio || 1,2);
  if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
    canvas.width=Math.round(w*ratio); canvas.height=Math.round(h*ratio);
  }
  const g=canvas.getContext("2d");
  if(!g)return;
  g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
  const dx=w/(w<h?9:17), dy=Math.min(h/15,dx*.9);
  // Both studies settle on the same matrix, with 2 at the center.
  const freeze=16, remaining=freeze-Math.min(Math.max(0,elapsed),freeze);
  const travel=(inverse ? remaining : -remaining)-2;
  const moving=elapsed<freeze, accent=inverse?"#95d8e4":"#f5be78";
  const columns=Math.ceil(w/dx/2)+2, rows=Math.ceil(h/dy/2)+1;
  const reach=elapsed<4 ? 0 : elapsed<8 ? 1 : Math.min(rows,2+Math.floor((elapsed-8)*rows/8));
  const mark=mod(elapsed,4);
  const smooth=(v:number)=>{let t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
  const nine=mark<.28 ? 1-smooth(mark/.28) : smooth((mark-3)/.28);
  const morph=elapsed<.28?0:nine;
  const size=Math.min(dx*.50,dy*.62);
  const sequence=inverse ? reverseCycle : forwardCycle;
  const current=step<0 ? -1 : mod(step,sequence.length);
  const direction=inverse ? -1 : 1;
  const frozen=elapsed>=freeze;
  g.font="400 "+size+"px Georgia,serif";g.textAlign="center";g.textBaseline="middle";
  const cx=w/2,cy=h/2,originCol=Math.floor(-travel);
  for(let r=-reach;r<=reach;r++) for(let c=originCol-columns;c<=originCol+columns;c++) {
    const x=cx+(c+travel)*dx,y=cy+r*dy;
    const n=gridNumber(r,c), index=sequence.indexOf(n);
    const active=step>=index;
    if(active && (index>0 || step>=sequence.length)) {
      g.strokeStyle=accent;g.globalAlpha=.48;g.lineWidth=1.5;
      // Join adjacent cells, leaving room for the ring at each end of the segment.
      const inset=size*.69/Math.hypot(dx,dy);
      g.beginPath();g.moveTo(x+direction*dx*inset,y+direction*dy*inset);
      g.lineTo(x+direction*dx*(1-inset),y+direction*dy*(1-inset));g.stroke();
    }
    g.globalAlpha=1;
    if(active){
      g.fillStyle="#16101e";
      g.beginPath();g.arc(x,y,size*.69,0,Math.PI*2);g.fill();
      g.strokeStyle=accent;g.lineWidth=index===current?2.4:1.2;
      g.globalAlpha=index===current?1:.55;g.stroke();g.globalAlpha=1;
    }
    if(n===0){
      const m=morph;
      g.strokeStyle=active?accent:moving?"#daae85":"#aa8e7c";g.lineWidth=Math.max(1.4,size*.069);
      g.beginPath();g.ellipse(x,y-m*size*.13,size*(.23-.043*m),size*(.32-.13*m),0,0,2*Math.PI);g.stroke();
      g.beginPath();g.moveTo(x+size*(.25-.07*m),y-size*(.36-.22*m));
      g.lineTo(x+size*(-.25+.40*m),y+size*.35);g.stroke();
    } else {
      g.fillStyle=active?accent:r===0?"#f4ead9":frozen?"#ac9eac":"#c5b9c6";g.fillText(String(n),x,y);
    }
  }
}

type Props={duration:number;cue:{context:AudioContext;beginsAt:number};startBeat:number|null;inverse:boolean;bpm:number;
  clock:(ctx:BaseAudioContext,bpm:number)=>number;output:GainNode; narrationOutput:GainNode;paused:boolean;audible:boolean};

export function DiagonalStudy({duration,narrationOutput, cue,startBeat,inverse,bpm,clock,output,paused,audible}: Props) {
  const canvas=useRef<HTMLCanvasElement>(null), live=useRef({bpm,paused,audible});
  live.current={bpm,paused,audible};
  const activeSpeech=useRef<SpeechSynthesisUtterance|null>(null);
  const [caption,setCaption]=useState(false);
  const words=inverse?"Siete más siete abre la diagonal en sentido contrario.":"Dos más dos da una nueva direccionalidad.";
  useEffect(()=>{
    const node=canvas.current;
    if(!node)return;
    drawGrid(node,0,inverse,-1);
    if(startBeat===null)return;
    const ctx=cue.context, first=startBeat, bus=ctx.createGain();bus.connect(output);
    let voice:AudioBuffer|undefined, source:AudioBufferSourceNode|undefined;
    let failed=false, began=false, done=false, disposed=false, frame=0, lastClick=-1, traceAt:number|undefined;
    let utterance:SpeechSynthesisUtterance|undefined, timer=0, endTime=Infinity;
    const synth=window.speechSynthesis;
    const asset=inverse?"/multiversos/diagonal-siete.wav":"/multiversos/diagonal-dos.wav";
    const controller=new AbortController();
    void fetch(asset,{signal:controller.signal}).then(r=>{
      if(!r.ok) throw new Error("voice"); return r.arrayBuffer();
    }).then(bytes=>ctx.decodeAudioData(bytes)).then(v=>{voice=v;}).catch(()=>{failed=true;});
    const fallback=()=>{
      if(disposed || source || !voice)return;
      source=ctx.createBufferSource();source.buffer=voice;source.connect(narrationOutput);
      source.start();endTime=ctx.currentTime+voice.duration;source.onended=()=>{done=true;};
    };
    function speak() {
      began=true;setCaption(true);
      if (voice) { fallback(); return; }
      const spanish=synth?.getVoices().filter(v=>v.localService && /^es\b/i.test(v.lang));
      const chosen=spanish?.find(v=>/natural|premium|sabina|helena|paulina|mónica|monica/i.test(v.name)) ?? spanish?.[0];
      if(!chosen){fallback();if(failed)endTime=ctx.currentTime+3.5;return;}
      utterance=new SpeechSynthesisUtterance(words);utterance.voice=chosen;utterance.lang=chosen.lang;utterance.rate=.94;utterance.volume=Math.min(1,narrationOutput.gain.value);
      utterance.onstart=()=>{window.clearTimeout(timer);};
      activeSpeech.current=utterance;
      utterance.onend=()=>{done=true;activeSpeech.current=null;};
      utterance.onerror=()=>{activeSpeech.current=null;utterance=undefined;fallback();};
      timer=window.setTimeout(()=>{if(utterance){utterance.onend=null;utterance.onerror=null;synth.cancel();activeSpeech.current=null;utterance=undefined;fallback();}},1000);
      synth.speak(utterance);
    }
    // Ask for installed voices before the grid has finished expanding.
    synth?.getVoices();
    let lastFrame=-1;
    function draw(){
      const {bpm,paused,audible}=live.current;
      if(!paused && ctx.state==="running"){
        const origin=clock(ctx,bpm), beat=60/bpm, now=ctx.currentTime, elapsed=(now-origin)/beat-first;
        const next=Math.floor(elapsed+.035/beat);
        if(next>=0 && next>lastClick){
          lastClick=next;
          if(audible){const click=ctx.createOscillator(),env=ctx.createGain(),at=Math.max(now,origin+(first+next)*beat);
            click.frequency.value=1400;env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(.14,at+.002);
            env.gain.exponentialRampToValueAtTime(.0001,at+.045);click.connect(env).connect(bus);
            click.start(at);click.stop(at+.05);click.onended=()=>{click.disconnect();env.disconnect();};}
        }
        if(elapsed>=16 && !began && (voice || failed))speak();
        if(began && !utterance && !source && !done){if(voice)fallback();else if(failed && endTime===Infinity)endTime=now+3.5;}
        const interval=inverse?7:2, offset=inverse?6:0;
        if((done || now>=endTime) && traceAt===undefined)traceAt=offset+interval*Math.ceil((elapsed-offset)/interval);
        const step=traceAt===undefined||elapsed<traceAt?-1:Math.floor((elapsed-traceAt)/interval);
        if(now-lastFrame>=1/55 || lastFrame<0){
          node!.parentElement!.style.clipPath=`inset(${inverse ? 34*(1-Math.min(1,Math.max(0,elapsed)/Math.max(1,duration-1))) : 34}% 0)`;
          drawGrid(node!,Math.max(0,elapsed),inverse,step);
          node!.dataset.stage=step>=0?"diagonal":elapsed>=16?"voz":elapsed>=8?"grilla":elapsed>=4?"tres-filas":"centro";
          node!.dataset.step=String(step);node!.dataset.pulse=String(Math.max(0,Math.floor(elapsed)+1));lastFrame=now;
        }
      }
      frame=requestAnimationFrame(draw);
    }
    draw();
    return ()=>{disposed=true;controller.abort();cancelAnimationFrame(frame);window.clearTimeout(timer);
      if(utterance && activeSpeech.current===utterance){utterance.onend=null;utterance.onerror=null;synth.cancel();activeSpeech.current=null;}
      if(source){source.onended=null;source.stop();source.disconnect();}bus.disconnect();};
  },[cue,startBeat,narrationOutput,inverse,output,clock,words,duration]);
  useEffect(()=>{const synth=window.speechSynthesis;if(activeSpeech.current && synth?.speaking){if(paused)synth.pause();else if(synth.paused)synth.resume();}},[paused]);
  return <div className="diagonal-study" data-inverse={inverse} role="group" aria-label={inverse?"Diagonal del 7":"Diagonal del 2"}>
    <style>{`
      .diagonal-study{position:absolute;inset:0;z-index:1;clip-path:inset(34% 0);background:radial-gradient(ellipse,#2c2233,#100e19 78%);pointer-events:none}
      .diagonal-study canvas{width:100%;height:100%;display:block}
      .diagonal-study p{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);width:max-content;max-width:90%;margin:0;padding:.38em .75em;
        text-align:center;background:#17131ff2;color:#fff0db;border-top:1px solid #9c8272;font:400 clamp(14px,min(3.3cqw,4.2cqh),32px)/1.25 Georgia,serif;}
    `}</style>
    <canvas ref={canvas} role="img" aria-label={inverse?"Grilla y recorrido diagonal abajo a la derecha: 7, 5, 3, 1, 8, 6, 4, 2, 9 y vuelve al 7.":"Grilla y recorrido diagonal arriba a la izquierda: 2, 4, 6, 8, 1, 3, 5, 7, 9 y vuelve al 2."}/>
    {caption && <p>{inverse?"7 más 7 abre la diagonal en sentido contrario.":"2 más 2 da una nueva direccionalidad."}</p>}
  </div>;
}
