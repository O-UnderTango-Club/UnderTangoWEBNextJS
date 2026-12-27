"use client";
import {useState} from "react";

type Item={id:string;modulo:string;devolucion:string|null;nombre:string|null;correo:string|null;objetivo:string|null;solicitud:string|null;dias:number[];creado:string;actualizado:string};
const fecha=(iso:string)=>new Date(iso).toLocaleString('es-AR',{timeZone:'America/Argentina/Cordoba',dateStyle:'short',timeStyle:'short'});
export default function Devoluciones(){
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
 return <details style={{padding:"18px 0",overflowWrap:"anywhere"}} onToggle={e=>{if(e.currentTarget.open&&!items)void load(0)}}>
  <summary style={{cursor:"pointer"}}>Devoluciones y solicitudes de acompañamiento · Ø 360</summary>
  <p>Uso privado. Solo las personas que solicitaron seguimiento autorizaron el contacto por correo. Estas devoluciones no se suman a los contactos de Threads.</p>
  <button disabled={busy} onClick={()=>void load(0)}>Actualizar devoluciones</button>
  <p role="status">{busy?"Consultando…":error||(!items?.length?"Sin devoluciones en esta página.":"")}</p>
  {items?.map(x=><article key={x.id} style={{padding:"1em 0",borderTop:"1px solid #70877d"}}>
    <strong>{x.modulo} · {fecha(x.creado)} ART · {x.dias.length}/7</strong>
    {x.devolucion?<p style={{whiteSpace:"pre-wrap"}}>{x.devolucion}</p>:<small>Solicitud directa de acceso gratuito · Sin devolución escrita.</small>}
    {x.solicitud?<><b>Seguimiento solicitado el {fecha(x.solicitud)} ART</b><p>{x.nombre} · {x.correo}</p><p>Objetivo · {x.objetivo}</p></>:<small>Sin solicitud de contacto personal</small>}
    <p>Última actividad · {fecha(x.actualizado)} ART</p>
  </article>)}
  {offset>0&&<button disabled={busy} onClick={()=>void load(offset-25)}>Anterior</button>}
  {items?.length===25&&<button disabled={busy} onClick={()=>void load(offset+25)}>Siguiente</button>}
 </details>
}
