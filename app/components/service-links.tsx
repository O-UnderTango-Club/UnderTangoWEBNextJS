import type { Language } from "../studio-copy";
import c from "./service-links.module.css";

export const ONLINE_TANGO = "https://hotmart.com/es/marketplace/productos/20-lecciones-de-tango/F62016758K";
export const GOOGLE_PROFILE = "https://www.google.com/maps?cid=15301998177575570029";
const WA = "https://wa.me/5493757618270";
const showMessages = {
  es: "Hola, quisiera consultar por la contratación de un show de UnderTango Club.",
  en: "Hello, I would like to ask about booking a show by UnderTango Club.",
  pt: "Olá, gostaria de consultar sobre a contratação de um show do UnderTango Club."
};
const classMessages = {
  es: "Hola, quisiera compartir una devolución sobre mi experiencia en una clase.",
  en: "Hello, I would like to share feedback on my class experience.",
  pt: "Olá, gostaria de compartilhar uma avaliação sobre minha experiência na aula."
};

export function ctaEvent(intent: string, subintent: string, destination: string, label: string, event = "intent_click") {
  return {
    "data-undertango-event": event,
    "data-undertango-intent": intent,
    "data-undertango-subintent": subintent,
    "data-undertango-destination": destination,
    "data-undertango-cta": label,
  };
}
const external = {target:"_blank", rel:"noopener noreferrer"} as const;
const serviceCopy = {
  es: {
    title:"El tango, de distintas maneras", show:"Contratá un show", showBody:"Tango bailado, música en vivo y producción artística para tu evento.", shows:"Ver espectáculos", contact:"Consultar contratación",
    classes:"Tomá clases", classBody:"En Puerto Iguazú y Foz do Iguaçu. Elegí tu forma de aprender.", private:"Clases privadas", group:"Clases grupales",
    online:"Comprá el curso online", onlineBody:"20 lecciones originales en español, a tu ritmo. Consultá el precio y las condiciones en Hotmart.", buy:"Ver curso y comprar",
    press:"Prensa"
  },
  en: {
    title:"Find your way into tango", show:"Book a show", showBody:"Tango dance, live music and artistic production for your event.", shows:"Explore our shows", contact:"Ask about booking",
    classes:"Take tango classes", classBody:"In Puerto Iguazú and Foz do Iguaçu. Choose how you want to learn.", private:"Private classes", group:"Group classes",
    online:"Buy the online course", onlineBody:"20 original lessons in Spanish, at your own pace. Check pricing and conditions on Hotmart.", buy:"View and buy course",
    press:"Press"
  },
  pt: {
    title:"Encontre seu jeito de viver o tango", show:"Contrate um show", showBody:"Tango dançado, música ao vivo e produção artística para o seu evento.", shows:"Conheça os shows", contact:"Consultar contratação",
    classes:"Faça aulas de tango", classBody:"Em Puerto Iguazú e Foz do Iguaçu. Escolha como quer aprender.", private:"Aulas particulares", group:"Aulas em grupo",
    online:"Compre o curso online", onlineBody:"20 aulas originais em espanhol, no seu ritmo. Consulte preço e condições na Hotmart.", buy:"Ver e comprar o curso",
    press:"Imprensa"
  }
} as const;
export function showPath(lang: Language) { return lang==="es"?"/shows":"/shows/"+lang; }
export function QuickServices({lang}:{lang:Language}){
  const t=serviceCopy[lang];
  return <nav className={c.quick} aria-label={t.title}>
    <a href={showPath(lang)} {...ctaEvent("contratar_show","home_show",showPath(lang),t.show)}>{t.show}<span aria-hidden="true">↗</span></a>
    <a href="#participar" {...ctaEvent("aprender_tango","home_clases","#participar",t.classes)}>{t.classes}<span aria-hidden="true">↓</span></a>
    <a href={ONLINE_TANGO} {...external} {...ctaEvent("aprender_tango","home_curso_hotmart","hotmart_F62016758K",t.online)}>{t.online}<span aria-hidden="true">↗</span></a>
    <a href={"/prensa?lang="+lang} {...ctaEvent("","home_prensa","/prensa",t.press)}>{t.press}<span aria-hidden="true">↗</span></a>
  </nav>
}
export function ClassFeedback({lang="es",dark=false}:{lang?:Language;dark?:boolean}){
  const t={
    es:{title:"Tu experiencia nos ayuda a mejorar.",body:"Si ya tomaste una clase, contanos cómo fue. Tu opinión sincera, sea cual sea, nos ayuda a seguir aprendiendo.",map:"Encontranos en Google Maps",review:"Dejá tu reseña en Google",private:"Compartir una devolución en privado"},
    en:{title:"Your experience helps us improve.",body:"If you have taken a class, tell us how it went. Your honest feedback, whatever it is, helps us keep learning.",map:"Find us on Google Maps",review:"Leave a Google review",private:"Share feedback privately"},
    pt:{title:"Sua experiência nos ajuda a melhorar.",body:"Se você já fez uma aula, conte como foi. Sua opinião sincera, seja ela qual for, nos ajuda a continuar aprendendo.",map:"Encontre-nos no Google Maps",review:"Deixe sua avaliação no Google",private:"Compartilhar uma opinião em particular"}
  }[lang];
  return <section className={c.feedback} data-tone={dark?"dark":"light"} aria-label={t.title}>
    <div><p className={c.kicker}>Ø UnderTango Club</p><h2>{t.title}</h2><p>{t.body}</p></div>
    <div className={c.feedbackLinks}>
      <a href={GOOGLE_PROFILE} {...external} {...ctaEvent("aprender_tango","mapa_google","google_maps_profile",t.map,"subintent_click")}>{t.map} <span aria-hidden="true">↗</span></a>
      <a href={GOOGLE_PROFILE} {...external} {...ctaEvent("aprender_tango","resena_google","google_maps_profile",t.review,"subintent_click")}>{t.review} <span aria-hidden="true">↗</span></a>
      <a href={WA+"?text="+encodeURIComponent(classMessages[lang])} {...external} {...ctaEvent("aprender_tango","devolucion_clase_privada","whatsapp_feedback",t.private,"whatsapp_click")}>{t.private} <span aria-hidden="true">↗</span></a>
    </div>
  </section>;
}
export function Services({lang}:{lang:Language}){
  const t=serviceCopy[lang];
  return <section id="participar" className={c.services} aria-labelledby="services-heading">
    <p className={c.kicker}>Ø UnderTango Club</p>
    <h2 id="services-heading">{t.title}</h2>
    <div className={c.cards}>
      <article className={c.card}><h3>{t.show}</h3><p>{t.showBody}</p><div>
        <a href={showPath(lang)} {...ctaEvent("contratar_show","catalogo_shows",showPath(lang),t.shows,"subintent_click")}>{t.shows} ↗</a>
        <a href={WA+"?text="+encodeURIComponent(showMessages[lang])} {...external} {...ctaEvent("contratar_show","consulta_comercial","whatsapp_show",t.contact,"whatsapp_click")}>{t.contact} ↗</a>
      </div></article>
      <article className={c.card}><h3>{t.classes}</h3><p>{t.classBody}</p><div>
        <a href="/clasesPrivadas" {...ctaEvent("aprender_tango","clase_privada","/clasesPrivadas",t.private,"subintent_click")}>{t.private} ↗</a>
        <a href="/clasesGrupales" {...ctaEvent("aprender_tango","clase_grupal","/clasesGrupales",t.group,"subintent_click")}>{t.group} ↗</a>
      </div></article>
      <article className={c.card}><h3>{t.online}</h3><p>{t.onlineBody}</p><div>
        <a href={ONLINE_TANGO} {...external} {...ctaEvent("aprender_tango","curso_online_hotmart","hotmart_F62016758K",t.buy,"subintent_click")}>{t.buy} ↗</a>
      </div></article>
    </div>
    <ClassFeedback lang={lang} dark/>
  </section>;
}
