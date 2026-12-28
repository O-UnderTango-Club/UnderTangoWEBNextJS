"use client";

import {useEffect,useState} from "react";
import type {Language} from "./studio-copy";
import {editions} from "./studio-copy";
import {ctaEvent, ONLINE_TANGO, ClassFeedback} from "./components/service-links";
import s from "./studio.module.css";

const copy = {
 es: {
 title:"¿Qué es UnderTango?", subtitle:"Gerencia de proyectos artísticos y producción integral de experiencias",
 intro:"Somos una productora de identidad argentina que nació del tango y creció entre el arte y la tecnología. Diseñamos cada experiencia según lo que imaginás, dónde querés realizarla y con qué recursos contás.",
 offers:[
 ["Tango canónico","Espectáculos de danza e identidad argentina: desde una pareja de baile para una recepción hasta un show de tango para un gran escenario."],
 ["Música en vivo","Una banda, un solista o un ensamble. Adaptamos el formato, el repertorio y la energía al ambiente de tu evento."],
 ["Arte experimental","Ø 860, visuales que reaccionan a la música, participación del público y experiencias audiovisuales híbridas."]
 ],
 coordination:"Producción de principio a fin",
 coordinationBody:"Coordinamos artistas, equipos técnicos, dirección artística y logística. Podemos resolver tanto una presentación íntima como una producción con numerosos artistas y técnicos. La tradición y la experimentación son nuestros dos polos; la música en vivo es el puente entre ambos.",
 choice:"¿Qué estás buscando?", b2b:"Contratación artística", b2bBody:"Para hoteles, empresas, productoras, organizadores e instituciones. Si ya tenés una idea, la desarrollamos con vos; si no, te ayudamos a encontrar el formato indicado.",
 b2bList:["Shows personalizados de tango","Música funcional en vivo y bandas","Experiencias audiovisuales","Gerencia artística integral"],
 b2bCta:"Contanos qué tenés en mente", portfolio:"Ver producción y espectáculos",
 b2c:"Experiencias para el público", b2cBody:"Para turistas, residentes, estudiantes y quienes quieran disfrutar del tango. Elegí cómo participar según nuestra cartelera y disponibilidad.",
 b2cList:["Clases de tango","Milongas","Shows abiertos al público","Experiencias culturales"],
 agenda:"Ver agenda y próximas actividades", private:"Clases privadas", group:"Clases grupales", online:"Curso online",
 member:"Hacete miembro del club", memberBody:"La red de UnderTango Club reúne a artistas y personas apasionadas por el arte y la tecnología, la danza y la experimentación. Si querés formar parte, completá el formulario de membresía. No necesitás pagar para inscribirte.", memberCta:"Ir al portal de membresía",
 archive:"Archivo fotográfico en preparación", previous:"Año anterior", next:"Año siguiente", play:"Reanudar recorrido", pause:"Pausar recorrido",
 radio:"Radio UnderTango", listen:"Escuchar", music:"Abrir en YouTube Music", source:"Archivo propio", pending:"Encontrar en YouTube Music", open:"Abrir radio", close:"Cerrar radio"
 },
 en: {
 title:"What is UnderTango?", subtitle:"Artistic project management and full experience production",
 intro:"We are an Argentine cultural production studio born from tango and grown through art and technology. We design each experience around your idea, venue and resources.",
 offers:[["Traditional tango","Argentine dance performances, from an intimate couple's performance to a full stage show."],["Live music","A band, solo performer or ensemble, with repertoire and energy tailored to the occasion."],["Experimental art","Ø 860, music-reactive visuals, audience participation and hybrid audiovisual experiences."]],
 coordination:"End-to-end production", coordinationBody:"We coordinate artists, technicians, artistic direction and logistics, from an intimate performance to a large production. Tradition and experimentation are our two poles; live music bridges them.",
 choice:"What are you looking for?", b2b:"Book artistic production", b2bBody:"For hotels, companies, producers, event organizers and institutions. We develop your idea with you or help you choose the right format.",
 b2bList:["Tailored tango shows","Live background music and bands","Audiovisual experiences","Full artistic project management"],b2bCta:"Tell us what you have in mind",portfolio:"Explore production and shows",
 b2c:"Experiences for the public",b2cBody:"For visitors, residents, students and tango lovers. Choose how to take part according to our calendar and availability.",
 b2cList:["Tango classes","Milongas","Public shows","Cultural experiences"],agenda:"See upcoming activities",private:"Private classes",group:"Group classes",online:"Online course",
 member:"Become a club member",memberBody:"UnderTango Club's network brings together artists and people passionate about art, technology, dance and experimentation. Fill in the membership form to join. No payment is required to register.",memberCta:"Membership portal",
 archive:"Photo archive in preparation",previous:"Previous year",next:"Next year",play:"Resume timeline",pause:"Pause timeline",
 radio:"UnderTango Radio",listen:"Listen",music:"Open in YouTube Music",source:"Our own archive",pending:"Find in YouTube Music",open:"Open radio",close:"Close radio"
 },
 pt: {
 title:"O que é UnderTango?", subtitle:"Gestão de projetos artísticos e produção integral de experiências",
 intro:"Somos uma produtora de identidade argentina que nasceu do tango e cresceu entre arte e tecnologia. Criamos cada experiência conforme a sua ideia, o local e os recursos disponíveis.",
 offers:[["Tango tradicional","Espetáculos de dança e identidade argentina: de uma dupla para uma recepção a um show de tango em um grande palco."],["Música ao vivo","Uma banda, um solista ou um conjunto. Adaptamos o formato, repertório e energia ao ambiente do evento."],["Arte experimental","Ø 860, visuais que reagem à música, participação do público e experiências audiovisuais híbridas."]],
 coordination:"Produção do início ao fim",coordinationBody:"Coordenamos artistas, equipes técnicas, direção artística e logística, desde uma apresentação intimista até uma grande produção. A tradição e a experimentação são nossos dois polos; a música ao vivo é a ponte entre eles.",
 choice:"O que você está procurando?",b2b:"Contratação artística",b2bBody:"Para hotéis, empresas, produtoras, organizadores e instituições. Desenvolvemos sua ideia ou ajudamos a escolher o formato ideal.",
 b2bList:["Shows de tango personalizados","Música ao vivo e bandas","Experiências audiovisuais","Gestão artística integral"],b2bCta:"Conte o que você tem em mente",portfolio:"Ver produção e shows",
 b2c:"Experiências para o público",b2cBody:"Para turistas, moradores, estudantes e amantes do tango. Escolha como participar conforme a agenda e disponibilidade.",
 b2cList:["Aulas de tango","Milongas","Shows abertos ao público","Experiências culturais"],agenda:"Ver agenda e próximas atividades",private:"Aulas particulares",group:"Aulas em grupo",online:"Curso online",
 member:"Faça parte do clube",memberBody:"A rede UnderTango Club reúne artistas e pessoas apaixonadas por arte e tecnologia, dança e experimentação. Para participar, preencha o formulário de adesão. A inscrição não exige pagamento.",memberCta:"Portal de adesão",
 archive:"Arquivo fotográfico em preparação",previous:"Ano anterior",next:"Próximo ano",play:"Retomar percurso",pause:"Pausar percurso",
 radio:"Rádio UnderTango",listen:"Ouvir",music:"Abrir no YouTube Music",source:"Arquivo próprio",pending:"Encontrar no YouTube Music",open:"Abrir rádio",close:"Fechar rádio"
 }
} as const;
const images=["/assets/images/grupal1.png","/banda-spot/olhos-coloridos.jpg","/847/primera-voluntad.svg"];
export function Identity({lang}:{lang:Language}){
 const t=copy[lang];
 return <section id="que-es-undertango" className={s.block}>
  <h2>{t.title}</h2><h3 className={s.identitySubtitle}>{t.subtitle}</h3><p className={s.identityIntro}>{t.intro}</p>
  <div className={s.grid}>{t.offers.map(([title,body],i)=><article className={s.identityCard} key={title}>
    <div className={s.identityMedia} data-kind={i===2?"experimental":undefined}>{i===1?<div className={s.identityBandPhoto}><img src={images[i]} alt={title} loading="lazy"/></div>:<img src={images[i]} alt={title} loading="lazy"/>}</div><h3>{title}</h3><p>{body}</p>
  </article>)}</div>
  <div className={s.identityCoord}><h3>{t.coordination}</h3><p>{t.coordinationBody}</p></div>
 </section>
}
export function Channels({lang}:{lang:Language}){
 const t=copy[lang];const wa="https://wa.me/5493757618270?text="+encodeURIComponent({es:"Hola, quisiera consultar por una producción artística de UnderTango Club.",en:"Hello, I would like to inquire about an UnderTango Club artistic production.",pt:"Olá, gostaria de consultar sobre uma produção artística do UnderTango Club."}[lang]);
 return <section id="participar" className={s.block}><h2>{t.choice}</h2>
  <div className={s.channels}>
   <article className={s.channel}><h3>{t.b2b}</h3><p>{t.b2bBody}</p><ul>{t.b2bList.map(x=><li key={x}>{x}</li>)}</ul>
   <a className={s.primary} href={wa} target="_blank" rel="noopener noreferrer" {...ctaEvent("contratar_show","b2b_consulta","whatsapp_show",t.b2bCta,"whatsapp_click")}>{t.b2bCta} ↗</a>
   <a className={s.inline} href="/produccion-artistica" {...ctaEvent("contratar_show","b2b_portfolio","/produccion-artistica",t.portfolio)}>{t.portfolio} ↗</a></article>
   <article className={s.channel}><h3>{t.b2c}</h3><p>{t.b2cBody}</p><ul>{t.b2cList.map(x=><li key={x}>{x}</li>)}</ul>
   <a className={s.primary} href="/agenda" {...ctaEvent("aprender_tango","b2c_agenda","/agenda",t.agenda)}>{t.agenda} ↗</a>
   <div className={s.b2cLinks}><a href="/clasesPrivadas">{t.private} ↗</a><a href="/clasesGrupales">{t.group} ↗</a><a href={ONLINE_TANGO} target="_blank" rel="noopener noreferrer">{t.online} ↗</a></div></article>
  </div><ClassFeedback lang={lang} dark/>
 </section>
}
export function Membership({lang}:{lang:Language}){
 const t=copy[lang];return <section id="miembros" className={s.block}><div className={s.identityCoord}><div><h2>{t.member}</h2><p>{t.memberBody}</p></div><a className={s.primary} href={"/portal-membresia?lang="+lang} {...ctaEvent("membresia","registro_red","/portal-membresia",t.memberCta)}>{t.memberCta} ↗</a></div></section>
}
const years=Array.from({length:14},(_,i)=>2013+i);
const milestones=[2013,2015,2017,2025,2026];
export function HistoryCarousel({lang}:{lang:Language}){
 const t=copy[lang];const [index,setIndex]=useState(0);const [paused,setPaused]=useState(false);const [hover,setHover]=useState(false);
 useEffect(()=>{if(paused||hover||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;const timer=window.setInterval(()=>setIndex(i=>(i+1)%years.length),5000);return()=>window.clearInterval(timer)},[paused,hover]);
 const year=years[index], milestone=milestones.indexOf(year);
 return <div className={s.timeline} onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}>
 <div className={s.timelineImage} aria-live="off">{year===2026?<img src="/resumen-2026/music.webp" alt={String(year)} loading="lazy"/>:<div className={s.timelineMissing}><span>Ø</span><small>{t.archive}</small></div>}<strong>{year}</strong></div>
 <p>{milestone>=0?editions[lang].years[milestone]:t.archive}</p>
 <div className={s.timelineControls}><button type="button" aria-label={t.previous} onClick={()=>{setPaused(true);setIndex(i=>(i+years.length-1)%years.length)}}>←</button><button type="button" aria-label={paused?t.play:t.pause} onClick={()=>setPaused(v=>!v)}>{paused?"▶":"Ⅱ"}</button><button type="button" aria-label={t.next} onClick={()=>{setPaused(true);setIndex(i=>(i+1)%years.length)}}>→</button></div>
 <div className={s.timelineYears} aria-label={editions[lang].history}>{years.map((y,i)=><button type="button" key={y} aria-pressed={i===index} onClick={()=>{setPaused(true);setIndex(i)}}>{y}</button>)}</div>
 </div>
}
const tracks=[
 {title:"Viaje a la Luna",id:"O6ptP1UCYuk"},
 {title:"Artemis II",id:"aWY0T94EStI"},
 {title:"House UnderTango",id:""}
] as const;
export function Radio({lang}:{lang:Language}){
 const t=copy[lang];const [visible,setVisible]=useState(false);const [open,setOpen]=useState(false);const [selected,setSelected]=useState<number|null>(null);
 useEffect(()=>{const section=document.getElementById("participar");if(!section)return;const update=()=>setVisible(section.getBoundingClientRect().top<=window.innerHeight*0.8);update();window.addEventListener("scroll",update,{passive:true});window.addEventListener("resize",update);return()=>{window.removeEventListener("scroll",update);window.removeEventListener("resize",update)}},[]);
 const active=selected===null?null:tracks[selected];
 const music=(track:typeof tracks[number])=>track.id?"https://music.youtube.com/watch?v="+track.id:"https://music.youtube.com/search?q="+encodeURIComponent("Ø UnderTango Club "+track.title);
 return <aside className={s.radio} data-visible={visible||open} aria-label={t.radio}>
   {open&&<div className={s.radioPanel}><ol>{tracks.map((track,i)=><li key={track.title}><div><strong>{track.title}</strong>{track.id&&<button type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)}>{t.listen} ▶</button>}<a href={music(track)} target="_blank" rel="noopener noreferrer">{track.id?t.music:t.pending} ↗</a></div></li>)}</ol>
   {active?.id&&<iframe key={active.id} className={s.radioPlayer} src={"https://www.youtube-nocookie.com/embed/"+active.id+"?autoplay=1&playsinline=1&rel=0&playlist="+(selected===0?tracks[1].id:tracks[0].id)} title={active.title+" · "+t.radio} loading="eager" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}</div>}
   <div className={s.radioBar}><span>Ø</span><strong>{t.radio}</strong><button type="button" aria-expanded={open} onClick={()=>{setOpen(v=>!v);setSelected(null)}}>{open?t.close:t.open} {open?"−":"+"}</button></div>
 </aside>
}