import { useCallback, useEffect, useRef, useState } from "react";
import { cameraError, receiveCamera, type CameraLink } from "../860-multiversos/camera-link";
import type { CameraMode } from "./camera-source";
import type { CameraStatus } from "./audience-projection";

export function useCameraDesk(blackout:boolean, setStatus:(s:(previous:CameraStatus)=>CameraStatus)=>void) {
  const [mode,setMode]=useState<CameraMode>("auto");
  const [files,setFiles]=useState<File[]>([]);
  const [next,setNext]=useState(0);
  const [source,label]=useState("");
  const [wifi,setWifi]=useState<CameraLink>({message:""});
  const link=useRef<AbortController|null>(null);
  const stop=useCallback((message="")=>{
    link.current?.abort();
    link.current=null;
    setWifi({message});
  },[]);
  useEffect(()=>{
    const leave=()=>stop();
    window.addEventListener("pagehide",leave);
    return ()=>{window.removeEventListener("pagehide",leave);link.current?.abort();};
  },[stop]);
  useEffect(()=>{if (blackout) stop();},[blackout,stop]);
  // A failed input can recover when a new one arrives, without turning on a
  // camera the operator explicitly switched off or projecting before cue 60.
  useEffect(()=>{
    if (blackout) return;
    setStatus(old=>old==="off" || old==="opening" || old==="live" ? old : "opening");
  },[files,mode,wifi.stream,blackout,setStatus]);
  function connect() {
    stop("Preparando QR privado…");
    const control=new AbortController();
    link.current=control;
    const fail=(e:unknown)=>{if (!control.signal.aborted) stop(cameraError(e));};
    void receiveCamera(control.signal,value=>{
      if (!control.signal.aborted) setWifi(value);
    },fail).catch(fail);
  }
  return {mode,setMode,files,setFiles,next,advance:()=>setNext(n=>n+1),source,label,
    wifi,linked:!!link.current,connect,disconnect:()=>stop(),blackout};
}
type Desk=ReturnType<typeof useCameraDesk>;

export function CameraInputs({desk}:{desk:Desk}) {
  const preview=useRef<HTMLVideoElement>(null);
  const {mode,files,wifi}=desk;
  useEffect(()=>{
    const el=preview.current;
    if (!el || !wifi.stream) return;
    el.srcObject=wifi.stream;
    void el.play().catch(()=>{});
    return ()=>{el.srcObject=null;};
  },[wifi.stream]);

  return <div className="av-setting camera-inputs">
    <label>Fuente de cámara
      <select value={mode} onChange={event=>desk.setMode(event.currentTarget.value as CameraMode)}>
        <option value="auto">Automática · Webcam → Wi-Fi → Videos</option>
        <option value="webcam">Solo webcam</option>
        <option value="phone">Celular por Wi-Fi → Videos</option>
        <option value="files">Solo videos locales</option>
      </select>
    </label>
    <label className="av-files">Cargar videos de cámara
      <input type="file" multiple accept="video/*,.mp4,.webm,.mov" onChange={event=>{
        const selected=Array.from(event.currentTarget.files || []);
        if (selected.length) desk.setFiles(selected);
        event.currentTarget.value="";
      }} />
    </label>
    {files.length>0 ? <>
      <span>{files.length} {files.length===1?"toma lista":"tomas listas"} · en bucle y sin sonido</span>
      {files.length>1 && <button type="button" onClick={desk.advance}>Siguiente toma</button>}
      <button type="button" onClick={()=>desk.setFiles([])}>Quitar videos de esta sesión</button>
    </> : <span>Elegí uno o varios archivos de esta compu. Si recargás la página, volvé a elegirlos.</span>}
    <button type="button" disabled={desk.blackout} onClick={desk.linked ? desk.disconnect : desk.connect}>
      {desk.linked ? (wifi.stream ? "Desconectar celular" : "Cancelar enlace") : "Conectar celular por Wi-Fi"}
    </button>
    {wifi.message && <span role="status">{wifi.message}</span>}
    {wifi.qr && <>
      <img src={wifi.qr} style={{maxHeight:"26cqh",objectFit:"contain"}} alt="QR privado para la cámara de cabina" />
      <label>Enlace privado para otro equipo
        <input type="text" readOnly value={wifi.link} onFocus={e=>e.currentTarget.select()} />
      </label>
    </>}
    {wifi.stream && <video ref={preview} autoPlay playsInline muted aria-label="Vista previa del celular" />}
    <span>{wifi.stream ? "El enlace sigue activo aunque ocultes la cámara. Desconectalo al terminar." :
      "Usá la misma red en los dos equipos. El enlace inicial requiere internet."}</span>
  </div>;
}
