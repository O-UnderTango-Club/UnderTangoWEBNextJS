"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {ClipPreview} from "../860-multiversos/clip-preview";
import type {AudienceClip as Clip} from "../860-multiversos/audience-clips";
import {CLIP_EFFECTS,type ClipEffect,type StageClip} from "../860-multiversos/audience-clips";
import type {useAudienceClipPlayback} from "../860-multiversos/audience-clip-host";
import {AudienceClipProjection} from "./audience-clip-projection";

type Mode="off"|"manual"|"auto";
type Snapshot={mode:Mode;queue:string[];active:(Clip & {effect?:ClipEffect})[];review:Clip|null;issue:string;ready:boolean};
const blank:Snapshot={mode:"off",queue:[],active:[],review:null,issue:"",ready:false};
type Action="manual"|"auto"|"off"|"clear"|"cut"|"view"|"project"|"discard"|"cancel"|"end";
type Control=(op:Action,id?:string,effect?:ClipEffect)=>void;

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
    control.current=(op,id,effect)=>{
      if(disposed)return;
      if(op==="off"||op==="manual"||op==="auto"||op==="clear"){
        version++;review="";removed.clear();
        clear=op==="clear";
        if(!clear)confirmed=null;
        publish({...blank,mode:op==="clear"?state.mode:op});
      }else if(op==="view" && state.mode==="manual" && id){
        review=id;publish({review:null});
      }else if(op==="project" && state.mode==="manual" && state.review && (!id || id===state.review.id) && !state.active.length && state.queue.includes(state.review.id)){
        publish({active:[effect?{...state.review,effect}:state.review],review:null});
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
  return {session,view,do:(op:Action,id?:string,effect?:ClipEffect)=>control.current(op,id,effect)};
}
type Desk=ReturnType<typeof useScreening>;


type Playback=ReturnType<typeof useAudienceClipPlayback>;

// Fixed looks are opt-in. With the default setting both manual and automatic
// takes go through the same score-driven projection in the caller.
export function ManualProjection({desk,clock,paused}:{desk:Desk;clock:AudioContext|null;paused:boolean}) {
  const clip=desk.view.active[0];
  if(desk.view.mode!=="manual" || !clip?.effect)return null;
  return <FixedLook key={clip.id} clip={clip as StageClip} desk={desk} clock={clock} paused={paused}/>;
}
function FixedLook({clip,desk,clock,paused}:{clip:StageClip;desk:Desk;clock:AudioContext|null;paused:boolean}) {
  const [left,setLeft]=useState(3);
  const finish=useRef(desk.do);
  finish.current=desk.do;
  const complete=useCallback((id:string)=>{
    if(left>1)setLeft(left-1);
    else finish.current("end",id);
  },[left]);
  return <div className="sala-manual" data-clip-id={clip.id} data-turns={left} aria-hidden="true">
    <style>{".sala-manual{pointer-events:none;position:absolute;z-index:8;top:49%;left:5%;width:min(46cqw,78cqh);aspect-ratio:4/3;transform:translateY(-50%)}.sala-manual>.audience-clip-stage canvas{width:100%!important;max-height:100%!important}.sala-manual span{position:absolute;z-index:9;top:4%;left:4%;background:#060911d9;color:#fff;font:bold clamp(16px,4cqh,48px)/1 system-ui;border-radius:50%;padding:.24em .45em}"}</style>
    <AudienceClipProjection key={left} clip={clip} clock={clock} paused={paused} onFinish={complete}/>
    <span>{left}</span>
  </div>;
}

export function ClipDesk({desk,playback}:{desk:Desk;playback:Playback}) {
  const {mode,review,queue,active,issue,ready}=desk.view;
  const auto=mode==="auto", open=mode!=="off";
  const waiting=queue.filter(id=>!active.some(clip=>clip.id===id));
  const [seen,setSeen]=useState("");
  const [error,setError]=useState("");
  const [effect,setEffect]=useState<ClipEffect|"">("");
  const choose=(id:string)=>{
    setSeen("");setEffect("");setError("");desk.do("view",id);
  };
  const canUse=!!review && mode==="manual" && seen===review.id && ready && queue.includes(review.id);
  const reserve=()=>{
    if(!review||!canUse)return;
    playback.remember({...review,effect:effect||"sequence"});
    desk.do("discard",review.id);
  };
  return <section className="sala-clips clip-desk" aria-label="Clips del público">
    <style>{".sala-clips.clip-desk{display:grid;gap:.45rem;border-bottom:1px solid #393944;min-width:0;padding:.65rem 0!important}.sala-clips.clip-desk :is(h3,p){margin:0}.sala-clips.clip-desk h3{font-size:1rem}.sala-clips.clip-desk .sala-acciones{display:flex;flex-wrap:wrap;gap:.4rem}.zero-controls .sala-clips.clip-desk button{width:auto;min-height:2rem;white-space:normal;padding:.4rem .55rem;font-size:.81rem}.sala-clips.clip-desk select{max-width:100%;display:block;width:100%;margin:.35rem 0 .5rem;padding:.38rem;background:#171b25;color:#fff;border:1px solid #535d76;border-radius:.32rem}.sala-clips.clip-desk a{color:#bcdefc;text-decoration:underline}.sala-clips.clip-desk small{line-height:1.35}.sala-clips.clip-desk button[aria-pressed=true]{border-color:#eab17c}"}</style>
    <h3>Clips del público · {open?(auto?"Automático":"Manual"):"Cerrado"}</h3>
    <p role="status">{issue || (!ready?"Actualizando recepción…":open?active.length+" en pantalla · "+waiting.length+" en espera":"Recepción detenida")}</p>
    <div className="sala-acciones">
      <button type="button" aria-pressed={auto} disabled={!open} onClick={()=>desk.do(auto?"manual":"auto")}>{auto?"Volver a manual":"Activar proyección automática"}</button>
      <button type="button" disabled={!active.length} onClick={()=>desk.do("cut")}>Cortar pantalla</button>
      <button type="button" disabled={!open} onClick={()=>desk.do("clear")}>Vaciar cola</button>
      <button type="button" disabled={!open} onClick={()=>desk.do("off")}>Cerrar y parar</button>
      {!open && <button type="button" onClick={()=>desk.do("manual")}>Abrir en manual</button>}
    </div>
    {open && <small>Cambiar de modo o cerrar retira las tomas y vacía la cola. Solo las tomas reservadas pasan al cierre.</small>}
    {playback.portraits.length>0 && <small>Reservadas para el cierre · {playback.portraits.length}</small>}
    {ready && open && desk.session && <a href={"/860/grabar?live="+desk.session} target="_blank" rel="noopener noreferrer">Abrir como público ↗</a>}
    {mode==="manual" && waiting.length>0 && !review && <div className="sala-acciones">
      {waiting.map((id,index)=><button key={id} type="button" disabled={!ready} onClick={()=>choose(id)}>{index===0?"Revisar primera toma":"Revisar toma "+(index+1)}</button>)}
    </div>}
    {mode==="manual" && review && <div>
      <ClipPreview key={review.id} label="Vista privada de cabina" frames={review.frames}
        onReady={()=>{setSeen(review.id);setError("");}} onError={()=>{setSeen("");setError("No se pudo leer la toma.");}}/>
      {error && <p role="status">{error}</p>}
      <label>Efecto
        <select value={effect} onChange={e=>setEffect(e.currentTarget.value as ClipEffect|"")}>
          <option value="">Cámara de la escena</option>
          {Object.entries(CLIP_EFFECTS).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <div className="sala-acciones">
        <button type="button" disabled={!canUse||!!active.length} onClick={()=>desk.do("project",review.id,effect||undefined)}>Proyectar ahora</button>
        <button type="button" disabled={!canUse} onClick={reserve}>Reservar para el cierre</button>
        <button type="button" onClick={()=>desk.do("discard",review.id)}>Descartar</button>
        <button type="button" onClick={()=>desk.do("cancel")}>Volver</button>
      </div>
    </div>}
  </section>;
}
