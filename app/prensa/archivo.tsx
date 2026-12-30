"use client";
import { useState } from "react";
import type { Language } from "../studio-copy";
import { ctaEvent } from "../components/service-links";
import { entries, categories, type Category, type Entry } from "./archivo-data";
import styles from "./prensa.module.css";
const copy={
 es:{all:"Todo",authority:"Registros institucionales",recognition:"Reconocimientos y selecciones",press:"Medios y programación",catalogue:"Catálogos editoriales",search:"Buscar institución, obra, medio o año",records:"registros",links:"fuentes externas",none:"No hay coincidencias. Probá otra búsqueda.",open:"Abrir fuente original",visual:"Imagen de referencia de la obra",document:"Referencia de la fuente"},
 en:{all:"All",authority:"Institutional records",recognition:"Awards and selections",press:"Media and programmes",catalogue:"Publishing catalogues",search:"Search institution, work, outlet or year",records:"records",links:"external sources",none:"No matches. Try another search.",open:"Open original source",visual:"Reference image of the work",document:"Source reference"},
 pt:{all:"Tudo",authority:"Registros institucionais",recognition:"Reconhecimentos e seleções",press:"Mídia e programação",catalogue:"Catálogos editoriais",search:"Buscar instituição, obra, veículo ou ano",records:"registros",links:"fontes externas",none:"Nenhum resultado. Tente outra busca.",open:"Abrir fonte original",visual:"Imagem de referência da obra",document:"Referência da fonte"}
} as const;
const words=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ø/g," ").split(/[^a-z0-9]+/).filter(Boolean);
function Card({entry,lang}:{entry:Entry;lang:Language}){
 const t=copy[lang]; const first=entry.links[0];const [imageFailed,setImageFailed]=useState(false);
 return <article className={styles.entry} id={entry.id}>
  <a className={styles.thumb} href={first.url} target="_blank" rel="noopener noreferrer" aria-label={t.open+": "+entry.title[lang]} {...ctaEvent("","prensa_fuente_"+entry.id,first.url,first.label,"subintent_click")}>
   {entry.image&&!imageFailed?<img src={entry.image} alt={entry.title[lang]+" · "+t.visual} loading="lazy" onError={()=>setImageFailed(true)}/>:<div className={styles.sourceTile} data-category={entry.category}><span className={styles.tileIcon} aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 7h8M8 11h8M8 15h5"/></svg></span><strong>{entry.mark}</strong><span>{t.document}</span></div>}
  </a>
  <div className={styles.body}><p className={styles.source}>{entry.source}{entry.year?" · "+entry.year:null}</p><h3>{entry.title[lang]}</h3><p className={styles.desc}>{entry.description[lang]}</p>
   <ul className={styles.links}>{entry.links.map(link=><li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer" {...ctaEvent("","prensa_fuente_"+entry.id,link.url,link.label,"subintent_click")}>{link.label} <span aria-hidden="true">↗</span></a></li>)}</ul>
  </div>
 </article>;
}
export default function Archive({lang}:{lang:Language}){
 const [category,setCategory]=useState<Category|"all">("all");const [query,setQuery]=useState("");const t=copy[lang];const q=words(query);
 const filtered=entries.filter(e=>(category==="all"||e.category===category)&&q.every(term=>words([e.title[lang],e.source,e.year,e.description[lang],e.mark,...e.links.map(l=>l.label)].join(" ")).some(word=>word.startsWith(term))));
 return <div id="archivo" className={styles.archive}>
   <div className={styles.controls}><label className={styles.search}><span className={styles.srOnly}>{t.search}</span><input type="search" value={query} placeholder={t.search} onChange={e=>setQuery(e.target.value)}/></label>
    <div className={styles.filters}>{(["all",...categories] as const).map(cat=><button key={cat} type="button" aria-pressed={category===cat} onClick={()=>setCategory(cat)}>{t[cat]} <span>{cat==="all"?entries.length:entries.filter(e=>e.category===cat).length}</span></button>)}</div>
    <p className={styles.count} aria-live="polite">{filtered.length} {t.records} · {filtered.reduce((n,e)=>n+e.links.length,0)} {t.links}</p>
   </div>
   {!filtered.length&&<p className={styles.empty}>{t.none}</p>}
   {categories.map(cat=>{const matching=filtered.filter(e=>e.category===cat); const sorted=cat==="authority"?matching:[...matching].sort((a,b)=>Number(b.year)-Number(a.year));return matching.length>0&&<section key={cat} className={styles.group} aria-labelledby={"group-"+cat}><h2 id={"group-"+cat}>{t[cat]} <small>{matching.length}</small></h2><div className={styles.grid}>{sorted.map(entry=><Card key={entry.id} entry={entry} lang={lang}/>)}</div></section>})}
 </div>;
}
