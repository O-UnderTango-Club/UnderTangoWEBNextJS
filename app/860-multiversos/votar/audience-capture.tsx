"use client";

import {useEffect,useRef,useState} from "react";
import {
  CLIP_FRAME_COUNT,CLIP_HEIGHT,CLIP_MILLISECONDS,CLIP_WIDTH,MAX_FRAME_CHARS,
  clipRequest,ClipRequestError,
} from "../audience-clips";
import {ClipPreview} from "../clip-preview";
import {drawVideoFrame} from "../camera-interaction";
import styles from "./votar.module.css";

function collectFrames(video:HTMLVideoElement, signal:AbortSignal, tick:(seconds:number)=>void) {
  const canvas = document.createElement("canvas");
  canvas.width = CLIP_WIDTH;
  canvas.height = CLIP_HEIGHT;
  const g = canvas.getContext("2d",{alpha:false});
  if (!g) throw new Error("Este navegador no pudo preparar la imagen.");
  const frames:string[] = [];
  return new Promise<string[]>((resolve,reject) => {
    let frame = 0, beginsAt = -1, seconds = 0;
    const clear = () => {
      cancelAnimationFrame(frame);
      signal.removeEventListener("abort",abort);
      document.removeEventListener("visibilitychange",hide);
    };
    const fail = (error:unknown) => {clear();reject(error);};
    const abort = () => fail(signal.reason);
    const hide = () => {
      if (document.hidden) fail(new Error("Dejá la página abierta durante los cinco segundos de grabación."));
    };
    function paint(now:number) {
      if (beginsAt < 0) beginsAt = now;
      const elapsed = now - beginsAt;
      const left = Math.max(0,Math.ceil((CLIP_MILLISECONDS - elapsed) / 1000));
      if (left !== seconds) {seconds = left;tick(left);}
      const next = Math.min(CLIP_FRAME_COUNT,Math.floor(elapsed * CLIP_FRAME_COUNT / CLIP_MILLISECONDS) + 1);
      if (next > frames.length) {
        try {
          if (next - frames.length > 2 || video.readyState < 2 || !video.videoWidth) {
            throw new Error("La imagen se interrumpió. Podés volver a grabar.");
          }
          g!.fillStyle = "#090b12";
          g!.fillRect(0,0,CLIP_WIDTH,CLIP_HEIGHT);
          drawVideoFrame(g!,video,CLIP_WIDTH,CLIP_HEIGHT,CLIP_WIDTH,CLIP_HEIGHT,"contain");
          let jpg = canvas.toDataURL("image/jpeg",.67).split(",")[1];
          for(const quality of [.46,.31,.20]){
            if(jpg.length<=MAX_FRAME_CHARS)break;
            jpg=canvas.toDataURL("image/jpeg",quality).split(",")[1];
          }
          if (jpg.length > MAX_FRAME_CHARS) throw new Error("La toma pesa demasiado. Probá grabar de nuevo.");
          while (frames.length < next) frames.push(jpg);
        } catch (error) {fail(error);return;}
      }
      if (elapsed >= CLIP_MILLISECONDS) {clear();resolve(frames);return;}
      frame = requestAnimationFrame(paint);
    }
    if (signal.aborted || document.hidden) {
      reject(signal.aborted ? signal.reason : new Error("Abrí la página para grabar."));
      return;
    }
    signal.addEventListener("abort",abort,{once:true});
    document.addEventListener("visibilitychange",hide);
    frame = requestAnimationFrame(paint);
  });
}

export function AudienceCapture({session,videoFirst=false,onCard}:{session:string;videoFirst?:boolean;onCard?:()=>void}) {
  const [writing,setWriting]=useState(false);
  const [words,setWords]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const request=useRef<AbortController|null>(null);
  async function sendMessage(){
    if(!words.trim() || request.current || !open)return;
    const controller=new AbortController();
    request.current=controller;
    setNotice("");setBusy(true);
    try{
      await clipRequest(session,"message",{text:words.trim()},{signal:controller.signal});
      if(!controller.signal.aborted){setNotice("Tu mensaje llegó a cabina.");setWords("");}
    }catch(error){
      if(!controller.signal.aborted)setNotice(error instanceof ClipRequestError ? error.message : "No se pudo enviar. Probá otra vez.");
    }finally{
      if(!controller.signal.aborted)setBusy(false);
      if(request.current===controller)request.current=null;
    }
  }
  const [reception,setReception] = useState<"checking"|"open"|"closed"|"offline">("checking");
  const open = reception === "open";
  const panel=useRef<HTMLElement>(null);
  const introduced=useRef(false);
  useEffect(()=>{
    if(open && onCard && !introduced.current){
      introduced.current=true;
      panel.current?.scrollIntoView({block:"start"});
    }
  },[open,onCard]);
  const [phase,setPhase] = useState<"ready"|"camera"|"recording"|"review"|"sending"|"sent">("ready");
  const [left,setLeft] = useState(5);
  const [frames,setFrames] = useState<string[]|null>(null);
  const [message,setMessage] = useState("");
  const preview = useRef<HTMLVideoElement>(null);
  const recording = useRef<AbortController|null>(null);
  const sending = useRef<AbortController|null>(null);

  useEffect(() => {
    const requests = new AbortController();
    let timer = 0;
    async function poll() {
      try {
        const state = await clipRequest<{open:boolean}>(session,"status",{},{signal:requests.signal});
        if (!requests.signal.aborted) setReception(state.open ? "open" : "closed");
      } catch { if (!requests.signal.aborted) setReception("offline"); }
      if (!requests.signal.aborted) timer = window.setTimeout(poll,3500);
    }
    void poll();
    return () => {
      clearTimeout(timer);
      requests.abort();
      recording.current?.abort();
      sending.current?.abort();
      request.current?.abort();
    };
  },[session]);

  async function capture() {
    if (!open || recording.current || !preview.current) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setMessage("La cámara necesita una conexión HTTPS en este teléfono.");
      return;
    }
    const controller = new AbortController();
    recording.current = controller;
    const video = preview.current;
    let stream:MediaStream|undefined;
    setFrames(null);
    setLeft(5);
    setPhase("camera");
    setMessage("");
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio:false,video:{facingMode:"user",width:{ideal:640},height:{ideal:480}},
      });
      if (controller.signal.aborted) return;
      video.srcObject = stream;
      await video.play();
      if (controller.signal.aborted) return;
      setPhase("recording");
      const images = await collectFrames(video,controller.signal,setLeft);
      if (!controller.signal.aborted) {setFrames(images);setPhase("review");}
    } catch (error) {
      if (controller.signal.aborted) return;
      setMessage(error instanceof DOMException && error.name === "NotAllowedError"
        ? "La cámara quedó bloqueada. Podés habilitarla desde los permisos del navegador."
        : error instanceof Error && !(error instanceof DOMException)
          ? error.message : "El teléfono no pudo abrir la cámara.");
      setPhase("ready");
    } finally {
      stream?.getTracks().forEach(track => track.stop());
      if (video.srcObject === stream) video.srcObject = null;
      if (recording.current === controller) recording.current = null;
    }
  }

  function cancel() {
    const pending = recording.current;
    pending?.abort();
    recording.current = null;
    const video = preview.current;
    const stream = video?.srcObject as MediaStream|null;
    stream?.getTracks().forEach(track => track.stop());
    if (video) video.srcObject = null;
    setMessage("");
    setPhase("ready");
  }

  async function send() {
    if (!open || !frames || sending.current) return;
    const controller = new AbortController();
    sending.current = controller;
    setMessage("");
    setPhase("sending");
    try {
      await clipRequest(session,"submit",{frames},{signal:controller.signal});
      if (!controller.signal.aborted) {setFrames(null);setPhase("sent");}
    } catch (error) {
      if (controller.signal.aborted) return;
      setMessage(error instanceof ClipRequestError ? error.message : "Se perdió la conexión. Podés volver a enviar la toma.");
      setPhase("review");
    } finally {
      if (sending.current === controller) sending.current = null;
    }
  }

  const taking = phase === "camera" || phase === "recording";
  if (!open && phase === "ready" && !message) {
    if (videoFirst) return <section className={styles.capture}>
      <h2>Grabar 5 segundos</h2>
      <p role="status">{reception==="checking" ? "Consultando a cabina…" :
        reception==="closed" ? "La recepción de videos está cerrada por ahora. Cuando se abra, vas a poder grabar acá." :
        "No pudimos conectar con cabina. Reintentando…"}</p>
      <button type="button" onClick={onCard}>Mi carta</button>
    </section>;
    return <video ref={preview} muted playsInline hidden />;
  }
  return <section ref={panel} className={styles.capture} aria-label="Participá de la obra">
    {open && !taking && !frames && phase!=="sending" && <nav className={styles.choices} aria-label="Elegí cómo participar">
      <button type="button" onClick={()=>setWriting(false)} aria-pressed={!writing}>Video</button>
      <button type="button" onClick={()=>setWriting(true)} aria-pressed={writing}>Mensaje</button>
      {onCard && <button type="button" onClick={onCard}>Mi carta</button>}
    </nav>}
    {writing && open ? <form className={styles.message} onSubmit={event=>{event.preventDefault();void sendMessage();}}>
      <h2>Una frase para la sala</h2>
      <label htmlFor="stage-line">Escribí algo que quieras ver en la obra. Cabina lo revisa antes de proyectarlo.</label>
      <textarea id="stage-line" rows={2} maxLength={72} value={words} disabled={busy} onChange={event=>{setWords(event.target.value);setNotice("");}}/>
      <small>{words.length} / 72</small>
      <button type="submit" disabled={busy || !words.trim()}>{busy?"Enviando…":"Enviar mensaje"}</button>
      {notice && <p role="status">{notice}</p>}
    </form> : <>
    <h2>Una imagen para la sala</h2>
    <video ref={preview} muted playsInline hidden={!taking} />
    {phase === "ready" && <>
      <p>Grabá cinco segundos sin sonido. Al enviarla, aceptás que cabina pueda proyectarla con efectos y volver a mostrarla al final de la obra.</p>
      <button type="button" disabled={!open} onClick={() => void capture()}>Grabar 5 segundos</button>
    </>}
    {taking && <>
      <p role="status">{phase === "camera" ? "Abriendo la cámara…" : "Grabando · " + left + " s"}</p>
      <button type="button" className={styles.secondary} onClick={cancel}>Cancelar grabación</button>
    </>}
    {frames && <ClipPreview frames={frames} label="Tu toma de cinco segundos" />}
    {phase === "review" && <div className={styles.captureActions}>
      <button type="button" disabled={!open} onClick={() => void send()}>Enviar a la sala</button>
      <button type="button" className={styles.secondary} onClick={() => {setFrames(null);setPhase("ready");setMessage("");}}>Descartar toma</button>
    </div>}
    {phase === "sending" && <p role="status">Enviando la toma…</p>}
    {phase === "sent" && <p role="status">Tu toma llegó a cabina.</p>}
    {!open && phase === "review" && <p role="status">El envío está cerrado por el momento.</p>}
    {message && <p role="status">{message}</p>}
    </>}
  </section>;
}
