"use client";

import { useEffect, useRef, useState } from "react";
import { editions, type Language } from "./studio-copy";
import Waves from "./Waves";
import s from "./studio.module.css";

function Arrow({turn=0}:{turn?:number}){
  return <svg style={{transform:"rotate("+turn+"deg)"}} width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.65" fill="none" aria-hidden="true"><path d="M3 12h18m-8-8 8 8-8 8"/></svg>;
}
function Globe(){
  return <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2 12h20"/></svg>;
}
const pictures=["/inmersion/portada.jpg","/847/primera-voluntad.svg","/multiversos/tarot-argentino/arcanos/8-la-justicia.webp"];
const nav=["#obras","#infraestructura","#historia","#contacto"];
const langs=["es","en","pt"] as const;
const dates=[2013,2015,2017,2025,2026];

export default function Studio({lang}:{lang:Language}){
  const [menu,setMenu]=useState(false);
  const toggle=useRef<HTMLButtonElement>(null);
  const t=editions[lang];
  const room="/360?lang="+(lang==="en"?"en":"es");
  const urls=[room,"https://www.youtube.com/shorts/iaROQQy1MxU","https://tarotargentino.ar/"];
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
      <div className={s.stage}>
        <img className={s.dancers} src="/assets/images/grupal1.png" alt={t.image} width="978" height="687"/>
        <Waves labels={t.motion}/>
      </div>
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
      <div className={s.lead}>
        <div className={s.label}><i/>{t.origin}</div>
        <h1>{t.art} <span>+</span><br/><em>{t.tech}</em></h1>
        <p>{t.intro}</p>
        <div className={s.actions}>
          <a href={room} className={s.primary}><Globe/>{t.enter}</a>
          <a href="#obras" className={s.secondary}>{t.see}<Arrow turn={90}/></a>
        </div>
      </div>
    </div>
    <section id="obras" className={s.block}>
      <div className={s.row}><h2>{t.works}</h2><a href="/galeria" className={s.inline}>{t.gallery} <Arrow turn={-45}/></a></div>
      <div className={s.grid}>
        {t.pieces.map(([type,title,body,cta],i)=><a className={s.piece} key={title} href={urls[i]} {...(i?{target:"_blank",rel:"noopener noreferrer"}:{})}>
          <div className={s.frame}><img loading="lazy" src={pictures[i]} alt="" /><span>0{i+1}</span></div>
          <div className={s.label}>{type}</div><h3>{title}</h3><p>{body}</p>
          <span className={s.inline}>{cta} <Arrow turn={i?-45:0}/></span>
        </a>)}
      </div>
    </section>
    <section id="infraestructura" className={s.block}>
      <div className={s.tools}>
        <div>
          <div className={s.label}><i/>{t.nav[1]}</div>
          <h2>{t.archive}</h2>
          <p>{t.system}</p>
          <a className={s.inline} href="https://github.com/O-UnderTango-Club">GitHub · Ø UnderTango Club <Arrow turn={-45}/></a>
        </div>
        <div className={s.parts}>
          {[room+"&sala=8","/inmersion/sala3d.js","/860"].map((href,i)=><a key={href} href={href}>
            <b>{["8","80","860"][i]}</b>
            <div><strong>{t.steps[i][0]}</strong><p>{t.steps[i][1]}</p></div><Arrow turn={-45}/>
          </a>)}
        </div>
      </div>
    </section>
    <section id="historia" className={s.block}>
      <div className={s.story}>
        <div><div className={s.label}><i/>{t.history}</div>
          <h2>{t.story}</h2>
          {t.paragraphs.map(p=><p key={p}>{p}</p>)}
          <a href={profile} className={s.director} title={t.profile}><small>{t.director}</small>Pablo Cieslik <Arrow turn={-45}/></a>
        </div>
        <div>
          <img className={s.duet} loading="lazy" width="582" height="632" src="/assets/images/clasesImage1.png" alt={t.image}/>
          <ol>{t.years.map((event,i)=><li key={dates[i]}><b>{dates[i]}</b>{event}</li>)}</ol>
          <a className={s.inline} href="/club">{t.local} <Arrow turn={-45}/></a>
        </div>
      </div>
    </section>

    <section id="contacto" className={s.block}>
      <h2>{t.contact}</h2><p>{t.invitation}</p>
      <div className={s.actions}>
        <a className={s.primary} href={room}>{t.idea}<Arrow/></a>
        <a className={s.inline} href="mailto:undertangoclub@gmail.com">undertangoclub@gmail.com <Arrow turn={-45}/></a>
      </div>
    </section>
    <div className={s.end}>
      <strong>Ø UnderTango Club</strong>
      <a href="/club">{t.local} ↗</a>
      <a href="https://github.com/O-UnderTango-Club">GitHub</a>
      <a href="https://www.instagram.com/undertangoclub/">Instagram</a>
      <a href={profile}>Pablo Cieslik</a>
      <a href="#inicio" aria-label={t.top}><Arrow turn={-90}/></a>
    </div>
  </main>;
}
