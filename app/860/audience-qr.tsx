import makeQR from "qrcode-generator";
import {useEffect,useMemo,useRef,useState} from "react";
import {TAROT_ROUTE} from "../860-multiversos/tarot-links";

export const FIRST_QR_SCENE=60;
export const CLIP_ENTRY_SCENE=64;
export const LAST_AUDIENCE_SCENE=86;
const focusSeconds=8;

const style = [
  // Match the large scene 60 QR. The padded versions use 92% of the box for the SVG.
  ".show-audience-qr{--tarot-room:min(80cqh,max(40cqh,100cqh - 4.5rem),48cqw - min(21cqw,25.875cqh));--tarot-size:var(--tarot-room);--qr-min:calc(var(--tarot-size) * 0.75 / 0.92);}",
  "@supports (width:round(down,60px,57px)){.show-audience-qr{--tarot-size:max(0.89 * var(--tarot-room),round(down,var(--tarot-room),57px));}}",
  ".show-audience-qr{position:absolute;right:4%;bottom:8.5%;width:max(clamp(60px,12%,122px),var(--qr-min));z-index:10;display:grid;gap:.4rem;transform:translateY(0);transition:width 1.2s ease,bottom 1.2s ease,transform 1.2s ease;pointer-events:none;}",
  ".show-audience-qr[data-qr-size=large]{bottom:50%;transform:translateY(50%);width:max(min(40%,52vh,425px),var(--qr-min));}",
  ".show-audience-qr a{display:block;line-height:0;padding:4%;background:#fff;border-radius:5px;box-shadow:0 8px 32px #02060b99;pointer-events:auto;}",
  ".show-audience-qr[data-focus=tarot]{transition-property:width,bottom,transform,right;}",
  // The film is centered at min(42cqw,51.75cqh). Leave a gap on both sides of the QR.
  ".show-audience-qr[data-qr-size=large][data-focus=clips]{--room:min(60cqw,80cqh,max(40cqh,100cqh - 4.5rem));width:var(--room);grid-template-columns:minmax(0,1fr);}",
  ".show-audience-qr[data-qr-size=large][data-focus=tarot]{right:1.25%;width:var(--tarot-size);grid-template-columns:minmax(0,1fr);}",
  // The public SVG already includes four white modules per edge (49 + 8 = 57).
  // Align to whole CSS pixels per module when that costs at most 11% of the available side.
  ".show-audience-qr[data-qr-size=large][data-focus] a{padding:0;border-radius:0;}",
  ".show-audience-qr[data-qr-size=large][data-focus] img{height:auto;}",
  "@supports (width:round(down,60px,57px)){.show-audience-qr[data-qr-size=large][data-focus=clips]{width:max(0.89 * var(--room),round(down,var(--room),57px));}}",
  ".show-audience-qr img{display:block;width:100%;aspect-ratio:1;object-fit:contain;image-rendering:pixelated;}",
  ".show-audience-qr p{margin:0;text-align:center;color:#faf2e6;padding:.3em .5em;background:#080e19de;border-radius:4px;font:600 clamp(.72rem,1.6vw,1.4rem)/1.2 system-ui,sans-serif;}",
  ".show-audience-qr[data-qr-size=corner] p{display:none;}",
  "@media(prefers-reduced-motion:reduce){.show-audience-qr{transition:none}}",
].join("");

export function AudienceQr({deck,session,scene,clock,beginsAt,paused,clipsOpen,messages}:{
  deck:string;session:string;scene:number;clock:AudioContext;beginsAt:number;paused:boolean;clipsOpen:boolean;messages?:string;
}) {
  const query="?s="+encodeURIComponent(deck)+"&live="+encodeURIComponent(session);
  // AudienceQr receives the visible number, not the stable cue ID.
  const videoFirst=scene>=CLIP_ENTRY_SCENE && scene<=LAST_AUDIENCE_SCENE;
  const url=videoFirst ? "/860/grabar?live="+encodeURIComponent(session)+(messages?"&s="+encodeURIComponent(messages):"") : TAROT_ROUTE+query;
  const source=useMemo(()=>{
    const code=makeQR(8,"M");code.addData(new URL(url,window.location.origin).href);code.make();
    return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(code.createSvgTag({cellSize:6,margin:24,scalable:true}));
  },[url]);
  const [image,setImage]=useState<string|null>(null);
  const ready=image===source;
  const [now,setNow]=useState(clock.currentTime);
  const mayFeature=scene===FIRST_QR_SCENE || scene===CLIP_ENTRY_SCENE || scene===72 || scene===81;
  const focus=useRef({scene,clock,beginsAt,clipsOpen,ready,start:Math.max(beginsAt,clock.currentTime)});
  const prior=focus.current;
  if(prior.scene!==scene||prior.clock!==clock||prior.beginsAt!==beginsAt||
    (ready && !prior.ready) || (scene===CLIP_ENTRY_SCENE && clipsOpen && !prior.clipsOpen)) {
    focus.current={scene,clock,beginsAt,clipsOpen,ready,start:Math.max(beginsAt,clock.currentTime)};
  }
  const start=focus.current.start;
  const large=mayFeature && (!ready || Math.max(0,now-start)<focusSeconds);
  useEffect(()=>{
    setNow(clock.currentTime);
    if(!mayFeature||paused||!ready)return;
    const timer=window.setInterval(()=>{
      const stamp=clock.currentTime;
      setNow(stamp);
      if(stamp-start>=focusSeconds)clearInterval(timer);
    },140);
    return ()=>clearInterval(timer);
  },[mayFeature,paused,clock,start,ready]);
  return <aside className="show-audience-qr" data-qr-size={large?"large":"corner"} data-qr-scene={scene===FIRST_QR_SCENE?"portrait":undefined}
    data-focus={scene===FIRST_QR_SCENE?"tarot":scene===CLIP_ENTRY_SCENE?"clips":undefined} data-clips-open={clipsOpen}>
    <style>{style}</style>
    <a data-qr-kind="audience" href={url} target="_blank" rel="noreferrer"
      aria-label={videoFirst?"Grabar 5 segundos para la sala":clipsOpen?"Tarot, video o mensaje a la sala":"Sacar una carta del Tarot Argentino"}>
      <img key={source} src={source} onLoad={()=>setImage(source)} width={340} height={340} alt="QR del público de 860" />
    </a>
    {large && <p>{videoFirst && !clipsOpen ? "Abriendo la recepción de clips" : scene===72 && clipsOpen ? "¿Qué te gustaría mostrarle a la sala?" : scene===81 && clipsOpen ? "Tu video de cinco segundos" : scene===CLIP_ENTRY_SCENE ? clipsOpen ? "Grabá cinco segundos para la obra" : "Abriendo la recepción de clips" : "Sacá una carta del Tarot Argentino"}</p>}
  </aside>;
}
