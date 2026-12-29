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
  const [at,setAt]=useState(0),[now,setNow]=useState(0),[date,setDate]=useState(""),[range,setRange]=useState("month");
  const [search,setSearch]=useState(""),[tab,setTab]=useState("yes"),[detail,setDetail]=useState(""),[action,setAction]=useState("control"),[notice,setNotice]=useState("");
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
  const firstRecorded=all.reduce((d,x)=>x.date<d?x.date:d,base);
  const cohort=all.filter(x=>x.date===selected);
  const monthStart=(d:string)=>d.slice(0,7)+"-01";
  const nextMonth=(d:string)=>new Date(Date.UTC(Number(d.slice(0,4)),Number(d.slice(5,7)),1)).toISOString().slice(0,10);
  const monthLabel=(d:string)=>new Date(d+"T12:00:00Z").toLocaleDateString("es-AR",{month:"short",year:"2-digit",timeZone:"UTC"});
  const monthly=range!=="month"&&range!=="7";
  const bounds:Record<string,[string,string]>={"2027-1":["2027-01-01","2027-04-30"],"2027-2":["2027-05-01","2027-08-31"],"2027-3":["2027-09-01","2027-12-31"],"2027":["2027-01-01","2027-12-31"]};
  const [windowStart,windowEnd]=bounds[range]??(range==="all"?[monthStart(firstRecorded),shift(nextMonth(today),-1)]:range==="7"?[shift(selected,-6),selected]:[monthStart(selected),shift(nextMonth(selected),-1)]);
  const period=all.filter(x=>x.date>=windowStart&&x.date<=windowEnd&&x.date<=today);
  const mean=stats(period);
  const chart:{d:string;end:string;label:string;total:number;answers:number;paid:number;rate:string;conversion:string}[]=[];
  for(let d=windowStart;d<=windowEnd;d=monthly?nextMonth(d):shift(d,1)){
    const end=monthly?shift(nextMonth(d),-1):d;
    chart.push({d,end,label:monthly?monthLabel(d):dateLabel(d),...stats(period.filter(x=>x.date>=d&&x.date<=end))});
  }
  const periodLabel=range==="month"?monthLabel(selected):range==="7"?"7 días":range==="all"?"Histórico total":range==="2027"?"2027":range==="2027-1"?"Ene–abr 2027":range==="2027-2"?"May–ago 2027":"Sep–dic 2027";
  const max=Math.max(1,...chart.map(d=>d.total));
  const due=all.filter(x=>x.due<=now);
  const received=all.map(x=>({x,replies:x.history.filter(e=>{const d=day(Date.parse(e.at));return e.kind==="respuesta"&&d>=windowStart&&d<=windowEnd&&d<=today})})).filter(r=>r.replies.length).sort((a,b)=>Date.parse(b.replies[b.replies.length-1].at)-Date.parse(a.replies[a.replies.length-1].at));
  const written=received.reduce((n,r)=>n+r.replies.length,0);
  const byTopic=Array.from(new Set(period.map(x=>x.first.topic))).map(name=>({name,...stats(period.filter(x=>x.first.topic===name))})).sort((a,b)=>b.total-a.total);
  const tabs=[["dia","Del día",cohort.length],["due","Para revisar",due.length],["yes","Respondieron en "+periodLabel,received.length],["converted","De los contactados en "+periodLabel+" que respondieron",mean.answers],["all","Todos",all.length]];
  const shown=(tab==="dia"?cohort:tab==="yes"?received.map(r=>r.x):tab==="converted"?period.filter(x=>x.answered):tab==="due"?due:all).filter(x=>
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
        <div><Devoluciones/></div>
        <div className={s.filters}><div className={s.buttons}>
          <button aria-label="Día anterior" onClick={()=>{setDate(shift(selected,-1));setTab("dia")}} disabled={selected<=firstRecorded}>‹</button>
          <input type="date" aria-label="Día de primer contacto" value={selected} min={firstRecorded} max={today} onChange={e=>{if(e.target.value>=firstRecorded&&e.target.value<=today){setDate(e.target.value);setTab("dia")}}}/>
          <button aria-label="Día siguiente" onClick={()=>{setDate(shift(selected,1));setTab("dia")}} disabled={selected>=today}>›</button>
          <button onClick={()=>{setDate("");setTab("dia")}}>Hoy</button></div>
          <small>Hora argentina · Datos de Supabase a las {clock(at)}</small></div>
        {notice&&<p role="status">{notice}</p>}
        <div className={s.cards}>
          {[["Contactados · "+periodLabel,mean.total,"Personas únicas"],["Respondieron en el período",received.length,written+" respuestas escritas"],["Tasa de respuesta",mean.rate,mean.answers+" de "+mean.total+" contactos del período"],["Primer contacto · "+dateLabel(selected),cohort.length,"Día seleccionado"],["Conversión a pago",mean.conversion,mean.paid+" con cobro confirmado"]].map(([name,n,desc])=><div key={name}><span>{name}</span><strong>{n}</strong><small>{desc}</small></div>)}
        </div>
        <div className={s.box} style={{marginBottom:12}}>
          <div className={s.row}><h2>Quiénes respondieron · {periodLabel}</h2><small>{received.length} personas · {written} respuestas</small></div>
          <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:10}}>
            {received.map(({x,replies})=><button type="button" key={x.user} onClick={()=>open(x)} style={{overflowWrap:"anywhere",whiteSpace:"normal"}}>@{x.user} · {dateLabel(day(Date.parse(replies[replies.length-1].at)))}{replies.length>1?" × "+replies.length:""}</button>)}
            {!received.length&&<small>{windowStart>today?"Este período todavía no empezó.":"Sin respuestas registradas en el período."}</small>}
          </div>
          <small>Por fecha de respuesta en Argentina. Tocá un nombre para ver la conversación. La tasa y el gráfico agrupan por fecha del primer contacto.</small>
        </div>
        <div className={s.analytics}>
          <div className={s.box}><div className={s.row}><h2>Contactos y respuestas</h2><select aria-label="Período del gráfico" value={range} onChange={e=>{setRange(e.target.value);setTab("yes");setSearch("")}}><option value="month">Mes calendario</option><option value="7">7 días</option><option value="2027-1">2027 · Ene–abr</option><option value="2027-2">2027 · May–ago</option><option value="2027-3">2027 · Sep–dic</option><option value="2027">Año 2027</option><option value="all">Histórico total</option></select></div>
            {range==="month"&&<div className={s.monthNav}><button aria-label="Mes anterior" disabled={monthStart(selected)<=monthStart(firstRecorded)} onClick={()=>{const d=shift(monthStart(selected),-1);setDate(d<firstRecorded?firstRecorded:d);setTab("yes");setSearch("")}}>‹</button><strong>{new Date(selected+"T12:00:00Z").toLocaleDateString("es-AR",{month:"long",year:"numeric",timeZone:"UTC"})}</strong><button aria-label="Mes siguiente" disabled={monthStart(selected)>=monthStart(today)} onClick={()=>{setDate(nextMonth(selected));setTab("yes");setSearch("")}}>›</button></div>}
            <div className={s.legend}><span>Contactados: {mean.total}</span><span>Respondieron: {mean.answers}</span></div>
            <small>{periodLabel} · {mean.rate} de respuesta · {mean.paid} con pago confirmado</small>
            <div className={s.plotScroll}><div className={s.plot} style={{minWidth:monthly?Math.max(0,chart.length*54):undefined}}>{chart.map(({d,end,label,total,answers,rate},i)=>{
              const unavailable=end<firstRecorded||d>today;
              const description=label+" · "+(d>today?"Período futuro":end<firstRecorded?"Anterior al registro":total+" contactos, "+answers+" respuestas, "+rate);
              return <button key={d} disabled={unavailable} aria-pressed={selected>=d&&selected<=end} aria-label={description} title={description} onClick={()=>{setDate(d<firstRecorded?firstRecorded:d);setTab(monthly?"yes":"dia");setSearch("");if(monthly)setRange("month")}}>
                <div className={s.bars}><i style={{height:100*total/max+"%"}}>{(monthly||range==="7")&&total>0&&<b>{total}</b>}</i><i style={{height:100*answers/max+"%"}}>{(monthly||range==="7")&&answers>0&&<b>{answers}</b>}</i></div>
                <small>{monthly||range==="7"||i%7===0||i===chart.length-1?label:" "}</small></button>;
              })}</div></div>
            <small>Registro desde {dateLabel(firstRecorded)}/{firstRecorded.slice(0,4)}. Los períodos futuros y anteriores al registro no representan actividad. {monthly?"Cada barra agrupa un mes; tocala para ver sus días.":"Cada barra representa un día."} La tasa usa la fecha del primer contacto.</small>
          </div>
          <div className={s.box}><h2>Respuesta por tema</h2><small>Respondieron / contactados · {periodLabel}</small>
            <div className={s.topics}>{byTopic.map(r=><div key={r.name}><div className={s.row}><span>{r.name}</span><small>{r.answers}/{r.total}　{r.rate}</small></div><div className={s.track}><div style={{width:100*r.answers/r.total+"%"}}/></div></div>)}
            {!byTopic.length&&<small>Sin contactos en el período.</small>}</div></div>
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

