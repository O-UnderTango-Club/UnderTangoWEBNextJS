import {useCallback,useEffect,useRef,useState} from "react";
import {CLIP_EFFECTS,clipRequest,ClipRequestError,type AudienceClip,type ClipEffect,type StageClip} from "./audience-clips";
import {type Host} from "./coda-ballot";
import {ClipPreview} from "./clip-preview";

type ClipQueue = {open:boolean;queue:string[]};
const closed:ClipQueue = {open:false,queue:[]};

export function useAudienceClipHost(host:Host|null, eligible:boolean) {
  const desired = useRef(eligible);
  const wake = useRef(() => {});
  const [state,setState] = useState<ClipQueue>(closed);
  const [issue,setIssue] = useState(false);
  useEffect(() => {
    desired.current = eligible;
    wake.current();
  },[eligible]);

  useEffect(() => {
    setState(closed);
    setIssue(false);
    if (!host) return;
    const {session,hostToken} = host;
    let alive = true, opened = false, timer = 0, busy = false, again = false;
    const fields = {hostToken};
    const close = () => clipRequest(session,"close",fields,{keepalive:true});

    async function sync() {
      clearTimeout(timer);
      if (!alive) return;
      if (busy) {again = true;return;}
      busy = true;
      let delay = 0;
      try {
        if (desired.current) {
          opened = true;
          const next = await clipRequest<ClipQueue>(session,"open",fields);
          if (alive && desired.current) {setState(next);setIssue(false);delay = 3900;}
        } else {
          setState(closed);
          setIssue(false);
          if (opened) {await close();opened = false;}
        }
      } catch {
        if (alive) {setState(closed);setIssue(desired.current);delay = 5200;}
      } finally {
        busy = false;
        if (!alive) {
          if (opened) void close().catch(() => {});
        } else if (again || delay) {
          timer = window.setTimeout(sync,again ? 0 : delay);
        }
        again = false;
      }
    }
    wake.current = () => void sync();
    void sync();
    const leave = () => {if (opened) void close().catch(() => {});};
    window.addEventListener("pagehide",leave);
    return () => {
      alive = false;
      clearTimeout(timer);
      window.removeEventListener("pagehide",leave);
      wake.current = () => {};
      if (!busy) leave();
    };
  },[host]);

  return {open:eligible && state.open,queue:state.queue,issue,refresh:() => wake.current()};
}

export function AudienceClipDesk({host,state,projecting,queued,project,approve,discardApproved,cut}:{
  host:Host;state:ReturnType<typeof useAudienceClipHost>;projecting:boolean;queued:number;
  project:(clip:StageClip)=>void;approve:(clip:StageClip)=>void;discardApproved:()=>void;cut:()=>void;
}) {
  const [selected,setSelected] = useState<AudienceClip|null>(null);
  const [ready,setReady] = useState(false);
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const [effect,setEffect] = useState<ClipEffect>("ascii");
  const calls = useRef<AbortController|null>(null);
  const {queue,open,issue,refresh} = state;

  useEffect(() => () => calls.current?.abort(),[]);
  useEffect(() => {
    if (selected && !queue.includes(selected.id)) {
      setSelected(null);
      setReady(false);
    }
  },[queue,selected]);

  async function read(clip:string) {
    if (calls.current) return;
    const request = new AbortController();
    calls.current = request;
    setBusy(true);
    setNotice("");
    setSelected(null);
    setReady(false);
    try {
      const next = await clipRequest<AudienceClip>(host.session,"read",{clip,hostToken:host.hostToken},{signal:request.signal});
      if (!request.signal.aborted) setSelected(next);
    } catch (error) {
      if (!request.signal.aborted) {
        setNotice(error instanceof ClipRequestError ? error.message : "No se pudo abrir el clip.");
        refresh();
      }
    } finally {
      if (!request.signal.aborted) setBusy(false);
      if (calls.current === request) calls.current = null;
    }
  }

  async function finish(action:"now"|"queue"|"discard") {
    if(!selected||calls.current||!open||(action!=="discard"&&!ready)||
      (action==="now"&&projecting)||(action==="queue"&&queued>=8))return;
    const {id,frames} = selected;
    const request = new AbortController();
    calls.current = request;
    setSelected(null);
    setReady(false);
    setBusy(true);
    setNotice("");
    try {
      await clipRequest(host.session,"discard",{clip:id,hostToken:host.hostToken},{signal:request.signal});
      if(!request.signal.aborted && action!=="discard") {
        const clip={id,frames,effect};
        if(action==="now")project(clip);else approve(clip);
      }
    } catch (error) {
      if (!request.signal.aborted) setNotice(error instanceof ClipRequestError ? error.message : "No se pudo confirmar el clip. Reintentá.");
    } finally {
      if (!request.signal.aborted) {setBusy(false);refresh();}
      if (calls.current === request) calls.current = null;
    }
  }

  return <section className="clip-desk" aria-label="Clips del público" style={{padding:".9rem 0",borderBottom:"1px solid #393944"}}>
    <h3 style={{margin:"0 0 .4rem",fontSize:"1rem"}}>Clips del público</h3>
    {projecting && <button type="button" onClick={cut}>Cortar proyección del clip</button>}
    {queued>0 && <p><span>{queued} en la cola de proyección. </span><button type="button" onClick={discardApproved}>Vaciar aprobadas</button></p>}
    <p aria-live="polite" style={{margin:".4rem 0"}}>
      {issue ? "Envío de clips fuera de línea. Reintentando…" : !open ? "Abriendo la cámara del público…"
        : queue.length === 0 ? "Esperando tomas." : queue.length === 1 ? "1 toma en espera." : queue.length + " tomas en espera."}
    </p>
    {open && <div style={{display:"flex",flexWrap:"wrap",gap:".4rem"}}>
      {queue.map((id,i) => <button type="button" key={id} disabled={busy || selected?.id === id} onClick={() => void read(id)}>
        Revisar toma {i + 1}
      </button>)}
    </div>}
    {selected && open && <div>
      <ClipPreview key={selected.id} frames={selected.frames} label="Vista previa privada de cabina"
        onReady={() => setReady(true)} onError={() => {setReady(false);setNotice("La imagen no se pudo leer.");}} />
      <label style={{display:"flex",alignItems:"center",gap:".5rem",marginBottom:".4rem"}}>Efecto
        <select value={effect} onChange={event => setEffect(event.currentTarget.value as ClipEffect)}>
          {Object.entries(CLIP_EFFECTS).map(([id,label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <div style={{display:"flex",flexWrap:"wrap",gap:".4rem"}}>
        <button type="button" disabled={!ready||busy||queued>=8} onClick={() => void finish("queue")}>Aprobar para proyectar</button>
        <button type="button" disabled={!ready||busy||projecting} onClick={() => void finish("now")}>Proyectar ahora</button>
        <button type="button" disabled={busy} onClick={() => void finish("discard")}>Descartar</button>
      </div>
    </div>}
    {busy && <p role="status">Preparando toma…</p>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}

export function useAudienceClipPlayback(session:string|null,paused:boolean){
  const [current,setCurrent]=useState<StageClip|null>(null);
  const [approved,setApproved]=useState<StageClip[]>([]);
  const next=useRef(0);
  const cut=useCallback(()=>{
    next.current=performance.now()+14000;
    setCurrent(null);
  },[]);
  const complete=useCallback((id:string)=>{
    next.current=performance.now()+14000;
    setCurrent(clip=>clip?.id===id?null:clip);
  },[]);
  const approve=useCallback((clip:StageClip)=>setApproved(queue=>queue.length<8?[...queue,clip]:queue),[]);
  const clear=useCallback(()=>setApproved([]),[]);

  useEffect(()=>{setCurrent(null);setApproved([]);next.current=0;},[session]);
  useEffect(()=>{
    if(!session||paused||current||approved.length===0)return;
    const timer=window.setTimeout(()=>{
      setCurrent(approved[0]);
      setApproved(queue=>queue.slice(1));
    },Math.max(750,next.current-performance.now()));
    return ()=>clearTimeout(timer);
  },[session,paused,current,approved]);

  return {current:session?current:null,queued:approved.length,project:setCurrent,cut,complete,approve,clear};
}
