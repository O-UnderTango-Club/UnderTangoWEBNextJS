"use client";
import {useCallback,useEffect,useState} from "react";
import s from "./social.module.css";

type Account={slot:string;label:string;handle:string;verified?:string;expires?:string};
type Setup={accounts:Account[];configured:boolean;callback:string};
const api="/api/panel/publicaciones";
const message:Record<string,string>={
  conectada:"Identidad verificada. La cuenta quedó conectada.",
  identidad:"Threads devolvió otra identidad. No se guardó la conexión. Cambiá de cuenta en Threads y volvé a intentar.",
  vencido:"El enlace ya se usó o venció. Iniciá una nueva conexión.",
  cancelado:"No se autorizó la conexión.",
  fallo:"Meta no confirmó la conexión. Revisá el estado de la cuenta."
};
const format=(iso:string)=>new Date(iso).toLocaleDateString("es-AR",{day:"numeric",month:"short",year:"numeric",timeZone:"America/Argentina/Cordoba"});
const networks=[["Facebook","Desde Chrome"],["YouTube","Desde Chrome"]];

function Accounts({instagram=false}:{instagram?:boolean}){
  const endpoint=instagram?api+"/instagram":api;
  const name=instagram?"Instagram":"Threads";
  const [data,setData]=useState<Setup|null>(null);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState("");
  const [confirm,setConfirm]=useState("");
  const refresh=useCallback(async()=>{
    setError("");setBusy("load");
    try{
      const res=await fetch(endpoint,{cache:"no-store",credentials:"same-origin"});
      const result=await res.json();
      if(!res.ok){setData(null);setError(result.error);return}
      setData(result);
    }catch{setData(null);setError("No pudimos leer las cuentas. Revisá la conexión.")}
    finally{setBusy("")}
  },[endpoint]);
  useEffect(()=>{
    const status=new URLSearchParams(location.search).get(instagram?"instagram":"estado");
    if(status && Object.prototype.hasOwnProperty.call(message,status)){
      setNotice(message[status].replace(/Threads/g,name));
      history.replaceState(history.state,"",location.pathname);
    }
    void refresh();
  },[refresh,instagram,name]);
  async function action(a:Account,op:"start"|"check"|"remove"){
    if(busy)return;
    setConfirm("");setBusy(a.slot);setNotice("");setError("");
    try{
      const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({op,handle:a.handle})});
      const result=await res.json();
      if(!res.ok){setError(result.error);return}
      if(op==="start"){location.assign(result.url);return}
      setNotice(op==="remove"?"Se eliminó el acceso guardado en esta Central. Podés revocar también el permiso en Meta.":"Identidad confirmada para @"+a.handle+".");
      await refresh();
    }catch{setError("No se pudo confirmar el resultado. Actualizá la vista.")}
    finally{setBusy("")}
  }
  const count=data?.accounts.filter(a=>a.expires&&Date.parse(a.expires)>Date.now()).length||0;
  return <section aria-label={name} className={s.card}>
    <div className={s.head}><div><h2>{name}</h2>
      {data&&<p>{count} de {data.accounts.length} conectadas</p>}</div>
      <button disabled={!!busy} onClick={()=>void refresh()}>Actualizar</button>
    </div>
    {error&&<div className={s.alert} role="alert">{error}</div>}
    {!data&&!error&&<p role="status">Consultando acceso…</p>}
    {notice&&<p role="status" className={s.alert}>{notice}</p>}
    {data&&<>
          <div className={s.track}><span style={{width:(count/(data.accounts.length||1))*100+"%"}}/></div>
          {!data.configured?<div className={s.note}>{instagram?"Falta configurar la clave de Meta en el servidor.":"Falta completar el alta en Meta y configurar la aplicación en el servidor."}
            <details><summary>Dirección de retorno para Meta</summary><code>{data.callback}</code></details></div>
          :instagram?<p>Elegí el perfil indicado en Meta. Se solicitará acceso al perfil, sus fotos y videos y permiso para publicar. Conectar la cuenta no publica contenido.</p>
          :<p>Antes de conectar, abrí <a href="https://www.threads.com/" target="_blank" rel="noreferrer">Threads ↗</a> con el perfil indicado. Se pedirá acceso al perfil y permiso para publicar.</p>}
          {data.accounts.map(a=>{
            const valid=!!a.expires&&Date.parse(a.expires)>Date.now();
            return <div className={s.row} key={a.slot}>
              <div><h3>{a.label}</h3><p>@{a.handle}</p>
              <span className={valid?s.ok:s.muted}>{valid?"Verificada el "+format(a.verified!)+" · vence el "+format(a.expires!):a.expires?"Acceso vencido":"Sin vincular"}</span></div>
              <div className={s.actions}>
                {confirm===a.handle?<><span>¿Quitar el acceso local?</span><button onClick={()=>setConfirm("")}>Cancelar</button><button onClick={()=>void action(a,"remove")}>Sí, quitar</button></>:<>
                <button className={s.primary} disabled={!!busy||(!valid&&!data.configured)} onClick={()=>void action(a,valid?"check":"start")}>
                  {busy===a.slot?"Verificando…":valid?"Verificar":a.expires?"Reconectar":"Conectar"}</button>
                {instagram&&a.expires&&valid&&<button disabled={!!busy} onClick={()=>void action(a,"start")}>Renovar</button>}
                {a.expires&&<button disabled={!!busy} onClick={()=>setConfirm(a.handle)}>Quitar</button>}</>}
              </div>
            </div>;
          })}
    </>}
  </section>
}

export default function Social(){
  return <main className={s.main}>
    <nav><a href="/central-de-control">← Central de control</a><a href="/central-de-control/731">731 · Conversaciones</a></nav>
    <div className={s.hero}><small>84 &nbsp; / &nbsp; COMUNICACIÓN</small>
    <h1>Central de <em>publicaciones</em></h1>
    <p>Verificá tus conexiones y abrí las herramientas de publicación de cada red.</p></div>
    <div className={s.grid}>
      <div style={{display:"grid",gap:20,minWidth:0}}>
        <Accounts/>
        <Accounts instagram/>
      </div>
        <aside style={{display:"grid", gap:20, alignContent:"start", minWidth:0}}>
          <section className={s.card} aria-labelledby="tiktok-title">
            <div className={s.head}>
              <h2 id="tiktok-title">TikTok</h2>
              <span className={s.muted}>Desde el navegador</span>
            </div>
            <a href="https://www.tiktok.com/tiktokstudio" target="_blank" rel="noopener noreferrer">Abrir TikTok Studio ↗</a>
            <p>Studio usa la sesión de este navegador. Confirmá el usuario en Inicio antes de elegir «Cargar».</p>
            <p>La Central no guarda el acceso a TikTok ni publica al abrir este enlace.</p>
          </section>
          <section className={s.card} aria-labelledby="x-title">
            <div className={s.head}>
              <h2 id="x-title">X / Twitter</h2>
              <span className={s.muted}>Desde el navegador</span>
            </div>
            <div className={s.actions}>
              <a href="https://x.com/account/switch" target="_blank" rel="noopener noreferrer">Elegir cuenta ↗</a>
              <a href="https://x.com/compose/post" target="_blank" rel="noopener noreferrer">Redactar en X ↗</a>
            </div>
            <p>X usa la cuenta activa de este navegador. Confirmá el usuario antes de adjuntar el video.</p>
            <p>El editor se abre vacío. La Central no guarda tu sesión de X ni publica al abrirlo.</p>
          </section>
          <section className={s.card}><h2>Otras redes</h2>
          {networks.map(([net,status])=><div key={net} className={s.row}><strong>{net}</strong><span className={s.muted}>{status}</span></div>)}
          <p>Las sesiones de Chrome son independientes de las conexiones de este panel.</p>
          </section>
        </aside>
      </div>
  </main>
}
