"use client";
import Devoluciones from "./Devoluciones";
import { useCallback,useEffect,useMemo,useRef,useState,type FormEvent } from "react";
import {base,clock,dateLabel,day,group,kinds,link,local,ratio,shift,stats,type Evento,type Contacto} from "./model";
import s from "./panel.module.css";

const api="/api/panel/731";
const inbox="https://www.threads.com/activity/replies";
const urlPost=(v:string,who:string)=>{
  const m=v.trim().match(/^https:\/\/(?:www\.)?threads\.(?:net|com)\/@([\w.]+)\/post\/([\w-]{5,40})(?:[?#/].*)?$/i);
  if(!m || m[1].toLowerCase()!==who)throw Error("Usá el enlace a la publicación de @"+who+".");
  return m[2];
};
const when=(x:Contacto,now:number)=>{
  if(x.closed)return "Cerrado";
  if(x.pending)return "Responder ahora";
  if(!isFinite(x.due))return "Ciclo revisado";
  const n=Math.ceil((x.due-now)/60000);
  return (n<=0?"Vencido · ":day(x.due)===day(now)?"":dateLabel(day(x.due))+" · ")+clock(x.due);
};
export default function Seguimiento(){
  const [events,setEvents]=useState<Evento[]|null>(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const [at,setAt]=useState(0),[now,setNow]=useState(0),[date,setDate]=useState(""),[days,setDays]=useState(7);
  const [search,setSearch]=useState(""),[tab,setTab]=useState("dia"),[detail,setDetail]=useState(""),[action,setAction]=useState("control"),[notice,setNotice]=useState("");
  const [formErr,setFormErr]=useState("");
  const dialog=useRef<HTMLDialogElement>(null),offset=useRef(0),reading=useRef(false);
  const load=useCallback(async()=>{
    if(reading.current)return;
    reading.current=true;
    try{
      const r=await fetch(api,{cache:"no-store",credentials:"same-origin"});
      const data=await r.json();
      if(!r.ok||!Array.isArray(data.events)){
        if(r.status===403){setEvents(null);setDetail("");dialog.current?.close()}
        throw Error(data.error||"No se pudo leer la actividad.");
      }
      offset.current=data.now-Date.now();
      setNow(data.now);setAt(data.now);setEvents(data.events);setError("");
    }catch(e){setError(e instanceof Error?e.message:"No se pudo actualizar.")}
    finally{reading.current=false}
  },[]);
  useEffect(()=>{
    void load();
    const sync=()=>{if(!document.hidden && !dialog.current?.open)void load()};
    const a=setInterval(()=>setNow(Date.now()+offset.current),5000);
    const b=setInterval(sync,60000);
    document.addEventListener("visibilitychange",sync);
    return ()=>{clearInterval(a);clearInterval(b);document.removeEventListener("visibilitychange",sync)};
  },[load]);
  const all=useMemo(()=>group(events||[]),[events]);
  const today=day(now),selected=date||today;
  const cohort=all.filter(x=>x.date===selected),daily=stats(cohort);
  const windowStart=shift(selected,1-days);
  const period=all.filter(x=>x.date>=base&&x.date>=windowStart&&x.date<=selected);
  const mean=stats(period);
  const chart=Array.from({length:days},(_,i)=>{
    const d=shift(windowStart,i);
    return {d,...stats(period.filter(x=>x.date===d))};
  });
  const max=Math.max(1,...chart.map(d=>d.total));
  const due=all.filter(x=>x.due<=now);
  const byTopic=Array.from(new Set(cohort.map(x=>x.first.topic))).map(name=>({name,...stats(cohort.filter(x=>x.first.topic===name))})).sort((a,b)=>b.total-a.total);
  const tabs=[["dia","Del día",cohort.length],["due","Para revisar",due.length],["yes","Respondieron",daily.answers],["all","Todos",all.length]];
  const shown=(tab==="dia"?cohort:tab==="yes"?cohort.filter(x=>x.answered):tab==="due"?due:all).filter(x=>
    [x.user,x.first.topic,x.first.note,x.status].join(" ").toLowerCase().includes(search.trim().replace(/^@/,"").toLowerCase()));
  const focus=all.find(x=>x.user===detail);
  const open=(x?:Contacto)=>{
    setDetail(x?.user||"+");setAction(!x?"inicio":x.closed?"reabrir":x.pending?"envio":"control");
    setFormErr("");setNotice("");dialog.current?.showModal();
  };
  async function save(ev:FormEvent<HTMLFormElement>){
    ev.preventDefault();if(busy)return;
    setBusy(true);setFormErr("");
    try{
      const f=new FormData(ev.currentTarget);
      const val=(k:string)=>String(f.get(k)||"").trim();
      const user=focus?.user||val("user").replace(/^@/,"").toLowerCase();
      if(!/^[a-z0-9_.]{1,30}$/.test(user)||user==="pablocieslik")throw Error("Revisá el usuario de Threads.");
      const record={user,kind:action,version:focus?.version,note:val("note"),topic:val("topic"),
        at:val("at")?val("at")+"-03:00":undefined,
        post:val("post")?urlPost(val("post"),action==="respuesta"?user:"pablocieslik"):undefined,
        source:val("source")?urlPost(val("source"),user):undefined,movement:val("movement")};
      const r=await fetch(api,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(record)});
      const data=await r.json();if(!r.ok)throw Error(data.error||"No se pudo guardar.");
      dialog.current?.close();setDetail("");setNotice("Guardado · @"+user+" · "+kinds[action]);await load();
    }catch(e){setFormErr(e instanceof Error?e.message:"No se pudo guardar.")}
    finally{setBusy(false)}
  }
  return <main className={s.page}>
    <div className={s.inner}>
      <div className={s.top}><a href="/central-de-control">Ø　 Central de control</a><span>PRIVADO　 /　 731</span></div>
      <div className={s.title}><div><div className={s.tag}>731　 /　 THREADS　 ·　 @pablocieslik</div>
        <h1>Conversaciones</h1></div>
        <div className={s.buttons}><a href={inbox} target="_blank" rel="noreferrer">Abrir Threads ↗</a>
        <button onClick={()=>void load()}>Actualizar</button>{events&&<button className={s.primary} onClick={()=>open()}>+ Contacto</button>}</div>
      </div>
      {error&&<div role="alert" className={s.alert}>{error} {events?"Se muestran los últimos datos disponibles.":""}</div>}
      {!events&&!error&&<p role="status">Leyendo el registro privado…</p>}
      {events&&<>
        <Devoluciones/>
        <div className={s.filters}><div className={s.buttons}>
          <button aria-label="Día anterior" onClick={()=>{setDate(shift(selected,-1));setTab("dia")}} disabled={selected<=base}>‹</button>
          <input type="date" aria-label="Día de primer contacto" value={selected} min={base} max={today} onChange={e=>{if(e.target.value>=base&&e.target.value<=today){setDate(e.target.value);setTab("dia")}}}/>
          <button aria-label="Día siguiente" onClick={()=>{setDate(shift(selected,1));setTab("dia")}} disabled={selected>=today}>›</button>
          <button onClick={()=>{setDate("");setTab("dia")}}>Hoy</button></div>
          <small>Hora argentina · Datos de Supabase a las {clock(at)}</small></div>
        {notice&&<p role="status">{notice}</p>}
        <div className={s.cards}>
          {[["Contactos nuevos",daily.total,"Personas únicas"],["Respondieron",daily.answers,"Respuestas escritas"],["Tasa de respuesta",daily.rate,"Referencia · 10 %"],["Media · "+days+" días",mean.rate,mean.answers+" de "+mean.total+" contactos"],["Conversión a pago",daily.conversion,daily.paid+" con cobro confirmado"]].map(([name,n,desc])=><div key={name}><span>{name}</span><strong>{n}</strong><small>{desc}</small></div>)}
        </div>
        <div className={s.analytics}>
          <div className={s.box}><div className={s.row}><h2>Contactos y respuestas</h2><select aria-label="Período de la media" value={days} onChange={e=>setDays(Number(e.target.value))}><option value={7}>7 días</option><option value={30}>30 días</option></select></div>
            <div className={s.legend}><span>Contactados</span><span>Respondieron</span></div>
            <div className={s.plot}>{chart.map(({d,total,answers,rate},i)=><button key={d} disabled={d<base} aria-pressed={d===selected} aria-label={dateLabel(d)+" · "+(d<base?"Sin registro":total+" contactos, "+answers+" respuestas, "+rate)} title={dateLabel(d)+" · "+(d<base?"Sin registro":total+" contactos, "+answers+" respuestas, "+rate)} onClick={()=>{setDate(d);setTab("dia")}}>
              <div className={s.bars}><i style={{height:100*total/max+"%"}}>{days===7&&total>0&&<b>{total}</b>}</i><i style={{height:100*answers/max+"%"}}>{days===7&&answers>0&&<b>{answers}</b>}</i></div>
              <small>{days===7||i%7===0?dateLabel(d):" "}</small></button>)}</div>
            <small>Desde el 18/12/2026. La media divide las personas que respondieron por las contactadas en el período.</small>
          </div>
          <div className={s.box}><h2>Respuesta por tema</h2><small>Respondieron / contactados el {dateLabel(selected)}</small>
            <div className={s.topics}>{byTopic.map(r=><div key={r.name}><div className={s.row}><span>{r.name}</span><small>{r.answers}/{r.total}　{r.rate}</small></div><div className={s.track}><div style={{width:100*r.answers/r.total+"%"}}/></div></div>)}
            {!byTopic.length&&<small>Sin contactos este día.</small>}</div></div>
        </div>
        <p className={s.caption}>Cada persona cuenta una vez, el día del primer contacto, aunque responda más tarde. Una reacción sola no suma respuesta. Los pagos se vinculan con ingresos confirmados.</p>
        <div className={s.queue}><div><h2>{due.length?due.length+" para revisar":"Controles al día"}</h2>
          <small>{all.filter(x=>x.pending).length} por contestar · {all.filter(x=>x.due>now&&isFinite(x.due)).length} con revisión futura</small></div>
          <button onClick={()=>{setTab("due");setSearch("")}}>Ver pendientes ↓</button></div>
        <div className={s.filters}><div className={s.buttons}>{tabs.map(([v,label,n])=><button key={v} aria-pressed={tab===v} onClick={()=>{setTab(String(v));setSearch("")}}>{label} · {n}</button>)}</div>
          <input type="search" placeholder="Buscar persona o tema" aria-label="Buscar persona o tema" value={search} onChange={e=>setSearch(e.target.value)}/></div>
        <div className={s.box}>
          <div className={s.head}><span>Persona / interés</span><span>Estado</span><span>Último mensaje</span><span>Próximo control</span><span>Acciones</span></div>
          {shown.map(x=><div className={s.item} key={x.user}><div><button className={s.name} onClick={()=>open(x)}>@{x.user}</button><small>{x.first.topic} · {x.first.note||dateLabel(x.date)}</small></div>
            <span className={x.answered?s.green:s.pill}>{x.status}</span>
            <div><small>{x.pending?"Recibido":"Enviado"}</small>{dateLabel(day(Date.parse(x.post.at)))} · {clock(Date.parse(x.post.at))}</div>
            <div className={x.due<=now?s.hot:""}>{when(x,now)}<small>{!x.closed&&!x.pending&&x.step?(x.step===1440?"Al día siguiente":x.step>=60?x.step/60+" h":x.step+" min"):""}</small></div>
            <div className={s.buttons}><a href={link(x.pending?x.user:"pablocieslik",x.post.post!)} target="_blank" rel="noreferrer">Hilo ↗</a><button onClick={()=>open(x)}>Registrar</button></div>
          </div>)}
          {!shown.length&&<p>Sin coincidencias para esta selección.</p>}
        </div>
        <p className={s.caption}>Los vencimientos se calculan desde el envío a 1, 5, 10 y 30 minutos, 1 hora, 5 horas y al día siguiente. El panel consulta Supabase cada minuto mientras está visible. Abrí Threads para comprobar novedades y registrá lo que viste. No se envían mensajes automáticamente.</p>
      </>}
    </div>
    <dialog className={s.dialog} ref={dialog} onClose={()=>setDetail("")}>
      {detail&&<form key={detail} onSubmit={save}>
        <div className={s.row}><h2>{focus?"@"+focus.user:"Nuevo contacto"}</h2><button type="button" onClick={()=>dialog.current?.close()} aria-label="Cerrar">×</button></div>
        {focus?<><div className={s.row}><a href={link(focus.user,focus.first.source!)} rel="noreferrer" target="_blank">Publicación original ↗</a><span>{focus.status}</span></div>
          <div className={s.history}>{focus.history.slice().reverse().map(e=><div key={e.id}>
            <small>{dateLabel(day(Date.parse(e.at)))} · {clock(Date.parse(e.at))}　{kinds[e.kind]}</small>
            {e.post&&<a href={link(e.kind==="respuesta"?e.user:"pablocieslik",e.post)} target="_blank" rel="noreferrer"> Ver ↗</a>}
            {e.note&&<p>{e.note}</p>}</div>)}</div>
          <label>Registrar en el historial<select value={action} onChange={e=>{setAction(e.target.value);setFormErr("")}}>
            {Object.entries(kinds).filter(([k])=>k!=="inicio"&&k!==(focus.closed?"cerrar":"reabrir")&&!(focus.pending&&k==="control")).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
        </>:<>
          <label>Usuario de Threads<input required name="user" placeholder="@usuario" maxLength={31}/></label>
          <label>Tema<input required name="topic" list="temas731" maxLength={45} placeholder="Estudio, música, dibujo…"/></label>
          <datalist id="temas731">{Array.from(new Set(all.map(x=>x.first.topic))).map(t=><option key={t} value={t}/>)}</datalist>
          <label>Enlace al pedido original<input type="url" name="source" required/></label>
        </>}
        {["inicio","envio","respuesta"].includes(action)&&<label key={action}>{action==="respuesta"?"Enlace a la respuesta de la persona":"Enlace al mensaje publicado por @pablocieslik"}<input type="url" required name="post"/></label>}
        {action==="pago"&&<label>ID del ingreso confirmado en Finanzas<input name="movement" required/><small>Solo vincula un cobro existente. No crea movimientos.</small></label>}
        {action!=="control"&&<label>Fecha y hora de Argentina<input name="at" type="datetime-local" step="1" defaultValue={local(now)} required/></label>}
        {action==="control"&&<small>Guardá solo después de verificar el hilo. Se usará la hora actual para calcular el siguiente control.</small>}
        <label>{focus?"Nota breve":"Qué busca"}<input name="note" maxLength={450} placeholder="Opcional"/></label>
        {formErr&&<p role="alert" className={s.alert}>{formErr}</p>}
        <button className={s.primary} disabled={busy}>{busy?"Guardando…":"Guardar registro"}</button>
      </form>}
    </dialog>
  </main>
}

