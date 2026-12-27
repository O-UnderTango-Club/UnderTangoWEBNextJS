"use client";
import {useEffect,useState} from "react";
import {supabase} from "../../../src/lib/supabase";
import exercises from "../../../public/habito-creativo-planes.json";
import styles from "./seguimiento.module.css";

type Notice={id:string;state:string;createdAt:string;discipline:string;channel:string};
type Item={id:string;discipline:string;category:keyof typeof exercises;minutes:number;motivation:string;exercises:boolean;channel:"email"|"whatsapp";contact:string;day:number;time:string;timezone:string;dueAt:string;createdAt:string;state:"pending"|"upcoming"|"sent"|"practiced"};
const names={pending:"Pendiente",upcoming:"Próximo",sent:"Marcado como enviado",practiced:"Ya practicó"};
const link="https://www.undertangoclub.com/habito-creativo.html";
function message(row:Item){return `¡Hola! 🌱 ¿Cómo va tu práctica de ${row.discipline}? Hoy es tu día ${row.day} de 7. Regalate ${row.minutes} minutos para vos.\n${row.exercises?"Propuesta: "+(exercises[row.category]||exercises.other)[row.day-1]+"\n":""}Podés anotar tu progreso en ${link}. Si preferís no recibir más mensajes, elegí detener el acompañamiento en tu espacio o avisame por acá. ¡Un pequeño paso cuenta! · Ø UnderTango`;}
function compose(r:Item){return r.channel==="email"?`mailto:${encodeURIComponent(r.contact)}?subject=${encodeURIComponent("Día "+r.day+" · Hábito creativo")}&body=${encodeURIComponent(message(r))}`:`https://wa.me/${r.contact.replace(/^\+/,"")}?text=${encodeURIComponent(message(r))}`;}
export default function Seguimiento(){
  const [rows,setRows]=useState<Item[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState(""),[filter,setFilter]=useState("pending"),[loaded,setLoaded]=useState(false),[new24h,setNew24h]=useState(0),[notices,setNotices]=useState<Notice[]>([]);
  async function request(body?:object){
    setBusy(true);setError("");
    try{
      const {data}=await supabase.auth.getSession();
      const headers:Record<string,string>={};if(data.session?.access_token)headers.Authorization=`Bearer ${data.session.access_token}`;
      if(body)headers["Content-Type"]="application/json";
      const response=await fetch("/api/habito-creativo/seguimiento",{method:body?"POST":"GET",headers,body:body?JSON.stringify(body):undefined,cache:"no-store",credentials:"same-origin"});
      if(!response.ok)throw new Error(response.status===401||response.status===403?"Ingresá con la cuenta autorizada de Pablo para consultar las solicitudes.":"No pudimos confirmar la lista. Actualizá antes de enviar mensajes.");
      const result=await response.json();
      if(!Array.isArray(result.rows))throw new Error("No pudimos confirmar el estado de las solicitudes.");
      setRows(result.rows);setNew24h(Number(result.new24h)||0);setNotices(Array.isArray(result.notices)?result.notices:[]);setLoaded(true);
    }catch(e){setRows([]);setLoaded(false);setError(e instanceof Error?e.message:"No pudimos cargar el seguimiento.");}finally{setBusy(false);}
  }
  useEffect(()=>{void request();},[]);
  const summary=Object.keys(names).map(k=>({key:k,n:rows.filter(r=>r.state===k).length}));
  const shown=rows.filter(r=>filter==="all"||r.state===filter);
  return <main className={styles.panel}>
    <header><a href="/central-de-control">← Central de control</a><span>Ø · PRIVADO</span></header>
    <h1>Acompañamiento creativo</h1><p>Solicitudes activas de siete días. Estos contactos dieron consentimiento para recibir mensajes por el canal elegido. No hay envíos automáticos.</p>
    <button className={styles.refresh} disabled={busy} onClick={()=>void request()}>{busy?"Consultando…":"Actualizar lista"}</button>
    {error&&<p className={styles.error} role="alert">{error} <a href="/login">Ingresar</a></p>}
    {loaded&&<><p><strong>{new24h}</strong> inscripciones en las últimas 24 horas (incluye modo autónomo, sin datos personales).</p><details open={notices.length>0}><summary>Inscripciones sin aviso confirmado: {notices.length}</summary><p className={styles.note}>Estos registros están guardados. Si un aviso por correo no está confirmado, revisalo acá sin repetir envíos de forma automática.</p>{notices.map(n=><div className={styles.noticeRow} key={n.id}><span>{n.discipline} · {n.channel==="self"?"por su cuenta":n.channel} · {new Date(n.createdAt).toLocaleString("es-AR")}</span><button disabled={busy} onClick={()=>void request({op:"reviewed",id:n.id})}>Marcar revisado</button></div>)}</details><div className={styles.summary}>{summary.map(x=><button key={x.key} aria-pressed={filter===x.key} onClick={()=>setFilter(x.key)}><strong>{x.n}</strong><span>{names[x.key as Item["state"]]}</span></button>)}<button aria-pressed={filter==="all"} onClick={()=>setFilter("all")}><strong>{rows.length}</strong><span>Todos</span></button></div>
    {!shown.length&&<p>No hay personas en esta vista.</p>}
    <div className={styles.cards}>{shown.map(row=><article key={row.id+row.day} className={styles.card}><div className={styles.cardtop}><strong>{row.discipline}</strong><span>{names[row.state]}</span></div><p>Día {row.day} · {row.minutes} min · {row.time.slice(0,5)} ({row.timezone})</p><p className={styles.contact}>{row.channel==="email"?"Correo: ":"WhatsApp: "}{row.contact}</p>{row.motivation&&<p>Motivación: {row.motivation}</p>}<p>Ingreso: {new Date(row.createdAt).toLocaleDateString("es-AR")}</p>{row.state==="pending"&&<><details><summary>Ver borrador sugerido</summary><pre>{message(row)}</pre></details><div className={styles.actions}><a href={compose(row)} target={row.channel==="whatsapp"?"_blank":undefined} rel="noopener noreferrer">Abrir borrador de {row.channel==="email"?"correo":"WhatsApp"}</a><button disabled={busy} onClick={()=>{if(window.confirm("¿Ya enviaste efectivamente el mensaje a esta persona?"))void request({op:"sent",id:row.id,day:row.day});}}>Marcar enviado</button></div></>}<button className={styles.stop} disabled={busy} onClick={()=>{if(window.confirm("¿La persona te pidió dejar de recibir mensajes? Se borrará su contacto y podrá seguir practicando por su cuenta."))void request({op:"stop",id:row.id});}}>Retirar contacto por solicitud de la persona</button></article>)}</div>
    <p className={styles.note}>“Marcado como enviado” es un registro manual de tu acción, no una confirmación del proveedor de correo o WhatsApp. Reconsultá la lista antes de escribir; cualquier persona puede retirar su consentimiento desde su espacio.</p></>}
  </main>;
}
