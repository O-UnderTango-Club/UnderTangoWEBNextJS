import type { Metadata } from "next";
import Image from "next/image";
import "./portfolio.css";

const canonical = "https://www.undertangoclub.com/pablo-cieslik";
const profileUrls = { es: canonical, en: canonical + "/en" } as const;
type Language = keyof typeof profileUrls;

export function profileMetadata(language: Language): Metadata {
  const en = language === "en";
  const title = en
    ? "Pablo Cieslik | Artist, Composer and Creative Technology Director"
    : "Pablo Cieslik | Artista, compositor y director de tecnología creativa";
  const description = en
    ? "Pablo Cieslik, founder of Ø UnderTango Club. Explore his B·Arte award-winning video, books, recordings, live performances and interactive works."
    : "Pablo Cieslik, fundador de Ø UnderTango Club. Video premiado en B·Arte, libros, discos, obras interactivas y performances en vivo.";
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
    "award": "Premio B·Arte 2022 · Primer Premio Video",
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
      <a className="skip" href="#contenido">{t("Ir al contenido", "Skip to content")}</a>
<div className="wrap">
<header className="bar"><a {...newTab} className="brand" href="https://www.undertangoclub.com/">Ø <span>UnderTango Club</span></a><nav aria-label={t("Secciones", "Sections")}><a href="#casos">{t("Obras", "Works")}</a><a href="#archivo">{t("Archivo", "Archive")}</a><a href="#contacto">{t("Contacto", "Contact")}</a></nav>
<nav className="pc-languages" aria-label={t("Idioma del perfil", "Profile language")}>
  <a href="/pablo-cieslik" hrefLang="es-AR" lang="es" aria-current={language === "es" ? "page" : undefined}><span aria-hidden="true">🇦🇷</span> Español</a>
  <a href="/pablo-cieslik/en" hrefLang="en" lang="en" aria-current={language === "en" ? "page" : undefined}><span aria-hidden="true">🇬🇧</span> English</a>
</nav></header>
<main id="contenido">
<section className="hero" aria-labelledby="nombre">
<div className="hero-copy"><p className="label">{t("Puerto Iguazú · Triple Frontera", "Puerto Iguazú · Tri-Border Region")}</p><h1 id="nombre">Pablo<br />Cieslik<span>.</span></h1>
<p className="role">{t("Artista, compositor y director de Ø UnderTango Club", "Artist, composer and director of Ø UnderTango Club")}</p>
<p className="intro">{t("Escribo, compongo y bailo tango. En 2012 publiqué mi primera novela y fundé Ø UnderTango Club. Desde la Triple Frontera, dirijo un equipo de artistas y programadores. Juntos construimos instrumentos que el público puede tocar desde su lugar en la sala.", "I write, compose music and dance tango. In 2012 I published my first novel and founded Ø UnderTango Club. Based where Argentina, Brazil and Paraguay meet, I lead a team of artists and programmers. Together we build instruments the audience can play from their seats.")}</p>
<a className="textlink" href="#casos">{t("Explorar las obras", "Explore selected projects")}</a><span aria-hidden="true"> · </span><a className="textlink" href={language === "en" ? "/pablo-cieslik/en/journey" : "/pablo-cieslik/recorrido"}>{t("Recorrido de artista", "Artistic journey")} →</a></div>
<figure className="hero-art"><Image src="/perfil-pablo/score.svg" width={740} height={680} alt="" unoptimized /><figcaption>{t("Estudio gráfico · Del gesto a la señal", "Graphic study · From gesture to signal")}</figcaption></figure>
</section>
<section className="work" id="casos" aria-labelledby="casostitulo"><p className="label">{t("Obra y producción", "Creative work and production")}</p><h2 id="casostitulo">{t("Obras elegidas", "Selected projects")}</h2>
<article className="feature">
<div className="feature-body"><p className="label">{t("Performance audiovisual · Misiones, 2026", "Audiovisual performance · Misiones, 2026")}</p><h3>Ø 860<br /><span style={{fontSize:"0.63em"}}>Primera Voluntad</span></h3>
<p>{t("Un instrumento web que transforma las notas del teclado en imágenes en tiempo real. El público también puede enviar tomas breves que entran en la proyección y se transforman con los efectos de la obra.", "A web-based instrument that turns notes played on a keyboard into images in real time. Audience members can also submit short clips that become part of the projection and are transformed by the work’s visual effects.")}</p>
<dl><dt>{t("Mi rol", "My role")}</dt><dd>{t("Concepto, dirección artística y tecnológica, desarrollo de la interfaz e interpretación en teclado.", "Concept, artistic and technical direction, interface development and live keyboards.")}</dd><dt>{t("Realización", "Presented at")}</dt><dd>{t("Festival Multiversos, 2 de diciembre de 2026 en Puerto Iguazú y 12 de diciembre en Silicon Misiones, Posadas.", "Festival Multiversos, 2 December 2026 in Puerto Iguazú and 12 December at Silicon Misiones, Posadas.")}</dd></dl>
<div className="refs"><a {...newTab} href="https://www.undertangoclub.com/860">{t("Explorar la obra", "Explore the work")}</a><a {...newTab} href="https://www.undertangoclub.com/#caso-860">{t("Ver el registro", "Performance archive")}</a><a {...newTab} href="https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/">{t("Prensa del festival", "Festival press")}</a></div></div>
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
<section className="work" id="archivo" aria-labelledby="archivo-titulo">
<p className="label">{t("Archivo de obra · 2012–2026","Selected archive · 2012–2026")}</p>
<h2 id="archivo-titulo">{t("Video, libros y música","Video, books and music")}</h2>
<div className="duo">
<article><p className="label">{t("Primer Premio de Video · B·Arte 2022","First Prize in Video · B·Arte 2022")}</p>
<h3 lang="es">Dos inteligencias artificiales hablando entre sí</h3>
<p>{t("¿En qué momento dos voces que se alternan empiezan a conversar? En este video exploré los malentendidos y el ritmo de un diálogo entre dos inteligencias artificiales. La ONG Bitcoin Argentina distinguió la obra con el primer premio de su categoría.", "When do two voices taking turns become a conversation? In this video I explored the rhythm and misunderstandings of an exchange between two artificial intelligences. Bitcoin Argentina awarded it first prize in the video category.")}</p>
<div className="refs"><a {...newTab} href="https://www.youtube.com/watch?v=28A8C7a-WJQ">{t("Ver el video","Watch the video")}</a><a {...newTab} href="https://es.scribd.com/document/931688469/Ongbitcoin-Libro-Arte-Finalmayo">{t("Catálogo B·Arte · pág. 43","B·Arte catalogue · p. 43")}</a></div></article>
<article><p className="label">{t("Novela · Tinta Libre, Córdoba · 2012","Novel · Tinta Libre, Córdoba · 2012")}</p>
<h3 lang="es">Volviendo a casa</h3>
<p>{t("Guillermo vuelve al pueblo de su infancia. Los recuerdos de su madre, de un amigo y de su padre dan forma a las tres partes de mi primera novela. En 2013 fue uno de los diez libros que representaron a Misiones en la 39.ª Feria Internacional del Libro de Buenos Aires.", "Guillermo returns to his childhood town. Memories of his mother, a friend and his father shape the three parts of my first novel. In 2013 it was one of ten books selected to represent Misiones at the 39th Buenos Aires International Book Fair.")}</p>
<div className="refs"><a {...newTab} href="https://www.tintalibre.com.ar/book/45/Volviendo_a_casa">{t("Ficha editorial","Publisher’s page")}</a><a {...newTab} href="https://misionesonline.net/2013/05/04/escritores-misioneros-presentaron-sus-obras-en-el-escenario-mayor-de-la-feria-internacional-del-libro/">{t("Feria del Libro","Book fair coverage")}</a></div>
<p className="credit"><a {...newTab} href="https://www.barnesandnoble.com/w/1n1-pablo-cieslik/1143800587"><i>1n1</i> · 2023</a> — {t("Libro digital en inglés sobre un viaje de transformación personal.","An English-language e-book about a journey of self-discovery.")}</p></article>
</div>
<div className="duo">
<article><p className="label">{t("Cine y videodanza","Film and dance on screen")}</p><h3>{t("Del cuerpo a la pantalla","Dance on screen")}</h3>
<p>{t("En 2020, mi videodanza Danza telepática fue seleccionada en la convocatoria Video + Arte del Instituto de Artes Audiovisuales de Misiones. En 2026, el cortometraje Justicia de frente integró la selección oficial del Festival Multiversos.", "In 2020, the Misiones audiovisual institute selected my dance film Danza telepática for Video + Arte. In 2026, my short film Justicia de frente was part of the official selection at Festival Multiversos.")}</p>
<div className="refs"><a {...newTab} href="https://www.youtube.com/watch?v=AbXdZW1YvL0">Danza telepática</a><a {...newTab} href="/multiversos/justicia-de-frente.mp4">Justicia de frente</a><a {...newTab} href="https://www.youtube.com/watch?v=c8xihWA_0L0">Øid Mortales · {t("Capítulo 1","Chapter 1")}</a><a {...newTab} href="https://www.youtube.com/channel/UCMQR794GzWRFWoTrPhRPZtw">{t("Primeros años de UnderTango","Early UnderTango archive")}</a></div></article>
<article><p className="label">{t("Discografía · Ø UnderTango Club","Recordings · Ø UnderTango Club")}</p>
<h3>{t("Tango electrónico","Electronic tango")}</h3>
<p>{t("El proyecto de tango electrónico recibió apoyo del programa de Fomento a las Industrias Culturales de Misiones en 2022 y de la convocatoria de Fomento Regional del Instituto Nacional de la Música en 2023.", "The electronic tango project received support from the Misiones cultural industries programme in 2022 and a regional grant from Argentina’s National Institute of Music in 2023.")}</p>
<dl style={{gridTemplateColumns:"auto 1fr"}}>
{[
["2025","Prosperidad y libertad","prosperidad-y-libertad/1824797004"],
["2026","Un corte y una quebrada temporal","un-corte-y-una-quebrada-temporal/1894363180"],
["2026","Pasando revista","pasando-revista/6812492013"],
["2026","Nueva inocencia","nueva-inocencia/6808424360"]
].map(([year,name,url])=><div key={url} style={{display:"contents"}}><dt>{year}</dt><dd><a {...newTab} href={"https://music.apple.com/us/album/"+url}>{name}</a></dd></div>)}
</dl></article></div>
<div className="refs"><a href={language === "en" ? "/pablo-cieslik/en/journey" : "/pablo-cieslik/recorrido"}>{t("Ver el recorrido completo","Explore the full journey")} →</a><a {...newTab} href="https://ar.linkedin.com/in/pablo-cieslik">LinkedIn</a><a {...newTab} href="https://cancilleria.gob.ar/es/directorios-argentina-creativa/industria-musical/representantes-de-proyectos-musicales/pablo">{t("Perfil en Cancillería Argentina","Argentine Foreign Ministry profile")}</a><a {...newTab} href="https://cultura.misiones.gob.ar/2023/04/02/estos-son-los-beneficiarios-del-fic-2022/">FIC 2022</a></div>
</section>
<section className="services" aria-labelledby="colab"><div><p className="label">{t("Colaboraciones", "Collaborations")}</p><h2 id="colab">{t("Del proyecto", "From prototype")}<br />{t("a la sala.", "to performance.")}</h2></div><div><p>{t("Trabajo con festivales, museos, galerías y equipos de producción que necesitan una obra audiovisual interactiva, una performance en vivo o alguien que coordine su realización.", "I work with festivals, museums, galleries and production teams looking for an interactive audiovisual work, a live performance or someone to bring the project together.")}</p>
<p className="secondary">{t("También soy músico, bailarín profesional de tango y autor. Trabajo en español, inglés y portugués.", "I’m also a musician, professional tango dancer and writer. I work in Spanish, English and Portuguese.")}</p>
<a {...newTab} className="textlink" href="https://cancilleria.gob.ar/es/directorios-argentina-creativa/productoras-artes-escenicas/o-undertango-club">{t("Ficha de UnderTango en Argentina Creativa", "UnderTango’s profile in Argentina Creativa")}</a></div></section>
</main><footer id="contacto"><div><p className="label">{t("Contacto", "Contact")}</p><h2>{t("Hablemos de tu proyecto.", "Let’s talk about your project.")}</h2><p><a {...newTab} href="mailto:undertangoclub@gmail.com">undertangoclub@gmail.com</a><span className="sep"> · </span><a {...newTab} href="https://www.instagram.com/undertangoclub/">@undertangoclub</a></p></div>
<a {...newTab} className="button" href="https://wa.me/5493757618270">{t("Contacto por WhatsApp", "Contact me on WhatsApp")}</a>
<div className="footline"><a {...newTab} href={"/contribuir?desde=pablo&lang="+language}>{t("Contribución voluntaria","Voluntary contribution")} ↗</a><a {...newTab} href={"/contribuir?desde=pablo-mensual&lang="+language}>{t("Hacete miembro","Become a member")} ↗</a></div>
<div className="footline"><span>© Pablo Cieslik · Ø UnderTango Club</span><span>Puerto Iguazú, Misiones, Argentina</span></div><div className="footline" style={{alignItems:"center",gap:"1rem",paddingBlock:"1.5rem"}}><div><p className="label">Ø 360 · La obra de las obras</p><p>{t("En la sala 11 están mis escritos. La puerta 111 lleva a las novelas.","Room 11 houses my writing. Door 111 leads to the novels.")}</p></div><a className="button" href={"/360?sala=11&lang="+language}>{t("Entrar a la sala 11 · Escritos","Enter Room 11 · Writings")} →</a></div></footer>
</div>
    </div>
  );
}
