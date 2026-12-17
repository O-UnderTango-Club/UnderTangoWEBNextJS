"use client";
import { useEffect, useRef, useState } from "react";
const notes = [
  {name:"Do",midi:60},{name:"Re",midi:62},{name:"Mi",midi:64},{name:"Fa",midi:65},
  {name:"Sol",midi:67},{name:"La",midi:69},{name:"Si",midi:71},{name:"Do",midi:72}
];
const blacks=[{at:1,name:"Do♯",midi:61},{at:2,name:"Re♯",midi:63},{at:4,name:"Fa♯",midi:66},{at:5,name:"Sol♯",midi:68},{at:6,name:"La♯",midi:70}];
const target=[60,62,64,64,62,60];
const keyCss={border:"1px solid #9caea4",cursor:"pointer",touchAction:"manipulation" as const, fontFamily:"inherit",fontWeight:700};
function track(detail:string){document.dispatchEvent(new CustomEvent("ut:shop",{detail}));}
export default function Piano(){
  const ctx=useRef<AudioContext|null>(null);
  const progress=useRef(0), started=useRef(false);
  const [step,setStep]=useState(0),[active,setActive]=useState(-1),[message,setMessage]=useState("Tocá Do para empezar."),[audioError,setAudioError]=useState(false);
  useEffect(()=>()=>{if(ctx.current)void ctx.current.close().catch(()=>{});},[]);
  async function play(midi:number){
    try{
      const c=ctx.current??(ctx.current=new AudioContext({latencyHint:"interactive"}));
      if(c.state!=="running")await c.resume();
      if(c.state!=="running")throw new Error("audio");
      const when=c.currentTime;
      const g=c.createGain();g.gain.setValueAtTime(0.0001,when);g.gain.exponentialRampToValueAtTime(.18,when+.008);g.gain.exponentialRampToValueAtTime(.0001,when+.75);g.connect(c.destination);
      const osc=c.createOscillator();osc.type="triangle";osc.frequency.value=440*Math.pow(2,(midi-69)/12);osc.connect(g);osc.start(when);osc.stop(when+.8);setAudioError(false);
    }catch{setAudioError(true);}
  }
  function hit(midi:number){
    void play(midi);setActive(midi);
    if(progress.current>=target.length)return;
    if(!started.current){started.current=true;track("piano_start");}
    if(midi===target[progress.current]){
      const next=++progress.current;track("piano_step_"+next);setStep(next);
      if(next===target.length){setMessage("¡Completaste tu primera secuencia!");track("piano_finish");}
      else setMessage("Ahora tocá "+notes.find(n=>n.midi===target[next])?.name+".");
    }else {track("piano_error");setMessage("Escuchá esa nota. Buscá la que está marcada para seguir.");}
  }
  function reset(){track("piano_reset");progress.current=0;started.current=false;setStep(0);setActive(-1);setMessage("Tocá Do para empezar.");}
  return <section style={{background:"#172b24",border:"1px solid #42614f",borderRadius:18,padding:"clamp(16px,3vw,30px)",margin:"24px 0"}}>
    <h2 style={{fontSize:"clamp(24px,3vw,34px)",marginBottom:8}}>Tus primeras tres notas</h2>
    <p>El Do está justo a la izquierda de dos teclas negras. Encontrá Do, Re y Mi. Tocá las seis notas en orden; no necesitás piano.</p>
    <div style={{display:"flex",flexWrap:"wrap",gap:8,margin:"18px 0"}}>{target.map((n,i)=><span key={i} style={{padding:"6px 12px",borderRadius:8,background:i<step?"#a6f1ce":i===step?"#fff1b9":"#31493d",color:i<=step?"#102b20":"#e6f0e8",fontWeight:700}}>{notes.find(x=>x.midi===n)?.name}</span>)}</div>
    <div role="group" aria-label="Teclado musical de una octava" style={{display:"flex",position:"relative",height:"clamp(150px,30vw,230px)",width:"100%",borderRadius:10,overflow:"hidden",background:"#111"}}>
      {notes.map(n=><button key={n.midi} type="button" aria-label={n.name+(n.midi===72?" agudo":"")} onClick={()=>hit(n.midi)} style={{...keyCss,flex:1,minWidth:0,display:"flex",alignItems:"flex-end",justifyContent:"center",padding:"0 0 15px",fontSize:"clamp(11px,2vw,17px)",color:"#13241b",background:active===n.midi?"#8de9bd":target[step]===n.midi?"#fff1b9":"#f5f4ed",borderRadius:"0 0 5px 5px"}}>{n.name}</button>)}
      {blacks.map(n=><button key={n.midi} type="button" aria-label={n.name} onClick={()=>hit(n.midi)} style={{...keyCss,position:"absolute",zIndex:1,left:(n.at*12.5-3.8)+"%",width:"7.6%",height:"58%",borderRadius:"0 0 5px 5px",background:active===n.midi?"#4c8866":"#15201b",color:"#f5f4ed",borderColor:"#26362e",boxShadow:"0 4px 3px #0005",fontSize:"clamp(9px,1.5vw,13px)",padding:0,display:"flex",alignItems:"flex-end",justifyContent:"center",paddingBottom:9}}>{n.name}</button>)}
    </div>
    <p role="status" style={{color:"#b4efd2",fontWeight:700,marginTop:16}}>{message} {step}/{target.length}</p>
    {audioError&&<p role="alert">El dispositivo no pudo iniciar el audio. Volvé a tocar una tecla.</p>}
    <button type="button" onClick={reset} style={{border:"1px solid #7aa68b",background:"transparent",color:"#b4efd2",padding:"9px 14px",borderRadius:8,cursor:"pointer"}}>Volver a empezar</button>
  </section>;
}
