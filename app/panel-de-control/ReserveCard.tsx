"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {amountInput,decimalCents,isObject} from "../../src/lib/finance-model";
import {formatFinanceAmount} from "../../src/lib/finance-workflow";
import css from "./reserve.module.css";
import {currencies,currencyNames,parseBreakdown,totalReserve,type Breakdown,type Currency} from "../../src/lib/reserve-currencies";

type Gate={projectId:string;name:string;projectState:string;threshold:string;state:"sin_registro"|"reconfirmar"|"bloqueado"|"desbloqueado";remaining:string|null};
type RateCurrency=Exclude<Currency,"ARS">;
const foreignCurrencies=["BRL","USD","PYG"] as const;
type Rates=Partial<Record<RateCurrency,string>>;
const pendingRateKey=(c:RateCurrency)=>"ut.reserve.pendingRate."+c;
function validRate(value:string):string|null{const v=value.trim().replace(",",".");return /^(0|[1-9]\d{0,14})(\.\d{1,6})?$/.test(v)&&Number(v)>0?v:null;}
function readPendingRate(c:RateCurrency){try{return validRate(localStorage.getItem(pendingRateKey(c))??"");}catch{return null;}}
function writePendingRate(c:RateCurrency,value:string|null){try{if(value===null)localStorage.removeItem(pendingRateKey(c));else localStorage.setItem(pendingRateKey(c),value);}catch{}}
type ReserveData={rates?:Rates;contract:1;currency:"ARS";watermark:string;snapshot:{id:string;amount:string;recordedAt:string;current:boolean;breakdown:Breakdown|null}|null;gates:Gate[];eligibleProjects:{id:string;name:string}[]};
type Intent={action:"record";id:string;amount:string;breakdown:Breakdown;watermark:string;previous:string|null;confirmed:true}|{action:"gate";projectId:string;threshold:string;previous:string|null;confirmed:true};
const validAmount=(v:unknown)=>typeof v==="string"&&/^\d+(\.\d{1,2})?$/.test(v);
function parse(v:unknown):ReserveData{
  if(!isObject(v)||v.contract!==1||v.currency!=="ARS"||typeof v.watermark!=="string"||!/^\d+$/.test(v.watermark)||!Array.isArray(v.gates)||!Array.isArray(v.eligibleProjects))throw new Error("Lectura incompleta.");
  if(v.snapshot!==null&&(!isObject(v.snapshot)||typeof v.snapshot.id!=="string"||!validAmount(v.snapshot.amount)||typeof v.snapshot.recordedAt!=="string"||!Number.isFinite(Date.parse(v.snapshot.recordedAt))||typeof v.snapshot.current!=="boolean"))throw new Error("Registro de remanente inválido.");
  if(isObject(v.snapshot)&&v.snapshot.breakdown!=null){const b=parseBreakdown(v.snapshot.breakdown);if(totalReserve(b)!==v.snapshot.amount)throw new Error("Total de remanente inconsistente.");}
  if(v.gates.some(g=>!isObject(g)||typeof g.projectId!=="string"||typeof g.name!=="string"||typeof g.projectState!=="string"||!validAmount(g.threshold)||decimalCents(String(g.threshold))<=BigInt(0)||!["sin_registro","reconfirmar","bloqueado","desbloqueado"].includes(String(g.state))||(g.remaining!==null&&!validAmount(g.remaining))))throw new Error("Umbrales incompletos.");
  if(v.eligibleProjects.some(p=>!isObject(p)||typeof p.id!=="string"||typeof p.name!=="string"))throw new Error("Proyectos incompletos.");
  return v as unknown as ReserveData;
}
async function api(intent?:Intent|{action:"rate";currency:RateCurrency;rate:string}){
  const r=await fetch("/api/panel/remanente",{method:intent?"POST":"GET",credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(25000),...(intent?{headers:{"Content-Type":"application/json"},body:JSON.stringify(intent)}:{})});
  const value:unknown=await r.json();
  if(!r.ok)throw new Error(isObject(value)&&typeof value.error==="string"?value.error:"No se pudo confirmar la operación.");
  return value;
}
const money=(amount:string,currency:Currency="ARS")=>formatFinanceAmount(amount,currency);
const emptyBreakdown=():Breakdown=>({ARS:{amount:"0",rate:"1"},BRL:{amount:"0",rate:null},USD:{amount:"0",rate:null},PYG:{amount:"0",rate:null}});
const labels:Record<Gate["state"],string>={sin_registro:"Bloqueado: falta confirmar remanente",reconfirmar:"Bloqueado: actualizar remanente",bloqueado:"Bloqueado",desbloqueado:"Desbloqueado para decidir"};
function readableDate(v:string){return new Date(v).toLocaleString("es-AR",{timeZone:"America/Argentina/Cordoba",dateStyle:"short",timeStyle:"short"});}
function percent(amount:string,threshold:string){const n=decimalCents(amount),d=decimalCents(threshold);return Number(n>=d?BigInt(1000):n*BigInt(1000)/d)/10;}
export default function ReserveCard({compact=false,refreshKey}:{compact?:boolean;refreshKey?:string}){
  const [data,setData]=useState<ReserveData>();const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [balances,setBalances]=useState<Breakdown>(emptyBreakdown),[projectId,setProjectId]=useState(""),[threshold,setThreshold]=useState(""),[intent,setIntent]=useState<Intent>();
  const readLock=useRef(false),writeLock=useRef(false);
  const pendingRates=useRef<Rates>({}),inFlightRates=useRef<Partial<Record<RateCurrency,boolean>>>({}),rateTimers=useRef<Partial<Record<RateCurrency,ReturnType<typeof setTimeout>>>>({});
  const [rateError,setRateError]=useState("");
  const syncRate=useCallback(async function send(c:RateCurrency){
    if(inFlightRates.current[c])return;
    const rate=pendingRates.current[c]??readPendingRate(c);if(!rate)return;
    pendingRates.current[c]=rate;inFlightRates.current[c]=true;
    try{
      const receipt=await api({action:"rate",currency:c,rate});
      if(!isObject(receipt)||receipt.ok!==true||receipt.currency!==c||typeof receipt.rate!=="string"||Number(receipt.rate)!==Number(rate))throw new Error("Cotización no verificada.");
      if(pendingRates.current[c]===rate){delete pendingRates.current[c];if(readPendingRate(c)===rate)writePendingRate(c,null);}
      setRateError("");
    }catch{setRateError("Cotización pendiente de sincronizar. Se conserva en este navegador; actualizá para reintentar.");}
    finally{inFlightRates.current[c]=false;if(pendingRates.current[c]&&pendingRates.current[c]!==rate)void send(c);}
  },[]);
  const refresh=useCallback(async()=>{if(readLock.current)return;readLock.current=true;setLoading(true);
    const beforeRead:Rates={};if(!compact)for(const c of foreignCurrencies){const rate=pendingRates.current[c]??readPendingRate(c);if(rate)beforeRead[c]=rate;}
    try{const value=parse(await api());setData(value);const next=value.snapshot?.breakdown?{...value.snapshot.breakdown}:{...emptyBreakdown(),ARS:{amount:value.snapshot?.amount??"0",rate:"1"}};
      for(const c of foreignCurrencies){const pending=compact?null:(pendingRates.current[c]??readPendingRate(c));const stored=value.rates?.[c];next[c]={...next[c],rate:pending??beforeRead[c]??(typeof stored==="string"?stored:next[c].rate)};if(pending){pendingRates.current[c]=pending;void syncRate(c);}}
      setBalances(next);setError("");return value;}catch(e){setData(undefined);setError(e instanceof Error?e.message:"No se pudo leer el remanente.");}
    finally{readLock.current=false;setLoading(false);}
  },[compact,syncRate]);
  useEffect(()=>{void refresh();},[refresh,refreshKey]);
  function prepareRecord(e:FormEvent){e.preventDefault();if(!data||loading||busy)return;
    try{const breakdown=parseBreakdown(balances);const value=totalReserve(breakdown);setIntent({action:"record",id:crypto.randomUUID(),amount:value,breakdown,watermark:data.watermark,previous:data.snapshot?.id||null,confirmed:true});setNotice("");setError("");}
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
      setIntent(undefined);setThreshold("");setProjectId("");setNotice("Guardado confirmado. Actualizando el termómetro.");const value=await refresh();if(value)setNotice("Guardado y leído en Supabase.");
    }catch(e){setError(e instanceof Error?e.message:"No se pudo confirmar. Actualizá antes de reintentar; conservamos este intento.");}
    finally{writeLock.current=false;setBusy(false);}
  }
  const snapshot=data?.snapshot, current=!!snapshot?.current;
  let liveTotal:string|null=null;try{liveTotal=totalReserve(parseBreakdown(balances));}catch{}
  function editBalance(c:Currency,key:"amount"|"rate",value:string){setBalances(b=>({...b,[c]:{...b[c],[key]:value}}));if(key==="rate"&&c!=="ARS"){const rate=validRate(value);if(rate){pendingRates.current[c]=rate;writePendingRate(c,rate);if(rateTimers.current[c])clearTimeout(rateTimers.current[c]);rateTimers.current[c]=setTimeout(()=>void syncRate(c),350);}}}
  function finishRate(c:Currency){if(c!=="ARS"){if(rateTimers.current[c])clearTimeout(rateTimers.current[c]);void syncRate(c);}}
  const visibleGates=data?.gates.filter(g=>!["Completado","Descartado"].includes(g.projectState))||[];
  const projectName=(id:string)=>data?.eligibleProjects.find(p=>p.id===id)?.name||"Proyecto";
  return <section id={compact?undefined:"remanente"} className={css.card} aria-labelledby={compact?"reserve-summary-title":"reserve-detail-title"}>
    <header className={css.head}><div><p className={css.eyebrow}>Ø · Caja y planificación</p><h2 id={compact?"reserve-summary-title":"reserve-detail-title"}>Termómetro de remanente</h2></div>{compact?<a className={css.link} href="/panel-de-control/finanzas#remanente">Registrar / configurar</a>:<button type="button" onClick={()=>{setIntent(undefined);void refresh();}} disabled={busy||loading}>Actualizar</button>}</header>
    {loading?<p role="status">Consultando remanente confirmado…</p>:null}
    {snapshot?<><p className={css.amount}>{money(snapshot.amount)} <small>equivalente confirmado</small></p>{snapshot.breakdown?<div className={css.form}>{currencies.map(c=><p key={c}>{currencyNames[c]}: <b>{money(snapshot.breakdown![c].amount,c)}</b>{c!=="ARS"&&snapshot.breakdown![c].rate?` · 1 ${c} = ${snapshot.breakdown![c].rate} ARS`:""}</p>)}</div>:<p className={css.dim}>Registro anterior, expresado sólo en ARS.</p>}<p className={css.dim}>Última confirmación: {readableDate(snapshot.recordedAt)}{current?"":" · hubo cambios en Finanzas; volver a confirmar"}</p></>:data?<p className={css.amount}>Sin registro confirmado</p>:null}
    {data?<p className={css.dim}>Es dinero libre en las cuatro monedas, después de reservas y compromisos. El total equivalente en ARS usa los cambios confirmados; no es un saldo bancario en tiempo real.</p>:null}
    {visibleGates.map(g=><article className={css.gate} key={g.projectId}><div className={css.gateTop}><strong>{g.name}</strong><b className={g.state==="desbloqueado"?css.unlocked:css.locked}>{labels[g.state]}</b></div>
      <p>Umbral: {money(g.threshold)}{current&&g.remaining!==null?` · Falta ${money(g.remaining)}`:""}</p>
      {snapshot&&current?<><progress className={css.progress} value={percent(snapshot.amount,g.threshold)} max={100} aria-label={`Avance del umbral de ${g.name}`}/><small>{percent(snapshot.amount,g.threshold).toLocaleString("es-AR")}%</small></>:<p className={css.dim}>Sin porcentaje hasta contar con remanente actualizado.</p>}
    </article>)}
    {data&&!visibleGates.length?<p className={css.dim}>Todavía no hay proyectos condicionados a un umbral.</p>:null}
    {error?<p role="alert" className={css.error}>{error}</p>:null}
    {!compact&&data?<><p className={css.dim}>Desbloquear habilita evaluar y decidir. No activa compras ni autoriza gastos. Si se modifica un movimiento u obligación, la confirmación se vuelve pendiente; no se usan cobros prometidos. La equivalencia no implica un cambio de moneda real.</p>
      {notice?<p role="status" className={css.notice}>{notice}</p>:null}
      {intent?<div className={css.confirm}><h3>Revisá antes de confirmar</h3><p>{intent.action==="record"?`Confirmo un remanente equivalente a ${money(intent.amount)}, libre después de obligaciones y reservas.`:`Fijar el umbral de ${projectName(intent.projectId)} en ${money(intent.threshold)}.`}</p>{intent.action==="record"?<ul>{currencies.map(c=><li key={c}>{money(intent.breakdown[c].amount,c)}{c!=="ARS"&&intent.breakdown[c].rate?` · 1 ${c} = ${intent.breakdown[c].rate} ARS`:""}</li>)}</ul>:null}<p>El registro no mueve dinero.</p><div className={css.actions}><button type="button" disabled={busy} onClick={()=>setIntent(undefined)}>Corregir</button><button type="button" className={css.primary} disabled={busy} onClick={()=>void save()}>{busy?"Guardando…":"Confirmar y guardar"}</button></div></div>:<>
      <form onSubmit={prepareRecord} className={css.form}><h3>Confirmar remanente actual</h3>
      <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:"8px 16px",alignItems:"end"}}>
        <strong style={{color:"#254d43",fontSize:14}}>Saldo libre</strong><strong style={{color:"#254d43",fontSize:14}}>Cotización actual (ARS)</strong>
        {currencies.map(c=><div key={c} style={{display:"contents"}}><label>{currencyNames[c]} ({c})<input required inputMode="decimal" value={balances[c].amount} onChange={e=>editBalance(c,"amount",e.target.value)} disabled={busy||loading}/></label>
          <label>ARS por 1 {c}<input inputMode="decimal" value={c==="ARS"?"1":balances[c].rate??""} onChange={e=>editBalance(c,"rate",e.target.value)} onBlur={()=>finishRate(c)} placeholder="ARS por unidad" readOnly={c==="ARS"} disabled={busy||loading}/></label></div>)}
      </div>
      <p className={css.dim}>Las cotizaciones válidas se guardan automáticamente y se reutilizan al actualizar. El remanente se confirma por separado.</p>{rateError?<p role="status" className={css.error}>{rateError}</p>:null}
      <p style={{background:"#fff",border:"1px solid #b8cec0",borderRadius:8,padding:12}}><strong>Total equivalente en ARS</strong><span style={{display:"block",fontSize:"clamp(20px,4vw,30px)",fontWeight:800,color:"#174f41",fontVariantNumeric:"tabular-nums"}}>{liveTotal===null?"Completá los saldos y cotizaciones":money(liveTotal)}</span></p>
      <button type="submit" disabled={busy||loading||liveTotal===null}>Revisar importes</button></form>
      {data.eligibleProjects.length?<form onSubmit={prepareGate} className={css.form}><h3>Configurar otro umbral</h3><label>Proyecto en espera<select required value={projectId} onChange={e=>{setProjectId(e.target.value);setThreshold(data.gates.find(g=>g.projectId===e.target.value)?.threshold||"");}} disabled={busy||loading}><option value="">Elegí un proyecto</option>{data.eligibleProjects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Umbral ARS<input required inputMode="decimal" value={threshold} onChange={e=>setThreshold(e.target.value)} placeholder="Ej.: 500000" disabled={busy||loading}/></label><button type="submit" disabled={busy||loading}>Revisar umbral</button></form>:null}
      </>}
    </>:null}
    {!compact&&!data&&!loading?<button type="button" onClick={()=>void refresh()}>Reintentar lectura</button>:null}
  </section>;
}
