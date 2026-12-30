"use client";
import { useState } from "react";
import Image from "next/image";
import { disciplines, milestones, type Discipline } from "./recorrido-data";
import styles from "./recorrido.module.css";

export default function Timeline({language}:{language:"es"|"en"}) {
 const [active,setActive]=useState<Discipline|"all">("all");
 const t=(es:string,en:string)=>language==="en"?en:es;
 const visible=active==="all"?milestones:milestones.filter(m=>m.categories.includes(active));
 return <section className={styles.timeline} id="archivo-vivo" aria-labelledby="timeline-title">
  <div className={styles.timelineHeading}><div><p className={styles.kicker}>{t("Archivo vivo","Living archive")}</p><h2 id="timeline-title">{t("Una vida, muchas formas","One life, many forms")}</h2></div><p>{t("Elegí una disciplina o recorré todos los hitos en orden cronológico, desde el presente hacia los comienzos.","Select a discipline or follow the milestones backwards in time, from the present to the beginnings.")}</p></div>
  <div className={styles.filters} role="group" aria-label={t("Filtrar por disciplina","Filter by discipline")}>
    <button type="button" aria-pressed={active==="all"} onClick={()=>setActive("all")}>{t("Todo","All")} <span>{milestones.length}</span></button>
    {disciplines.map(d=><button key={d.id} type="button" aria-pressed={active===d.id} onClick={()=>setActive(d.id)}>{d.name[language]} <span>{milestones.filter(m=>m.categories.includes(d.id)).length}</span></button>)}
  </div>
  <p className={styles.count} aria-live="polite">{visible.length} {t("hitos documentados","documented milestones")}</p>
  <ol className={styles.list}>
   {visible.map(m=><li key={m.id} className={styles.item} id={m.id}>
    <div className={styles.year}>{m.year}</div>
    <article className={styles.card}>
      <div className={styles.media}>
       {m.visual?<figure><Image src={m.visual.src} alt={m.visual.alt[language]} width={480} height={320} loading="lazy" unoptimized/><figcaption>{m.visual.caption[language]}</figcaption></figure>:<div className={styles.document} aria-hidden="true"><span>Ø / {m.year}</span><strong>{m.year}</strong><small>{t("Documento de archivo","Archive document")}</small></div>}
      </div>
      <div className={styles.cardBody}>
       <p className={styles.kicker}>{m.date[language]} <span aria-hidden="true"> · </span>{m.categories.map(c=>disciplines.find(d=>d.id===c)?.name[language]).join(" / ")}</p>
       <h3>{m.title[language]}</h3>
       <p className={styles.role}>{m.role[language]}</p>
       <p className={styles.description}>{m.description[language]}</p>
       <ul className={styles.sources} aria-label={t("Fuentes y obra","Sources and work")}>{m.sources.map(s=><li key={s.url}><a href={s.url} {...(s.url.startsWith("https://")?{target:"_blank",rel:"noopener noreferrer"}:{})}>{s.label[language]} <span aria-hidden="true">↗</span></a></li>)}</ul>
      </div>
    </article>
   </li>)}
  </ol>
 </section>;
}
