"use client";

import { useEffect, useRef, useState } from "react";

const beat = 600;
const questions = [
  ["solo","Practicar sin pareja","Solo practice","Treinar sem par"],
  ["ritmo","Seguir el ritmo","Keeping time","Seguir o ritmo"],
  ["pago","Otro medio de pago","Other payment options","Outro meio de pagamento"],
  ["precio","El precio","Price","Preço"],
  ["video","Prefiero video","I prefer video","Prefiro vídeo"],
  ["idioma","Otro idioma","Another language","Outro idioma"],
  ["despues","Quizás más adelante","Maybe later","Talvez depois"]
];
function event(key: string) {
  document.dispatchEvent(new CustomEvent("ut:shop", { detail: key }));
}
const pill = {fontSize:14,borderRadius:18,padding:"7px 12px",color:"#def4ea",background:"transparent",border:"1px solid #547a6b",cursor:"pointer"};
const btn = {border:"none",borderRadius:9,padding:"13px 18px",background:"#a6f1ce",color:"#102b20",fontWeight:700,fontSize:16,cursor:"pointer",touchAction:"manipulation" as const};
export default function Pulso() {
  const [lang, setLang] = useState(0);
  const t = (es:string,en:string,pt:string) => [es,en,pt][lang];
  const [phase,setPhase] = useState<"idle"|"play"|"tap"|"done"|"late">("idle");
  const [pulse,setPulse] = useState(0);
  const [delta,setDelta] = useState(0);
  const start = useRef(0);
  const frame = useRef(0);
  const audio = useRef<AudioContext|null>(null);
  const round = useRef(0);
  const attempts = useRef(0);
  const stop = () => {
    ++round.current;
    cancelAnimationFrame(frame.current);
    const ctx = audio.current;
    audio.current=null;
    if(ctx) void ctx.close().catch(()=>{});
  };
  useEffect(()=>{
    const locale = navigator.language.split("-")[0];
    setLang(locale==="en"?1:locale==="pt"?2:0);
    const hidden=()=>{if(document.hidden && start.current){stop();start.current=0;setPhase("idle");}};
    document.addEventListener("visibilitychange",hidden);
    const observer=typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting && entry.intersectionRatio>=0.5) {
        const key=entry.target.getAttribute("data-shop-view");
        if(key)event(key);
        observer?.unobserve(entry.target);
      }
    },{threshold:0.5});
    document.querySelectorAll("[data-shop-view]").forEach(node=>observer?.observe(node));
    return ()=>{stop();observer?.disconnect();document.removeEventListener("visibilitychange",hidden);};
  },[]);
  function play(){
    stop();
    const current=round.current;
    event(attempts.current++?"pulso_repeat":"pulso_start");
    setPhase("play");setPulse(0);
    start.current=performance.now()+350;
    try {
      const ctx = new AudioContext();
      audio.current=ctx;
      void ctx.resume().then(()=>{
        if(current!==round.current || performance.now()>start.current) return;
        const when=ctx.currentTime+(start.current-performance.now())/1000;
        for(let i=0;i<6;i++){
          const osc=ctx.createOscillator(),gain=ctx.createGain(),time=when+i*beat/1000;
          osc.frequency.value=650;
          gain.gain.setValueAtTime(0.0001,time);
          gain.gain.exponentialRampToValueAtTime(0.15,time+0.004);
          gain.gain.exponentialRampToValueAtTime(0.0001,time+0.09);
          osc.connect(gain);gain.connect(ctx.destination);osc.start(time);osc.stop(time+0.1);
        }
      }).catch(()=>{});
    } catch { /* Visual pulses still work without Web Audio. */ }
    function tick(){
      if(current!==round.current)return;
      const elapsed=performance.now()-start.current;
      if(elapsed>10*beat){stop();start.current=0;setPhase("late");event("pulso_timeout");return;}
      if(elapsed>=5.5*beat){setPhase("tap");setPulse(0);}
      else if(elapsed>=0)setPulse(Math.floor(elapsed/beat)+1);
      frame.current=requestAnimationFrame(tick);
    }
    frame.current=requestAnimationFrame(tick);
  }
  function tap(){
    if(!start.current)return;
    const offset=Math.round(performance.now()-start.current-8*beat);
    stop();start.current=0;setDelta(offset);setPhase("done");event("pulso_finish");
  }
  const active=phase==="play"||phase==="tap";
  const close=Math.abs(delta)<=130;
  return <div role="region" aria-label={t("Desafío de pulso","Beat challenge","Desafio de pulso")} lang={["es","en","pt"][lang]} data-shop-view="pulso_view" style={{fontFamily:"var(--font-undertango-sans),Arial,sans-serif",padding:"clamp(17px,3vw,30px)",background:"#102e26",border:"1px solid #42735f",borderRadius:18,marginBottom:24}}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
      <span style={{color:"#b5e2ce",fontSize:14}}>{t("Práctica gratis · 5 segundos","Free practice · 5 seconds","Prática grátis · 5 segundos")}</span>
      <div>{["ES","EN","PT"].map((code,i)=><button key={code} type="button" aria-pressed={i===lang} onClick={()=>setLang(i)} style={{...pill,borderColor:i===lang?"#a6f1ce":"transparent"}}>{code}</button>)}</div>
    </div>
    <h2 style={{fontSize:"clamp(24px,3vw,34px)",margin:"14px 0 8px",lineHeight:1.2}}>{t("¿Podés seguir el pulso cuando se corta el sonido?","Can you keep the beat when the sound stops?","Consegue manter o pulso quando o som para?")}</h2>
    <p style={{fontSize:16,lineHeight:1.5,margin:"0 0 14px",color:"#d4e7df"}}>{t("Seguí los seis pulsos. Contá 7 y 8 en silencio. Tocá el botón en el 9.","Follow six beats. Count 7 and 8 in silence. Tap on beat 9.","Siga seis pulsos. Conte 7 e 8 em silêncio. Toque no botão no 9.")}</p>
    <div style={{display:"flex",alignItems:"center",gap:17,flexWrap:"wrap"}}>
      <button type="button" style={{...btn,minWidth:165,opacity:phase==="play"?0.8:1}} aria-disabled={phase==="play"} onClick={()=>{if(phase==="tap")tap();else if(!active)play();}}>
        {active?t("Tocar en el 9","Tap on beat 9","Tocar no 9"):phase==="idle"?t("Probar con sonido","Try with sound","Testar com som"):t("Probar otra vez","Try again","Tentar de novo")}
      </button>
      <div aria-hidden="true" style={{display:"flex",gap:6}}>{[1,2,3,4,5,6].map(n=><span key={n} style={{display:"grid",placeItems:"center",width:26,height:26,borderRadius:"50%",fontSize:14,background:n===pulse?"#fff1b9":"#24493c",color:n===pulse?"#15251b":"#d2e7dc"}}>{n}</span>)}</div>
    </div>
    <div role="status" style={{lineHeight:1.5,color:"#fff1c3"}}>
    {phase==="late"&&<p style={{marginTop:14}}>{t("Se pasó el 9. Probá contar en voz alta.","Beat 9 went by. Try counting aloud.","O 9 passou. Tente contar em voz alta.")}</p>}
    {phase==="done"&&<p style={{marginTop:14}}>{close?t("¡En tiempo!","Right on the beat!","No tempo!"):delta<0?t("Te adelantaste.","A little early.","Você se adiantou."):t("Llegaste después del pulso.","A little late.","Você chegou depois do pulso.")} {t("Ahora probá pasar el peso de un pie al otro y sostener la pausa.","Now shift your weight from foot to foot and hold the pause.","Agora transfira o peso entre os pés e sustente a pausa.")}</p>}
    </div>
    {phase==="done"&&<a href="#guia" data-undertango-event="subintent_click" data-undertango-intent="aprender_tango" data-undertango-subintent="pulso_guide" data-undertango-destination="guia" style={{color:"#aff3d3",textDecoration:"underline"}}>{t("Seguir con Tango en 7 días · desde USD 3","Continue with Tango in 7 Days · from USD 3","Continuar com Tango en 7 días · PDF em espanhol e inglês a partir de US$ 3")}</a>}
    </div>;
}

export function Feedback(){
  const [answer,setAnswer]=useState("");
  const [lang,setLang]=useState(1);
  useEffect(()=>{setLang(/^en/i.test(navigator.language)?2:/^pt/i.test(navigator.language)?3:1);},[]);
  return <details style={{marginTop:13,fontSize:14,color:"#d4dfd9"}} onToggle={e=>{if(e.currentTarget.open)event("survey_open");}}>
    <summary style={{cursor:"pointer"}}>{["","¿Qué influye en tu decisión? (opcional)","What matters to you? (optional)","O que influencia sua decisão? (opcional)"][lang]}</summary>
    {answer?<p role="status">{["","Gracias por contarnos.","Thanks for sharing.","Agradecemos a resposta."][lang]}</p>:<>
      <p style={{margin:"9px 0"}}>{["","Elegí un motivo. El clic registra tu respuesta para mejorar la guía.","Choose one reason. Your click records your answer to help improve the guide.","Escolha um motivo. O clique registra sua resposta para melhorar o guia."][lang]}</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{questions.map(row=><button type="button" key={row[0]} style={pill} onClick={()=>{setAnswer(row[0]);event("reason_"+row[0]);}}>{row[lang]}</button>)}</div>
    </>}
  </details>;
}
