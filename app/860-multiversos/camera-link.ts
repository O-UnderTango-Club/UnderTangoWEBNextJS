// A private one-use link exchanges only the two session descriptions.
// Local ICE candidates only. Never route the camera through a relay.
export type CameraLink = {message:string; stream?:MediaStream; qr?:string; link?:string};
type Packet = {packet?:string; qr?:string; link?:string};
type Pair = {room:string; token:string};
type Action = "create" | "offer" | "answer" | "status" | "close";

export function cameraError(e: unknown) {
  if (e instanceof DOMException) {
    if (e.name==="NotAllowedError") return "Permití usar la cámara en el navegador.";
    if (e.name==="NotFoundError" || e.name==="NotReadableError") return "No hay cámara libre. Cerrá otras apps de cámara.";
  }
  return e instanceof Error && e.name==="Error" ? e.message : "No se pudo conectar. Pedí otro QR en cabina.";
}

async function signal(action:Action, pair:Pair, packet?:string, guest?:string):Promise<Packet> {
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),8500);
  try {
    const result = await fetch("/api/860-camara", {method:"POST", cache:"no-store",
      signal:controller.signal, headers:{"Content-Type":"application/json"},
      body:JSON.stringify({action,...pair,guest,packet})});
    if (result.status===410) throw new Error("El QR venció o ya se usó. Generá otro en cabina.");
    if (result.ok) return await result.json();
  } catch (error) {
    if (error instanceof Error && error.name==="Error") throw error;
  } finally { clearTimeout(timeout); }
  throw new Error("No se pudo hacer el enlace. Revisá internet en los dos equipos.");
}

async function sessionKey(secret:string) {
  const raw = await crypto.subtle.digest("SHA-256",new TextEncoder().encode("860/camara/"+secret));
  return crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt","decrypt"]);
}
async function encode(sdp:string, secret:string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({name:"AES-GCM",iv},await sessionKey(secret),new TextEncoder().encode(sdp));
  return btoa(String.fromCharCode(...iv,...new Uint8Array(encrypted)));
}
async function decode(packet:string, secret:string) {
  const bytes = Uint8Array.from(atob(packet),ch=>ch.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12)},await sessionKey(secret),bytes.slice(12));
  return new TextDecoder().decode(plain);
}

function localPeer(stop:AbortSignal, fail:(error:Error)=>void, connected?:()=>void) {
  if (!window.isSecureContext || typeof RTCPeerConnection==="undefined" || !crypto.subtle) {
    throw new Error("Abrí 860 en un navegador actualizado con HTTPS.");
  }
  const pc = new RTCPeerConnection({iceServers:[]});
  let timer:number|undefined;
  const lost = ()=>fail(new Error("Se cortó la cámara por Wi-Fi. Volvé a enlazarla desde cabina."));
  pc.onconnectionstatechange = ()=>{
    clearTimeout(timer);
    if (stop.aborted) return;
    if (pc.connectionState==="failed") lost();
    if (pc.connectionState==="disconnected") timer=window.setTimeout(lost,3500);
    if (pc.connectionState==="connected") connected?.();
  };
  stop.addEventListener("abort",()=>{
    clearTimeout(timer);
    pc.onconnectionstatechange=null;
    pc.ontrack=null;
    pc.close();
  },{once:true});
  return pc;
}

async function gather(pc:RTCPeerConnection, description:RTCSessionDescriptionInit, stop:AbortSignal) {
  await pc.setLocalDescription(description);
  if (pc.iceGatheringState!=="complete") await new Promise<void>(resolve=>{
    const done = ()=>{
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange",check);
      stop.removeEventListener("abort",done);
      resolve();
    };
    const check=()=>{ if (pc.iceGatheringState==="complete") done(); };
    const timer = window.setTimeout(done,3500);
    stop.addEventListener("abort",done,{once:true});
    pc.addEventListener("icegatheringstatechange",check);
  });
  const sdp=pc.localDescription?.sdp;
  // The receiver may not advertise a route until the camera replies. Keep
  // the private invitation available, but never switch inputs on SDP alone.
  if (!sdp || (description.type==="answer" && !sdp.includes("a=candidate:")))
    throw new Error("No hay conexión local disponible. Probá otra red o los videos.");
  return sdp;
}

function supervise(pc:RTCPeerConnection, stop:AbortSignal, fail:(e:Error)=>void) {
  if (pc.connectionState==="connected") return;
  const timer = window.setTimeout(()=>{
    if (!stop.aborted && pc.connectionState!=="connected")
      fail(new Error("La red no enlazó los equipos. Usá el mismo Wi-Fi sin aislamiento o elegí los videos."));
  },15000);
  stop.addEventListener("abort",()=>clearTimeout(timer),{once:true});
}

export async function receiveCamera(stop:AbortSignal, update:(value:CameraLink)=>void, fail:(e:Error)=>void) {
  const pc = localPeer(stop,fail);
  const host = {room:crypto.randomUUID(), token:crypto.randomUUID()};
  const guest = crypto.randomUUID();
  pc.addTransceiver("video",{direction:"recvonly"});
  pc.ontrack = ({track})=>{
    if (track.kind!=="video" || stop.aborted) return;
    const stream = new MediaStream([track]);
    // A track and an ICE connection can both exist before a usable frame.
    // Keep the local film running until the decoder has real picture data.
    const probe=document.createElement("video");
    probe.muted=true;
    probe.playsInline=true;
    const lost=()=>{if (!stop.aborted) fail(new Error("No llega imagen del celular. Revisá el Wi-Fi o usá los videos."));};
    let timer=window.setTimeout(lost,16000);
    let ready=false;
    const releaseProbe=()=>{
      probe.onloadeddata=null;
      probe.pause();
      probe.srcObject=null;
    };
    probe.onloadeddata=()=>{
      if (stop.aborted || ready || !probe.videoWidth) return;
      ready=true;
      clearTimeout(timer);
      update({message:"Celular conectado · solo imagen",stream});
      releaseProbe();
    };
    track.onended=lost;
    track.onunmute=()=>{if (ready) clearTimeout(timer);};
    track.onmute=()=>{if (ready) {clearTimeout(timer);timer=window.setTimeout(lost,4000);}};
    stop.addEventListener("abort",()=>{clearTimeout(timer);releaseProbe();track.stop();},{once:true});
    probe.srcObject=stream;
    void probe.play().catch(()=>{if (!ready) lost();});
  };
  const sdp = await gather(pc,await pc.createOffer(),stop);
  if (stop.aborted) return;
  const link = await signal("create",host,await encode(sdp,guest),guest);
  let closed=false;
  const release = ()=>{
    if (closed) return;
    closed=true;
    void signal("close",host).catch(()=>{});
  };
  if (stop.aborted) { release(); return; }
  stop.addEventListener("abort",release,{once:true});
  const hint=sdp.includes("a=candidate:") ? "Mantené la pantalla encendida." : "La red local todavía no está confirmada.";
  update({message:"Escaneá este QR privado en 3 minutos. "+hint,qr:link.qr,link:link.link});
  const until = Date.now()+180000;
  while (!stop.aborted && Date.now()<until) {
    await new Promise(resolve=>setTimeout(resolve,1800));
    if (stop.aborted) return;
    const {packet}=await signal("status",host);
    if (stop.aborted) return;
    if (!packet) continue;
    release();
    update({message:"Recibiendo imagen…"});
    await pc.setRemoteDescription({type:"answer",sdp:await decode(packet,guest)});
    if (!stop.aborted) supervise(pc,stop,fail);
    return;
  }
  if (!stop.aborted) throw new Error("Venció el QR. Generá otro para volver a probar.");
}

export async function sendCamera(pair:Pair, facing:string, stop:AbortSignal,
  preview:(stream:MediaStream)=>void, connected:()=>void, fail:(error:Error)=>void) {
  const pc = localPeer(stop,fail,connected);
  const {packet} = await signal("offer",pair);
  if (stop.aborted || !packet) return;
  await pc.setRemoteDescription({type:"offer",sdp:await decode(packet,pair.token)});
  if (stop.aborted) return;
  const stream = await navigator.mediaDevices.getUserMedia({audio:false,video:{
    facingMode:{ideal:facing}, width:{ideal:1280}, height:{ideal:720}, frameRate:{ideal:24,max:30}
  }});
  const close = ()=>stream.getTracks().forEach(track=>track.stop());
  if (stop.aborted) { close(); return; }
  stop.addEventListener("abort",close,{once:true});
  preview(stream);
  const track = stream.getVideoTracks()[0];
  track.onended=()=>fail(new Error("Se cerró la cámara. Volvé a enlazarla desde cabina."));
  pc.addTrack(track,stream);
  const sdp=await gather(pc,await pc.createAnswer(),stop);
  if (stop.aborted) return;
  await signal("answer",pair,await encode(sdp,pair.token));
  if (!stop.aborted) supervise(pc,stop,fail);
}
