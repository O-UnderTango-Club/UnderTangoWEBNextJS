"use client";
import {useEffect,useState} from "react";

type Item={id:string;modulo:string;devolucion:string|null;nombre:string|null;correo:string|null;objetivo:string|null;solicitud:string|null;dias:number[];creado:string;actualizado:string;acomp_mail_state?:string|null;acomp_mail_sent_at?:string|null;piano_dia1?:{instrument:string;learning:string;feeling:string;dream:string;comment:string;exercises:number;listened:boolean;submitted:string}|null};
const fecha=(iso:string)=>new Date(iso).toLocaleString('es-AR',{timeZone:'America/Argentina/Cordoba',dateStyle:'short',timeStyle:'short'});
export default function Devoluciones(){
 const [mailCheck,setMailCheck]=useState(""),[checking,setChecking]=useState(false);
 const [items,setItems]=useState<Item[]|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[offset,setOffset]=useState(0);
 async function load(start:number){
  if(busy)return;
  setBusy(true);setError("");
  try{
   const r=await fetch("/api/moneda360/aula",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"inbox",offset:start}),cache:"no-store"});
   const d=await r.json();if(!r.ok||!Array.isArray(d.items))throw Error();
   setItems(d.items);setOffset(start);
  }catch{setItems(null);setError("No se pudo consultar la bandeja. Actualizá para volver a intentar.")}
  finally{setBusy(false)}
 }
 useEffect(()=>{void load(0)},[]);
 return <section id="acompanamiento" style={{padding:"20px",margin:"16px 0",border:"1px solid #658679",borderRadius:"16px",background:"#192e28",overflowWrap:"anywhere"}}>
  <h2 style={{margin:"0 0 10px",fontSize:"1.35rem",color:"#dbfc90"}}>Solicitudes de acompañamiento · Ø 360</h2>
  {items&&<p><strong>{items.filter(x=>x.solicitud).length} solicitudes en esta página</strong> · {items.filter(x=>x.devolucion).length} devoluciones</p>}
  <p>Uso privado. Solo las personas que solicitaron seguimiento autorizaron el contacto por correo. Estas devoluciones no se suman a los contactos de Threads.</p>
  <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}><button disabled={busy} onClick={()=>void load(0)}>Actualizar devoluciones</button><button disabled={checking} onClick={async()=>{setChecking(true);setMailCheck("");try{const r=await fetch("/api/moneda360/aula",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"mail-check"})});const d=await r.json();setMailCheck(r.ok&&d.ok?"Canal de avisos disponible (sin enviar correo).":"No se confirmó el canal de avisos.");}catch{setMailCheck("No se pudo verificar el canal de avisos.")}finally{setChecking(false)}}}>Comprobar avisos por correo</button></div>{mailCheck&&<p role="status">{mailCheck}</p>}
  <p role="status">{busy?"Consultando…":error||(!items?.length?"Sin solicitudes ni devoluciones en esta página.":"")}</p>
  {items?.map(x=><article key={x.id} style={{padding:"1em 0",borderTop:"1px solid #70877d"}}>
    <strong>{x.modulo} · {fecha(x.creado)} ART · {x.dias.length}/7</strong>
    {x.devolucion?<p style={{whiteSpace:"pre-wrap"}}>{x.devolucion}</p>:<small>Solicitud directa de acceso gratuito · Sin devolución escrita.</small>}
    {x.solicitud?<><b>Seguimiento solicitado el {fecha(x.solicitud)} ART</b><p>{x.nombre} · {x.correo}</p><p>Objetivo · {x.objetivo}</p><p><strong>Aviso interno por correo:</strong> {x.acomp_mail_state==="sent"?"Enviado"+(x.acomp_mail_sent_at?" · "+fecha(x.acomp_mail_sent_at):""):x.acomp_mail_state==="manual"?"Recuperado manualmente":x.acomp_mail_state==="uncertain"?"Envío incierto, verificar Gmail":x.acomp_mail_state==="failed"?"Pendiente de reintento o revisión":x.acomp_mail_state==="sending"?"Procesando":"Pendiente"}</p></>:<small>Sin solicitud de contacto personal</small>}
    {x.piano_dia1&&<div style={{padding:"14px",border:"1px solid #658679",borderRadius:"12px",marginTop:"10px"}}><strong>Día 1 · Respuestas recibidas</strong><p>Instrumento: {x.piano_dia1.instrument} · Forma preferida: {x.piano_dia1.learning}</p><p>Cómo se sintió: {x.piano_dia1.feeling} · {x.piano_dia1.exercises}/3 ejercicios · {x.piano_dia1.listened?"Inició la escucha":"Sin escucha iniciada"}</p>{x.piano_dia1.dream&&<p>Música que sueña tocar: {x.piano_dia1.dream}</p>}{x.piano_dia1.comment&&<p>Devolución: {x.piano_dia1.comment}</p>}<p>Recibido: {fecha(x.piano_dia1.submitted)} ART</p></div>}
    <p>Última actividad · {fecha(x.actualizado)} ART</p>
  </article>)}
  {offset>0&&<button disabled={busy} onClick={()=>void load(offset-25)}>Anterior</button>}
  {items?.length===25&&<button disabled={busy} onClick={()=>void load(offset+25)}>Siguiente</button>}
 </section>
}
