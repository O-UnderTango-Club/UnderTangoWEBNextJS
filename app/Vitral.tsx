"use client";

import {useEffect,useRef,useState, type MouseEvent} from "react";
import type {Language} from "./studio-copy";
import {lightEngine,zones,type Hit} from "./vitral-light";
import s from "./Vitral.module.css";

const copy={
  es:{
    names:["Vinilo","Estrella","Tucán","Rostros","Perfil oculto","Pad del hombro","Abrazo","Pad del bandoneón","Fuelle","Ocho","Cascada","Piano","UnderTango Club"],
    alt:"Vitral XV · Entre surcos. Una pareja de tango entre un vinilo, un tucán, una cascada y un bandoneón electrónico.",
    hint:"Tocá el vitral para crear luz y sonido.",play:"Activar música",mute:"Silenciar música",
    share:"Usar otro audio",end:"Desconectar",hold:"Pausar luces",resume:"Animar luces",
    explain:"Elegí una pestaña o pantalla con audio y activá «Compartir audio». Solo analizamos el sonido en tu navegador. Nada se graba ni se envía.",
    choose:"Elegir fuente",cancel:"Cancelar",none:"Sin audio compartido. El vitral sigue su propia música.",error:"No se pudo reproducir el sonido. Probá otra vez."
  },
  en:{
    names:["Record","Star","Toucan","Faces","Hidden profile","Shoulder pad","Embrace","Bandoneon pad","Bellows","Eight","Waterfall","Piano","UnderTango Club"],
    alt:"Vitral XV · Entre surcos. Two dancers surrounded by a record, a toucan, a waterfall and an electronic bandoneon.",
    hint:"Touch the artwork to play with light and sound.",play:"Play music",mute:"Mute music",
    share:"Use other audio",end:"Disconnect",hold:"Pause lights",resume:"Animate lights",
    explain:"Choose a tab or screen and enable “Share audio”. Only sound is analyzed, locally in your browser. Nothing is recorded or sent.",
    choose:"Choose source",cancel:"Cancel",none:"No shared audio. The lights are following the original music.",error:"Couldn’t play sound. Please try again."
  },
  pt:{
    names:["Vinil","Estrela","Tucano","Rostos","Perfil oculto","Pad do ombro","Abraço","Pad do bandoneon","Fole","Oito","Cascata","Piano","UnderTango Club"],
    alt:"Vitral XV · Entre surcos. Um casal de tango entre um vinil, um tucano, uma cascata e um bandoneon eletrônico.",
    hint:"Toque no vitral para criar luz e som.",play:"Ativar música",mute:"Silenciar música",
    share:"Usar outro áudio",end:"Desconectar",hold:"Pausar luzes",resume:"Animar luzes",
    explain:"Escolha uma aba ou tela e ative «Compartilhar áudio». Só o som é analisado no navegador. Nada é gravado ou enviado.",
    choose:"Escolher fonte",cancel:"Cancelar",none:"Sem áudio compartilhado. As luzes seguem a música original.",error:"Não foi possível reproduzir o som. Tente novamente."
  }
};

function stopTracks(stream:MediaStream){stream.getTracks().forEach(track=>track.stop())}

function OriginalVitral({lang}:{lang:Language}){
  const t=copy[lang];
  const canvas=useRef<HTMLCanvasElement>(null);
  const song=useRef<HTMLAudioElement>(null);
  const clock=useRef(0);
  const hits=useRef<Hit[]>([]);
  const context=useRef<AudioContext|null>(null);
  const capture=useRef<{stream:MediaStream;source:MediaStreamAudioSourceNode;meter:AnalyserNode}|null>(null);
  const [music,setMusic]=useState(false);
  const [sharing,setSharing]=useState(false);
  const [supported,setSupported]=useState(false);
  const [ask,setAsk]=useState(false);
  const [pending,setPending]=useState(false);
  const [paused,setPaused]=useState(false);
  const [message,setMessage]=useState("");
  const [hover,setHover]=useState(-1);

  function disconnect(){
    const c=capture.current;
    if(c){c.source.disconnect();stopTracks(c.stream);capture.current=null}
    setSharing(false);
  }
  useEffect(()=>{
    clock.current=performance.now();
    setSupported(typeof navigator.mediaDevices?.getDisplayMedia==="function");
    setPaused(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const audio=song.current!;
    function leave(){disconnect();audio.pause()}
    window.addEventListener("pagehide",leave);
    return ()=>{
      window.removeEventListener("pagehide",leave);
      leave();
      void context.current?.close();
      context.current=null;
    };
  },[]);
  useEffect(()=>{
    const plate=canvas.current!,audio=song.current!;
    const paint=lightEngine(plate);
    let raf=0,last=0,visible=true,dirty=true;
    function tick(now:number){
      raf=requestAnimationFrame(tick);
      if(!visible||now-last<32)return;
      if(paused&&!hits.current.length&&!dirty)return;
      last=now;
      hits.current=hits.current.filter(h=>now-h.at<850);
      const phase=audio.paused?Math.max(0,now-clock.current)/1000:audio.currentTime;
      paint(phase,now,capture.current?.meter??null,hits.current,paused);
      dirty=false;
    }
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});
    observer.observe(plate);
    raf=requestAnimationFrame(tick);
    return ()=>{observer.disconnect();cancelAnimationFrame(raf)};
  },[paused]);

  function engine(){
    const ctx=context.current??(context.current=new AudioContext());
    if(ctx.state==="suspended")void ctx.resume().catch(()=>setMessage(t.error));
    return ctx;
  }
  function playZone(i:number,event:MouseEvent<HTMLButtonElement>){
    const bounds=canvas.current!.getBoundingClientRect();
    const [,,,,cx,cy,band,note]=zones[i];
    const x=event.detail?(event.clientX-bounds.left)*450/bounds.width:cx;
    const y=event.detail?(event.clientY-bounds.top)*562.5/bounds.height:cy;
    hits.current=[...hits.current.slice(-15),{index:i,x,y,at:performance.now()}];
    try{
      const ctx=engine(),now=ctx.currentTime;
      const step=i===7?Math.min(4,Math.max(0,Math.floor(x/24))):i===11?Math.min(4,Math.max(0,Math.floor((x-268)/37))):0;
      const hz=440*2**((note+[0,3,5,7,10][step]-69)/12);
      const duration=[.52,.85,1.2][band];
      for(const ratio of [1,2.002,3.01]){
        const osc=ctx.createOscillator(),gain=ctx.createGain();
        osc.type=i===8||i===7?"triangle":"sine";
        osc.frequency.value=hz*ratio;
        gain.gain.setValueAtTime(0,now);
        gain.gain.linearRampToValueAtTime(.115/(ratio*ratio),now+.013);
        gain.gain.exponentialRampToValueAtTime(.0001,now+duration/Math.sqrt(ratio));
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);osc.stop(now+duration);
      }
    }catch{setMessage(t.error)}
  }
  async function toggleSong(){
    const audio=song.current!;
    setMessage("");
    if(!audio.paused){audio.pause();return}
    try{
      audio.currentTime=((performance.now()-clock.current)/1000)%48;
      audio.volume=.68;
      await audio.play();
    }catch{if(audio.error||!audio.paused)setMessage(t.error)}
  }
  async function share(){
    setAsk(false);setPending(true);setMessage("");
    let stream:MediaStream|undefined;
    try{
      const ctx=engine();
      stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,systemAudio:"include"} as DisplayMediaStreamOptions);
      stream.getVideoTracks().forEach(track=>track.stop());
      const track=stream.getAudioTracks()[0];
      if(!track||track.readyState==="ended"||context.current!==ctx)throw new Error();
      const meter=ctx.createAnalyser();
      meter.fftSize=2048;meter.smoothingTimeConstant=.44;
      const source=ctx.createMediaStreamSource(stream);
      source.connect(meter);
      capture.current={stream,source,meter};
      track.onended=()=>{if(capture.current?.stream===stream)disconnect()};
      song.current?.pause();
      setPaused(false);setSharing(true);
    }catch{
      if(stream)stopTracks(stream);
      setMessage(t.none);
    }finally{setPending(false)}
  }

  return <figure className={s.instrument} aria-label="Vitral XV · Entre surcos">
    <div className={s.glass}>
      <img src="/multiversos/vitral-xv.webp" width="1080" height="1350" alt={t.alt} draggable={false}/>
      <canvas ref={canvas} width="900" height="1125" aria-hidden="true"/>
      {zones.map(([x,y,w,h],i)=>
        <button type="button" className={s.key} key={i} aria-label={t.names[i]}
          style={{left:x/4.5+"%",top:y/5.625+"%",width:w/4.5+"%",height:h/5.625+"%"}}
          onMouseEnter={()=>setHover(i)} onMouseLeave={()=>setHover(-1)}
          onFocus={()=>setHover(i)} onBlur={()=>setHover(-1)}
          onClick={e=>playZone(i,e)}/>
      )}
    </div>
    <audio ref={song} src="/multiversos/entre-surcos.wav" preload="none" loop
      onPlay={()=>setMusic(true)} onPause={e=>{clock.current=performance.now()-e.currentTarget.currentTime*1000;setMusic(false)}}
      onError={()=>{setMusic(false);setMessage(t.error)}}/>
    <figcaption className={s.caption}>
      <div className={s.hint}>{hover<0?t.hint:"Vitral XV · "+t.names[hover]}</div>
      <div className={s.controls}>
        <button type="button" onClick={toggleSong} aria-pressed={music}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d={music?"M3 2h3v12H3zM10 2h3v12h-3z":"M3 1L15 8 3 15Z"}/></svg>
          {music?t.mute:t.play}
        </button>
        {supported&&<button type="button" aria-expanded={ask} disabled={pending}
          onClick={()=>{setMessage("");if(sharing)disconnect();else setAsk(!ask)}}>{sharing?t.end:t.share}</button>}
        <button type="button" aria-label={paused?t.resume:t.hold} title={paused?t.resume:t.hold}
          onClick={()=>setPaused(!paused)}>
          <svg width="17" height="17" viewBox="0 0 18 18" stroke="currentColor" fill="none" strokeWidth="1.6" aria-hidden="true">
            <path d={paused?"M2 9h2m2-4v8m3-12v16m3-12v8m3-4h2":"M5 3v12M13 3v12"}/>
          </svg>
        </button>
      </div>
      {ask&&<div className={s.notice} onKeyDown={e=>{if(e.key==="Escape")setAsk(false)}}>
        {t.explain}
        <div className={s.controls}><button type="button" onClick={share}>{t.choose}</button>
        <button type="button" onClick={()=>setAsk(false)}>{t.cancel}</button></div>
      </div>}
      <div role="status">{message}</div>
    </figcaption>
  </figure>;
}

const labels = {
 es:["Tocá el video para crear destellos.","Activar música","Silenciar música"],
 en:["Tap the video to create sparks.","Play music","Mute music"],
 pt:["Toque no vídeo para criar flashes de luz.","Ativar música","Silenciar música"]
};

function spark(e:MouseEvent<HTMLButtonElement>){
 const target=e.currentTarget;
 const rect=target.getBoundingClientRect();
 const x=e.detail?e.clientX-rect.left:rect.width/2;
 const y=e.detail?e.clientY-rect.top:rect.height/2;
 const calm=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 for(let i=0;i<(calm?1:13);i++){
  const el=document.createElement("span");
  const angle=Math.PI*i/6;
  const color=["#98ffda","#ffd07e","#a5dfff"][i%3];
  el.style.cssText=`position:absolute;pointer-events:none;left:${x}px;top:${y}px;width:${i?5:32}px;aspect-ratio:1;border-radius:50%;border:1px solid ${color};background:${i?color:"transparent"};box-shadow:0 0 14px ${color}`;
  target.appendChild(el);
  const distance=i?35+Math.random()*65:0;
  el.animate([{transform:"translate(-50%,-50%)",opacity:1},
   {transform:`translate(-50%,-50%) translate(${distance*Math.cos(angle)}px,${distance*Math.sin(angle)}px) scale(${calm?1:i?0.25:5})`,opacity:0}],
   {duration:calm?220:700,easing:"ease-out"}).finished.then(()=>el.remove(),()=>el.remove());
 }
}


type Movie = {
 unloadModule?:(name:string)=>void;
 setOption?:(module:string,option:string,value:object)=>void;
 getOptions?:()=>string[];
 mute():void; unMute():void; playVideo():void; destroy():void;
 setVolume(value:number):void;
};
function hideCaptions(p:Movie){
 // Embedded players can load the viewer's preferred track after playback starts.
 try{
  if(!p.getOptions?.()?.includes("captions"))return;
  p.setOption?.("captions","track",{});
  p.unloadModule?.("captions");
 }catch{
  // Caption support varies by player version. Keep playback independent.
 }
}

type Youtube = {Player:new (el:HTMLElement,options:object)=>Movie};

function MusicNote({active,label,disabled=false,onClick}:{
 active:boolean;label:string;disabled?:boolean;onClick:()=>void
}){
 return <button type="button" aria-label={label} aria-pressed={active}
  disabled={disabled} onClick={onClick}
  style={{display:"inline-grid",placeItems:"center",width:44,height:44,padding:0,
   border:0,background:"transparent",borderRadius:"50%",cursor:disabled?"default":"pointer",
   color:active?"var(--mint)":"#adc4bb",opacity:disabled ? 0.35 : active ? 1 : 0.78,
   transition:"color .2s, opacity .2s"}}>
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
   <path d="M13 2h1c.6 2.4 2.2 3.3 4 4.6 2.5 1.8 3 4.6 1.5 7.1-.4-3-2.9-4.4-5-5.1V17c0 2.7-2.9 5-6.1 5-2.4 0-4.2-1.3-4.2-3.3 0-2.7 3-4.9 6.2-4.9.8 0 1.4.1 2.1.4V2Z"/>
  </svg>
 </button>;
}

export default function Vitral({lang}:{lang:Language}){
 const host=useRef<HTMLDivElement>(null);
 const player=useRef<Movie|null>(null);
 const [sound,setSound]=useState(false);
 const [ready,setReady]=useState(false);
 const [failed,setFailed]=useState(false);
 const t=labels[lang];
 useEffect(()=>{
  const box=host.current;
  if(!box||failed)return;
  const url="https://www.youtube.com/iframe_api";
  if(!document.querySelector('script[src="'+url+'"]')){
   const script=document.createElement("script");
   script.src=url;
   document.head.appendChild(script);
  }
  let active=true;
  const timeout=window.setTimeout(()=>setFailed(true),15000);
  const timer=window.setInterval(()=>{
   const api=(window as Window & {YT?:Youtube}).YT;
   if(!api?.Player)return;
   window.clearInterval(timer);
   const id="j_TctP8x9-g";
   const el=document.createElement("div");
   box.replaceChildren(el);
   player.current=new api.Player(el,{
    videoId:id,width:"100%",height:"100%",
    playerVars:{cc_load_policy:0,controls:0,disablekb:1,playsinline:1,loop:1,playlist:id,rel:0,origin:location.origin},
    events:{
     onApiChange:({target}:{target:Movie})=>{
      if(active)hideCaptions(target);
     },
     onReady:({target}:{target:Movie})=>{
      if(!active)return;
      const frame=box.querySelector("iframe");
      if(frame){frame.tabIndex=-1;frame.title="Vitral XV · Entre surcos"}
      target.mute();
      target.playVideo();
     },
     onStateChange:({data,target}:{data:number;target:Movie})=>{
      if(!active)return;
      if(data===1){window.clearTimeout(timeout);setReady(true);hideCaptions(target)}
      if(data===0)target.playVideo();
     },
     onAutoplayBlocked:()=>{if(active)setFailed(true)},
     onError:()=>{if(active)setFailed(true)}
    }
   });
  },100);
  return ()=>{
   active=false;
   window.clearInterval(timer);
   window.clearTimeout(timeout);
   player.current?.destroy();
   player.current=null;
  };
 },[failed]);
 if(failed)return <OriginalVitral lang={lang}/>;
 function toggle(){
  const p=player.current;
  if(!p)return;
  if(sound)p.mute();
  else{p.setVolume(100);p.unMute();p.playVideo()}
  hideCaptions(p);
  setSound(!sound);
 }
 return <figure className={s.instrument} aria-label="Vitral XV · Entre surcos">
  <div className={s.glass} style={{overflow:"hidden",mixBlendMode:"normal"}}>
   <div ref={host} style={{position:"absolute",inset:0,pointerEvents:"none"}}/>
   {!ready&&<img src="/multiversos/vitral-xv.webp" alt={copy[lang].alt}/>}
   <button type="button" aria-label={t[0]} className={s.key}
    style={{inset:0,width:"100%",height:"100%"}} onClick={spark}/>
  </div>
  <figcaption className={s.caption}>
   <MusicNote active={sound} disabled={!ready} label={t[sound?2:1]} onClick={toggle}/>
  </figcaption>
 </figure>;
}
