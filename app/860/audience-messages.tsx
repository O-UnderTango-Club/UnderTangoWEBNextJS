import {useEffect,useRef,useState} from "react";
import {clipRequest} from "../860-multiversos/audience-clips";
import type {Host} from "../860-multiversos/coda-ballot";
import {keyboardGesture} from "../860-multiversos/midi-projection";
import {useProjectionSignals} from "../8602/projection-signals";

export type StageMessage={id:string;text:string};
type Queue={items:StageMessage[]};

export function MessageDesk({host,show,active}:{host:Host;show:(item:StageMessage|null)=>void;active:boolean}){
  const [items,setItems]=useState<StageMessage[]>([]);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const version=useRef(0);
  const {session,hostToken}=host;
  useEffect(()=>{
    const abort=new AbortController();
    let timer=0;
    const poll=async()=>{
      const pending=version.current;
      try{
        const queue=await clipRequest<Queue>(session,"messages",{hostToken},{signal:abort.signal});
        if(!abort.signal.aborted && pending===version.current){
          setItems(queue.items);setNotice("");
        }
      }catch{
        if(!abort.signal.aborted)setNotice("Esperando conexión con la sala…");
      }
      if(!abort.signal.aborted)timer=window.setTimeout(poll,4100);
    };
    void poll();
    return ()=>{abort.abort();version.current++;window.clearTimeout(timer);};
  },[hostToken,session]);
  async function review(item:StageMessage,project:boolean){
    if(busy)return;
    setBusy(true);
    const id=++version.current;
    try{
      const queue=await clipRequest<Queue>(session,"removeMessage",{hostToken,clip:item.id});
      if(id===version.current){
        setItems(queue.items);setNotice("");
        if(project)show(item);
      }
    }catch{if(id===version.current)setNotice("El mensaje venció o se perdió la conexión.");}
    finally{if(id===version.current){version.current++;setBusy(false);}}
  }
  return <section aria-label="Mensajes para revisar" style={{maxWidth:"34rem",maxHeight:"14rem",overflow:"auto"}}>
    <strong>Mensajes · {items.length}</strong>
    {active && <button type="button" onClick={()=>show(null)}>Quitar de escena</button>}
    {notice && <p role="status">{notice}</p>}
    {items.map(item=><div key={item.id} style={{paddingBlock:6,borderTop:"1px solid #54718c"}}>
      <p style={{overflowWrap:"anywhere",margin:4}} dir="auto">{item.text}</p>
      <button type="button" disabled={busy||active} onClick={()=>void review(item,true)}>Proyectar 8 s</button>
      <button type="button" disabled={busy} onClick={()=>void review(item,false)}>Descartar</button>
    </div>)}
  </section>;
}

export function MessageProjection({message,paused,done}:{message:StageMessage;paused:boolean;done:()=>void}){
  const ref=useRef<HTMLDivElement>(null);
  const signals=useProjectionSignals();
  const controls=useRef({paused,done});
  controls.current={paused,done};
  useEffect(()=>{
    const line=ref.current;
    if(!line)return;
    const quiet=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage=line.parentElement;
    let last=performance.now(),age=0,frame=0;
    const paint=(now:number)=>{
      const delta=(now-last)/1000;last=now;
      if(!controls.current.paused){
        age+=delta;
        if(age>=8){controls.current.done();return;}
        const key=keyboardGesture(signals.midi,now,3.5);
        const energy=Math.min(1,signals.current.rms*3+key.strength*.8);
        const hue=194+(key.note%12)*6;
        const opacity=Math.max(0,Math.min(1,age/.7,(8-age)/1.3));
        line.style.opacity=String(opacity);
        line.style.transform="translateY("+ (quiet?0:Math.sin(age*.85)*3-key.strength*7)+"%) scale("+(quiet?1:1+.035*energy)+")";
        line.style.textShadow="0 .04em .16em #010711, 0 0 "+(.22+energy*.8)+"em hsl("+hue+" 94% 69%)";
        stage?.style.setProperty("--word-glow","hsla("+hue+",88%,63%,"+(opacity*(.08+.18*energy))+")");
      }
      frame=requestAnimationFrame(paint);
    };
    frame=requestAnimationFrame(paint);
    return ()=>{cancelAnimationFrame(frame);stage?.style.removeProperty("--word-glow");};
  },[signals]);
  return <div ref={ref} data-stage-words="" dir="auto" style={{position:"absolute",left:"7%",bottom:"16%",width:"71%",zIndex:9,pointerEvents:"none",
    font:"italic 500 clamp(1.2rem,3.8vw,5.2rem)/1.12 Georgia,serif",textAlign:"center",color:"#fffaf0",textWrap:"balance",
    background:"radial-gradient(ellipse,#030b18a8,transparent 75%)",overflowWrap:"anywhere",opacity:0}}>
    <style>{".zero-stage:has(> [data-stage-words]) .audience-projection::after{content:'';position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 9vw var(--word-glow);}"}</style>
    {message.text}
  </div>;
}
