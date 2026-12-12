"use client";
import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {ClipPreview} from "../860-multiversos/clip-preview";
import type {AudienceClip as Clip} from "../860-multiversos/audience-clips";
import {ACTIVE_SCORE} from "../860-multiversos/show-score";

type Mode="off"|"manual"|"auto";
type Snapshot={mode:Mode;queue:string[];active:Clip[];review:Clip|null;issue:string;ready:boolean};
const blank:Snapshot={mode:"off",queue:[],active:[],review:null,issue:"",ready:false};
type Action="manual"|"auto"|"off"|"clear"|"cut"|"view"|"project"|"discard"|"cancel"|"end";
type Control=(op:Action,id?:string)=>void;

// One host per run. Only the session ID goes into the QR. Neither the secret nor the takes are persisted.
export function useScreening(eligible:boolean,paused:boolean) {
  const [session,setSession]=useState("");
  const [view,render]=useState<Snapshot>(blank);
  const control=useRef<Control>(()=>{});
  const hold=useRef(paused);
  hold.current=paused;
  useEffect(()=>{
    if(!eligible){setSession("");render(blank);return;}
    const key={session:crypto.randomUUID(),hostToken:crypto.randomUUID()};
    setSession(key.session);
    let state:Snapshot={...blank,mode:"manual"};
    let disposed=false, busy=false, pending=false, created=false, confirmed:Mode|null=null, version=0;
    let clear=false, review="", timer=0;
    const removed=new Set<string>();
    function publish(patch:Partial<Snapshot>) {
      state={...state,...patch};
      if(!disposed) render(state);
    }
    async function send<T>(action:string,extra:object={},keepalive=false):Promise<T>{
      const result=await fetch("/api/8602-clips",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...key,action,...extra}),cache:"no-store",keepalive,signal:AbortSignal.timeout(11500)});
      if(!result.ok)throw new Error(String(result.status));
      return result.json();
    }
    const close=()=>send("set",{open:false,auto:false},true).catch(()=>{});
    const leave=()=>{if(created)void close();};
    const load=(id:string,auto:boolean)=>send<Clip>("read",{id,auto});
    async function sync(){
      clearTimeout(timer);
      if(disposed)return;
      if(busy){pending=true;return;}
      busy=true;
      let delay=1250;
      const stamp=version;
      const current=()=>!disposed && stamp===version;
      try{
        if(!created){await send("create");created=true;if(!current())return;}
        const mode=state.mode, auto=mode==="auto";
        if(clear && confirmed===mode && mode!=="off"){
          await send("clear");if(!current())return;clear=false;removed.clear();
        }
        const change=confirmed!==mode;
        const answer=await send<{queue:string[];auto:boolean;open:boolean}>(change?"set":"renew",{open:mode!=="off",auto});
        if(!current()){confirmed=null;return;}
        if(answer.open!==(mode!=="off") || answer.auto!==auto || !Array.isArray(answer.queue))throw Error("window");
        confirmed=mode;
        if(mode==="off"){publish({ready:true,issue:""});return;}
        // A finished take can never re-enter while its removal is travelling to the server.
        const queue=answer.queue.filter(id=>!removed.has(id));
        publish({ready:true,issue:"",queue,review:state.review&&queue.includes(state.review.id)?state.review:null});
        if(auto&&!hold.current){
          const next=queue.filter(id=>!state.active.some(c=>c.id===id)).slice(0,Math.max(0,3-state.active.length));
          if(next.length){
            const added=await Promise.all(next.map(id=>load(id,true)));
            if(!current())return;
            const active=[...state.active,...added.filter(c=>!removed.has(c.id))].slice(0,3);
            publish({active});
          }
        }else if(!auto && review && !state.review){
          const id=review;
          if(queue.includes(id)){
            const clip=await load(id,false);
            if(current() && review===id&&!removed.has(id))publish({review:clip});
          }
          if(review===id)review="";
        }
        if(!current())return;
        for (const id of [...removed]){
          if(answer.queue.includes(id)){
            try {await send("discard",{id,auto});}
            catch(e){if(!(e instanceof Error&&e.message==="404"))throw e;}
          }
          if(!current())return;
          removed.delete(id);
        }
      }catch{
        if(current()){
          confirmed=null;
          publish({ready:false,issue:"Sin conexión con la recepción. Reintentando…"});
          delay=3000;
        }
      }finally{
        busy=false;
        if(disposed){if(created)void close();}
        else if(pending){pending=false;timer=window.setTimeout(sync,0);}
        else if(state.mode!=="off"||!state.ready)timer=window.setTimeout(sync,delay);
      }
    }
    control.current=(op,id)=>{
      if(disposed)return;
      if(op==="off"||op==="manual"||op==="auto"||op==="clear"){
        version++;review="";removed.clear();
        clear=op==="clear";
        if(!clear)confirmed=null;
        publish({...blank,mode:op==="clear"?state.mode:op});
      }else if(op==="view" && state.mode==="manual" && id){
        review=id;publish({review:null});
      }else if(op==="project" && state.mode==="manual" && state.review && !state.active.length && state.queue.includes(state.review.id)){
        publish({active:[state.review],review:null});
      }else if(op==="cancel"){review="";publish({review:null});return;}
      else if(op==="cut"||op==="discard"||op==="end"){
        if(op==="cut")state.active.forEach(c=>removed.add(c.id));
        else if(id)removed.add(id);
        publish({active:state.active.filter(c=>!removed.has(c.id)),queue:state.queue.filter(v=>!removed.has(v)),
          review:state.review&&removed.has(state.review.id)?null:state.review});
      }
      void sync();
    };
    window.addEventListener("pagehide",leave);
    const start=window.setTimeout(sync,0);
    return ()=>{disposed=true;control.current=()=>{};window.removeEventListener("pagehide",leave);clearTimeout(start);clearTimeout(timer);if(!busy&&created)void close();};
  },[eligible]);
  return {session,view,do:(op:Action,id?:string)=>control.current(op,id)};
}
type Desk=ReturnType<typeof useScreening>;

function ClipButtons({desk}:{desk:Desk}) {
  const {mode,review,queue,active,issue,ready}=desk.view;
  const auto=mode==="auto", open=mode!=="off";
  const waiting=queue.filter(id=>!active.some(c=>c.id===id));
  const [seen,setSeen]=useState("");
  return <div className="piloto-clips">
    <strong>Videos del público · {open?(auto?"Automático":"Manual"):"Cerrado"}</strong>
    <p role="status">{issue || (!ready?"Actualizando recepción…":open?active.length+" en pantalla · "+waiting.length+" en espera":"Recepción detenida")}</p>
    <div>
      {open && <button type="button" aria-pressed={auto} onClick={()=>desk.do(auto?"manual":"auto")}>{auto?"Volver a manual":"Activar proyección automática"}</button>}
      {open && <button disabled={!active.length} onClick={()=>desk.do("cut")}>Cortar pantalla</button>}
      {open && <button onClick={()=>desk.do("clear")}>Vaciar cola</button>}
      <button onClick={()=>desk.do(open?"off":"manual")}>{open?"Cerrar y parar":"Abrir en manual"}</button>
    </div>
    <small>{open?"Cambiar de modo o cerrar retira las tomas y vacía la cola. ":""}Solo en esta prueba, sin mosaico final.</small>
    {!auto && open && waiting.length>0 && !review && <button disabled={!ready} onClick={()=>desk.do("view",waiting[0])}>Revisar primera toma</button>}
    {review && <div><ClipPreview key={review.id} label="Vista privada de cabina" frames={review.frames} onReady={()=>setSeen(review.id)}/>
      <button disabled={!!active.length||seen!==review.id||!ready} onClick={()=>desk.do("project")}>Proyectar ahora</button>
      <button onClick={()=>desk.do("discard",review.id)}>Descartar</button>
      <button onClick={()=>desk.do("cancel")}>Volver</button>
    </div>}
    {ready && open && <a href={"/8602/grabar?live="+desk.session} target="_blank" rel="noopener noreferrer">Abrir como público ↗</a>}
  </div>;
}

declare global {interface Window { b860?: boolean }}
const picks = [[64,"Videos"],[78,"Clímax"],[79,"Cristal"],[80,"Papel"],[87,"Antesala"],[88,"Piano"],[94,"Penumbra"],[107,"Gracias"]] as const;
export function PilotBar({desk,scene,go,ready,canStart,paused,cam,pause,stop,toggleCam,clock,beginsAt}:{
  desk:Desk;scene:number|null;go:(n:number)=>void;ready:boolean;canStart:boolean;paused:boolean;cam:boolean;
  pause:()=>void;stop:()=>void;toggleCam:()=>void;clock:AudioContext|null;beginsAt:number;
}){
  const [b,setB]=useState(true),[large,setLarge]=useState(false),[show,setShow]=useState(false);
  const [time,setTime]=useState(0);
  const active=scene!==null&&scene>=64&&scene<=86;
  useLayoutEffect(()=>{window.b860=b;document.body.classList.toggle("respira",b);
    return ()=>{document.body.classList.remove("respira");delete window.b860;};},[b]);
  useEffect(()=>{document.body.classList.toggle("amplia",large);const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){setLarge(false);setShow(false);}};
    window.addEventListener("keydown",key);return ()=>{document.body.classList.remove("amplia");window.removeEventListener("keydown",key)};},[large]);
  useEffect(()=>{if(!clock)return;const sync=()=>setTime(Math.floor(Math.max(0,clock.currentTime-beginsAt)));sync();const interval=setInterval(sync,450);return()=>clearInterval(interval)},[clock,beginsAt]);
  return <div id="barra">
    <div><b>860₂ · ENSAYO</b>
      <button id="actual" aria-pressed={!b} onClick={()=>setB(false)}>A · Original</button>
      <button id="prueba" aria-pressed={b} onClick={()=>setB(true)}>B · Respiración</button>
      <span id="status">{scene===null?"Elegí 78 para empezar · Tocá A–K":scene+" · "+ACTIVE_SCORE[scene]?.title+" · "+time+" s"}</span>
      <button id="pausa" disabled={ready} onClick={pause}>{paused?"Seguir":"Pausa"}</button>
      <button id="fin" onClick={stop} disabled={ready}>Detener</button>
      <button id="cam" aria-pressed={cam} onClick={toggleCam}>Cámara</button>
      <button id="ver" onClick={()=>setLarge(!large)}>{large?"Cabina":"Ampliar"}</button>
    </div>
    <div><nav id="nav" aria-label="Saltar a una escena">{picks.map(([n,name])=><button key={n} data-n={n} aria-pressed={scene===n} disabled={!canStart} onClick={e=>{e.currentTarget.blur();go(n)}}>{n} {name}</button>)}</nav>
    {active?<button id="abrirClips" aria-expanded={show} onClick={()=>setShow(!show)}>Clips · {desk.view.mode==="auto"?"Auto":desk.view.mode==="manual"?"Manual":"Cerrado"} · {desk.view.queue.length}</button>:<small>Teclas A–K · Sesión separada</small>}
    </div>
    {active && show && <aside aria-label="Proyección de videos"><ClipButtons desk={desk}/></aside>}
  </div>;
}
