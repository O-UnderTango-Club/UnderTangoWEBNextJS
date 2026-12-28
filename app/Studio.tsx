"use client";

import { useEffect, useRef, useState } from "react";
import { editions, type Language } from "./studio-copy";
import Vitral from "./Vitral";
import PiggyBank from "./PiggyBank";
import s from "./studio.module.css";
import { Identity, Channels, Membership, HistoryCarousel, Radio } from "./StudioIdentity";
import { QuickServices, ctaEvent } from "./components/service-links";

function Arrow({turn=0}:{turn?:number}){
  return <svg style={{transform:"rotate("+turn+"deg)"}} width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65" fill="none" aria-hidden="true"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>;
}
const pictures=["/inmersion/portada.jpg","/847/primera-voluntad.svg","/multiversos/tarot-argentino/arcanos/8-la-justicia.webp"];
const nav=[["#obras",0],["#historia",2],["#contacto",3]] as const;
const langs=["es","en","pt"] as const;

const email="mailto:undertangoclub@gmail.com";
const press="https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/";
const shortId="iaROQQy1MxU";

// A schematic score. No media player, live audience connection or MIDI permission needed.
function Score({phase}:{phase:number}){
  return <svg viewBox="0 0 540 220" className={s.score} fill="none" aria-hidden="true">
    {Array.from({length:25},(_,i)=>{
      const d=i-12;
      return <path key={i} stroke={d<0?"#ecab83":"#8ff4cc"} strokeOpacity={i%4===0 ? .8 : .38} strokeWidth={i%4===0?1.45:.75}
        d={`M0 ${108+d*2} C110 ${108+d*2} 92 ${-35+i*11} 180 110 S278 ${212-d*6} 330 ${110+d*3} S410 ${-5+i*8} 540 ${110-d*2}`}/>;
    })}
    {[90,270,450].map((x,i)=><g key={i} transform={`translate(${x} 110)`} stroke={i===phase?"#8ff4cc":"#8ca69e"}>
      <circle r="41" fill="#060b0b"/>
      {i===phase&&<circle r="48" opacity=".6" strokeDasharray="1 4"/>}
      <g strokeWidth="1.7" strokeLinejoin="round">
        {i===0?<><rect x="-23" y="-15" width="46" height="30" rx="2"/><path d="M-12 -15v30M0 -15v30M12 -15v30"/><path strokeWidth="5" d="M-12 -15V2M0 -15V2M12 -15V2"/></>:
        i===1?<><rect x="-13" y="-22" width="26" height="44" rx="4"/><circle cy="-2" r="6"/><path d="M-4 16H4"/></>:
        <><rect x="-22" y="-16" width="44" height="28" rx="2"/><path d="M0 12v6m-10 0h20M-16 0Q-8 -14 0 0T16 0"/></>}
      </g>
    </g>)}
  </svg>;
}

function Performance({lang}:{lang:Language}){
  const t=editions[lang];
  const [phase,setPhase]=useState(0);
  const phases:readonly (readonly [string,string])[]=t.phases;
  return <section id="caso-860" className={s.block}>
    <div className={`${s.tools} ${s.performance}`}>
      <div>
        <div className={s.label}><i/>{t.study}</div>
        <h2>860 <em>Primera Voluntad</em></h2>
        <p>{t.question}</p>
        <div className={s.event}>Festival Multiversos · Silicon Misiones<br/>Posadas, Argentina · <time dateTime="2026-12-12">{t.date}</time></div>
        <div className={s.actions}>
          <a className={s.primary} href="/860" target="_blank" rel="noopener noreferrer">{t.open860}<Arrow turn={-45}/></a>
          <a className={s.inline} href={press} target="_blank" rel="noopener noreferrer">{t.press}<Arrow turn={-45}/></a>
        </div>
      </div>
      <figure className={s.short}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${shortId}?playsinline=1&rel=0&hl=${lang}`}
          title={`${t.pieces[1][1]} · YouTube Shorts`}
          width="315" height="560" loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; web-share"
          allowFullScreen
        />
        <figcaption>
          <a className={s.inline} href={`https://www.youtube.com/shorts/${shortId}`} target="_blank" rel="noopener noreferrer">{t.watch}<Arrow turn={-45}/></a>
        </figcaption>
      </figure>
      <div className={s.instrument}>
        <h3>{t.diagram}</h3>
        <Score phase={phase}/>
        <div role="group" aria-label={t.diagram} className={s.phases}>
          {phases.map(([name],i)=><button type="button" key={name} aria-pressed={phase===i} aria-controls="score-text" onClick={()=>setPhase(i)}>{name}</button>)}
        </div>
        <p id="score-text" aria-live="polite">{t.phases[phase][1]}</p>
      </div>
    </div>
    <p className={s.credits}>{t.credits}</p>
  </section>;
}

const summaries = [
  {name:"UnderTango Club",poster:"/assets/images/grupal1.png",src:"https://www.instagram.com/reel/DhQjlkvBf5y/embed/",url:"https://www.instagram.com/reel/DhQjlkvBf5y/",platform:"Instagram"},
  {name:"UnderTango Music",poster:"/resumen-2026/music.webp",src:"https://www.threads.com/@undertangomusic/post/DhQqmu7Duxs/embed",url:"https://www.threads.com/@undertangomusic/post/DhQqmu7Duxs",platform:"Threads"},
  {name:"Pablo Cieslik",poster:"/resumen-2026/pablo.webp",src:"https://www.instagram.com/reel/DhQppXNP_6S/embed/",url:"https://www.youtube.com/shorts/TOLfXZuTkyE",platform:"YouTube"}
] as const;

function Recap2026({lang}:{lang:Language}){
  const [active,select]=useState<number|null>(null);
  const [title,play,open,close]={
    es:["Lo que nos dejó el 2026 para potenciar en el 2027","Reproducir","Ver en","Cerrar video"],
    en:["What 2026 gave us to build on in 2027","Play","Watch on","Close video"],
    pt:["O que 2026 nos deixou para potencializar em 2027","Reproduzir","Ver no","Fechar vídeo"]
  }[lang];
  return <section id="resumen-2026" className={s.block} aria-labelledby="recap-title">
    <div className={s.row}><h2 id="recap-title">{title}</h2></div>
    <div className={s.recapGrid}>
      {summaries.map((item,i)=><figure key={item.name} className={s.recap}>
        {active===i?<div className={s.recapOpen}>
          <iframe src={item.src} title={item.name+" · 2026"} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
          <button type="button" className={s.recapClose} onClick={()=>select(null)}>{close}</button>
        </div>:<button type="button" className={s.recapPoster} onClick={()=>select(i)} aria-label={play+" "+item.name}>
          <img src={item.poster} loading="lazy" width="360" height="640" alt=""/>
          <span className={s.recapPlay} aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
        </button>}
        <figcaption><h3>{item.name}</h3><a className={s.inline} href={item.url} target="_blank" rel="noopener noreferrer">{open} {item.platform} <Arrow turn={-45}/></a></figcaption>
      </figure>)}
    </div>
  </section>;
}

function Proposal({lang,index,title,body,cta}:{lang:Language;index:number;title:string;body:string;cta:string}){
  const [message,setMessage]=useState("");
  const [label,placeholder,send,notice]={
    es:["Tu mensaje","Contanos qué tenés en mente…","Continuar por WhatsApp","Se abrirá WhatsApp con tu mensaje listo para enviar."],
    en:["Your message","Tell us what you have in mind…","Continue on WhatsApp","WhatsApp will open with your message ready to send."],
    pt:["Sua mensagem","Conte o que você tem em mente…","Continuar pelo WhatsApp","O WhatsApp abrirá com sua mensagem pronta para enviar."]
  }[lang];
  const text=message.trim();
  const href="https://wa.me/5493757618270?text="+encodeURIComponent("Ø UnderTango · "+title+"\n\n"+text);
  return <div className={s.way}>
    <h3>{title}</h3><p>{body}</p>
    <form className={s.proposal} onSubmit={e=>{e.preventDefault();if(text)window.open(href,"_blank","noopener,noreferrer");}}>
      <label htmlFor={"proposal-"+index}>{label}</label>
      <textarea id={"proposal-"+index} value={message} onChange={e=>setMessage(e.target.value)} maxLength={1600} rows={4} required placeholder={placeholder} aria-describedby={"proposal-note-"+index}/>
      <button className={s.primary} type="submit" disabled={!text}>{send}<Arrow turn={-45}/></button>
      <small id={"proposal-note-"+index}>{notice}</small>
    </form>
    {index===0&&<a className={s.inline} href={"/360?lang="+(lang==="en"?"en":"es")} target="_blank" rel="noopener noreferrer">{cta}<Arrow turn={-45}/></a>}
  </div>;
}

export default function Studio({lang}:{lang:Language}){
  const [menu,setMenu]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const t=editions[lang];
  const room="/360?lang="+(lang==="en"?"en":"es");
  const urls=[room,"#caso-860","https://tarotargentino.ar/"];
  const [ours,invitation,give,join,gift]={
    es:["Este también es tu espacio","Si alguna de nuestras obras te hizo bien y querés demostrarlo de corazón, este es tu espacio. Tu aporte nos ayuda a mantenerlo abierto, sostener nuestros ensayos, crear nuevas obras y compartirlas con más personas.","Hacer una contribución voluntaria","Hacete miembro","Contribución voluntaria"],
    en:["This is your space too","If a work moved you, made you think or simply brightened your day, you can help us keep making art that everyone can access freely.","Make a voluntary contribution","Become a member","Voluntary contribution"],
    pt:["Este espaço também é seu","Se alguma obra te emocionou, fez você pensar ou simplesmente te fez bem, você pode nos ajudar a criar e compartilhar experiências de livre acesso.","Fazer uma contribuição voluntária","Seja membro","Contribuição voluntária"]
  }[lang];
  const profile="/pablo-cieslik"+(lang==="en"?"/en":"");
  useEffect(()=>{
    document.documentElement.lang=lang;
    function oldLinks(){
      const id=location.hash.slice(1);
      if(id==="infraestructura"){history.replaceState(null,"","#caso-860");document.getElementById("caso-860")?.scrollIntoView();return;}
      if(["club","shows","classes","fashion","intentions","descubrir","description1","map","clients"].includes(id)){
        location.replace("/club"+location.search+(id==="club"?"":location.hash));
      }
    }
    oldLinks();
    window.addEventListener("hashchange",oldLinks);
    return ()=>window.removeEventListener("hashchange",oldLinks);
  },[lang]);
  function remember(code:Language){
    document.cookie="ut-home-language="+code+"; Path=/; Max-Age=31536000; SameSite=Lax; Secure";
    try {localStorage.setItem("undertango-language",code)} catch {}
  }
  return <main className={s.site} id="inicio" lang={lang}>
    <a className={s.skip} href="#obras">{t.skip}</a>
    <div className={s.hero}>
      <div className={s.bar} onKeyDown={e=>{if(e.key==="Escape"){setMenu(false);toggle.current?.focus()}}}>
        <a href="#inicio" className={s.brand} onClick={()=>setMenu(false)}><span aria-hidden="true">Ø</span>UnderTango Club</a>
        <button type="button" ref={toggle} className={s.toggle} aria-expanded={menu} aria-label={t.menu} aria-controls="studio-nav" onClick={()=>setMenu(!menu)}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={menu?"M4 4L20 20 M4 20L20 4":"M1 8H23 M1 16H23"}/></svg>
        </button>
        <nav id="studio-nav" className={s.nav} data-open={menu}>
          {nav.map(([href,i])=><a key={href} href={href} onClick={()=>setMenu(false)}>{t.nav[i]}{i===3&&<Arrow turn={-45}/>}</a>)}
        </nav>
        <div className={s.lang} aria-label={t.language} role="group">{langs.map(l=><a key={l} href={"?lang="+l} lang={l} hrefLang={l} aria-current={l===lang?"page":undefined} onClick={()=>remember(l)}>{l.toUpperCase()}</a>)}</div>
      </div>
      <QuickServices lang={lang}/>
      <div className={s.opening}>
      <div className={s.lead}>
        <div className={s.label}><i/>{t.origin}</div>
        <h1>{t.art} <span>+</span><br/><em>{t.tech}</em></h1>
        <p>{t.intro}</p>
        <div className={s.actions}>
          <a href="#obras" className={s.primary}>{t.see}<Arrow turn={90}/></a>
        </div>
      </div>
      <Vitral lang={lang}/>
      </div>
    </div>
    <Identity lang={lang}/>
    <Channels lang={lang}/>
    <Recap2026 lang={lang}/>
    <section id="historia" className={s.block}>
      <div className={s.story}>
        <div><div className={s.label}><i/>{t.history}</div>
          <h2>{t.story}</h2>
          {t.paragraphs.map(p=><p key={p}>{p}</p>)}
          <a href={profile} className={s.director} title={t.profile}><small>{t.director}</small>Pablo Cieslik <Arrow turn={-45}/></a>
        </div>
        <div>
          <HistoryCarousel lang={lang}/>
          <a className={s.inline} href="/club">{t.local} <Arrow turn={-45}/></a>
          <a className={s.inline} style={{display:"flex",marginTop:14}} href={"/prensa?lang="+lang} {...ctaEvent("","prensa_historia","/prensa",({es:"Prensa y trayectoria",en:"Press and track record",pt:"Imprensa e trajetória"}[lang]),"subintent_click")}>{({es:"Prensa y trayectoria",en:"Press and track record",pt:"Imprensa e trajetória"}[lang])} <Arrow turn={-45}/></a>
        </div>
      </div>
    </section>

    <section id="contacto" className={s.block}>
      <h2>{t.contact}</h2><p>{t.invitation}</p>
      <div className={s.grid}>
        {t.ways.map(([title,body,cta],i)=><Proposal key={title} lang={lang} index={i} title={title} body={i===0?({es:"Contanos qué obra te gustaría crear o qué experiencia imaginás. También podés explorar las salas de Ø 360.",en:"Tell us what work you would like to create or what experience you imagine. You can also explore the rooms in Ø 360.",pt:"Conte qual obra gostaria de criar ou qual experiência imagina. Você também pode explorar as salas de Ø 360."}[lang]):body} cta={cta}/> )}
      </div>
    </section>
    <Membership lang={lang}/>
    <section id="aportar" className={s.block}>
      <div className={s.contribute}>
        <div><h3>{ours}</h3><p>{invitation}</p>
          <a className={s.inline} href={"/contribuir?desde=inicio&lang="+lang} target="_blank" rel="noopener noreferrer">{give} <Arrow turn={-45}/></a>
        </div>
        <a className={s.pigLink} href={"/contribuir?desde=inicio-alcancia&lang="+lang} target="_blank" rel="noopener noreferrer" aria-label={give}><PiggyBank/></a>
      </div>
      <div className={s.actions}>
        <a className={s.inline} href={email}>undertangoclub@gmail.com <Arrow turn={-45}/></a>
        <a className={s.inline} href="https://github.com/O-UnderTango-Club">GitHub · Ø UnderTango Club <Arrow turn={-45}/></a>
      </div>
    </section>
    <section id="obras" className={s.block}>
      <div className={s.row}><h2>{t.works}</h2><a href="/galeria" className={s.inline}>{t.gallery} <Arrow turn={-45}/></a></div>
      <div className={s.grid}>
        {t.pieces.map(([type,title,body,cta],i)=><a className={s.piece} key={title} href={urls[i]} {...(i===2?{target:"_blank",rel:"noopener noreferrer"}:{})}>
          <div className={s.frame}><img loading="lazy" src={pictures[i]} alt="" /><span>0{i+1}</span></div>
          <div className={s.label}>{type}</div><h3>{title}</h3><p>{body}</p>
          <span className={s.inline}>{cta} <Arrow turn={i===1?90:i===2?-45:0}/></span>
        </a>)}
      </div>
      <a className={s.inline} style={{display:"inline-flex",marginTop:24}} href="/museo-familiar">{({es:"Museos familiares y espacios 3D",en:"Family museums and 3D spaces (Spanish)",pt:"Museus familiares e espaços 3D (espanhol)"}[lang])} <Arrow turn={-45}/></a>
    </section>
    <Performance lang={lang}/>
    <Radio lang={lang}/>
    <div className={s.end}>
      <strong>Ø UnderTango Club</strong>
      <a href="/club">{t.local} ↗</a>
      <a href="https://github.com/O-UnderTango-Club">GitHub</a>
      <a href="https://www.instagram.com/undertangoclub/">Instagram</a>
      <a href={profile}>Pablo Cieslik</a>
      <a href={"/portal-membresia?lang="+lang} target="_blank" rel="noopener noreferrer">{join} ↗</a>
      <a href={"/contribuir?desde=pie&lang="+lang} target="_blank" rel="noopener noreferrer">{gift} ↗</a>
      <a href="#inicio" aria-label={t.top}><Arrow turn={-90}/></a>
    </div>
  </main>;
}
