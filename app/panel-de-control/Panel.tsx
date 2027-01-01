"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BASE, TABLES, FRONTS, frontPosition, projectActionSummary, weekdayLabel, ALL_DAYS, nextPanelDay, type Board, type Stage, type EditableStage } from "../../src/lib/panel-model";
import css from "./panel.module.css";
import ActionGroup from "./ActionGroup";
import Deadlines from "./Deadlines";
import { agendaStatuses, type DeadlineItem, type DeadlineSnapshot } from "../../src/lib/panel-deadlines";
import WeekdayPicker from "./WeekdayPicker";
import GroupForm from "./GroupForm";
import FollowupReview from "./FollowupReview";
import Dependencies, {type CreateDependency} from "./Dependencies";
import ReserveCard from "./ReserveCard";
type Data=Board&{departmentsByTask?:Record<string,string|null>;revisions:Record<string,string>;actor:string;source:"airtable"|"supabase";snapshotRevision?:string;migrationAvailable?:boolean;readOnly?:boolean;actionGroups?:boolean;deadlines?:DeadlineSnapshot;deadlinesError?:string};
type Task=Board["tasks"][number];
function eligible(task:Task){
  return !task.issues.length && ["ready","recurring"].includes(task.stage) && task.rank>0;
}
function ranking(tasks:Task[],front:string){
  return tasks.filter(task=>task.front===front&&!task.groupId&&!["done","cancelled"].includes(task.stage))
    .sort((a,b)=>Number(eligible(b))-Number(eligible(a))||a.rank-b.rank||a.id.localeCompare(b.id));
}
function positionOf(tasks:Task[],task:Task){
  return ranking(tasks,task.front).findIndex(row=>row.id===task.id)+1;
}
type Editor={kind:"task"|"project"|"event"|"group";id?:string;revision?:string;snapshotRevision?:string;mode?:"position"|"status"|"deadline";initial:Record<string,any>};
const labels:Record<Stage,string>={ready:"Acción inmediata",recurring:"Acción recurrente",scheduled:"Programada",doing:"En curso",waiting:"En espera",done:"Finalizada",cancelled:"Descartada"};
const editableLabels=Object.entries(labels).filter(([stage])=>stage!=="scheduled") as [EditableStage,string][];
function safeDoc(v:string){try{const u=new URL(v);return u.protocol==="https:"&&["docs.google.com","drive.google.com"].includes(u.hostname)?v:undefined;}catch{return undefined;}}
function date(v:string){return v?new Date(`${v.slice(0,10)}T12:00:00`).toLocaleDateString("es-AR",{day:"numeric",month:"short"}):"Sin fecha";}
function activationInput(v:string){
  if(!v)return "";const d=new Date(v);if(!Number.isFinite(d.getTime()))return "";
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Cordoba",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d);
  const part=(type:Intl.DateTimeFormatPartTypes)=>parts.find(item=>item.type===type)?.value||"";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}
function activationIso(v:string){return v?new Date(`${v}:00-03:00`).toISOString():"";}
function activationLabel(v:string){return new Date(v).toLocaleString("es-AR",{timeZone:"America/Argentina/Cordoba",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});}
class ApiError extends Error { constructor(message:string,public status:number){super(message);} }
async function api(path="",body?:unknown){
  const r=await fetch(`/api/panel${path}`,{method:body?"POST":"GET",credentials:"same-origin",headers:body?{"Content-Type":"application/json"}:{},...(body?{body:JSON.stringify(body)}:{}),cache:"no-store"});
  const v=await r.json();if(!r.ok)throw new ApiError(v.error||"No se pudo completar la operación.",r.status);return v;
}
function Choices({label,options,value,onChange}:{label:string;options:{id:string;name:string}[];value:string[];onChange:(v:string[])=>void}){
  const [query,setQuery]=useState("");
  const filtered=options.filter(o=>value.includes(o.id)||o.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a,b)=>Number(value.includes(b.id))-Number(value.includes(a.id))).slice(0,60);
  return <fieldset className={css.choices}><legend>{label}</legend><input aria-label={`Buscar ${label.toLowerCase()}`} placeholder="Buscar para vincular…" value={query} onChange={e=>setQuery(e.target.value)}/><div>{filtered.map(o=><label key={o.id}><input type="checkbox" checked={value.includes(o.id)} onChange={e=>onChange(e.target.checked?[...value,o.id]:value.filter(x=>x!==o.id))}/><span>{o.name}</span></label>)}{!filtered.length&&<p className={css.muted}>Sin coincidencias.</p>}</div>{options.length>60&&<p className={css.muted}>Buscá por nombre para encontrar más registros.</p>}</fieldset>;
}
function Modal({children,onClose,busy,compact=false,embedded=false}:{children:ReactNode;onClose:()=>void;busy:boolean;compact?:boolean;embedded?:boolean}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{if(embedded)return;const d=ref.current;d?.showModal();const old=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{d?.close();document.body.style.overflow=old;};},[embedded]);
  if(embedded)return <section className={css.inlineEditor} aria-label="Editar acción">{children}</section>;
  return <dialog ref={ref} className={`${css.dialog} ${compact?css.quickDialog:""}`} aria-labelledby="editor-heading" onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>{children}</dialog>;
}
function FinishStepButton({name,disabled,onConfirm}:{name:string;disabled:boolean;onConfirm:()=>void}){
  const [confirming,setConfirming]=useState(false);
  return <button type="button" disabled={disabled}
    className={`${css.button} ${css.finishStep}`} data-confirming={confirming}
    aria-label={confirming?`¿Estás seguro? Finalizar «${name}»`:`Finalizar «${name}»`}
    onBlur={()=>setConfirming(false)}
    onKeyDown={event=>{
      if(event.key==="Escape")setConfirming(false);
      if(event.repeat&&(event.key==="Enter"||event.key===" "))event.preventDefault();
    }}
    onClick={()=>{
      if(confirming)onConfirm();
      setConfirming(!confirming);
    }}>{confirming?"¿Estás seguro?":"Finalizar"}</button>;
}
export default function Panel(){
  const [sessionEmail,setSessionEmail]=useState<string|null>(null),[authLoading,setAuthLoading]=useState(true);
  const [data,setData]=useState<Data>(),[busy,setBusy]=useState(false),[refreshing,setRefreshing]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [tab,setTab]=useState("fronts"),[search,setSearch]=useState(""),[limit,setLimit]=useState(36),[editor,setEditor]=useState<Editor>();
  const [agendaEditor,setAgendaEditor]=useState<{item:DeadlineItem;revision:string;status:string;error:string}>();
  const [projectFront,setProjectFront]=useState(""),[taskProject,setTaskProject]=useState(""),[taskFront,setTaskFront]=useState("");
  const [expandedGroup,setExpandedGroup]=useState<string>();
  const groupDrafts=useRef(new Map<string,{revision:string;snapshotRevision?:string}>());
  const individual=data?.rankingMode==="action";
  const refreshRef=useRef(false);
  const attempts=useRef(new Map<string,string>());
  const completionLock=useRef(false);
  function identified(intent:Record<string,unknown>){
    const signature=JSON.stringify(intent);
    let requestId=attempts.current.get(signature);
    if(!requestId){requestId=crypto.randomUUID();attempts.current.set(signature,requestId);}
    return {...intent,requestId};
  }
  const refresh=useCallback(async(fresh=false)=>{
    if(refreshRef.current)return;refreshRef.current=true;setRefreshing(true);
    try{const value:Data=await api(fresh?"?refresh=1":"");setSessionEmail(value.actor);setData(value);setError("");return value;}
    catch(e){if(e instanceof ApiError&&[401,403].includes(e.status)){setSessionEmail(null);setData(undefined);setEditor(undefined);setError("Este navegador todavía no está habilitado para el panel.");}else{setError(e instanceof ApiError?e.message:"No se pudo conectar. Revisá tu conexión y volvé a intentar.");}throw e;}
    finally{refreshRef.current=false;setRefreshing(false);setAuthLoading(false);}
  },[]);
  useEffect(()=>{refresh().catch(()=>{});},[refresh]);
  useEffect(()=>{if(new URLSearchParams(window.location.search).get("view")==="followups")setTab("followups");},[]);
  useEffect(()=>{
    if(!sessionEmail||editor||busy)return;
    const update=()=>{if(document.visibilityState==="visible")refresh().catch(()=>{});};
    const nextActivation=Math.min(Date.parse(nextPanelDay()),...(data?.tasks.filter(task=>task.stage==="scheduled").map(task=>Date.parse(task.nextAvailableAt||task.activateAt)).filter(time=>Number.isFinite(time)&&time>Date.now())||[]));
    const delay=Number.isFinite(nextActivation)?Math.max(0,Math.min(120000,nextActivation-Date.now()+500)):120000;
    const timer=setTimeout(update,delay);document.addEventListener("visibilitychange",update);window.addEventListener("online",update);
    return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",update);window.removeEventListener("online",update);};
  },[sessionEmail,editor,busy,refresh,data]);
  useEffect(()=>setLimit(36),[tab,search]);
  function openRanking(front:string){setSearch("");setTaskProject("");if(individual){setTaskFront(front);setTab("all");}else{setProjectFront(front);setTab("projects");}}
  function openProjectTasks(projectId:string){setTaskFront("");setTaskProject(projectId);setSearch("");setTab("all");}
  function editTask(t:Task,next?:EditableStage,quick:boolean|"deadline"=false){setEditor({kind:"task",id:t.id,revision:data!.revisions[t.id],snapshotRevision:data!.snapshotRevision,mode:quick==="deadline"?"deadline":quick?"status":undefined,initial:{weekdays:t.weekdays??ALL_DAYS,front:t.groupId?"":t.front,rank:t.groupId?0:t.rank,activateAt:activationInput(t.activateAt),name:t.name,description:t.description,owner:t.owner,priority:t.priority||"Media",due:t.due,stage:next||t.baseStage,reason:t.reason,doc:t.doc,order:t.order,projects:t.directProjectIds,cases:t.caseIds,dependencies:t.dependencies,events:t.eventIds,...(next?{_previousStage:t.baseStage}:{})}});}
  function newTask(project?:string,snapshotRevision=data!.snapshotRevision){setEditor({kind:"task",snapshotRevision,initial:{weekdays:ALL_DAYS,front:"Primario",rank:0,activateAt:"",name:"",owner:"Pablo Cieslik",priority:"Media",due:"",stage:"ready",reason:"",doc:"",order:0,projects:project?[project]:[],cases:[],dependencies:[],events:[]}});}
  function editGroup(t?:Task){setEditor({kind:"group",id:t?.id,revision:t?data!.revisions[t.id]:undefined,snapshotRevision:data!.snapshotRevision,initial:{}});}
  function transformTask(t:Task){setEditor({kind:"group",snapshotRevision:data!.snapshotRevision,initial:{sourceTaskId:t.id}});}
  function beginInlineGroup(t:Task){groupDrafts.current.set(t.id,{revision:data!.revisions[t.id],snapshotRevision:data!.snapshotRevision});}
  async function createInlineGroupTask(t:Task,name:string,project:string,front:string){
    const baseline=groupDrafts.current.get(t.id);if(!baseline)throw new Error("Volvé a abrir el grupo antes de agregar una acción.");
    const result=await api("",identified({kind:"task",snapshotRevision:baseline.snapshotRevision,changes:{name,projects:[project],front,stage:"ready",owner:"Pablo Cieslik",priority:"Media"}}));
    baseline.snapshotRevision=result.revision;
    try{await refresh(true);}catch{setNotice("Acción creada. Falta actualizar la vista; no la crees nuevamente.");}
    return result.id as string;
  }
  async function saveInlineGroup(t:Task,changes:Record<string,unknown>){
    if(busy||refreshing||data?.readOnly)throw new Error("Esperá a que termine el guardado o la actualización.");
    const baseline=groupDrafts.current.get(t.id);if(!baseline)throw new Error("Volvé a abrir el grupo antes de guardar.");
    setBusy(true);try{await api("",identified({kind:"group",id:t.id,...baseline,changes}));await refresh(true);groupDrafts.current.delete(t.id);}finally{setBusy(false);}
  }
  function newProject(){setEditor({kind:"project",snapshotRevision:data!.snapshotRevision,initial:{name:"",purpose:"",status:"Activo",doc:""}});}
  function editPosition(t:Task){setEditor({kind:"task",id:t.id,revision:data!.revisions[t.id],snapshotRevision:data!.snapshotRevision,mode:"position",initial:{front:t.front,rank:positionOf(data!.tasks,t)}});}
  function editProject(id:string,quick=false){const p=data!.projects.find(p=>p.id===id)!;setEditor({kind:"project",id,revision:data!.revisions[id],snapshotRevision:data!.snapshotRevision,mode:quick?"position":undefined,initial:{front:p.front,rank:p.rank===9999?1:p.rank,status:p.status,doc:p.doc}});}
  function editEvent(id?:string){const e=data?.events.find(e=>e.id===id);setEditor({kind:"event",id,revision:id?data!.revisions[id]:undefined,snapshotRevision:data!.snapshotRevision,initial:e?{name:e.name,type:e.type,status:e.status,evidence:e.evidence}:{name:"",type:"Respuesta",status:"Esperando",evidence:""}});}
  async function save(changes:Record<string,any>){
    setBusy(true);setError("");try{const creatingProject=editor!.kind==="project"&&!editor!.id;const result=await api("",identified({kind:editor!.kind,id:editor!.id,revision:editor!.revision,snapshotRevision:editor!.snapshotRevision,changes}));if(editor!.kind==="group")setExpandedGroup(result.id);setEditor(undefined);setNotice(`Cambio guardado y confirmado en ${data?.source==="supabase"?"Supabase":"Airtable"}.`);try{await refresh(true);if(creatingProject){setNotice("Proyecto creado y confirmado. Podés agregar su primera acción; cancelar no elimina el proyecto.");newTask(result.id,result.revision);}}catch{setNotice("El cambio se guardó. Falta actualizar la vista; pulsá Actualizar.");}}finally{setBusy(false);}
  }
  async function migrate(){setBusy(true);setError("");try{const result=await api("/migrate",{});setNotice(`Migración lista: ${result.counts.tasks} acciones, ${result.counts.projects} proyectos, ${result.counts.events} disparadores y ${result.counts.cases} casos en Supabase.`);await refresh(true);}catch(e){setError(e instanceof Error?e.message:"No se pudo migrar.");}finally{setBusy(false);}}
  async function finishTask(t:Task,mode:"today"|"step"="today"){
    if(completionLock.current||busy||refreshRef.current||error||data?.readOnly||data?.source!=="supabase")return;
    if(mode==="step"&&(!t.groupId||t.isGroup||["done","cancelled"].includes(t.stage)))return;
    completionLock.current=true;setBusy(true);setError("");
    try{
      const changes=mode==="step"?{stage:"done"}:{doneToday:true};
      await api("",identified({kind:"task",id:t.id,revision:data.revisions[t.id],snapshotRevision:data.snapshotRevision,changes}));
      setEditor(undefined);
      const notice=mode==="step"?`Finalizaste «${t.name}».`:`Por hoy ya estamos con «${t.name}». Tu avance quedó guardado; vuelve mañana, sin finalizarse ni cambiar de posición.`;
      setNotice(notice);
      try{
        const updated=await refresh(true);
        const group=mode==="step"&&updated?.tasks.find(row=>row.id===t.groupId);
        if(group&&["done","cancelled"].includes(group.stage))setNotice(`${notice} El grupo «${group.name}» pasó al historial.`);
      }catch{setNotice(`${notice} Pulsá Actualizar para ver el cambio.`);}
    }catch(e){setError(e instanceof Error?e.message:"No se pudo guardar. Actualizá y volvé a intentar.");}
    finally{completionLock.current=false;setBusy(false);}
  }
  async function finishProjectToday(projectId:string){
    if(completionLock.current||busy||refreshing||error||data?.readOnly||data?.source!=="supabase")return;
    const project=data.projects.find(p=>p.id===projectId);if(!project)return;
    completionLock.current=true;setBusy(true);setError("");
    try{
      await api("",identified({kind:"project",id:projectId,revision:data.revisions[projectId],snapshotRevision:data.snapshotRevision,changes:{doneToday:true}}));
      setNotice('Por hoy está bien con «'+project.name+'». Sus acciones quedan para mañana; las fechas posteriores se conservan.');
      try{await refresh(true);}catch{setNotice("El descanso del proyecto quedó guardado. Falta actualizar la vista; pulsá Actualizar.");}
    }catch(e){setError(e instanceof Error?e.message:"No se pudo guardar el descanso del proyecto. Actualizá y volvé a intentar.");}
    finally{completionLock.current=false;setBusy(false);}
  }
  async function createProjectForTask(name:string){
    const opened=editor;
    const result=await api("",identified({kind:"project",snapshotRevision:opened?.snapshotRevision??data?.snapshotRevision,changes:{name,status:"Activo"}}));
    if(typeof result.revision==="string")setEditor(previous=>previous===opened?{...previous,snapshotRevision:result.revision} as Editor:previous);
    try{await refresh(true);}catch{setNotice("Proyecto creado. Conservá el borrador y reintentá actualizar la vista.");}
    return result.id as string;
  }
  async function createDependencyTask(name:string,project:string,front:string){
    const opened=editor;
    const result=await api("",identified({kind:"task",snapshotRevision:opened?.snapshotRevision??data?.snapshotRevision,changes:{name,projects:[project],front,stage:"ready",owner:"Pablo Cieslik",priority:"Media"}}));
    if(typeof result.revision==="string")setEditor(previous=>previous===opened?{...previous,snapshotRevision:result.revision} as Editor:previous);
    try{await refresh(true);}catch{setNotice("La acción fue creada. Falta actualizar la vista; no la crees nuevamente.");}
    return result.id as string;
  }
  async function createWaitEvent(name:string){
    const opened=editor;
    const result=await api("",identified({kind:"event",snapshotRevision:opened?.snapshotRevision??data?.snapshotRevision,changes:{name,type:"Otro",status:"Esperando",evidence:"Hecho registrado desde el cambio de estado de una acción."}}));
    // Only our own acknowledged event advances this editor's baseline. A normal
    // background/manual refresh must never silently accept somebody else's edits.
    if(typeof result.revision==="string")setEditor(previous=>previous===opened?{...previous,snapshotRevision:result.revision} as Editor:previous);
    await refresh(true);
    return result.id as string;
  }
  const matches=(name:string)=>name.toLocaleLowerCase().includes(search.toLocaleLowerCase());
  const inlineEditor=(t:Task,mode:"status"|"edit")=>editor?.kind==="task"&&editor.id===t.id&&(mode==="status"?editor.mode==="status":!editor.mode)?mode==="status"?<QuickForm embedded key={`status-${t.id}`} editor={editor} data={data!} busy={busy} onClose={()=>setEditor(undefined)} onSave={save} onCreateEvent={createWaitEvent} onCreateProject={createProjectForTask} onCreateTask={createDependencyTask}/>:<EditForm embedded key={`edit-${t.id}`} editor={editor} data={data!} busy={busy} onClose={()=>setEditor(undefined)} onSave={save} onCreateEvent={createWaitEvent} onCreateProject={createProjectForTask} onCreateTask={createDependencyTask}/>:null;
  const waitingQueue=(data?.tasks||[]).filter(t=>t.stage==="waiting"&&!t.groupId).sort((a,b)=>{
    const frontOrder=(front:string)=>{const index=FRONTS.indexOf(front);return index<0?FRONTS.length:index;};
    return frontOrder(a.front)-frontOrder(b.front)||(a.rank||Number.MAX_SAFE_INTEGER)-(b.rank||Number.MAX_SAFE_INTEGER)||a.name.localeCompare(b.name,"es")||a.id.localeCompare(b.id);
  });
  const taskCard=(t:Task,projectId?:string):ReactNode=>{
    const editing=editor?.kind==="task"&&editor.id===t.id&&!editor.mode;
    return t.isGroup?<ActionGroup position={positionOf(data!.tasks,t)} key={t.id} initialExpanded={expandedGroup===t.id} onBeginEdit={()=>beginInlineGroup(t)} onSaveGroup={changes=>saveInlineGroup(t,changes)} onCreateTask={(name,project,front)=>createInlineGroupTask(t,name,project,front)} group={t} data={data!} renderTask={taskCard} onEdit={()=>editTask(t,undefined,true)} statusEditing={editor?.kind==="task"&&editor.id===t.id&&editor.mode==="status"} statusEditor={inlineEditor(t,"status")} statusLabel={labels[t.stage]} onPosition={()=>editPosition(t)} onToday={()=>void finishTask(t)} disabled={busy||refreshing||!!error||!!data?.readOnly}/>:<article key={t.id} className={css.card} aria-label={t.name}>
    {individual&&<><div className={css.cardProject}><div className={css.actionLabel}>Acción</div>{!t.groupId&&!["done","cancelled"].includes(t.stage)&&<button className={css.positionButton} disabled={busy||!!error||refreshing||data?.readOnly} onClick={()=>editPosition(t)} aria-label={"Cambiar posición de "+t.name}><strong>{t.rank>0?frontPosition(t.front,positionOf(data!.tasks,t)):"Sin posición"}</strong><span>Posición de acción</span></button>}</div><h3>{t.name}</h3></>}
    {!editing&&<><details className={css.cardProjects}><summary>Contexto del proyecto</summary>{data!.projects.filter(p=>t.projectIds.includes(p.id)&&p.id!==projectId).map(p=><div key={p.id} className={css.cardProject}>
      <div className={css.projectName}><strong>Proyecto</strong><span>{p.name}</span></div>
      {!individual&&p.open?<button className={css.positionButton} disabled={busy||!!error||refreshing} onClick={()=>editProject(p.id,true)} aria-label={`Frente y posición de ${p.name}`}><strong>{frontPosition(p.front,p.rank)}</strong><span>Frente y posición</span></button>:!p.open?<span className={css.badge}>Proyecto cerrado</span>:null}
    </div>)}</details>
    {!t.projectIds.length&&<div className={css.projectName}>Sin proyecto</div>}</>}
    {t.comment&&<details><summary>Comentario</summary><p className={css.help} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:280,overflowY:"auto"}}>{t.comment}</p></details>}
    {!individual&&<><div className={css.actionLabel}>Acción</div><h3>{t.name}</h3></>}<div className={css.statusRow}><span className={`${css.badge} ${["scheduled","waiting"].includes(t.stage)?css.warning:""}`}>{labels[t.stage]}{t.stage==="scheduled"&&t.baseStage==="recurring"?" · recurrente":""}</span><button className={css.button} disabled={busy||!!error||refreshing} onClick={()=>editTask(t,undefined,true)} aria-expanded={editor?.id===t.id&&editor.mode==="status"}>Cambiar estado</button></div>
    {inlineEditor(t,"status")}
    {t.released&&<p className={css.muted}>Dependencias resueltas · lista para continuar</p>}{!!t.issues.length&&<ul className={css.smallList}>{t.issues.map((s,i)=><li key={i}>{s}</li>)}</ul>}{!!t.blockers.length&&<p className={css.help}>Espera: {t.blockers.join("; ")}</p>}
    {t.weekdays!==ALL_DAYS&&<p className={css.help}>Días: {weekdayLabel(t.weekdays)}.</p>}{t.groupId&&t.parentWeekdays!==ALL_DAYS&&<p className={css.help}>Días del grupo: {weekdayLabel(t.parentWeekdays)}.</p>}{t.stage==="scheduled"&&<p className={css.help}>Disponible desde el {activationLabel(t.nextAvailableAt||t.activateAt)}, si sus condiciones están resueltas. Conserva {frontPosition(t.front,positionOf(data!.tasks,t))} y no ocupa un cupo ejecutable.</p>}<div className={css.meta}><span>{t.owner||"Sin responsable"}</span><span>{t.priority}</span><span>{date(t.due)}</span></div>
    {t.stage==="recurring"&&<p className={css.help}>Recurrente: «Por hoy ya estamos» registra el avance y la deja para el próximo día habilitado desde mañana, conservando su posición.</p>}<div className={css.actions}>{data?.source==="supabase"&&["ready","recurring","doing"].includes(t.stage)&&<button className={css.primary} disabled={busy||!!error||refreshing||data.readOnly||!!t.issues.length} onClick={()=>finishTask(t)} title="Guardar el avance de hoy y volver desde mañana en sus días habilitados. No finaliza la acción.">Por hoy ya estamos</button>}<button className={css.button} disabled={busy||!!error||refreshing} aria-expanded={editing} onClick={()=>editing?setEditor(undefined):editTask(t)}>Editar acción</button>{data?.actionGroups&&!t.groupId&&!["done","cancelled"].includes(t.stage)&&<button className={css.button} disabled={busy||!!error||refreshing||data.readOnly} onClick={()=>transformTask(t)}>Transformar en grupo de acciones</button>}{t.stage==="ready"&&<button className={css.primary} disabled={busy||!!error||refreshing||!!t.issues.length} onClick={()=>editTask(t,"doing",true)}>Empezar</button>}{t.groupId&&data?.source==="supabase"&&!["done","cancelled"].includes(t.stage)?
      <FinishStepButton key={data.snapshotRevision} name={t.name} disabled={busy||refreshing||!!error||!!data.readOnly}
        onConfirm={()=>void finishTask(t,"step")}/>:
      t.stage==="doing"&&<button className={css.primary} disabled={busy||!!error||refreshing} onClick={()=>editTask(t,"done",true)}>Finalizar</button>}{safeDoc(t.doc)&&<a href={safeDoc(t.doc)} target="_blank" rel="noreferrer">Documento ↗</a>}</div>
    {inlineEditor(t,"edit")}
  </article>;
  };
  if(authLoading)return <main className={css.panel}><div className={css.login}>Verificando acceso…</div></main>;
  if(!sessionEmail)return <main className={css.panel}><div className={`${css.card} ${css.login}`}><span className={css.brand}>Ø UnderTango · privado</span><h1>Panel de control</h1><p>Frentes, acciones y próximos pasos en un solo lugar.</p>{error&&<p className={css.error} role="alert">{error}</p>}<button className={css.primary} disabled={refreshing} onClick={()=>refresh().catch(()=>{})}>{refreshing?"Verificando…":"Volver a intentar"}</button><p className={css.help}>El acceso queda guardado en el navegador habilitado por Pablo.</p><a href="/">Volver al sitio</a></div></main>;
  const counts=(stage:Stage)=>data?.tasks.filter(t=>t.stage===stage).length||0;
  const filtered=data&&(taskFront&&tab==="all"?ranking(data.tasks,taskFront):data.tasks).filter(t=>(!taskFront||!t.groupId)&&(tab==="all"?!["done","cancelled"].includes(t.stage):tab==="history"?["done","cancelled"].includes(t.stage):t.stage===tab)&&(!taskProject||t.projectIds.includes(taskProject))&&(!taskFront||t.front===taskFront)&&matches([t.name,t.owner,...data.projects.filter(p=>t.projectIds.includes(p.id)).map(p=>p.name)].join(" ")))||[];
  return <main className={css.panel}><header className={css.top}><div><span className={css.brand}>Ø UnderTango · operación</span><h1>Panel de control</h1><a className={css.button} href="/360?sala=1121&amp;editar=1121">Editar poesía · 112ø1</a><div className={css.muted}>{data?`${data.source==="supabase"?"Supabase":"Airtable"} · última lectura ${new Date(data.updatedAt).toLocaleTimeString("es-AR",{timeZone:"America/Argentina/Cordoba",hour:"2-digit",minute:"2-digit"})}`:"Conectando…"}</div></div><div className={css.actions}><button className={css.button} disabled={refreshing||busy} onClick={()=>refresh(true).catch(()=>{})}>{refreshing?"Actualizando…":"Actualizar"}</button>{data?.migrationAvailable===true&&<button className={css.button} disabled={!data||busy||!!error} onClick={migrate}>Migrar a Supabase</button>}<button className={css.primary} disabled={!data||busy||!!error||refreshing||data.source!=="supabase"||data.readOnly} onClick={newProject}>+ Crear proyecto</button>{data?.actionGroups&&<button className={css.button} disabled={busy||!!error||refreshing||data.readOnly} onClick={()=>editGroup()}>+ Crear grupo</button>}<button className={css.button} disabled={!data||busy||!!error||refreshing} onClick={()=>newTask()}>+ Agregar acción</button>{data?.source==="supabase" ? <a className={css.button} href="/panel-de-control/finanzas">Finanzas</a> : null}{data?.source==="supabase" && !data.readOnly && <a className={css.button} href="/panel-de-control/mapa">Mapa de proyectos</a>}<a className={css.button} href="/central-de-control">Central de control</a><a className={css.linkButton} href="/">Volver al sitio</a></div></header>
    {data?.source==="supabase" && !data.readOnly ? <ReserveCard compact refreshKey={data.updatedAt}/> : null}
    {data?.readOnly&&<div className={css.notice} role="status">Prueba de solo lectura · el guardado está bloqueado. Los cambios se realizan desde el panel de producción.</div>}
    {error&&<div className={css.error} role="alert">{error}{data&&<div>La información visible corresponde a la última lectura. Actualizá para seguir editando.</div>}</div>}{notice&&<div className={css.notice} role="status">{notice}<button className={css.linkButton} onClick={()=>setNotice("")}>Cerrar aviso</button></div>}
    {data?<><div className={css.dashboard}><div className={css.workspace}><nav className={css.tabs} aria-label="Vistas del panel">{[["followups","Seguimientos",data.tasks.filter(t=>!["done","cancelled"].includes(t.stage)).length],["fronts","Frentes",data.fronts.length],["doing","En curso",counts("doing")],["scheduled","Programadas",counts("scheduled")],["waiting","En espera",counts("waiting")],["all","Todas las acciones",data.tasks.filter(t=>!["done","cancelled"].includes(t.stage)).length],["projects","Proyectos",data.projects.filter(p=>p.open).length],["events","Disparadores",data.events.length],["history","Historial",counts("done")+counts("cancelled")]].map(([key,label,count])=><button key={key} className={`${css.tab} ${tab===key?css.active:""}`} aria-current={tab===key?"page":undefined} onClick={()=>{setTab(String(key));setTaskProject("");setTaskFront("");}}>{label}<span className={css.count}>{count}</span></button>)}</nav>
    {tab==="followups"?<FollowupReview tasks={data.tasks} disabled={busy||refreshing||!!error||!!data.readOnly} onAdd={()=>newTask()} onOpen={task=>{setTab("all");setTaskProject("");setTaskFront("");setSearch(task.name);setLimit(36);if(!task.isGroup)editTask(task);}}/>:tab==="fronts"?<><p className={css.help}>Cada frente muestra hasta tres acciones o grupos disponibles en orden. Las acciones disponibles se numeran desde 1 en cada frente. Los proyectos quedan como contexto en el detalle.</p><div className={css.fronts}>{data.fronts.map(front=><section key={front.name} className={css.front}><h2>Frente {front.name}</h2><p className={css.muted}>Hoy · {front.tasks.length} prioridades disponibles</p><button className={css.button} onClick={()=>openRanking(front.name)}>Ver ranking de {front.name}</button>{front.tasks.map(id=>taskCard(data.tasks.find(t=>t.id===id)!))}{(()=>{
      if(individual)return null;
      const unavailable=data.projects.filter(p=>p.open&&p.front===front.name&&Number.isInteger(p.rank)&&p.rank>=1&&!projectActionSummary(p.id,data.tasks).ready).sort((a,b)=>a.rank-b.rank);
      return unavailable.length?<details className={css.frontAttention} open={!front.tasks.length}><summary>{unavailable.length} {unavailable.length===1?"proyecto sin acción inmediata":"proyectos sin acción inmediata"}</summary>{unavailable.map(p=>{const summary=projectActionSummary(p.id,data.tasks);return <div className={css.unavailableProject} key={p.id}><strong>{frontPosition(p.front,p.rank)} · {p.name}</strong><p>{summary.text}</p>{summary.issues.map(issue=><p className={css.issueText} key={issue}>{issue}</p>)}<button className={css.button} onClick={()=>summary.open?openProjectTasks(p.id):newTask(p.id)} disabled={busy||refreshing||!!error}>{summary.open?"Ver acciones":"Definir próxima acción"}</button></div>;})}</details>:!front.tasks.length?<div className={css.empty}><strong>Sin acciones disponibles en este frente</strong>Revisá sus estados y dependencias desde el ranking.</div>:null;
    })()}</section>)}</div><section className={css.waitingQueue} aria-labelledby="waiting-queue-heading"><div className={css.waitingHeader}><div><h2 id="waiting-queue-heading">Acciones en espera <span className={css.count}>{waitingQueue.length}</span></h2><p className={css.help}>Conservan su posición mientras esperan. El frente muestra las siguientes acciones disponibles.</p></div></div>{waitingQueue.length?<div className={css.list}>{waitingQueue.map(t=>taskCard(t))}</div>:<div className={css.empty}>No hay acciones en espera.</div>}</section></>:<>{taskProject&&<div className={css.projectFilter}><strong>Acciones de {data.projects.find(p=>p.id===taskProject)?.name}</strong><button className={css.linkButton} onClick={()=>setTaskProject("")}>Ver todas las acciones</button></div>}<div className={css.toolbar}><input className={css.search} aria-label="Buscar en esta vista" placeholder="Buscar por acción, proyecto o responsable…" value={search} onChange={e=>setSearch(e.target.value)}/>{individual&&tab==="all"&&<label className={css.rankingFilter}>Frente de acciones<select aria-label="Filtrar acciones por frente" value={taskFront} onChange={e=>{setTaskFront(e.target.value);setLimit(36);}}><option value="">Todos</option>{FRONTS.map(front=><option key={front}>{front}</option>)}</select></label>}{!individual&&tab==="projects"&&<label className={css.rankingFilter}>Frente<select aria-label="Filtrar ranking por frente" value={projectFront} onChange={e=>setProjectFront(e.target.value)}><option value="">Todos</option>{FRONTS.map(front=><option key={front}>{front}</option>)}</select></label>}{tab==="events"&&<button className={css.primary} disabled={!!error} onClick={()=>editEvent()}>+ Registrar lo que espero</button>}</div>
    {tab==="projects"?<>{data.projects.filter(p=>p.open&&(individual||!projectFront||p.front===projectFront)&&matches(p.name)).sort((a,b)=>individual?a.name.localeCompare(b.name,"es"):a.front.localeCompare(b.front)||a.rank-b.rank).map(p=>{const summary=projectActionSummary(p.id,data.tasks);return <article className={css.projectRow} key={p.id}><div><span className={css.muted}>{!individual&&`${frontPosition(p.front,p.rank)} · ${p.front} · `}{data.fronts.some(f=>f.tasks.some(id=>data.tasks.find(t=>t.id===id)?.projectIds.includes(p.id)))?"Con acción visible":"En la cola"}</span><h3>{p.name}</h3><p className={css.help}>{data.tasks.filter(t=>t.projectIds.includes(p.id)&&!["done","cancelled"].includes(t.stage)).length} acciones abiertas · {p.status}</p><p className={summary.ready?css.help:css.issueText}>{summary.text}</p></div><div className={css.actions}><button className={css.button} onClick={()=>openProjectTasks(p.id)}>Ver acciones</button>{!individual&&<button className={css.button} disabled={!!error||refreshing} onClick={()=>editProject(p.id,true)}>Frente y posición</button>}<button className={css.button} disabled={!!error} onClick={()=>editProject(p.id)}>Editar proyecto</button><button className={css.button} disabled={!!error} onClick={()=>newTask(p.id)}>+ Próximo paso</button>{safeDoc(p.doc)&&<a href={safeDoc(p.doc)} target="_blank" rel="noreferrer">Documento ↗</a>}</div></article>;})}</>:tab==="events"?<div className={css.list}>{data.events.filter(e=>matches(e.name)).map(e=><article className={css.card} key={e.id}><span className={css.badge}>{e.status} · {e.type}</span><h3>{e.name}</h3><p className={css.help}>{data.tasks.filter(t=>t.eventIds.includes(e.id)&&!["done","cancelled"].includes(t.stage)).length} acciones vinculadas</p>{e.evidence&&<p>{e.evidence}</p>}<button className={css.button} disabled={!!error} onClick={()=>editEvent(e.id)}>Abrir / confirmar hecho</button></article>)}{!data.events.length&&<div className={css.empty}>Todavía no hay hechos registrados.</div>}</div>:<>
    <div className={css.list}>{filtered.slice(0,limit).map(t=>taskCard(t))}</div>{!filtered.length&&<div className={css.empty}>No hay acciones que coincidan con esta vista y búsqueda.</div>}{filtered.length>limit&&<div className={css.pagination}><button className={css.button} onClick={()=>setLimit(n=>n+36)}>Mostrar más ({filtered.length-limit} restantes)</button></div>}</>}</>}
    </div><Deadlines data={data.deadlines} error={error?"No se pudo actualizar el panel. Las fechas requieren una nueva lectura.":data.deadlinesError} refreshing={refreshing} onRefresh={()=>void refresh(true).catch(()=>{})} onOpenTask={item=>{
      if(item.taskId){const task=data.tasks.find(t=>t.id===item.taskId);if(task)editTask(task,undefined,"deadline");else setError("Actualizá el panel para abrir la acción.");}
      else if(item.source==="project"){editProject(item.sourceId);}
      else if(data.deadlines){setAgendaEditor({item,revision:data.deadlines.revision,status:item.status,error:""});}
    }}/></div></>:!error&&<div className={css.empty}>Leyendo los frentes y sus acciones…</div>}
    {agendaEditor&&<Modal busy={busy} onClose={()=>setAgendaEditor(undefined)} compact>
      <h2 id="editor-heading">{agendaEditor.item.title}</h2>
      <label>Estado de la fecha en agenda<select value={agendaEditor.status} disabled={busy} onChange={e=>setAgendaEditor({...agendaEditor,status:e.target.value})}>
        {!agendaStatuses.some(status=>status===agendaEditor.item.status)&&<option disabled>{agendaEditor.item.status}</option>}
        {agendaStatuses.map(status=><option key={status}>{status}</option>)}</select></label>
      {agendaEditor.error&&<p role="alert">{agendaEditor.error}</p>}
      <div className={css.actions}><button className={css.button} disabled={busy} onClick={()=>setAgendaEditor(undefined)}>Cancelar</button>
      <button className={css.primary} disabled={busy||data?.readOnly||agendaEditor.status===agendaEditor.item.status} onClick={async()=>{
        setBusy(true);
        try{await api("",identified({kind:"deadline",id:agendaEditor.item.id,snapshotRevision:agendaEditor.revision,changes:{status:agendaEditor.status}}));
          setAgendaEditor(undefined);setNotice("Estado de la fecha guardado.");await refresh(true);
        }catch(e){setAgendaEditor(current=>current&&({...current,error:e instanceof Error?e.message:"No se pudo guardar."}));}
        finally{setBusy(false);}
      }}>Guardar estado</button></div>
    </Modal>}
    {editor&&data&&!(editor.kind==="task"&&editor.id&&editor.mode!=="position"&&editor.mode!=="deadline")&&(editor.kind==="group"?<GroupForm key={editor.id||editor.initial.sourceTaskId||"new"} data={data} id={editor.id} sourceTaskId={editor.initial.sourceTaskId} onCreateTask={createDependencyTask} busy={busy} onClose={()=>setEditor(undefined)} onSave={save}/>:editor.mode?<QuickForm onToday={editor.mode==="deadline"&&!refreshing&&!error?finishTask:undefined} key={`${editor.mode}-${editor.id}`} editor={editor} data={data} busy={busy} onClose={()=>setEditor(undefined)} onSave={save} onCreateEvent={createWaitEvent} onCreateProject={createProjectForTask} onCreateTask={createDependencyTask}/>:<EditForm key={`${editor.kind}-${editor.id||"new"}`} editor={editor} data={data} busy={busy} onClose={()=>setEditor(undefined)} onSave={save} onCreateProject={createProjectForTask} onCreateTask={createDependencyTask} onCreateEvent={createWaitEvent}/>)}
  </main>;
}
function QuickForm({embedded=false,onToday,editor,data,busy,onClose,onSave,onCreateEvent,onCreateProject,onCreateTask}:{onToday?:(task:Task)=>Promise<void>;embedded?:boolean;editor:Editor;data:Data;busy:boolean;onClose:()=>void;onSave:(changes:Record<string,any>)=>Promise<void>;onCreateEvent:(name:string)=>Promise<string>;onCreateProject:(name:string)=>Promise<string>;onCreateTask:CreateDependency}){
  const stageRef=useRef<HTMLSelectElement>(null);
  useEffect(()=>{if(embedded)stageRef.current?.focus();},[embedded]);
  const position=editor.mode==="position",task=data.tasks.find(t=>t.id===editor.id),project=data.projects.find(p=>p.id===editor.id);
  const [front,setFront]=useState(editor.initial.front||FRONTS[0]),[rank,setRank]=useState<number|string>(editor.initial.rank||1);
  const [stage,setStage]=useState<EditableStage>(editor.initial.stage||"ready"),[reason,setReason]=useState(editor.initial.reason||""),[evidence,setEvidence]=useState("");
  const [dependencies,setDependencies]=useState<string[]>(editor.initial.dependencies||[]),[events,setEvents]=useState<string[]>(editor.initial.events||[]);
  const [creating,setCreating]=useState(false),[error,setError]=useState("");
  const [availability,setAvailability]=useState("now");
  const futureActivation=!!task?.activateAt&&Date.parse(task.activateAt)>Date.now();
  const canActivate=!position&&futureActivation&&["ready","recurring","doing"].includes(stage);
  const activateNow=canActivate&&availability==="now";
  const actionSummary=project?projectActionSummary(project.id,data.tasks):undefined;
  const ranked=editor.kind==="task"?task:project;
  const maxRank=editor.kind==="task"?data.tasks.filter(t=>!["done","cancelled"].includes(t.stage)&&!t.groupId&&t.id!==task?.id&&t.front===front).length+1:data.projects.filter(p=>p.open&&p.id!==project?.id&&p.front===front).length+1;
  const peers=position&&task?ranking(data.tasks,front).filter(row=>row.id!==task.id):[];
  const availableCount=peers.filter(eligible).length;
  const minPosition=position&&task&&!eligible(task)?availableCount+1:1;
  const maxPosition=position&&task&&eligible(task)?availableCount+1:maxRank;
  const rankValid=Number.isInteger(Number(rank))&&Number(rank)>=minPosition&&Number(rank)<=maxPosition;
  const linked=dependencies.length+events.length>0;
  const pending=dependencies.some(id=>{const t=data.tasks.find(t=>t.id===id);return t&&!["done","cancelled"].includes(t.stage);})||events.some(id=>{const event=data.events.find(e=>e.id===id);return event&&event.status!=="Descartado"&&(event.status!=="Ocurrido"||!event.occurred||!event.evidence.trim());});
  const needsEvidence=stage==="cancelled";
  const openGroupSteps=!!task?.isGroup&&task.memberIds.some(id=>{const member=data.tasks.find(t=>t.id===id);return member&&!['done','cancelled'].includes(member.stage);});
  const groupCloseBlocked=!position&&openGroupSteps&&stage==="cancelled";
  const unchanged=position?front===ranked?.front&&Number(rank)===editor.initial.rank:!activateNow&&stage===task?.baseStage&&reason===editor.initial.reason&&JSON.stringify(dependencies)===JSON.stringify(editor.initial.dependencies)&&JSON.stringify(events)===JSON.stringify(editor.initial.events)&&!evidence;
  const blocked=busy||creating||!!data.readOnly||unchanged||groupCloseBlocked||(position?!rankValid:stage==="waiting"?(!linked||!pending):needsEvidence?!evidence.trim():false);
  const saveHint=busy?"":creating?"Terminá de guardar la condición antes de continuar.":data.readOnly?"El panel está en modo de sólo lectura.":groupCloseBlocked?"Primero finalizá, descartá o retirá los pasos abiertos del grupo.":!position&&needsEvidence&&!evidence.trim()?"Escribí el motivo para habilitar Guardar estado.":!position&&stage==="waiting"&&(!linked||!pending)?"Seleccioná al menos una condición pendiente para guardar la espera.":position&&!rankValid?"Elegí una posición válida.":unchanged?"No hay cambios para guardar.":"";
  const destination:Record<EditableStage,string>={recurring:"Permanece abierta. «Por hoy ya estamos» registra el avance y la deja para el próximo día habilitado desde mañana, conservando su posición.",ready:"Se mostrará si está entre las primeras tres acciones disponibles del frente, según el ranking y su fecha de activación.",doing:"Saldrá de Frentes y quedará en En curso.",waiting:"Saldrá de Frentes cuando guardes una dependencia válida. Volverá a estar disponible cuando se confirme que todo lo vinculado se resolvió y haya llegado su fecha de activación.",done:task?.isGroup?"El grupo y todos sus pasos quedarán finalizados, incluso los descartados, y pasarán al Historial.":"Saldrá de Frentes y quedará en Historial.",cancelled:"Saldrá de Frentes y quedará en Historial con el motivo del descarte."};
  async function submit(event:FormEvent){
    event.preventDefault();if(blocked)return;setError("");
    let savedRank=Number(rank);
    if(position&&task){
      const ordered=peers.slice().sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id));
      const same=peers.filter(row=>eligible(row)===eligible(task));
      const index=Number(rank)-minPosition;
      const anchor=same[index]||same[index-1];
      savedRank=anchor?ordered.indexOf(anchor)+(same[index]?1:2):ordered.length+1;
    }
    const changes:Record<string,any>=position?{front,rank:savedRank}:{stage};
    if(!position){
      if(activateNow)changes.activateAt="";
      if(stage==="waiting")changes.reason=reason.trim();
      changes.dependencies=dependencies;changes.events=events;
      if(needsEvidence||evidence.trim())changes.evidence=evidence.trim();
    }
    try{await onSave(changes);}catch(error){setError(error instanceof Error?error.message:"No se pudo guardar. La acción conserva su estado anterior.");}
  }
  return <Modal embedded={embedded} onClose={onClose} busy={busy||creating} compact>{onToday&&task&&data.source==="supabase"&&["ready","recurring","doing"].includes(task.stage)&&<button className={css.button} disabled={busy||creating||data.readOnly||!!task.issues.length} onClick={()=>void onToday(task)}>Por hoy ya estamos</button>}<div className={css.quickHeader}><span className={css.brand}>{position&&editor.kind==="project"?"Proyecto":task?.isGroup?"Grupo de acciones":"Acción"}</span><button className={css.linkButton} disabled={busy||creating} onClick={onClose}>Cerrar</button></div>
    <h2 id="editor-heading">{position?"Frente y posición":"Cambiar estado"}</h2><p className={css.quickName}>{position?ranked?.name:task?.name}</p>
    <form onSubmit={submit}>
      {position?<><div className={css.positionPreview}>{rankValid?frontPosition(front,Number(rank)):"Elegí una posición"}</div><div className={css.two}><div><label htmlFor="quick-front">Frente de la acción</label><select id="quick-front" value={front} disabled={busy} onChange={event=>{setFront(event.target.value);setRank(task&&!eligible(task)?ranking(data.tasks,event.target.value).filter(eligible).length+1:1);setError("");}}>{FRONTS.map((name,i)=><option key={name} value={name}>{i+1} · {name}</option>)}</select></div><div><label htmlFor="quick-rank">Posición</label><input id="quick-rank" type="number" min={minPosition} max={maxPosition} step={1} required value={rank} disabled={busy} onChange={event=>{setRank(event.target.value);setError("");}}/></div></div><p className={css.help}>Elegí del {minPosition} al {maxPosition}. Esta es la posición general del frente y las demás conservarán su orden relativo, aunque compartan proyecto.</p>{actionSummary&&!actionSummary.ready&&<div className={css.rankWarning} role="status"><strong>Mover el proyecto no habilita sus acciones.</strong><p>{actionSummary.text}</p>{actionSummary.issues.map(issue=><p key={issue}>{issue}</p>)}<p>Después de guardar, abrí Ver acciones y revisá su estado.</p></div>}</>:<>
        <label htmlFor="quick-stage">{task?.isGroup?"Estado del grupo":"Estado de la acción"}</label><select ref={stageRef} id="quick-stage" value={stage} disabled={busy||creating} onChange={event=>{setStage(event.target.value as EditableStage);setError("");}}>{editableLabels.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><p className={css.help}>{destination[stage]}</p>
        {task&&(task.weekdays!==ALL_DAYS||task.parentWeekdays!==ALL_DAYS)&&<p className={css.help}>Días de la acción: {weekdayLabel(task.weekdays)}.{task.parentWeekdays!==ALL_DAYS?` Grupo: ${weekdayLabel(task.parentWeekdays)}.`:""} Podés modificarlos en Editar acción; cambiar el estado conserva estos días.</p>}{futureActivation&&<div className={css.rankWarning}><p>La acción tiene una activación programada para el {activationLabel(task!.activateAt)}. Su estado guardado es {labels[task!.baseStage].toLocaleLowerCase()}.</p>{canActivate?<><label htmlFor="quick-availability">Disponibilidad</label><select id="quick-availability" value={availability} disabled={busy||creating||!!data.readOnly} onChange={event=>setAvailability(event.target.value)}><option value="now">Habilitar ahora</option><option value="scheduled">Mantener la fecha programada</option></select><p>{activateNow?"Al guardar se quitará la fecha de activación. Podrás trabajar en esta acción hoy y usar «Por hoy ya estamos», conservando su posición.":"Se guardará el estado elegido y seguirá apareciendo como programada hasta esa fecha."}</p></>:<p>La fecha de activación se conserva. Podés modificarla desde Editar acción.</p>}</div>}
        {!["done","cancelled"].includes(stage)&&(stage==="waiting"||linked)&&<Dependencies data={data} taskId={task?.id} dependencies={dependencies} events={events} disabled={busy||creating||!!data.readOnly} onBusy={setCreating} onChange={(tasks,facts)=>{setDependencies(tasks);setEvents(facts);setError("");if(tasks.length||facts.length){if(!["done","cancelled"].includes(stage))setStage("waiting");}else if(stage==="waiting")setStage("ready");}} onCreateProject={onCreateProject} onCreateTask={onCreateTask} onCreateEvent={onCreateEvent}/>}
        {stage==="waiting"&&<><label htmlFor="quick-reason">Contexto de la espera (opcional)</label><textarea id="quick-reason" maxLength={1000} value={reason} disabled={busy||creating} onChange={event=>setReason(event.target.value)}/></>}
        {(stage==="done"||needsEvidence)&&<details open={needsEvidence}><summary>{needsEvidence?"Motivo del descarte":"Agregar resultado (opcional)"}</summary><label htmlFor="quick-evidence">{stage==="done"?"Resultado que confirma el cierre":"Motivo del descarte"}</label><textarea id="quick-evidence" maxLength={1500} required={needsEvidence} value={evidence} disabled={busy} onChange={event=>setEvidence(event.target.value)}/></details>}
      </>}
      {error&&<p className={css.error} role="alert">{error}</p>}<footer className={css.quickFooter}>{saveHint&&<p id="quick-save-hint" className={css.help} role="status">{saveHint}</p>}<button type="button" className={css.button} disabled={busy||creating} onClick={onClose}>Cancelar</button><button className={css.primary} disabled={blocked} aria-busy={busy} aria-describedby={saveHint?"quick-save-hint":undefined}>{busy?"Guardando y verificando…":position?"Guardar posición":"Guardar estado"}</button></footer>
    </form>
  </Modal>;
}
function EditForm({embedded=false,editor,data,busy:parentBusy,onClose,onSave,onCreateProject,onCreateTask,onCreateEvent}:{embedded?:boolean;editor:Editor;data:Data;busy:boolean;onClose:()=>void;onSave:(changes:Record<string,any>)=>Promise<void>;onCreateProject:(name:string)=>Promise<string>;onCreateTask:CreateDependency;onCreateEvent:(name:string)=>Promise<string>}){
  const editingTask=editor.kind==="task"&&!!editor.id;
  const [newProjectName,setNewProjectName]=useState(""),[creatingProject,setCreatingProject]=useState(false),[createdProjects,setCreatedProjects]=useState<{id:string;name:string}[]>([]);
  const [creatingDependency,setCreatingDependency]=useState(false);
  const busy=parentBusy||creatingProject||creatingDependency||!!data.readOnly;
  async function createLinkedProject(){if(busy||!newProjectName.trim())return;setCreatingProject(true);setError("");try{const name=newProjectName.trim(),id=await onCreateProject(name);setCreatedProjects(previous=>[...previous.filter(p=>p.id!==id),{id,name}]);setValue(previous=>({...previous,projects:[...new Set([...(previous.projects||[]),id])]}));setNewProjectName("");}catch(e){setError(e instanceof Error?e.message:"No se pudo crear el proyecto.");}finally{setCreatingProject(false);}}
  const [value,setValue]=useState(editor.initial),[error,setError]=useState("");const set=(key:string,v:any)=>setValue(old=>({...old,[key]:v}));
  async function submit(e:FormEvent){e.preventDefault();if(busy)return;setError("");const change=Object.fromEntries(Object.entries(value).filter(([k,v])=>!k.startsWith("_")&&(!editor.id||JSON.stringify(v)!==JSON.stringify(editor.initial[k]))));if(editor.initial._previousStage)change.stage=value.stage;
    if(editor.kind==="task"){
      if(change.activateAt!==undefined)change.activateAt=activationIso(String(change.activateAt));
      if(data.source!=="supabase")delete change.weekdays;
      if(data.rankingMode!=="action"){delete change.front;delete change.rank;}
      else if(value.front){
        if(change.front!==undefined||change.rank!==undefined){change.front=value.front;change.rank=Number(value.rank)>0?Number(value.rank):data.tasks.filter(t=>t.id!==editor.id&&!["done","cancelled"].includes(t.stage)&&t.front===value.front).length+1;}
      }else{delete change.front;delete change.rank;}
    }
    try{await onSave(change);}catch(e){setError(e instanceof Error?e.message:"No se pudo guardar.");}}
  const task=editor.kind==="task"?data.tasks.find(t=>t.id===editor.id):undefined;
  const linkedProjectIds=[...new Set<string>([...(value.projects||[]),...data.cases.filter(c=>(value.cases||[]).includes(c.id)).flatMap(c=>c.projectIds||[])])];
  const projectOptions=[...data.projects,...createdProjects.filter(p=>!data.projects.some(existing=>existing.id===p.id))];
  const input=(key:string,label:string,type="text",max=250)=><div><label htmlFor={`edit-${key}`}>{label}</label><input id={`edit-${key}`} type={type} maxLength={max} value={value[key]??""} onChange={e=>set(key,type==="number"?Number(e.target.value):e.target.value)}/></div>;
  const select=(key:string,label:string,options:string[])=><div><label htmlFor={`edit-${key}`}>{label}</label><select id={`edit-${key}`} value={value[key]} onChange={e=>set(key,e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select></div>;
  const area=(key:string,label:string,required=false)=><div><label htmlFor={`edit-${key}`}>{label}</label><textarea id={`edit-${key}`} required={required} maxLength={key==="reason"?1000:1500} value={value[key]||""} onChange={e=>set(key,e.target.value)}/></div>;
  return <Modal embedded={embedded} onClose={onClose} busy={busy}>{!editingTask&&<div className={css.actions}><span className={css.brand}>{editor.kind==="task"?"Acción":editor.kind==="project"?"Proyecto":"Hecho esperado"}</span><button className={css.linkButton} disabled={busy} onClick={onClose}>Cerrar</button></div>}{(!editingTask||!embedded)&&<h2 id="editor-heading">{editingTask?"Editar acción":editor.id?editor.kind==="project"?data.projects.find(p=>p.id===editor.id)?.name:value.name:editor.kind==="task"?"Agregar acción":editor.kind==="project"?"Crear proyecto":"Registrar lo que espero"}</h2>}{editor.kind==="task"&&!editingTask&&<div className={css.projectContext} aria-label="Proyecto de esta acción"><span>Proyecto de esta acción</span>{linkedProjectIds.length?linkedProjectIds.map(id=><strong key={id}>{projectOptions.find(p=>p.id===id)?.name||"Proyecto vinculado no disponible"}</strong>):<strong>Sin proyecto vinculado</strong>}<small>El proyecto da contexto. El frente y la posición ordenan esta acción.</small></div>}<form onSubmit={submit}><fieldset disabled={busy} style={{border:0,padding:0,margin:0,minWidth:0}}>
    {editor.kind!=="project"&&input("name",editor.kind==="task"?"Acción concreta":"Hecho que debe ocurrir")}
    {editor.kind==="task"&&<>
    {data.source==="supabase"&&<WeekdayPicker value={value.weekdays??ALL_DAYS} onChange={v=>set("weekdays",v)} disabled={busy} department={editor.id ? data.departmentsByTask?.[editor.id] : undefined}/>}{task?.groupId&&task.parentWeekdays!==ALL_DAYS&&<p className={css.help}>El grupo aparece: {weekdayLabel(task.parentWeekdays)}. Este paso debe coincidir con alguno de esos días.</p>}
    <label htmlFor="edit-stage">{editingTask?"Tipo o estado de la acción":"Tipo de acción"}</label><select id="edit-stage" value={value.stage} onChange={e=>set("stage",e.target.value)}>{(editor.id?editableLabels:editableLabels.filter(([s])=>s==="ready"||s==="recurring")).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>{value.stage==="recurring"&&<p className={css.help}>«Por hoy ya estamos» registra el avance. La acción vuelve el próximo día habilitado.</p>}{editingTask&&<><label htmlFor="edit-description">Contexto del proyecto</label><textarea id="edit-description" rows={6} maxLength={10000} value={value.description??""} onChange={e=>set("description",e.target.value)}/></>}
    <div className={css.two}>{!editingTask&&input("owner","Responsable")}{input("due","Vencimiento","date")}{editingTask&&input("activateAt","Activar en (hora de Córdoba)","datetime-local")}</div>
    <div className={css.two}>{!editingTask&&input("activateAt","Activar en (hora de Córdoba)","datetime-local")}{select("priority","Prioridad",["Alta","Media","Baja"])}</div><p className={css.help}>Activar en indica desde cuándo puede ocupar un cupo ejecutable. Vencimiento sigue indicando cuándo debería estar resuelta.</p>{Number(value.order)>0&&<details><summary>Referencia de orden anterior</summary><p className={css.help}>Número registrado: {value.order}. No indica la posición actual en el frente ni identifica por sí solo un plan. Se conserva sin cambios.</p></details>}
    {!editingTask&&data.rankingMode==="action"&&!task?.groupId&&!["done","cancelled"].includes(value.stage)&&<><div className={css.two}>{select("front","Frente de la acción",["",...FRONTS])}{input("rank","Posición (0: al final)","number")}</div><p className={css.help}>Elegí el frente de esta acción. Su posición es independiente de los proyectos vinculados.</p></>}
    {!editingTask&&<><label htmlFor="edit-comment">Agregar comentario</label><textarea id="edit-comment" rows={5} maxLength={10000} value={value.comment||""} placeholder="Anotá contexto, ideas o algo para recordar al retomar esta acción…" onChange={e=>set("comment",e.target.value)}/><p className={css.help}>Se muestra en Comentario, junto con los textos que hayas agregado antes. Hasta 10.000 caracteres; no hay límite de 500 palabras. Comentar no cambia el estado de la acción.</p></>}
    {task?.comment&&<details><summary>Comentario</summary><p className={css.help} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{task.comment}</p></details>}
    {value.stage==="waiting"&&area("reason","Contexto de la espera")}{["done","cancelled"].includes(value.stage)&&area("evidence",value.stage==="done"?"Resultado (opcional)":"Motivo del descarte",value.stage==="cancelled")}
    {!editingTask&&<><Choices label="Proyectos vinculados" options={[...data.projects.map(p=>({id:p.id,name:p.name+(p.open?"":" · cerrado")})),...createdProjects.filter(p=>!data.projects.some(existing=>existing.id===p.id))]} value={value.projects} onChange={v=>set("projects",v)}/>
    {data.source==="supabase"&&<details><summary>¿Falta el proyecto? Crear uno nuevo</summary><p className={css.help}>Buscá primero entre los proyectos vinculables. Crear guarda el proyecto ahora; la acción se guarda por separado y tu borrador se conserva.</p><label htmlFor="new-project-name">Nombre del nuevo proyecto</label><input id="new-project-name" maxLength={250} value={newProjectName} onChange={e=>setNewProjectName(e.target.value)}/><button type="button" className={css.button} disabled={busy||!newProjectName.trim()} onClick={createLinkedProject}>{creatingProject?"Creando…":"Crear proyecto y seleccionarlo"}</button></details>}
    <Dependencies data={data} taskId={editor.id} dependencies={value.dependencies||[]} events={value.events||[]} disabled={busy} onBusy={setCreatingDependency} onChange={(tasks,facts)=>setValue(old=>({...old,dependencies:tasks,events:facts,stage:tasks.length||facts.length?["done","cancelled"].includes(old.stage)?old.stage:"waiting":old.stage==="waiting"?"ready":old.stage}))} onCreateProject={onCreateProject} onCreateTask={onCreateTask} onCreateEvent={onCreateEvent}/>
    <details><summary>Caso relacionado</summary><Choices label="Casos vinculados" options={data.cases} value={value.cases} onChange={v=>set("cases",v)}/></details></>}</>}
    {editor.kind==="project"&&<>{!editor.id&&<>{input("name","Nombre del proyecto")}{area("purpose","Propósito / resultado esperado")}<p className={css.help}>El proyecto no ocupa cupos. Después de crearlo podés agregar su primera acción con frente y posición propios.</p></>}<p className={css.help}>La acción actual se obtiene de Seguimientos. Para cerrar el proyecto, resolvé o reasigná sus acciones abiertas.</p>{editor.id&&data.rankingMode!=="action"&&<div className={css.two}>{select("front","Frente",["Primario","Secundario","Terciario"])}{input("rank","Posición en el frente","number")}</div>}{select("status","Estado del proyecto",editor.id?["Activo","En espera","Completado","Descartado"]:["Activo"])}</>}
    {editor.kind==="event"&&<>{select("type","Tipo de hecho",["Material","Respuesta","Pago","Fecha","Aprobación","Entrega","Disponibilidad","Otro"])}{select("status","Estado del hecho",["Esperando","Ocurrido","Descartado"])}{area("evidence","Evidencia / contexto",value.status==="Ocurrido")}<p className={css.help}>Marcar Ocurrido habilita las acciones vinculadas sin otras dependencias. Una fecha de revisión no demuestra que llegó una respuesta o un pago.</p></>}
    {editor.kind!=="event"&&input("doc","Documento de apoyo en Drive / Docs","url",1000)}
    {editingTask&&input("owner","Responsable")}
    {editor.id&&<p>{data.source==="supabase"?<a href="https://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/editor" target="_blank" rel="noreferrer">Abrir tablas operativas en Supabase ↗</a>:<a href={`https://airtable.com/${BASE}/${TABLES[editor.kind==="task"?"tasks":editor.kind==="project"?"projects":"events"]}/${editor.id}`} target="_blank" rel="noreferrer">Abrir registro completo en Airtable ↗</a>}</p>}{error&&<p className={css.error} role="alert">{error}</p>}<footer>{editingTask&&<button type="button" className={css.linkButton} disabled={busy} onClick={onClose}>Cerrar</button>}<button type="button" className={css.button} disabled={busy} onClick={onClose}>Cancelar</button><button className={css.primary} disabled={busy}>{busy?"Guardando y verificando…":`Guardar en ${data.source==="supabase"?"Supabase":"Airtable"}`}</button></footer></fieldset></form></Modal>;
}
