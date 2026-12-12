"use client";

import { useEffect, useRef, useState } from "react";
import { cameraError, sendCamera } from "../camera-link";

export default function CameraSender() {
  const [pair,setPair]=useState<{room:string;token:string}|null>(null);
  const [facing,setFacing]=useState("environment");
  const [status,setStatus]=useState("Escaneá el QR privado de Ajustes de cámara en la computadora de 860.");
  const [sending,setSending]=useState(false);
  const [live,setLive]=useState(false);
  const camera=useRef<HTMLVideoElement>(null);
  const connection=useRef<AbortController|null>(null);

  useEffect(()=>{
    const [room,token]=location.hash.slice(1).split(".");
    if (/^[a-f0-9-]{36}$/.test(room) && /^[a-f0-9-]{36}$/.test(token || "")) {
      setPair({room,token});
      setStatus("Poné el celular en horizontal y elegí la cámara.");
    }
    const leave=()=>finish("Enlace cerrado. Generá otro QR para volver a transmitir.");
    window.addEventListener("pagehide",leave);
    return ()=>{window.removeEventListener("pagehide",leave);connection.current?.abort();};
  },[]);

  function finish(message:string) {
    connection.current?.abort();
    connection.current=null;
    if (camera.current) camera.current.srcObject=null;
    setSending(false);
    setLive(false);
    setStatus(message);
  }

  function begin() {
    if (!pair || connection.current) return;
    const ctrl = new AbortController();
    connection.current=ctrl;
    const fail=(error:unknown)=>{if (!ctrl.signal.aborted) finish(cameraError(error));};
    setSending(true);
    setStatus("Enlazando con cabina…");
    void sendCamera(pair,facing,ctrl.signal,stream=>{
      if (camera.current) {
        camera.current.srcObject=stream;
        void camera.current.play().catch(()=>{});
      }
      setStatus("Esperando que la compu reciba la cámara…");
    },()=>{
      setLive(true);
      setStatus("Transmitiendo a 860. Mantené esta pantalla abierta.");
      if ("wakeLock" in navigator) void navigator.wakeLock.request("screen").then(lock=>{
        const release=()=>{void lock.release().catch(()=>{});};
        if (ctrl.signal.aborted) release();
        else ctrl.signal.addEventListener("abort",release,{once:true});
      }).catch(()=>{});
    },fail).catch(fail);
  }

  return <main className="cabina860">
    <style>{`
      .cabina860{min-height:100svh;background:#0a101b;color:#edf1f7;font:16px/1.45 system-ui,sans-serif;display:grid;place-items:center;padding:16px;box-sizing:border-box}
      .cabina860 section{width:min(100%,650px);min-width:0}
      .cabina860 p{margin:.8rem 0}
      .cabina860 header{font-size:.76rem;letter-spacing:.2em;color:#aec9f9}
      .cabina860 h1{font-size:clamp(1.6rem,5vw,2.4rem);margin:.35rem 0}
      .cabina860 video{width:100%;max-height:54svh;border-radius:12px;object-fit:contain;background:#03060a}
      .cabina860 select,.cabina860 button{width:100%;padding:.8rem;font:inherit;border:1px solid #43536c;border-radius:10px;background:#142136;color:inherit;margin:.25rem 0;cursor:pointer}
      .cabina860 button{background:#add6ff;color:#0a1324;font-weight:650}
      .cabina860 button[data-on=true]{background:#ffc3b8}
      .cabina860 small{display:block;color:#afbed5;margin-top:1rem}
      @media(orientation:landscape) and (max-height:540px){
        .cabina860 section:has(video:not([hidden])){display:grid;width:100%;grid-template-columns:minmax(0,1fr) 32%;gap:15px;align-items:center}
        .cabina860 video{max-height:86svh}.cabina860 h1,.cabina860 small{display:none}
      }
    `}</style>
    <section>
      <video ref={camera} hidden={!sending} autoPlay playsInline muted />
      <div>
        <header>Ø UNDERTANGO · 860</header>
        <h1>Cámara de cabina</h1>
        <p role="status" style={{color:live?"#a9f2cf":undefined}}>{status}</p>
        {pair && !sending && <label>Cámara
          <select value={facing} onChange={event=>setFacing(event.target.value)}>
            <option value="environment">Trasera</option><option value="user">Frontal</option>
          </select>
        </label>}
        {pair && <button type="button" data-on={sending}
          onClick={()=>sending ? finish("Cámara apagada. Si el enlace ya se usó, pedí un QR nuevo.") : begin()}>
          {sending ? "Detener cámara" : "Iniciar cámara"}
        </button>}
        <small>Solo imagen, sin micrófono. Usá el mismo Wi-Fi que la computadora y mantené el navegador abierto. El enlace es privado y de un solo uso.</small>
      </div>
    </section>
  </main>;
}
