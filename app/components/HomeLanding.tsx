"use client";
import { useState } from "react";
import Image from "next/image";
import { useHomeLanguage, type SiteLanguage } from "./home-language";
import styles from "./home-landing.module.css";

function Flag({code}:{code:SiteLanguage}) {
  if(code==="en") return <svg viewBox="0 0 30 20" width="24" height="16" aria-hidden="true"><path fill="#fff" d="M0 0h30v20H0z"/><path fill="#c8102e" d="M12.5 0h5v20h-5zM0 7.5h30v5H0z"/></svg>;
  if(code==="pt") return <svg viewBox="0 0 30 20" width="24" height="16" aria-hidden="true"><path fill="#009739" d="M0 0h30v20H0z"/><path fill="#ffdf00" d="m15 2 12 8-12 8L3 10z"/><circle cx="15" cy="10" r="4.5" fill="#002776"/><path d="M11 8.5q4-1 8 3" stroke="#fff" strokeWidth="1" fill="none"/></svg>;
  return <svg viewBox="0 0 30 20" width="24" height="16" aria-hidden="true"><path fill="#74acdf" d="M0 0h30v20H0z"/><path fill="#fff" d="M0 6.67h30v6.66H0z"/><circle cx="15" cy="10" r="2" fill="#f6b40e"/></svg>;
}
export function LanguageButtons(){
  const {language,change,t}=useHomeLanguage();
  return <div className={styles.language} role="group" aria-label={t("Idiomas")}>{([["es","ES","Español"],["en","EN","English"],["pt","PT","Português"]] as const).map(([code,label,name])=><button key={code} type="button" onClick={()=>change(code)} aria-pressed={language===code} aria-label={name} lang={code}><Flag code={code}/><span>{label}</span></button>)}</div>;
}
export default function HomeLanding(){
  const {t,language}=useHomeLanguage();
  const [open,setOpen]=useState<"shows"|"classes"|null>(null);
  const toggle=(key:"shows"|"classes")=>setOpen(current=>current===key?null:key);
  const isControl=(target: EventTarget)=>target instanceof Element && Boolean(target.closest("a, button"));
  return <section className={styles.landing} id="inicio" aria-label={t("Descubrí las experiencias")}>
    <a className={styles.skip} href="#intentions">{t("Descubrí las experiencias")} ↓</a>
    <header className={styles.header}>
      <a href="/" className={styles.brand} aria-label="UnderTango Club"><span aria-hidden="true">Ø</span><strong>UnderTango</strong></a>
      <LanguageButtons />
    </header>
    <div className={styles.welcomeVideo} aria-label="UnderTango Club">
      <video autoPlay muted loop playsInline preload="metadata" aria-label="Video de bienvenida de UnderTango Club">
        <source src="https://under-tango-web.vercel.app/assets/images/welcome.mp4" type="video/mp4" />
      </video>
      <a className={styles.explore360} href="/360" target="_blank" rel="noopener"
        aria-label={language==="en"?"Explore the 360° room":language==="pt"?"Explorar a sala em 360°":"Explorar la sala en 360°"}>
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><ellipse cx="12" cy="12" rx="10" ry="4"/>
        </svg>
        <span>{language==="en"?"Explore in 360°":language==="pt"?"Explorar em 360°":"Entrá en 360°"}</span>
      </a>
      <a
        href="/usersCalendar"
        className={styles.calendarLink}
        data-undertango-intent="ver_tango"
        data-undertango-subintent="cronograma_publico"
        data-undertango-cta="Calendario de actividades"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M7 3v4M17 3v4M3 10h18" />
        </svg>
        <span>{t("Calendario de actividades")}</span>
      </a>
    </div>
    <div className={styles.panels} id="descubrir">
      <article className={styles.panel} onClick={(event)=>{if(!isControl(event.target)) toggle("shows");}}>
        <Image className={styles.photo} src="/assets/images/grupal1.png" alt="" fill priority sizes="(max-width: 700px) 100vw, 34vw" />
        <div className={styles.shade}/>
        <div className={styles.panelBody}>
          <p className={styles.eyebrow}>01 · UNDER TANGO</p>
          <button type="button" className={styles.panelToggle} onClick={()=>toggle("shows")} aria-expanded={open==="shows"} aria-controls="home-shows-options"><span>{t("Shows")}</span><span className={styles.plus} aria-hidden="true">{open==="shows"?"−":"+"}</span></button>
          {open==="shows" && <div id="home-shows-options" className={styles.options}>
            <a href="/agenda"><span>{t("Calendario de actividades")}</span><span aria-hidden="true">↗</span></a>
            <a href="/shows"><span>{t("Más información")}</span><span aria-hidden="true">↗</span></a>
          </div>}
        </div>
      </article>
      <article className={styles.panel} onClick={(event)=>{if(!isControl(event.target)) toggle("classes");}}>
        <Image className={styles.photo} src="/assets/images/tango-class-1.jpg" alt="" fill priority sizes="(max-width: 700px) 100vw, 34vw" />
        <div className={styles.shade}/>
        <div className={styles.panelBody}>
          <p className={styles.eyebrow}>02 · UNDER TANGO</p>
          <button type="button" className={styles.panelToggle} onClick={()=>toggle("classes")} aria-expanded={open==="classes"} aria-controls="home-classes-options"><span>{t("Clases")}</span><span className={styles.plus} aria-hidden="true">{open==="classes"?"−":"+"}</span></button>
          {open!=="classes" && <p className={styles.hint}>{t("Elegí un país")}</p>}
          {open==="classes" && <div id="home-classes-options" className={styles.options}>
            <a href="/clasesGrupales#argentina" aria-label={t("Ver actividades en Argentina")}><span>🇦🇷 {t("Argentina · Puerto Iguazú")}<small>La Estación · {t("Domingos · 20:00")}</small></span><span aria-hidden="true">↗</span></a>
            <a href="/clasesGrupales#brasil" aria-label={t("Ver actividades en Brasil")}><span>🇧🇷 {t("Brasil · Foz do Iguaçu")}<small>Gaia Apometria · {t("Domingos · 16:00–17:00")}</small></span><span aria-hidden="true">↗</span></a>
            <a href="/tienda" data-undertango-event="subintent_click" data-undertango-intent="aprender_tango" data-undertango-subintent="tienda_inicio" data-undertango-destination="/tienda"><span>{language==="en"?"Practice solo":language==="pt"?"Pratique sem par":"Practicá sin pareja"}<small>{language==="en"?"Tango in 7 Days · PDF":"Tango en 7 días · PDF ES/EN"}</small></span><span aria-hidden="true">↗</span></a>
            <a href="https://83.undertangoclub.com/academia/tango"><span>{t("Más información")}</span><span aria-hidden="true">↗</span></a>
          </div>}
        </div>
      </article>
      <article className={styles.panel} onClick={(event)=>{if(!isControl(event.target)) window.location.assign("https://red.undertangoclub.com/");}}>
        <Image className={styles.photo} src="/images/home/cultura-conecta-iguazu.webp" alt="" fill priority sizes="(max-width: 700px) 100vw, 34vw" />
        <div className={styles.shade}/>
        <div className={styles.panelBody}>
          <p className={styles.eyebrow}>03 · UNDER TANGO</p>
          <a href="https://red.undertangoclub.com/" className={styles.networkLink} aria-label={t("Ir a la Red UnderTango")}><span>{t("Todos los departamentos")}</span><span className={styles.plus} aria-hidden="true">↗</span></a>
          <p className={styles.hint}>{t("Explorá nuestras áreas y participá de la red.")}</p>
        </div>
      </article>
    </div>
  </section>;
}
