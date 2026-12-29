"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {amountInput,decimalCents,isObject} from "../../src/lib/finance-model";
import {formatFinanceAmount} from "../../src/lib/finance-workflow";
import css from "./reserve.module.css";

type Gate={projectId:string;name:string;projectState:string;threshold:string;state:"sin_registro"|"reconfirmar"|"bloqueado"|"desbloqueado";remaining:string|null};
type ReserveData={contract:1;currency:"ARS";watermark:string;snapshot:{id:string;amount:string;recordedAt:string;current:boolean}|null;gates:Gate[];eligibleProjects:{id:string;name:string}[]};
type Intent={action:"record";id:string;amount:string;watermark:string;previous:string|null;confirmed:true}|{action:"gate";projectId:string;threshold:string;previous:string|null;confirmed:true};
const validAmount=(v:unknown)=>typeof v==="string"&&/^\d+(\.\d{1,2})?$/.test(v);
function parse(v:unknown):ReserveData{
  if(!isObject(v)||v.contract!==1||v.currency!=="ARS"||typeof v.watermark!=="string"||!/^\d+$/.test(v.watermark)||!Array.isArray(v.gates)||!Array.isArray(v.eligibleProjects))throw new Error("Lectura incompleta.");
  if(v.snapshot!==null&&(!isObject(v.snapshot)||typeof v.snapshot.id!=="string"||!validAmount(v.snapshot.amount)||typeof v.snapshot.recordedAt!=="string"||!Number.isFinite(Date.parse(v.snapshot.recordedAt))||typeof v.snapshot.current!=="boolean"))throw new Error("Registro de remanente inválido.");
  if(v.gates.some(g=>!isObject(g)||typeof g.projectId!=="string"||typeof g.name!=="string"||typeof g.projectState!=="string"||!validAmount(g.threshold)||decimalCents(String(g.threshold))<=BigInt(0)||!["sin_registro","reconfirmar","bloqueado","desbloqueado"].includes(String(g.state))||(g.remaining!==null&&!validAmount(g.remaining))))throw new Error("Umbrales incompletos.");
  if(v.eligibleProjects.some(p=>!isObject(p)||typeof p.id!=="string"||typeof p.name!=="string"))throw new Error("Proyectos incompletos.");
  return v as unknown as ReserveData;
}
async function api(intent?:Intent){
  const r=await fetch("/api/panel/remanente",{method:intent?"POST":"GET",credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(25000),...(intent?{headers:{"Content-Type":"application/json"},body:JSON.stringify(intent)}:{})});
  const value:unknown=await r.json();
  if(!r.ok)throw new Error(isObject(value)&&typeof value.error==="string"?value.error:"No se pudo confirmar la operación.");
  return value;
}
const money=(amount:string)=>formatFinanceAmount(amount,"ARS");
const labels:Record<Gate["state"],string>={sin_registro:"Bloqueado: falta confirmar remanente",reconfirmar:"Bloqueado: actualizar remanente",bloqueado:"Bloqueado",desbloqueado:"Desbloqueado para decidir"};
function readableDate(v:string){return new Date(v).toLocaleString("es-AR",{timeZone:"America/Argentina/Cordoba",dateStyle:"short",timeStyle:"short"});}
function percent(amount:string,threshold:string){const n=decimalCents(amount),d=decimalCents(threshold);return Number(n>=d?BigInt(1000):n*BigInt(1000)/d)/10;}
export default function ReserveCard({compact=false,refreshKey}:{compact?:boolean;refreshKey?:string}){
  const [data,setData]=useState<ReserveData>();const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [amount,setAmount]=useState(""),[projectId,setProjectId]=useState(""),[threshold,setThreshold]=useState(""),[intent,setIntent]=useState<Intent>();
  const readLock=useRef(false),writeLock=useRef(false);
  const refresh=useCallback(async()=>{if(readLock.current)return;readLock.current=true;setLoading(true);
    try{const value=parse(await api());setData(value);setError("");return value;}catch(e){setData(undefined);setError(e instanceof Error?e.message:"No se pudo leer el remanente.");}
    finally{readLock.current=false;setLoading(false);}
  },[]);
  useEffect(()=>{void refresh();},[refresh,refreshKey]);
  function prepareRecord(e:FormEvent){e.preventDefault();if(!data||loading||busy)return;
    try{const value=amountInput(amount);if(value===null)throw new Error("Ingresá un importe confirmado.");setIntent({action:"record",id:crypto.randomUUID(),amount:value,watermark:data.watermark,previous:data.snapshot?.id||null,confirmed:true});setNotice("");setError("");}
    catch(e){setError(e instanceof Error?e.message:"Importe inválido.");}
  }
  function prepareGate(e:FormEvent){e.preventDefault();if(!data||loading||busy)return;
    try{const value=amountInput(threshold);if(!projectId||value===null||decimalCents(value)<=BigInt(0))throw new Error("Elegí un proyecto en espera y un umbral mayor a cero.");setIntent({action:"gate",projectId,threshold:value,previous:data.gates.find(g=>g.projectId===projectId)?.threshold||null,confirmed:true});setNotice("");setError("");}
    catch(e){setError(e instanceof Error?e.message:"Umbral inválido.");}
  }
  async function save(){
    if(!intent||writeLock.current)return;writeLock.current=true;setBusy(true);setError("");
    try{
      const receipt=await api(intent);
      if(!isObject(receipt)||receipt.ok!==true||(intent.action==="record"?receipt.id!==intent.id:receipt.projectId!==intent.projectId))throw new Error("No se pudo verificar el comprobante.");
      setIntent(undefined);setAmount("");setThreshold("");setProjectId("");setNotice("Guardado confirmado. Actualizando el termómetro.");const value=await refresh();if(value)setNotice("Guardado y leído en Supabase.");
    }catch(e){setError(e instanceof Error?e.message:"No se pudo confirmar. Actualizá antes de reintentar; conservamos este intento.");}
    finally{writeLock.current=false;setBusy(false);}
  }
  const snapshot=data?.snapshot, current=!!snapshot?.current;
  const visibleGates=data?.gates.filter(g=>!["Completado","Descartado"].includes(g.projectState))||[];
  const projectName=(id:string)=>data?.eligibleProjects.find(p=>p.id===id)?.name||"Proyecto";
  return <section id={compact?undefined:"remanente"} className={css.card} aria-labelledby={compact?"reserve-summary-title":"reserve-detail-title"}>
    <header className={css.head}><div><p className={css.eyebrow}>Ø · Caja y planificación</p><h2 id={compact?"reserve-summary-title":"reserve-detail-title"}>Termómetro de remanente</h2></div>{compact?<a className={css.link} href="/panel-de-control/finanzas#remanente">Registrar / configurar</a>:<button type="button" onClick={()=>{setIntent(undefined);void refresh();}} disabled={busy||loading}>Actualizar</button>}</header>
    {loading?<p role="status">Consultando remanente confirmado…</p>:null}
    {snapshot?<><p className={css.amount}>{money(snapshot.amount)}</p><p className={css.dim}>Última confirmación: {readableDate(snapshot.recordedAt)}{current?"":" · hubo cambios en Finanzas; volver a confirmar"}</p></>:data?<p className={css.amount}>Sin registro confirmado</p>:null}
    {data?<p className={css.dim}>Es dinero libre en pesos argentinos, después de reservas y compromisos; no es la diferencia entre ingresos y egresos ni un saldo bancario en tiempo real.</p>:null}
    {visibleGates.map(g=><article className={css.gate} key={g.projectId}><div className={css.gateTop}><strong>{g.name}</strong><b className={g.state==="desbloqueado"?css.unlocked:css.locked}>{labels[g.state]}</b></div>
      <p>Umbral: {money(g.threshold)}{current&&g.remaining!==null?` · Falta ${money(g.remaining)}`:""}</p>
      {snapshot&&current?<><progress className={css.progress} value={percent(snapshot.amount,g.threshold)} max={100} aria-label={`Avance del umbral de ${g.name}`}/><small>{percent(snapshot.amount,g.threshold).toLocaleString("es-AR")}%</small></>:<p className={css.dim}>Sin porcentaje hasta contar con remanente actualizado.</p>}
    </article>)}
    {data&&!visibleGates.length?<p className={css.dim}>Todavía no hay proyectos condicionados a un umbral.</p>:null}
    {error?<p role="alert" className={css.error}>{error}</p>:null}
    {!compact&&data?<><p className={css.dim}>Desbloquear habilita evaluar y decidir. No activa compras ni autoriza gastos. Si se modifica un movimiento u obligación, la confirmación se vuelve pendiente; no se usan cobros prometidos ni divisas convertidas.</p>
      {notice?<p role="status" className={css.notice}>{notice}</p>:null}
      {intent?<div className={css.confirm}><h3>Revisá antes de confirmar</h3><p>{intent.action==="record"?`Confirmo que dispongo de ${money(intent.amount)} libres después de obligaciones y reservas.`:`Fijar el umbral de ${projectName(intent.projectId)} en ${money(intent.threshold)}.`}</p><p>El registro no mueve dinero.</p><div className={css.actions}><button type="button" disabled={busy} onClick={()=>setIntent(undefined)}>Corregir</button><button type="button" className={css.primary} disabled={busy} onClick={()=>void save()}>{busy?"Guardando…":"Confirmar y guardar"}</button></div></div>:<>
      <form onSubmit={prepareRecord} className={css.form}><h3>Confirmar remanente actual</h3><label>Importe libre ARS<input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Ej.: 1000000,00" disabled={busy||loading}/></label><button type="submit" disabled={busy||loading}>Revisar importe</button></form>
      {data.eligibleProjects.length?<form onSubmit={prepareGate} className={css.form}><h3>Configurar otro umbral</h3><label>Proyecto en espera<select required value={projectId} onChange={e=>{setProjectId(e.target.value);setThreshold(data.gates.find(g=>g.projectId===e.target.value)?.threshold||"");}} disabled={busy||loading}><option value="">Elegí un proyecto</option>{data.eligibleProjects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Umbral ARS<input required inputMode="decimal" value={threshold} onChange={e=>setThreshold(e.target.value)} placeholder="Ej.: 500000" disabled={busy||loading}/></label><button type="submit" disabled={busy||loading}>Revisar umbral</button></form>:null}
      </>}
    </>:null}
    {!compact&&!data&&!loading?<button type="button" onClick={()=>void refresh()}>Reintentar lectura</button>:null}
  </section>;
}
