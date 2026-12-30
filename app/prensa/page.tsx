import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import type { Language } from "../studio-copy";
import Archive from "./archivo";
import styles from "./prensa.module.css";
const copy = {
 es:{title:"Institucional y prensa",intro:"Registro de fuentes externas sobre Ø UnderTango Club y Pablo Cieslik: organismos, bibliotecas, universidades, premios, selecciones, medios y catálogos.",back:"Volver a UnderTango",portfolio:"Portfolio de Pablo",note:"Un archivo abierto y en crecimiento. Cada referencia enlaza a un registro externo; una ficha, una preselección y un premio no son lo mismo. Las imágenes son referencias visuales, no copias de los documentos."},
 en:{title:"Institutional records and press",intro:"External references to Ø UnderTango Club and Pablo Cieslik: institutions, libraries, universities, awards, selections, media and catalogues.",back:"Back to UnderTango",portfolio:"Pablo's portfolio",note:"An evolving archive. Every reference links to an external record; a listing, a shortlist and an award are not equivalent. Images are visual references, not copies of the documents."},
 pt:{title:"Institucional e imprensa",intro:"Registro de fontes externas sobre Ø UnderTango Club e Pablo Cieslik: instituições, bibliotecas, universidades, prêmios, seleções, mídia e catálogos.",back:"Voltar ao UnderTango",portfolio:"Portfólio de Pablo",note:"Um arquivo aberto e em crescimento. Cada referência leva a um registro externo; cadastro, pré-seleção e prêmio não equivalem. As imagens são referências visuais, não cópias dos documentos."}
} as const;
type Props={searchParams:Promise<{lang?:string}>};
async function language({searchParams}:Props):Promise<Language>{
 const p=(await searchParams).lang;
 if(p==="es"||p==="pt"||p==="en")return p;
 const preferred=(await cookies()).get("ut-home-language")?.value;
 if(preferred==="es"||preferred==="pt"||preferred==="en")return preferred;
 const browser=(await headers()).get("accept-language")?.split(",")[0].toLowerCase();
 return browser?.startsWith("pt")?"pt":!browser||browser.startsWith("es")?"es":"en";
}
export async function generateMetadata(props:Props):Promise<Metadata>{
 const lang=await language(props);const t=copy[lang];
 return {title:`${t.title} | Ø UnderTango Club · Pablo Cieslik`,description:t.intro,alternates:{canonical:"/prensa",languages:{es:"/prensa?lang=es",en:"/prensa?lang=en",pt:"/prensa?lang=pt","x-default":"/prensa"}},openGraph:{title:`${t.title} | Ø UnderTango Club`,description:t.intro,url:"/prensa?lang="+lang,type:"website"}};
}
export default async function Press(props:Props){
 const lang=await language(props);const t=copy[lang];
 return <main className={styles.page} lang={lang}>
  <header className={styles.top}><a href={"/?lang="+lang}>Ø UNDER TANGO CLUB</a><nav aria-label={lang==="es"?"Idioma":lang==="pt"?"Idioma":"Language"}>{(["es","en","pt"] as const).map(l=><a key={l} href={"/prensa?lang="+l} aria-current={l===lang?"page":undefined}>{l.toUpperCase()}</a>)}</nav></header>
  <section className={styles.intro}><p className={styles.eyebrow}>Ø &nbsp; / &nbsp; 2004 — 2026</p><h1>{t.title}</h1><p>{t.intro}</p></section>
  <Archive lang={lang}/>
  <footer className={styles.footer}><p>{t.note}</p><div><a href={"/?lang="+lang}>← {t.back}</a><a href={lang==="en"?"/pablo-cieslik/en":"/pablo-cieslik"}>{t.portfolio} ↗</a></div></footer>
 </main>;
}
