"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./partituras.module.css";

type Row = { id:string; alias:string; body:string };
type Payload = { rows:Row[]; more:boolean };
const api="/api/partituras-comentarios";

function message(error: string) {
  if(error==="invalid") return "Revisá el texto: no incluyas datos de contacto, enlaces ni números de teléfono.";
  if(error==="wait") return "Esperá un poco antes de volver a participar.";
  if(error==="changed") return "Este comentario ya se envió o cambió. Escribí uno nuevo para continuar.";
  return "No pudimos guardar o cargar los comentarios. Probá de nuevo en un momento.";
}
async function request(offset=0, data?:object): Promise<Payload> {
  const response=await fetch(api + (data ? "" : "?offset="+offset), {
    cache:"no-store",
    ...(data ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)} : {})
  });
  const result=await response.json();
  if(!response.ok || !Array.isArray(result.rows) || typeof result.more!=="boolean") throw new Error(message(result.error || ""));
  return result;
}

export default function ScoreComments() {
  const [alias,setAlias]=useState("");
  const [body,setBody]=useState("");
  const [website,setWebsite]=useState("");
  const [consent,setConsent]=useState(false);
  const [rows,setRows]=useState<Row[]>([]);
  const [more,setMore]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [available,setAvailable]=useState(false);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [reported,setReported]=useState<string[]>([]);
  const submission=useRef<string|null>(null);
  const lock=useRef(false);
  const offset=useRef(0);
  function replace(p:Payload) { setRows(p.rows);setMore(p.more);offset.current=p.rows.length;setLoaded(true);setAvailable(true); }
  useEffect(()=>{
    let alive=true;
    request().then(p=>{if(alive)replace(p);}).catch((e:unknown)=>{if(alive){setLoaded(true);setStatus(e instanceof Error ? e.message : message(""));}});
    return ()=>{alive=false;};
  },[]);
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(lock.current) return;
    lock.current=true; setBusy(true);setStatus("Publicando…");
    try {
      if(!submission.current) submission.current=crypto.randomUUID();
      replace(await request(0,{op:"write",ref:submission.current,alias,body,website,consent}));
      setAlias("");setBody("");setWebsite("");setConsent(false);submission.current=null;
      setStatus("¡Gracias! Tu comentario quedó publicado.");
    } catch(e) {
      setStatus(e instanceof Error ? e.message : message(""));
    } finally { lock.current=false;setBusy(false); }
  }
  async function report(id:string) {
    if(lock.current || reported.includes(id)) return;
    lock.current=true;setBusy(true);setStatus("");
    try {
      replace(await request(0,{op:"report",ref:id}));
      setReported(p=>[...p,id]);setStatus("Gracias por avisarnos. Revisaremos el comentario.");
    } catch(e) { setStatus(e instanceof Error ? e.message : message("")); }
    finally { lock.current=false;setBusy(false); }
  }
  async function loadMore() {
    if(lock.current) return;
    lock.current=true;setBusy(true);
    try {
      const p=await request(offset.current);offset.current+=p.rows.length;
      setRows(old=>[...old,...p.rows.filter(row=>!old.some(a=>a.id===row.id))]);setMore(p.more);
    } catch(e) {setStatus(e instanceof Error ? e.message : message(""));}
    finally {lock.current=false;setBusy(false);}
  }
  return (
    <div id="comentarios" className={styles.comments} role="region" aria-labelledby="comentarios-title">
      <p className={styles.eyebrow}>La música es un encuentro</p>
      <h2 id="comentarios-title">¿Qué te pareció?</h2>
      <p>Contanos qué te inspiró, qué estás practicando, qué te gustaría encontrar acá o lo que quieras compartir. No hace falta comprar ni registrarte.</p>
      <form onSubmit={submit}>
        <label>Nombre o alias
          <input type="text" value={alias} required maxLength={40} autoComplete="nickname" disabled={busy} onChange={e=>{setAlias(e.target.value);submission.current=null;}} placeholder="¿Cómo querés que te llamemos?" />
        </label>
        <label>Tu comentario
          <textarea rows={4} value={body} required minLength={2} maxLength={350} disabled={busy} onChange={e=>{setBody(e.target.value);submission.current=null;}} placeholder="Te leemos…" />
        </label>
        <div className={styles.honeypot} aria-hidden="true">
          <input type="text" aria-label="Dejar vacío" tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)} />
        </div>
        <label className={styles.consent}>
          <input type="checkbox" checked={consent} required disabled={busy} onChange={e=>setConsent(e.target.checked)} />
          <span>Quiero que mi alias y comentario sean públicos. No incluyo datos de contacto. Mantengamos el respeto.</span>
        </label>
        <button type="submit" className={styles.primary} disabled={busy || !loaded}>Publicar comentario</button>
        <p className={styles.commentStatus} role="status">{status}</p>
      </form>
      {!loaded ? <p>Cargando comentarios…</p> : !available ? <p>Los comentarios no están disponibles por el momento.</p> : rows.length===0 ? <p>Todavía no hay comentarios visibles. Podés ser la primera persona en dejar uno.</p> : (
        <ul className={styles.commentList} aria-label="Comentarios públicos">
          {rows.map(row=>(
            <li key={row.id}>
              <h3>{row.alias}</h3>
              <p>{row.body}</p>
              <button type="button" disabled={busy || reported.includes(row.id)} onClick={()=>report(row.id)} aria-label={"Reportar comentario de "+row.alias}>
                {reported.includes(row.id) ? "Reportado" : "Reportar"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {more && <button type="button" className={styles.more} disabled={busy} onClick={loadMore}>Ver más comentarios</button>}
    </div>
  );
}
