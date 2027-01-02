"use client";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { type Board, weekdayLabel } from "../../src/lib/panel-model";
import css from "./panel.module.css";

type Task = Board["tasks"][number];
type Monitor = {id:string;name:string;category:string;status:string;frequency:string;intervalDays:number|null;suggestedDay:string;nextCheck:string|null;lastCheck:string|null};
type Entry = {id?:string;title?:string;status?:string;next?:string;frequency?:string};
type External = {source:string;checked_at:string;item_count:number;items:Entry[]};
type Inventory = {checkedAt:string;monitors:Monitor[];external:External[]};
const origins=[["chloe","Chloe · seguimientos programados"],["codex_other","Codex / otras conversaciones"],["codex_desktop_visible","Tareas programadas · vista del escritorio"]] as const;
const localDay=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Cordoba",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const timestamp=(value:string)=>new Date(value).toLocaleString("es-AR",{timeZone:"America/Argentina/Cordoba",dateStyle:"short",timeStyle:"short"});
const norm=(s:string)=>s.trim().replace(/\s+/g," ").toLocaleLowerCase("es");
export default function FollowupReview({tasks,onOpen,onAdd,disabled,refreshKey}:{tasks:Task[];onOpen:(task:Task)=>void;onAdd:()=>void;disabled:boolean;refreshKey:string}){
  const [inventory,setInventory]=useState<Inventory>();
  const [error,setError]=useState(""),[loading,setLoading]=useState(false),[saving,setSaving]=useState(false);
  const [count,setCount]=useState(""),[title,setTitle]=useState("");
  const day=localDay();
  const audit=useMemo(()=>{
    const open=tasks.filter(t=>!["done","cancelled"].includes(t.stage));
    const names=new Map<string,Task[]>(); for(const t of open){const key=norm(t.name);if(key)names.set(key,[...(names.get(key)||[]),t]);}
    return {open,duplicates:[...names.values()].filter(v=>v.length>1).flat(),due:open.filter(t=>t.due&&t.due.slice(0,10)<=day).sort((a,b)=>a.due.localeCompare(b.due)),issues:open.filter(t=>t.issues.length),recurring:open.filter(t=>t.baseStage==="recurring")};
  },[tasks,day]);
  const [filter,setFilter]=useState<"due"|"issues"|"duplicates"|"recurring"|"open">("due"),[limit,setLimit]=useState(25);
  const refresh=useCallback(async()=>{
    setLoading(true);setError("");
    try{const r=await fetch("/api/panel/followup-inventory",{credentials:"same-origin",cache:"no-store"});const v=await r.json();
      if(!r.ok)throw new Error(v.error||"No se pudo consultar las fuentes.");setInventory(v);}
    catch(e){setError(e instanceof Error?e.message:"No se pudo consultar.");}
    finally{setLoading(false);}
  },[]);
  useEffect(()=>{void refresh();},[refresh,refreshKey]);
  async function observe(e:FormEvent){
    e.preventDefault();if(saving||count.trim()==="")return;
    setSaving(true);setError("");
    try{const r=await fetch("/api/panel/followup-inventory",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({count:Number(count),title:count==="1"?title:""})});
      const v=await r.json();if(!r.ok)throw new Error(v.error||"No se guardó la observación.");setCount("");setTitle("");await refresh();}
    catch(e){setError(e instanceof Error?e.message:"No se guardó la observación.");}
    finally{setSaving(false);}
  }
  const selected=audit[filter];
  const activeMonitors=(inventory?.monitors||[]).filter(m=>!["resuelto","pausado"].includes(norm(m.status)));
  return <section className={css.list} aria-label="Conciliación de seguimientos">
    <article className={css.card}><h2>Seguimientos · control diario</h2>
      <p className={css.help}>Un solo inventario de observaciones, tres sistemas diferentes. Los seguimientos de Supabase son acciones editables; los monitoreos son un catálogo. Los horarios externos son observaciones, no automatizaciones controladas desde esta página. No se suman ni se cancelan por coincidencia de nombre.</p>
      <div className={css.actions}><button className={css.primary} disabled={disabled} onClick={onAdd}>+ Agregar seguimiento</button><button className={css.button} disabled={loading} onClick={()=>void refresh()}>{loading?"Consultando…":"Actualizar fuentes externas"}</button></div>
    </article>
    <article className={css.card}><h3>Supabase · acciones</h3><p className={css.help}>Revisá antes de modificar. Un plazo vencido no implica cancelar; al descartar una acción desde su editor se conserva su motivo en Historial, y puede reabrirse con una nueva decisión.</p>
      <div className={css.actions}>{([["open","Abiertas"],["due","Hoy o vencidas"],["recurring","Recurrentes"],["issues","Con alertas"],["duplicates","Posibles duplicados"]] as const).map(([key,label])=><button className={css.button} key={key} aria-pressed={filter===key} onClick={()=>{setFilter(key);setLimit(25);}}>{label} · {audit[key].length}</button>)}</div>
      {selected.slice(0,limit).map(t=><div className={css.projectRow} key={t.id}><div><h3>{t.name}</h3><p className={css.help}>{t.status}{t.due?` · Plazo: ${t.due.slice(0,10)}`:""}{t.baseStage==="recurring"?` · ${weekdayLabel(t.weekdays)}`:""}{t.issues.length?` · ${t.issues.join(" / ")}`:""}</p></div><button className={css.button} onClick={()=>onOpen(t)}>Abrir / editar</button></div>)}
      {!selected.length&&<p className={css.help}>Sin acciones en esta categoría.</p>}{selected.length>limit&&<button className={css.button} onClick={()=>setLimit(n=>n+25)}>Ver más ({selected.length-limit})</button>}
    </article>
    {error&&<p role="alert" className={css.error}>{error}</p>}
    <article className={css.card}><h3>Supabase · monitoreos recurrentes</h3>
      <p className={css.help}>{inventory?`${activeMonitors.length} monitoreos abiertos · lectura ${timestamp(inventory.checkedAt)}`:"Lectura no confirmada."} No son necesariamente tareas ejecutables.</p>
      {activeMonitors.map(m=><div key={m.id} className={css.projectRow}><div><h3>{m.name}</h3><p className={css.help}>{m.status} · {m.frequency||"Frecuencia sin definir"}{m.intervalDays?` · cada ${m.intervalDays} días`:""}{m.suggestedDay?` · ${m.suggestedDay}`:""} · Próxima revisión: {m.nextCheck||"—"}{m.nextCheck&&m.nextCheck<=day?" (fecha alcanzada)":""}</p></div></div>)}
      {inventory&&!activeMonitors.length&&<p className={css.help}>No hay monitoreos abiertos.</p>}
    </article>
    <article className={css.card}><h3>Programaciones externas · últimas observaciones</h3><p className={css.help}>Los registros se actualizan al comprobar cada fuente. No se presentan como estado en vivo ni se presupone que «Codex / otras conversaciones» coincide con la lista visible en el escritorio. Para cambiar sus horarios, abrí cada tarea en su sistema original (Codex → Tareas programadas, o pedíselo a Chloe).</p>
      {origins.map(([key,label])=>{const obs=inventory?.external.find(x=>x.source===key);return <details key={key}><summary>{label} · {obs?obs.item_count:"Sin comprobar"}</summary>{obs&&<><p className={css.help}>Comprobada: {timestamp(obs.checked_at)}. {obs.items.length} títulos registrados.</p>{obs.items.map((item,i)=><p key={item.id||i}>{item.title||"Sin título"} <small>{[item.status,item.frequency,item.next].filter(Boolean).join(" · ")}</small></p>)}</>}</details>})}
      <form onSubmit={observe}><h4>Registrar lo que ves en Codex</h4><label>Cuántas tareas ves <input type="number" min={0} max={500} step={1} required value={count} onChange={e=>setCount(e.target.value)}/></label>{count==="1"&&<label>Título (opcional) <input maxLength={240} value={title} onChange={e=>setTitle(e.target.value)}/></label>}<button className={css.button} disabled={saving||disabled||count===""}>{saving?"Guardando…":"Registrar observación"}</button><p className={css.help}>No modifica las tareas originales. Conserva la fecha de observación.</p></form>
    </article>
  </section>;
}
