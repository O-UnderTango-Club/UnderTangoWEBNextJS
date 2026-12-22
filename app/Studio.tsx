"use client";

import { useEffect, useRef, useState } from "react";
import { editions, type Language } from "./studio-copy";
import Vitral from "./Vitral";
import s from "./studio.module.css";

function Arrow({turn=0}:{turn?:number}){
  return <svg style={{transform:"rotate("+turn+"deg)"}} width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65" fill="none" aria-hidden="true"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>;
}
const pictures=["/inmersion/portada.jpg","/847/primera-voluntad.svg","/multiversos/tarot-argentino/arcanos/8-la-justicia.webp"];
const nav=["#obras","#infraestructura","#historia","#contacto"];
const langs=["es","en","pt"] as const;
const dates=[2013,2015,2017,2025,2026];

const email="mailto:undertangoclub@gmail.com";
const press="https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/";
const shortId="iaROQQy1MxU";
const gridOrder=[2,3,4,8,9,1,5,6,7];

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
          {t.phases.map(([name],i)=><button type="button" key={name} aria-pressed={phase===i} aria-controls="score-text" onClick={()=>setPhase(i)}>{name}</button>)}
        </div>
        <p id="score-text" aria-live="polite">{t.phases[phase][1]}</p>
      </div>
    </div>
    <p className={s.credits}>{t.credits}</p>
  </section>;
}

function Dimensions({lang,room}:{lang:Language;room:string}){
  const t=editions[lang];
  const [number,select]=useState(8);
  function cell(i:number){
    return <button type="button" key={i} aria-pressed={number===i} aria-controls="room-text" onClick={()=>select(i)}>
      <b>{i}</b><span>{t.rooms[i][0]}</span>
    </button>;
  }
  return <section id="infraestructura" className={s.block}>
    <div className={s.tools}>
      <div>
        <div className={s.label}><i/>{t.nav[1]}</div>
        <h2>{t.archive}</h2>
        <p>{t.system}</p>
        <div className={s.parts}>
          <h3>{t.path}</h3>
          <p>{t.key}</p>
          {[room+"&sala=8","/inmersion/sala3d.js","#caso-860","/860"].map((href,i)=><a key={href} href={href}>
            <b>{["8","80","86","860"][i]}</b>{t.steps[i]}<Arrow turn={i===2?-90:-45}/>
          </a>)}
        </div>
      </div>
      <div className={s.atlas}>
        <p id="choose-room">{t.choose}</p>
        <div className={s.matrix} role="group" aria-labelledby="choose-room">
          {gridOrder.map(i=>i===9?<div key={i}>{cell(9)}{cell(0)}</div>:cell(i))}
        </div>
        <div id="room-text" className={s.detail} aria-live="polite" aria-atomic="true">
          <h3>{number} · {t.rooms[number][0]}</h3>
          <p>{t.rooms[number][1]}</p>
          <a className={s.inline} href={room+"&sala="+number}>{number===9?t.sky:t.enter+" "+number} <Arrow/></a>
        </div>
      </div>
    </div>
  </section>;
}

export default function Studio({lang}:{lang:Language}){
  const [menu,setMenu]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const t=editions[lang];
  const room="/360?lang="+(lang==="en"?"en":"es");
  const urls=[room,"#caso-860","https://tarotargentino.ar/"];
  const [ours,invitation,give,join,gift]={
    es:["Este también es tu espacio","Si alguna de nuestras obras te conmovió, te hizo pensar o simplemente te hizo bien, podés ayudarnos a seguir creando y compartiendo experiencias de acceso libre.","Hacer una contribución voluntaria","Hacete miembro","Contribución voluntaria"],
    en:["This is your space too","If a work moved you, made you think or simply brightened your day, you can help us keep making art that everyone can access freely.","Make a voluntary contribution","Become a member","Voluntary contribution"],
    pt:["Este espaço também é seu","Se alguma obra te emocionou, fez você pensar ou simplesmente te fez bem, você pode nos ajudar a criar e compartilhar experiências de livre acesso.","Fazer uma contribuição voluntária","Seja membro","Contribuição voluntária"]
  }[lang];
  const profile="/pablo-cieslik"+(lang==="en"?"/en":"");
  useEffect(()=>{
    document.documentElement.lang=lang;
    function oldLinks(){
      const id=location.hash.slice(1);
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
          {nav.map((href,i)=><a key={href} href={href} onClick={()=>setMenu(false)}>{t.nav[i]}{i===3&&<Arrow turn={-45}/>}</a>)}
        </nav>
        <div className={s.lang} aria-label={t.language} role="group">{langs.map(l=><a key={l} href={"?lang="+l} lang={l} hrefLang={l} aria-current={l===lang?"page":undefined} onClick={()=>remember(l)}>{l.toUpperCase()}</a>)}</div>
      </div>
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
    <section id="obras" className={s.block}>
      <div className={s.row}><h2>{t.works}</h2><a href="/galeria" className={s.inline}>{t.gallery} <Arrow turn={-45}/></a></div>
      <div className={s.grid}>
        {t.pieces.map(([type,title,body,cta],i)=><a className={s.piece} key={title} href={urls[i]} {...(i===2?{target:"_blank",rel:"noopener noreferrer"}:{})}>
          <div className={s.frame}><img loading="lazy" src={pictures[i]} alt="" /><span>0{i+1}</span></div>
          <div className={s.label}>{type}</div><h3>{title}</h3><p>{body}</p>
          <span className={s.inline}>{cta} <Arrow turn={i===1?90:i===2?-45:0}/></span>
        </a>)}
      </div>
    </section>
    <Performance lang={lang}/>
    <Dimensions lang={lang} room={room}/>
    <section id="historia" className={s.block}>
      <div className={s.story}>
        <div><div className={s.label}><i/>{t.history}</div>
          <h2>{t.story}</h2>
          {t.paragraphs.map(p=><p key={p}>{p}</p>)}
          <a href={profile} className={s.director} title={t.profile}><small>{t.director}</small>Pablo Cieslik <Arrow turn={-45}/></a>
        </div>
        <div>
          <img className={s.duet} loading="lazy" width="978" height="687" src="/assets/images/grupal1.png" alt={t.image}/>
          <ol>{t.years.map((event,i)=><li key={dates[i]}><b>{dates[i]}</b>{event}</li>)}</ol>
          <a className={s.inline} href="/club">{t.local} <Arrow turn={-45}/></a>
        </div>
      </div>
    </section>

    <section id="contacto" className={s.block}>
      <h2>{t.contact}</h2><p>{t.invitation}</p>
      <div className={s.grid}>
        {t.ways.map(([title,body,cta],i)=><div className={s.way} key={title}>
          <h3>{title}</h3><p>{body}</p>
          <a className={s.inline} href={i===0?room:email+"?subject="+encodeURIComponent("Ø UnderTango · "+title)}>{cta}<Arrow turn={i?-45:0}/></a>
        </div>)}
      </div>
      <div className={s.way} style={{maxWidth:"44rem",marginTop:"2rem"}}>
        <h3>{ours}</h3><p>{invitation}</p>
        <a className={s.inline} href={"/contribuir?desde=inicio&lang="+lang} target="_blank" rel="noopener noreferrer">{give} <Arrow turn={-45}/></a>
      </div>
      <div className={s.actions}>
        <a className={s.inline} href={email}>undertangoclub@gmail.com <Arrow turn={-45}/></a>
        <a className={s.inline} href="https://github.com/O-UnderTango-Club">GitHub · Ø UnderTango Club <Arrow turn={-45}/></a>
      </div>
    </section>
    <div className={s.end}>
      <strong>Ø UnderTango Club</strong>
      <a href="/club">{t.local} ↗</a>
      <a href="https://github.com/O-UnderTango-Club">GitHub</a>
      <a href="https://www.instagram.com/undertangoclub/">Instagram</a>
      <a href={profile}>Pablo Cieslik</a>
      <a href={"/contribuir?desde=pie-mensual&lang="+lang} target="_blank" rel="noopener noreferrer">{join} ↗</a>
      <a href={"/contribuir?desde=pie&lang="+lang} target="_blank" rel="noopener noreferrer">{gift} ↗</a>
      <a href="#inicio" aria-label={t.top}><Arrow turn={-90}/></a>
    </div>
  </main>;
}
