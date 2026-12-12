"use client";

import "../../8602/grabar/captura.css";
import {useEffect, useRef, useState} from "react";

const CLIP_WIDTH=384, CLIP_HEIGHT=288, CLIP_MILLISECONDS=5000, CLIP_FRAME_COUNT=30, MAX_FRAME_CHARS=26000;
const validSession=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Status = "checking" | "closed" | "offline" | "invalid" | "auto" | "manual";
type Phase = "ready" | "camera" | "recording" | "review" | "sending" | "sent";
type Take = {frames:string[]; requestId:string};

async function post(data:Record<string,unknown>,signal:AbortSignal){
  return fetch("/api/8602-clips",{method:"POST",headers:{"Content-Type":"application/json"},
    cache:"no-store",credentials:"same-origin",signal,body:JSON.stringify(data)});
}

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
          if (next - frames.length > 2 || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
            throw new Error("La imagen se interrumpió. Podés volver a grabar.");
          }
          g!.fillStyle = "#090b12";
          g!.fillRect(0,0,CLIP_WIDTH,CLIP_HEIGHT);
          const scale = Math.min(CLIP_WIDTH/video.videoWidth,CLIP_HEIGHT/video.videoHeight);
          const width=video.videoWidth*scale,height=video.videoHeight*scale;
          g!.drawImage(video,(CLIP_WIDTH-width)/2,(CLIP_HEIGHT-height)/2,width,height);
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

function Preview({take,ready}:{take:Take;ready:()=>void}){
  const [index,setIndex]=useState(0);
  useEffect(()=>{
    const start=performance.now();
    const timer=window.setInterval(()=>setIndex(Math.floor((performance.now()-start)%CLIP_MILLISECONDS*CLIP_FRAME_COUNT/CLIP_MILLISECONDS)),70);
    return ()=>window.clearInterval(timer);
  },[take]);
  return <img alt="Vista previa de tu toma de cinco segundos" onLoad={ready}
    width={CLIP_WIDTH} height={CLIP_HEIGHT} src={"data:image/jpeg;base64,"+take.frames[index]}/>;
}

const notices={
  checking:"Consultando a cabina…",
  invalid:"Escaneá el QR de la sala para participar.",
  closed:"La recepción está cerrada. Cuando cabina vuelva a abrirla, vas a poder participar desde acá.",
  offline:"No pudimos conectar con cabina. Estamos reintentando…",
  auto:"Al enviarlo, tu video se proyectará automáticamente en sala con efectos, sin revisión previa. Se repetirá tres veces.",
  manual:"Cabina revisará tu video antes de decidir si lo proyecta en sala con efectos.",
};

export default function Captura(){
  const [state,setState]=useState<Status>("checking");
  const [phase,setPhase]=useState<Phase>("ready");
  const [left,setLeft]=useState(5);
  const [take,setTake]=useState<Take|null>(null);
  const [seen,setSeen]=useState(false);
  const [error,setError]=useState("");
  const [sentAuto,setSentAuto]=useState(false);
  const [pollId,pollAgain]=useState(0);
  const session=useRef("");
  const [messages,setMessages]=useState("");
  const video=useRef<HTMLVideoElement>(null);
  const recording=useRef<AbortController|null>(null);
  const sending=useRef<AbortController|null>(null);
  const open=state==="auto"||state==="manual";
  const taking=phase==="camera"||phase==="recording";

  function release(){
    recording.current?.abort();
    recording.current=null;
    const view=video.current;
    (view?.srcObject as MediaStream|null)?.getTracks().forEach(t=>t.stop());
    if(view)view.srcObject=null;
  }

  useEffect(()=>{
    function hide(){
      if(!document.hidden||!recording.current)return;
      release();
      setPhase("ready");
      setError("Se interrumpió la grabación. Dejá esta página abierta durante los cinco segundos.");
    }
    document.addEventListener("visibilitychange",hide);
    return ()=>{document.removeEventListener("visibilitychange",hide);release();sending.current?.abort();};
  },[]);

  useEffect(()=>{
    const live=new URLSearchParams(window.location.search).get("live")||"";
    if(!validSession.test(live)){setState("invalid");return;}
    session.current=live;
    const room=new URLSearchParams(location.search).get("s")||"";
    if(validSession.test(room))setMessages(room);
    let stopped=false,timer=0;
    let active:AbortController|undefined;
    async function poll(){
      const controller=new AbortController();
      active=controller;
      const timeout=window.setTimeout(()=>controller.abort(),9500);
      try{
        const response=await post({session:live,action:"status"},controller.signal);
        if(!response.ok)throw Error();
        const status=await response.json();
        if(status.open && typeof status.auto!=="boolean")throw Error();
        if(!stopped)setState(!status.open ? "closed" : status.auto ? "auto" : "manual");
      }catch{if(!stopped)setState("offline");}
      finally{window.clearTimeout(timeout);}
      if(!stopped)timer=window.setTimeout(poll,3500);
    }
    void poll();
    return ()=>{stopped=true;active?.abort();window.clearTimeout(timer);};
  },[pollId]);

  async function capture(){
    if(!open||phase!=="ready"||recording.current||!video.current)return;
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
      setError("Para grabar, abrí el enlace HTTPS en el navegador de tu teléfono.");
      return;
    }
    const view=video.current;
    const controller=new AbortController();
    recording.current=controller;
    setSeen(false);setLeft(5);setError("");setPhase("camera");
    let stream:MediaStream|undefined;
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"environment",width:{ideal:640},height:{ideal:480}}});
      if(controller.signal.aborted)return;
      view.srcObject=stream;
      await view.play();
      if(controller.signal.aborted)return;
      setPhase("recording");
      const frames=await collectFrames(view,controller.signal,setLeft);
      if(!controller.signal.aborted){
        setTake({frames,requestId:crypto.randomUUID()});
        setPhase("review");
      }
    }catch(e){
      if(controller.signal.aborted)return;
      setError(e instanceof DOMException ? e.name==="NotAllowedError"
        ? "La cámara está bloqueada. Habilitala en los permisos de este sitio para grabar."
        : "No pudimos abrir la cámara. Volvé a intentarlo." : e instanceof Error ? e.message : "No se pudo grabar la toma.");
      setPhase("ready");
    }finally{
      stream?.getTracks().forEach(track=>track.stop());
      if(view.srcObject===stream)view.srcObject=null;
      if(recording.current===controller)recording.current=null;
    }
  }

  async function send(){
    if(!open||!take||phase!=="review"||!seen||sending.current)return;
    const auto=state==="auto";
    const controller=new AbortController();
    sending.current=controller;
    setPhase("sending");setError("");
    let timedOut=false;
    const timeout=window.setTimeout(()=>{timedOut=true;controller.abort();},25000);
    try{
      const response=await post({session:session.current,action:"submit",auto,frames:take.frames,requestId:take.requestId},controller.signal);
      const result=await response.json().catch(()=>null);
      if(controller.signal.aborted)return;
      if(!response.ok||!result||result.ok===false){
        if(response.status===409){
          setState("checking");pollAgain(n=>n+1);
          setError("Cambió la recepción. Revisá el aviso de cabina antes de volver a enviar.");
        }else setError(response.status===429?"La cola está llena. Guardá esta página y volvé a intentar en un momento.":"No se pudo enviar la toma. Volvé a intentarlo.");
        setPhase("review");return;
      }
      setSentAuto(auto);setTake(null);setPhase("sent");
    }catch{
      if(!controller.signal.aborted||timedOut){
        setError("No pudimos confirmar la entrega. Conservamos la toma en esta página.");
        setPhase("review");
      }
    }finally{
      window.clearTimeout(timeout);
      if(sending.current===controller)sending.current=null;
    }
  }

  return <main className="captura860">
    
    <article>
      <p className="id860">860 Multiversos</p>
      <h1>{phase==="sent"?"Toma enviada":take?"Tu toma":"Cinco segundos en sala"}</h1>
      {phase==="ready"&&open&&<p className="nota860">Grabá un video sin sonido. Podés verlo y descartarlo antes de enviar.</p>}
      <video ref={video} hidden={!taking} muted playsInline aria-label="Cámara para grabar"/>
      {taking&&<>
        <p role="status">{phase==="camera"?"Abriendo la cámara…":"Grabando · "+left+" s"}</p>
        <button type="button" className="secondary" onClick={()=>{release();setPhase("ready");}}>Cancelar grabación</button>
      </>}
      {take&&<Preview take={take} ready={()=>setSeen(true)}/>}
      {(phase==="ready"||phase==="review")&&
        <p id="aviso860" className="aviso860" data-auto={state==="auto"} role="status">{notices[state]}</p>}
      {error&&<p role="alert">{error}</p>}
      {phase==="ready"&&open&&<button type="button" onClick={()=>void capture()}>Grabar 5 segundos</button>}
      {phase==="review"&&<>
        <button key={state} type="button" disabled={!open||!seen} aria-describedby="aviso860" onClick={()=>void send()}>Enviar a la sala</button>
        <button type="button" className="secondary" onClick={()=>{setTake(null);setError("");setPhase("ready");}}>Descartar toma</button>
      </>}
      {phase==="sending"&&<p role="status">Enviando la toma…</p>}
      {phase==="sent"&&<>
        <p role="status">{sentAuto?"Tu video entró en la cola de proyección automática.":"Tu video llegó a cabina para revisión."}</p>
        <button type="button" className="secondary" onClick={()=>setPhase("ready")}>Volver</button>
      </>}
      {messages&&open&&(phase==="ready"||phase==="sent")&&<a style={{color:"#beebff",textAlign:"center"}} href={"/860-multiversos/tarot?s="+messages+"&live="+messages}>Tarot y mensajes para revisar en cabina</a>}
    </article>
  </main>;
}
