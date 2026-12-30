import type { Metadata } from "next";
import Image from "next/image";
import Timeline from "./recorrido-timeline";
import styles from "./recorrido.module.css";
const path={es:"/pablo-cieslik/recorrido",en:"/pablo-cieslik/en/journey"} as const;
const root="https://www.undertangoclub.com";

export function journeyMetadata(language:"es"|"en"):Metadata {
 const en=language==="en";
 const title=en?"Pablo Cieslik | Artistic journey":"Pablo Cieslik | Recorrido de artista";
 const description=en?"A living archive of literature, music, dance, film and generative art, with documented milestones.":"Archivo vivo de literatura, música, danza, cine y arte generativo, con hitos documentados.";
 return {title,description,alternates:{canonical:path[language],languages:{"es-AR":path.es,en:path.en,"x-default":path.es}},openGraph:{title,description,url:root+path[language],images:[{url:"/inmersion/pablo/299.jpg",alt:en?"Pablo at the keyboard":"Pablo junto al teclado"}]},robots:{index:true,follow:true}};
}
export function Journey({language}:{language:"es"|"en"}) {
 const t=(es:string,en:string)=>language==="en"?en:es;
 const profile=language==="en"?"/pablo-cieslik/en":"/pablo-cieslik";
 return <div className={styles.page} lang={language==="en"?"en":"es-AR"}>
  <a className={styles.skip} href="#recorrido">{t("Ir al recorrido","Skip to journey")}</a>
  <header className={styles.header}><a href={profile} className={styles.brand}><span>Ø</span> Pablo Cieslik</a><nav aria-label={t("Navegación","Navigation")}><a href={profile}>{t("Portfolio","Portfolio")}</a><a href={"/prensa?lang="+language}>{t("Prensa","Press")}</a><a href={path.es} lang="es" aria-current={language==="es"?"page":undefined}>ES</a><a href={path.en} lang="en" aria-current={language==="en"?"page":undefined}>EN</a></nav></header>
  <main id="recorrido" className={styles.wrap}>
   <section className={styles.hero}>
    <div><p className={styles.kicker}>{t("Pablo Cieslik · Archivo 2004–2026","Pablo Cieslik · Archive 2004–2026")}</p>
      <h1>{t("Recorrido","An artist's")}<br/><em>{t("de artista.","journey.")}</em></h1>
      <p className={styles.lead}>{t("La escritura, la música, el tango y la tecnología son distintas maneras de hacer una misma pregunta. Este archivo reúne los momentos en que esas búsquedas se hicieron obra, escenario, conversación o memoria.","Writing, music, tango and technology are different ways of asking the same question. This archive brings together the moments when those explorations became works, performances, conversations or memories.")}</p>
      <a href="#archivo-vivo" className={styles.primary}>{t("Explorar el recorrido","Explore the journey")} <span aria-hidden="true">↓</span></a>
    </div>
    <figure><Image src="/inmersion/pablo/299.jpg" alt={t("Pablo Cieslik al teclado, rodeado por un aro de luz azul","Pablo Cieslik at a keyboard, framed by a blue ring of light")} width={720} height={480} priority unoptimized/><figcaption>{t("Entre el gesto y la señal · Archivo personal","Between gesture and signal · Personal archive")}</figcaption></figure>
   </section>
   <Timeline language={language}/>
   <section className={styles.closing}><p className={styles.kicker}>{t("El recorrido continúa","The journey continues")}</p><h2>{t("Lo que hacemos también deja memoria.","What we make leaves a memory.")}</h2><p>{t("Un archivo en construcción, alimentado por nuevos registros, obras y fuentes. Los enlaces de prensa permiten reconstruir cada momento sin confundir documentación con premios o selecciones.","An archive in the making, enriched by new records, works and sources. Press links help reconstruct each milestone without confusing documentation with awards or selections.")}</p><div><a href={profile}>{t("Volver al portfolio","Return to portfolio")} →</a><a href={"/prensa?lang="+language}>{t("Consultar prensa y trayectoria","Read press and references")} ↗</a></div></section>
  </main>
 </div>;
}
