"use client";
import { useEffect, useRef, useState } from "react";
type Note = "Do"|"Re"|"Mi"|"Sol"|"La";
const notes: Note[] = ["Do","Re","Mi","Sol","La"];
const freq: Record<Note,number> = {Do:261.626,Re:293.665,Mi:329.628,Sol:391.995,La:440};
const palette = {Do:"#edc483",Re:"#b7e5ae",Mi:"#a1e5d4",Sol:"#aed5f9",La:"#d9bff7"};
function event(key:string){document.dispatchEvent(new CustomEvent("ut:shop",{detail:key}));}
function noteRow(list:Note[],slots=4){
  return <div className="cm-notes" aria-label={list.length?list.join(", "):"Todavía no hay notas"}>{Array.from({length:slots},(_,i)=>
    <span key={i} className={"cm-note"+(list[i]?" filled":"")} style={list[i]?{background:palette[list[i]],color:"#132315"}:undefined}>{list[i]??"·"}</span>)}</div>;
}
export default function Composer(){
  const [step,setStep]=useState(1), [motif,setMotif]=useState<Note[]>([]), [end,setEnd]=useState<Note|null>(null), [contrast,setContrast]=useState<"sube"|"baja"|null>(null);
  const [playing,setPlaying]=useState<string|null>(null), [audioError,setAudioError]=useState(false);
  const started=useRef(false), ctxRef=useRef<AudioContext|null>(null), timer=useRef<number|undefined>(undefined), token=useRef(0);
  const variant=end&&motif.length===4?[...motif.slice(0,3),end]:[];
  const other:Note[]=contrast==="sube"?["Re","Mi","Sol","La"]:contrast==="baja"?["La","Sol","Mi","Re"]:[];
  const song=[...motif,...variant,...other,...motif];
  const stop=()=>{token.current++;if(timer.current!==undefined)window.clearTimeout(timer.current);const ctx=ctxRef.current;ctxRef.current=null;if(ctx)void ctx.close().catch(()=>{});setPlaying(null);};
  useEffect(()=>()=>{token.current++; if(timer.current!==undefined)window.clearTimeout(timer.current);if(ctxRef.current)void ctxRef.current.close().catch(()=>{});},[]);
  async function play(seq:Note[],name:string){
    if(!seq.length)return;
    stop();const id=token.current;setAudioError(false);setPlaying(name);event("compose_play");
    try{
      const ctx=new AudioContext();ctxRef.current=ctx;await ctx.resume();
      if(token.current!==id)return;
      if(ctx.state!=="running")throw new Error("audio unavailable");
      const start=ctx.currentTime+.08;
      seq.forEach((note,i)=>{const t=start+i*.46,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="triangle";osc.frequency.value=freq[note];gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.14,t+.025);gain.gain.exponentialRampToValueAtTime(.001,t+.37);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.42);});
      timer.current=window.setTimeout(()=>{if(token.current===id)stop();},Math.ceil(seq.length*460+450));
    }catch{if(token.current===id){stop();setAudioError(true);}}
  }
  function add(note:Note){if(motif.length>=4)return;if(!started.current){started.current=true;event("compose_start");}setMotif(m=>[...m,note]);}
  function advance(){stop();if(step===1&&motif.length===4){event("compose_step_1");setEnd(null);setStep(2);}else if(step===2&&end){event("compose_step_2");setContrast(null);setStep(3);}else if(step===3&&contrast){event("compose_step_3");event("compose_finish");setStep(4);}}
  function back(){stop();event("compose_back");setStep(s=>Math.max(1,s-1));}
  function reset(){stop();started.current=false;setMotif([]);setEnd(null);setContrast(null);setStep(1);event("compose_reset");}
  function download(){
    const txt=["Mi primera composición","Forma: A – A' – B – A","A: "+motif.join(" "), "A': "+variant.join(" "), "B: "+other.join(" "), "A: "+motif.join(" "), "", "Cantá, tarareá o imaginá cada frase. Cambiá el ritmo a tu gusto; no hay que seguir un cronómetro.","Práctica de composición · Ø UnderTango Club"].join("\n");
    const url=URL.createObjectURL(new Blob([txt],{type:"text/plain;charset=utf-8"})); const a=document.createElement("a");a.href=url;a.download="mi-primera-composicion.txt";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);event("compose_download");
  }
  const listen=(seq:Note[],name:string,label:string)=><button type="button" className="cm-secondary" onClick={()=>playing===name?stop():void play(seq,name)} disabled={!seq.length}>{playing===name?"Detener":label}</button>;
  return <section id="componer" aria-label="Taller de composición" className="cm-workshop">
    <style>{`
      .cm-workshop{background:#14241c;border:1px solid #45624d;padding:clamp(18px,4vw,36px);border-radius:22px;box-shadow:0 20px 60px #001a1233;margin-bottom:24px;scroll-margin-top:115px}
      .cm-workshop h2{margin:10px 0 12px;font-size:clamp(25px,4.5vw,36px);line-height:1.2;color:#f1f4eb}
      .cm-workshop p{margin:8px 0 16px;color:#cedfd2;font-size:17px}
      .cm-workshop button{font-family:inherit;cursor:pointer;min-height:48px;touch-action:manipulation;font-size:16px;line-height:1.25;border-radius:10px}
      .cm-workshop button:disabled{cursor:not-allowed;opacity:.45}
      .cm-workshop button:focus-visible,.cm-workshop a:focus-visible{outline:3px solid #f4d889;outline-offset:3px}
      .cm-step-track{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 20px}
      .cm-step-track span{height:5px;border-radius:6px;background:#355448}
      .cm-step-track .done{background:#a6f1ce}
      .cm-notes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;max-width:420px;margin:12px 0 18px}
      .cm-note{display:flex;align-items:center;justify-content:center;border-radius:12px;border:1px dashed #63816a;background:#1d3428;color:#8db09b;font-size:clamp(17px,4vw,24px);font-weight:700;height:58px}
      .cm-note.filled{border:1px solid transparent}
      .cm-candidates{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;max-width:480px;margin:8px 0 20px}
      .cm-candidates button{color:#132315;border:2px solid transparent;font-weight:700;min-width:0;padding:10px 3px}
      .cm-candidates button[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 2px #8dd6b0}
      .cm-primary{border:none;background:#a6f1ce;color:#102b20;font-weight:700;padding:13px 20px}
      .cm-secondary{border:1px solid #70907a;background:#1d3226;color:#e5f8eb;padding:11px 16px;font-weight:600}
      .cm-row{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px}
      .cm-contrast{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px}
      .cm-contrast button{background:#203b2c;color:#f1f4eb;border:1px solid #6c8d75;padding:14px 12px;text-align:left}
      .cm-contrast button[aria-pressed=true]{border:2px solid #a6f1ce;background:#31553e}
      .cm-song{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:9px}
      .cm-phrase{border:1px solid #426451;border-radius:12px;padding:12px;background:#192e22}
      .cm-phrase .cm-notes{margin:8px 0 0;gap:5px}
      .cm-phrase .cm-note{height:41px;font-size:16px}
      @media(max-width:460px){.cm-row button{flex:1 1 140px}.cm-note{height:52px}.cm-workshop p{font-size:16px}}
    `}</style>
    <div className="cm-step-track" aria-label={step===4?"Tres ejercicios completados":"Ejercicio "+step+" de 3"}>{[1,2,3].map(i=><span key={i} className={i<=step?"done":""}/>)}</div>
    {step<4&&<div style={{fontSize:14,color:"#a6e4c3",fontWeight:600}}>Ejercicio {step} de 3</div>}
    {step===1&&<>
      <h2>Inventá cuatro notas.</h2>
      <p>Una melodía puede empezar con una idea muy chiquita. Cantá, tarareá o imaginá una frase, o elegí cuatro notas de los botones. Podés repetir una nota.</p>
      {noteRow(motif)}
      <div className="cm-candidates">{notes.map(n=><button type="button" key={n} disabled={motif.length===4} style={{background:palette[n]}} onClick={()=>{add(n);void play([n],"nota");}} aria-label={"Agregar "+n}>{n}</button>)}</div>
      <div className="cm-row">{listen(motif,"A","Escuchar mi frase")}<button type="button" className="cm-secondary" disabled={!motif.length} onClick={()=>{stop();setMotif(m=>m.slice(0,-1));}}>Deshacer</button><button type="button" className="cm-primary" disabled={motif.length!==4} onClick={advance}>Continuar</button></div>
    </>}
    {step===2&&<>
      <h2>Transformá tu idea.</h2>
      <p>Una pequeña variación ya crea música nueva. Conservá las tres primeras notas y cambiá la última. Elegí un final diferente.</p>
      <strong>Tu frase A</strong>{noteRow(motif)}
      <strong>Tu variación A' </strong>{noteRow(end?variant:motif.slice(0,3))}
      <div className="cm-candidates">{notes.map(n=><button type="button" key={n} disabled={n===motif[3]} aria-pressed={n===end} aria-label={"Elegir final "+n} style={{background:palette[n]}} onClick={()=>{setEnd(n);void play([...motif.slice(0,3),n],"variacion");}}>{n}</button>)}</div>
      <div className="cm-row">{listen(motif,"A","Escuchar original")}{listen(variant,"A'","Escuchar variación")}<button type="button" className="cm-primary" disabled={!end} onClick={advance}>Continuar</button></div>
    </>}
    {step===3&&<>
      <h2>Creá una parte diferente.</h2>
      <p>Una canción necesita algo reconocible y algo nuevo. Elegí una frase de contraste: puede subir o bajar. Después volvemos a tu idea inicial.</p>
      <div className="cm-contrast">
        <button type="button" aria-pressed={contrast==="sube"} onClick={()=>{setContrast("sube");void play(["Re","Mi","Sol","La"],"B");}}><strong>Sube ↗</strong><br/>Re · Mi · Sol · La</button>
        <button type="button" aria-pressed={contrast==="baja"} onClick={()=>{setContrast("baja");void play(["La","Sol","Mi","Re"],"B");}}><strong>Baja ↘</strong><br/>La · Sol · Mi · Re</button>
      </div><p>El orden de tu composición será: A · A' · B · A.</p>
      <div className="cm-row">{listen(other,"B","Escuchar contraste")}<button type="button" className="cm-primary" disabled={!contrast} onClick={advance}>Crear mi canción</button></div>
    </>}
    {step===4&&<>
      <h2>¡Ya compusiste tu primera idea musical!</h2>
      <p>Tu pieza tiene repetición, variación, contraste y regreso. Cantala o escuchala. Podés cambiar el ritmo a tu gusto sin seguir ningún reloj.</p>
      <div className="cm-song">{[{key:"A",label:"Idea original",seq:motif},{key:"A'",label:"Variación",seq:variant},{key:"B",label:"Contraste",seq:other},{key:"A",label:"Regreso",seq:motif}].map((p,i)=><div className="cm-phrase" key={i}><strong>{p.key} · {p.label}</strong>{noteRow(p.seq)}</div>)}</div>
      <div className="cm-row">{listen(song,"cancion","Escuchar mi composición")}<button type="button" className="cm-secondary" onClick={download}>Guardar mi composición</button><button type="button" className="cm-secondary" onClick={reset}>Crear otra</button></div>
    </>}
    {step>1&&step<4&&<button type="button" className="cm-secondary" style={{marginTop:14}} onClick={back}>Volver al ejercicio anterior</button>}
    {audioError&&<p role="status" style={{color:"#f3dba5"}}>No se pudo reproducir el sonido. Podés continuar igual, cantando o eligiendo las notas.</p>}
    {step<4&&<p style={{fontSize:13,marginTop:16,marginBottom:0}}>No hay cronómetro, tiempo límite ni respuestas incorrectas. El sonido es opcional.</p>}
  </section>;
}
