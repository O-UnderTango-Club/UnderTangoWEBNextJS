import type { Metadata } from "next";
import Image from "next/image";
import "./portfolio.css";

const canonical = "https://www.undertangoclub.com/pablo-cieslik";
const profileUrls = { es: canonical, en: canonical + "/en" } as const;
type Language = keyof typeof profileUrls;

export function profileMetadata(language: Language): Metadata {
  const en = language === "en";
  const title = en
    ? "Pablo Cieslik | Project Manager and Creative Technology Director"
    : "Pablo Cieslik | Gerente de proyectos y director artístico-tecnológico";
  const description = en
    ? "Pablo Guillermo Cieslik, project manager and creative technology director based in Puerto Iguazú. Selected projects: 860 Multiversos, UnderTango Red and Festival Binacional La Frontera."
    : "Pablo Guillermo Cieslik, gerente de proyectos y director artístico-tecnológico en Puerto Iguazú. Casos realizados: 860 Multiversos, UnderTango Red y Festival Binacional La Frontera.";
  const url = profileUrls[language];
  return {
    title, description,
    alternates: { canonical: url, languages: {"es-AR": profileUrls.es, en: profileUrls.en, "x-default": profileUrls.es} },
    robots: { index: true, follow: true },
    openGraph: { title, description, type: "profile", url, locale: en ? "en_GB" : "es_AR",
      alternateLocale: [en ? "es_AR" : "en_GB"], firstName: "Pablo Guillermo", lastName: "Cieslik",
      siteName: "Ø UnderTango Club", images: [{ url: "/marca/esmeralda-social.jpg", width: 600, height: 600, alt: "Ø UnderTango Club" }] },
    twitter: { card: "summary", title, description, images: ["/marca/esmeralda-social.jpg"] },
  };
}

const identity = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "mainEntity": {
    "@type": "Person",
    "name": "Pablo Guillermo Cieslik",
    "alternateName": "Pablo Cieslik",
    "jobTitle": "Gerente de proyectos y director artístico-tecnológico",
    "worksFor": {
      "@type": "Organization",
      "name": "Ø UnderTango Club",
      "url": "https://www.undertangoclub.com/"
    },
    "sameAs": [
      "https://ar.linkedin.com/in/pablo-cieslik",
      "https://cancilleria.gob.ar/es/directorios-argentina-creativa/industria-musical/representantes-de-proyectos-musicales/pablo"
    ],
    "url": "https://www.undertangoclub.com/pablo-cieslik",
    "@id": "https://www.undertangoclub.com/pablo-cieslik#pablo"
  },
  "url": "https://www.undertangoclub.com/pablo-cieslik"
} as const;

export function Profile({ language }: { language: Language }) {
  const t = (spanish: string, english: string) => language === "en" ? english : spanish;
  const newTab = {
    target: "_blank",
    rel: "noopener noreferrer",
    title: t("Se abre en una pestaña nueva", "Opens in a new tab"),
  } as const;
  return (
    <div className="pc-profile" lang={language === "en" ? "en" : "es-AR"}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify({ ...identity, inLanguage: language === "en" ? "en" : "es-AR", url: profileUrls[language], mainEntity: { ...identity.mainEntity, jobTitle: t("Gerente de proyectos y director artístico-tecnológico", "Project manager and creative technology director") } }).replace(/</g, "\\u003c")}} />
      <a {...newTab} className="skip" href="#contenido">{t("Ir al contenido", "Skip to content")}</a>
<div className="wrap">
<header className="bar"><a {...newTab} className="brand" href="https://www.undertangoclub.com/">Ø <span>UnderTango Club</span></a><nav aria-label={t("Secciones", "Sections")}><a {...newTab} href="#casos">{t("Casos", "Projects")}</a><a {...newTab} href="#contacto">{t("Contacto", "Contact")}</a></nav>
<nav className="pc-languages" aria-label={t("Idioma del perfil", "Profile language")}>
  <a {...newTab} href="/pablo-cieslik" hrefLang="es-AR" lang="es" aria-current={language === "es" ? "page" : undefined}><span aria-hidden="true">🇦🇷</span> Español</a>
  <a {...newTab} href="/pablo-cieslik/en" hrefLang="en" lang="en" aria-current={language === "en" ? "page" : undefined}><span aria-hidden="true">🇬🇧</span> English</a>
</nav></header>
<main id="contenido">
<section className="hero" aria-labelledby="nombre">
<div className="hero-copy"><p className="label">{t("Puerto Iguazú · Triple Frontera", "Puerto Iguazú · Tri-Border Region")}</p><h1 id="nombre">Pablo<br />Cieslik<span>.</span></h1>
<p className="role">{t("Gerente de proyectos y director artístico-tecnológico", "Project manager and creative technology director")}</p>
<p className="intro">{t("Dirijo proyectos escénicos y audiovisuales donde el código dialoga con la danza y la música en vivo. En Ø UnderTango Club, coordino el trabajo del equipo y llevo cada proyecto del prototipo a la función.", "I lead stage and audiovisual projects that bring code into dialogue with dance and live music. At Ø UnderTango Club, I coordinate the team and take each project from prototype to performance.")}</p>
<a {...newTab} className="textlink" href="#casos">{t("Ver proyectos realizados", "Explore selected projects")}</a></div>
<figure className="hero-art"><Image src="/perfil-pablo/score.svg" width={740} height={680} alt="" unoptimized /><figcaption>{t("Estudio gráfico · Del gesto a la señal", "Graphic study · From gesture to signal")}</figcaption></figure>
</section>
<section className="work" id="casos" aria-labelledby="casostitulo"><p className="label">{t("Obra y producción", "Creative work and production")}</p><h2 id="casostitulo">{t("Casos realizados", "Selected projects")}</h2>
<article className="feature">
<div className="feature-body"><p className="label">{t("Performance audiovisual · Misiones, 2026", "Audiovisual performance · Misiones, 2026")}</p><h3>860<br />Multiversos</h3>
<p>{t("Un instrumento web que transforma las notas del teclado en imágenes en tiempo real. El público también puede enviar tomas breves que entran en la proyección y se transforman con los efectos de la obra.", "A web-based instrument that turns notes played on a keyboard into images in real time. Audience members can also submit short clips that become part of the projection and are transformed by the work’s visual effects.")}</p>
<dl><dt>{t("Mi rol", "My role")}</dt><dd>{t("Concepto, dirección artística y tecnológica, desarrollo de la interfaz e interpretación en teclado.", "Concept, artistic and technical direction, interface development and live keyboards.")}</dd><dt>{t("Realización", "Presented at")}</dt><dd>{t("Presentada en el Festival Multiversos en Puerto Iguazú y en Silicon Misiones, Posadas.", "Festival Multiversos in Puerto Iguazú and Silicon Misiones in Posadas.")}</dd></dl>
<div className="refs"><a {...newTab} href="https://www.undertangoclub.com/860">{t("Explorar la obra", "Explore the work")}</a><a {...newTab} href="https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/">{t("Cobertura del estreno", "Press coverage of the premiere")}</a></div></div>
<figure><Image src="/847/primera-voluntad.svg" alt={t("Afiche de Primera voluntad, 860 Multiversos", "Primera voluntad poster, 860 Multiversos")} width={720} height={900} loading="lazy" unoptimized /><figcaption>{t("Afiche de Primera voluntad · Ø UnderTango Club", "Primera voluntad poster · Ø UnderTango Club")}</figcaption></figure>
</article>
<div className="duo">
<article><p className="label">{t("Producto digital · Gestión de producción", "Digital product · Production management")}</p><h3>UnderTango Red</h3>
<p>{t("Desarrollé una plataforma para reunir agendas, ensayos, funciones y tareas de producción dispersas entre Argentina, Brasil y Paraguay.", "I developed a platform to bring schedules, rehearsals, performances and production tasks across Argentina, Brazil and Paraguay into one place.")}</p>
<p className="credit"><b>{t("Mi rol:", "My role:")}</b>{t(" diseño del flujo de trabajo, desarrollo y dirección tecnológica.", " workflow design, development and technical direction.")}</p><a {...newTab} className="textlink" href="https://red.undertangoclub.com/">{t("Visitar la plataforma", "Visit the platform")}</a></article>
<article><p className="label">{t("Música en vivo · Misiones, 2026", "Live music · Misiones, 2026")}</p><h3>Festival Binacional<br />La Frontera</h3>
<p>{t("UnderTango llevó a Bernardo de Irigoyen un quinteto que cruza tango, rock y electrónica. La propuesta se hizo en vivo con saxo, guitarra, bajo, batería y teclado.", "UnderTango brought a quintet blending tango, rock and electronic music to Bernardo de Irigoyen. The live lineup featured saxophone, guitar, bass, drums and keyboards.")}</p>
<p className="credit"><b>{t("Mi rol:", "My role:")}</b>{t(" dirección artística de UnderTango y teclado en escena.", " artistic direction for UnderTango and live keyboards.")}</p><a {...newTab} className="textlink" href="https://lavozdecataratas.com/2026/08/31/tango-rock-y-electronica-undertango-hizo-vibrar-el-festival-binacional-la-frontera/">{t("Ver la cobertura y los créditos del quinteto", "Read the coverage and see the quintet credits")}</a></article>
</div>
</section>
<section className="services" aria-labelledby="colab"><div><p className="label">{t("Colaboraciones", "Collaborations")}</p><h2 id="colab">{t("Del proyecto", "From prototype")}<br />{t("a la sala.", "to performance.")}</h2></div><div><p>{t("Trabajo con festivales, museos, galerías y equipos de producción que necesitan una obra audiovisual interactiva, una performance en vivo o alguien que coordine su realización.", "I work with festivals, museums, galleries and production teams looking for an interactive audiovisual work, a live performance or someone to bring the project together.")}</p>
<p className="secondary">{t("También soy músico, bailarín profesional de tango y autor. Trabajo en español, inglés y portugués.", "I’m also a musician, professional tango dancer and writer. I work in Spanish, English and Portuguese.")}</p>
<a {...newTab} className="textlink" href="https://cancilleria.gob.ar/es/directorios-argentina-creativa/productoras-artes-escenicas/o-undertango-club">{t("Ficha de UnderTango en Argentina Creativa", "UnderTango’s profile in Argentina Creativa")}</a></div></section>
</main><footer id="contacto"><div><p className="label">{t("Contacto", "Contact")}</p><h2>{t("Hablemos de tu proyecto.", "Let’s talk about your project.")}</h2><p><a {...newTab} href="mailto:undertangoclub@gmail.com">undertangoclub@gmail.com</a><span className="sep"> · </span><a {...newTab} href="https://www.instagram.com/undertangoclub/">@undertangoclub</a></p></div>
<a {...newTab} className="button" href="https://wa.me/5493757618270">{t("Contacto por WhatsApp", "Contact me on WhatsApp")}</a>
<div className="footline"><a {...newTab} href={"/contribuir?desde=pablo&lang="+language}>{t("Contribución voluntaria","Voluntary contribution")} ↗</a><a {...newTab} href={"/contribuir?desde=pablo-mensual&lang="+language}>{t("Hacete miembro","Become a member")} ↗</a></div>
<div className="footline"><span>© Pablo Cieslik · Ø UnderTango Club</span><span>Puerto Iguazú, Misiones, Argentina</span></div></footer>
</div>
    </div>
  );
}
