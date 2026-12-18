"use client";
import {useEffect,useState} from "react";
import s from "./map.module.css";

type Item={id:string;name:string;status:string;doc:string;note:string;confirmed:boolean;address:string;bridge:string;revision:number;resources:{label:string;url:string}[]};
const order=["2","3","4","8","0","1","5","6","7"];
const names:Record<string,string>={
 "1":"Obra personal","8":"UnderTango","0":"El mapa","00":"El mapa",
 "11":"Novelas","12":"Poesía","13":"Ensayos","14":"Cine y guiones","15":"Teatro","16":"Música",
 "17":"Criptografía, finanzas y programación","18":"Cruces con otros","10":"Diez dimensiones",
 "81":"Shows","82":"Moda","83":"Academia","84":"Audiovisual y marketing","85":"Escenario y teatro",
 "86":"Música","87":"Sistemas","870":"Programación","877":"Finanzas","89":"Extensión","88":"Equipo y gobierno","80":"Piso · Volver"
};
const digit=(x:string)=>x==="0"?"9/0":x;
function code(x:string){
 if(!x) return "Sin ubicar";
 if(x.length===1) return digit(x);
 if(x==="00") return "9/0";
 if(x==="10") return "1.9 / 1.0";

 return digit(x[0])+(x[0]==="8"?"":".")+x.slice(1);
}
function label(x:string){return code(x)+(names[x]?" · "+names[x]:"")}
const clean=(x:string)=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const linkOK=(url:string)=>/^https:\/\//i.test(url);
const has=(item:Item,path:string)=>item.address.startsWith(path)||item.bridge.startsWith(path);
const api="/api/panel/mapa";
function Picker({value,set,third,title}:{value:string;set:(x:string)=>void;third?:boolean;title:string}) {
 const first=value[0]||"", second=value[1]||"", last=value[2]||"";
 return <fieldset className={s.picker}><legend>{title}</legend>
  <select aria-label={title+" · caja"} value={first} onChange={e=>set(e.target.value)}>
    <option value="">{third?"Sin ubicar":"Sin vínculo"}</option>
    {order.map(d=><option key={d} value={d}>{label(d)}</option>)}
  </select>
  {first&&<select aria-label={title+" · interior"} value={second} onChange={e=>set(first+e.target.value)}>
    <option value="">Elegí el interior</option>{order.map(d=><option key={d} value={d}>{label(first+d)}</option>)}
  </select>}
  {third&&second&&<select aria-label="Posición dentro del casillero" value={last} onChange={e=>set(first+second+e.target.value)}>
    <option value="">Sin subdivisión</option>{order.map(d=><option value={d} key={d}>{label(first+second+d)}{d==="0"&&first+second!=="87"?" · centro":""}</option>)}
  </select>}
 </fieldset>
}
export default function MapView(){
 const [items,setItems]=useState<Item[]>([]), [path,setPath]=useState(""), [id,setId]=useState(""),
       [q,setQ]=useState(""),[filter,setFilter]=useState("all"),[busy,setBusy]=useState(true),
       [err,setErr]=useState(""),[message,setMessage]=useState(""),[edit,setEdit]=useState(false),
       [address,setAddress]=useState(""),[bridge,setBridge]=useState("");
 async function refresh(){
   setBusy(true);setErr("");setMessage("");setEdit(false);
   try{
     const read=()=>fetch(api,{cache:"no-store",credentials:"same-origin"});
     let r=await read();
     if(r.status===503)r=await read();
     const data=await r.json();
     if(!r.ok||!Array.isArray(data.items)) throw Error(data.error||"Lectura incompleta.");
     setItems(data.items.sort((a:Item,b:Item)=>a.name.localeCompare(b.name,"es")));
   }catch(e){setItems([]);setErr(e instanceof Error?e.message:"Volvé a intentar.")}
   finally{setBusy(false)}
 }
 useEffect(()=>{void refresh()},[]);
 const selected=items.find(x=>x.id===id);
 const query=clean(q.trim());
 const matches=items.filter(x=>(filter==="all"|| (filter==="free"?!x.address:filter==="review"?!!x.address&&!x.confirmed:!["Archivado","Completado"].includes(x.status)))&&
   (!query||clean([x.name,x.note,label(x.address),label(x.address.slice(0,2)),x.bridge?label(x.bridge):"",x.address].join(" ")).includes(query)));
 const found=(a:string)=>matches.filter(x=>has(x,a));
 const here=path?found(path):matches;
 const parent=path[0]||"";
 const focusList=()=>window.requestAnimationFrame(()=>{const el=document.getElementById("map-detail");if(el&&window.innerWidth<=800)el.scrollIntoView({block:"start"})});
 function navigate(a:string){setPath(a);setId("");setEdit(false);setMessage("");if(a.length===2)focusList()}
 function open(x:Item){setId(x.id);setEdit(false);setMessage("");if(!path||!has(x,path))setPath(x.address.slice(0,2));focusList()}
 function reset(value="all"){setFilter(value);setQ("");navigate("")}
 const invalid=address.length===1||bridge.length===1||!!bridge&&(!address||address.startsWith(bridge));
 async function save(x:Item){
   if(invalid||busy)return;
   setBusy(true);setErr("");setMessage("");
   try{
     const r=await fetch(api,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({id:x.id,address,bridge,revision:x.revision})});
     const data=await r.json();
     if(!r.ok||!data.saved)throw Error(data.error||"No se confirmó la ubicación.");
     setItems(prev=>prev.map(t=>t.id===x.id?{...t,...data.saved}:t));
     setEdit(false);setPath(address.slice(0,2));setFilter("all");setQ("");setMessage(address?"Guardado en "+label(address)+".":"El proyecto quedó sin ubicar.");
   }catch(e){setErr(e instanceof Error?e.message:"Actualizá para comprobar el guardado.")}
   finally{setBusy(false)}
 }
 const free=items.filter(x=>!x.address).length;
 const pending=items.filter(x=>x.address&&!x.confirmed).length;
 return <main className={s.page}>
  <div className={s.wrap}>
   <nav className={s.nav}><a href="/panel-de-control">← Panel de control</a><span>Archivo privado</span>
   <a href="/mapa-de-proyectos" target="_blank" rel="noopener noreferrer">Mapa público ↗</a>
   <a href="/mapa-de-proyectos?lang=en" target="_blank" rel="noopener noreferrer" lang="en">English ↗</a>
   <button disabled={busy} onClick={()=>void refresh()}>{busy?"Consultando…":"Actualizar ↻"}</button></nav>
   <header className={s.head}><h1>Mapa de obras y proyectos</h1>
    {items.length>0&&<span>{items.length-free} de {items.length} ubicados</span>}
   </header>
   {err&&<p className={s.error} role="alert">{err}</p>}
   {items.length>0&&<>
   <div className={s.tools}>
    <input aria-label="Buscar proyecto o dirección" type="search" placeholder="Buscar título o dirección…" value={q} onChange={e=>{setQ(e.target.value);navigate("")}}/>
    {[["all","Todos"],["open","Abiertos"],["review","Propuestas · "+pending],["free","Sin ubicar · "+free]].map(([k,v])=>
      <button key={k} aria-pressed={filter===k} onClick={()=>reset(k)}>{v}</button>)}
   </div>
   <div className={s.body}>
    <div role="region" aria-label="Mapa interactivo">
     <div className={s.crumb}><button onClick={()=>navigate("")}>{parent?"← Volver al mapa":"Vista general"}</button>
      {parent&&<button onClick={()=>navigate(parent)}>{label(parent)}</button>}
      {path.length===2&&<span>{code(path)}</span>}
     </div>
     <div key={parent} className={s.grid} aria-label="Cuadrícula de proyectos">
      {order.map(d=>{
        const a=parent+d,rows=found(a);
        const own=rows.filter(x=>x.address.startsWith(a));
        const extra=rows.length-own.length;
        const active=path===a||!!selected&&has(selected,a);
        const title=label(a)+" · "+own.length+(own.length===1?" proyecto":" proyectos")+(extra?" · "+extra+(extra===1?" vínculo":" vínculos"):"");
        if(!parent)return <button key={d} title={title} aria-label={title} className={s.cell} data-full={rows.length>0} data-center={d==="0"} onClick={()=>navigate(a)}>
          <span className={s.top}><strong>{digit(d)}</strong><small>{own.length||""}</small></span><span className={s.name}>{names[d]||""}</span>
          <span className={s.mini} aria-hidden>{order.map(c=>{
           const inner=found(a+c);
           return <span key={c} data-lit={inner.length>0}>{inner.slice(0,9).map(x=><i key={x.id} data-link={!x.address.startsWith(a+c)} data-sure={x.confirmed}/>)}</span>
          })}</span></button>;
        return <div key={d} className={s.cell} data-full={!!rows.length} data-center={d==="0"} data-active={active}>
         <button className={s.choose} aria-label={title} title={title} onClick={()=>navigate(a)}>
          <span className={s.top}><strong>{digit(d)}</strong><small>{own.length||""}{extra?" ↗"+extra:""}</small></span>
          <span className={s.name}>{a==="17"?"Ensayos técnicos":names[a]||code(a)}</span>
         </button>
         <div className={s.dots}>{rows.slice(0,3).map(x=><button key={x.id} aria-label={x.name} title={x.name} onClick={()=>open(x)}><i data-link={!x.address.startsWith(a)} data-sure={x.confirmed}/></button>)}
         {rows.length>3&&<button className={s.more} onClick={()=>navigate(a)}>+{rows.length-3}</button>}</div>
        </div>
      })}
     </div>
     <div className={s.key}><span><i data-sure="true"/> Ubicación</span><span><i/> Propuesta</span><span><i data-link="true"/> Vínculo</span></div>
    </div>
    <div role="region" className={s.detail} id="map-detail" aria-label="Proyectos del casillero">
     {selected?<><button className={s.back} onClick={()=>{setId("");setEdit(false);setMessage("")}}>← Ver lista</button>
      <p className={s.meta}>{selected.status} · {selected.address?(selected.confirmed?"Ubicación confirmada":"Ubicación propuesta"):"Sin ubicar"}</p>
      <h2>{selected.name}</h2>
      {selected.note&&<p>{selected.note}</p>}
      <div className={s.links}>
       {selected.address&&<button onClick={()=>navigate(selected.address.slice(0,2))}>{code(selected.address)} · {names[selected.address]||names[selected.address.slice(0,2)]||"Abrir caja"}</button>}
       {selected.bridge&&<button onClick={()=>navigate(selected.bridge)}>↗ {label(selected.bridge)}</button>}
      </div>
      {message&&<p role="status">{message}</p>}
      {edit?<form onSubmit={e=>{e.preventDefault();void save(selected)}}>
       <Picker title="Ubicación principal" value={address} set={v=>{setAddress(v);if(!v)setBridge("")}} third/>
       {address.length>=2&&<Picker title="Vínculo opcional" value={bridge} set={setBridge}/>}
       {invalid&&<p>Elegí dos niveles y un vínculo distinto de la ubicación principal.</p>}
       <div className={s.links}><button type="submit" className={s.primary} disabled={busy||invalid}>Guardar ubicación</button>
       <button type="button" disabled={busy} onClick={()=>setEdit(false)}>Cancelar</button></div>
      </form>:<button className={s.primary} disabled={busy} onClick={()=>{setAddress(selected.address);setBridge(selected.bridge);setEdit(true);setMessage("")}}>
       {!selected.address?"Ubicar proyecto":selected.confirmed?"Mover o vincular":"Confirmar o mover"}</button>}
      <div className={s.docs}>{[{label:"Abrir documento",url:selected.doc},...selected.resources].filter(r=>linkOK(r.url)&&!r.url.endsWith("/panel-de-control/mapa")).map(r=>
       <a href={r.url} key={r.url} target="_blank" rel="noreferrer">{r.label} ↗</a>)}</div>
     </>:<>
      <p className={s.meta}>{here.length} {here.length===1?"proyecto":"proyectos"}{path?" · incluye vínculos":""}</p>
      <h2>{path?names[path]||code(path):query?"Resultados":filter==="free"?"Sin ubicar":filter==="review"?"Por revisar":"Índice de proyectos"}</h2>
      {path==="87"&&<p>870 · Programación y automatización · 877 · Finanzas</p>}
      {path==="80"&&<button onClick={()=>navigate("")}>Volver al origen</button>}
      <p>{!parent?"Abrí un cuadrado para ver sus nueve casilleros. Elegí un proyecto para ubicarlo.":path.length===1?"Abrí un casillero o elegí un punto para entrar a su ficha.":"Los vínculos llevan a la misma ficha desde otra caja."}</p>
      {here.length===0&&<button className={s.back} onClick={()=>reset()}>Ver todos los proyectos</button>}
      <div className={s.list} key={path+filter+q}>{here.map(x=><button key={x.id} onClick={()=>open(x)}>
       <i data-sure={x.confirmed} data-link={!!path&&!x.address.startsWith(path)}/><span>{x.name}<small>{x.status}</small></span><b>{code(x.address)}</b>
      </button>)}</div>
     </>}
    </div>
   </div>
   </>}
  </div>
 </main>
}
