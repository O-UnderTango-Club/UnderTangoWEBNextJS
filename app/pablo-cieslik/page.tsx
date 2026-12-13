import type { Metadata } from "next";
import Image from "next/image";
import "./portfolio.css";

const canonical = "https://www.undertangoclub.com/pablo-cieslik";
const title = "Pablo Cieslik | Gerente de proyectos y director artístico-tecnológico";
const description = "Pablo Guillermo Cieslik, gerente de proyectos y director artístico-tecnológico en Puerto Iguazú. Casos realizados: 860 Multiversos, UnderTango Red y Festival Binacional La Frontera.";
export const metadata: Metadata = {
  title, description, alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { title, description, type: "profile", url: canonical, locale: "es_AR", firstName: "Pablo Guillermo", lastName: "Cieslik", siteName: "Ø UnderTango Club", images: [{ url: "/marca/esmeralda-social.jpg", width: 600, height: 600, alt: "Ø UnderTango Club" }] },
  twitter: { card: "summary", title, description, images: ["/marca/esmeralda-social.jpg"] },
};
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

export default function PabloCieslik() {
  return (
    <div className="pc-profile" lang="es-AR">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(identity).replace(/</g, "\\u003c")}} />
      <a className="skip" href="#contenido">Ir al contenido</a>
<div className="wrap">
<header className="bar"><a className="brand" href="https://www.undertangoclub.com/">Ø <span>UnderTango Club</span></a><nav aria-label="Secciones"><a href="#casos">Casos</a><a href="#contacto">Contacto</a></nav></header>
<main id="contenido">
<section className="hero" aria-labelledby="nombre">
<div className="hero-copy"><p className="label">Puerto Iguazú · Triple Frontera</p><h1 id="nombre">Pablo<br />Cieslik<span>.</span></h1>
<p className="role">Gerente de proyectos y director artístico-tecnológico</p>
<p className="intro">Dirijo proyectos escénicos y audiovisuales donde el código dialoga con la danza y la música en vivo. En Ø UnderTango Club, coordino el trabajo del equipo y llevo cada proyecto del prototipo a la función.</p>
<a className="textlink" href="#casos">Ver proyectos realizados</a></div>
<figure className="hero-art"><Image src="/perfil-pablo/score.svg" width={740} height={680} alt="" unoptimized /><figcaption>Estudio gráfico · Del gesto a la señal</figcaption></figure>
</section>
<section className="work" id="casos" aria-labelledby="casostitulo"><p className="label">Obra y producción</p><h2 id="casostitulo">Casos realizados</h2>
<article className="feature">
<div className="feature-body"><p className="label">Performance audiovisual · Misiones, 2026</p><h3>860<br />Multiversos</h3>
<p>Un instrumento web que transforma las notas del teclado en imágenes en tiempo real. El público también puede enviar tomas breves que entran en la proyección y se transforman con los efectos de la obra.</p>
<dl><dt>Mi rol</dt><dd>Concepto, dirección artística y tecnológica, desarrollo de la interfaz e interpretación en teclado.</dd><dt>Realización</dt><dd>Presentada en el Festival Multiversos en Puerto Iguazú y en Silicon Misiones, Posadas.</dd></dl>
<div className="refs"><a href="https://www.undertangoclub.com/860">Explorar la obra</a><a href="https://misionesonline.net/2026/12/03/multiversos-abrio-en-iguazu/">Cobertura del estreno</a></div></div>
<figure><Image src="/847/primera-voluntad.svg" alt="Afiche de Primera voluntad, 860 Multiversos" width={720} height={900} loading="lazy" unoptimized /><figcaption>Afiche de Primera voluntad · Ø UnderTango Club</figcaption></figure>
</article>
<div className="duo">
<article><p className="label">Producto digital · Gestión de producción</p><h3>UnderTango Red</h3>
<p>Desarrollé una plataforma para reunir agendas, ensayos, funciones y tareas de producción dispersas entre Argentina, Brasil y Paraguay.</p>
<p className="credit"><b>Mi rol:</b> diseño del flujo de trabajo, desarrollo y dirección tecnológica.</p><a className="textlink" href="https://red.undertangoclub.com/">Visitar la plataforma</a></article>
<article><p className="label">Música en vivo · Misiones, 2026</p><h3>Festival Binacional<br />La Frontera</h3>
<p>UnderTango llevó a Bernardo de Irigoyen un quinteto que cruza tango, rock y electrónica. La propuesta se hizo en vivo con saxo, guitarra, bajo, batería y teclado.</p>
<p className="credit"><b>Mi rol:</b> dirección artística de UnderTango y teclado en escena.</p><a className="textlink" href="https://lavozdecataratas.com/2026/08/31/tango-rock-y-electronica-undertango-hizo-vibrar-el-festival-binacional-la-frontera/">Ver la cobertura y los créditos del quinteto</a></article>
</div>
</section>
<section className="services" aria-labelledby="colab"><div><p className="label">Colaboraciones</p><h2 id="colab">Del proyecto<br />a la sala.</h2></div><div><p>Trabajo con festivales, museos, galerías y equipos de producción que necesitan una obra audiovisual interactiva, una performance en vivo o alguien que coordine su realización.</p>
<p className="secondary">También soy músico, bailarín profesional de tango y autor. Trabajo en español, inglés y portugués.</p>
<a className="textlink" href="https://cancilleria.gob.ar/es/directorios-argentina-creativa/productoras-artes-escenicas/o-undertango-club">Ficha de UnderTango en Argentina Creativa</a></div></section>
</main><footer id="contacto"><div><p className="label">Contacto</p><h2>Hablemos de tu proyecto.</h2><p><a href="mailto:undertangoclub@gmail.com">undertangoclub@gmail.com</a><span className="sep"> · </span><a href="https://www.instagram.com/undertangoclub/">@undertangoclub</a></p></div>
<a className="button" href="https://wa.me/5493757618270">Contacto por WhatsApp</a>
<div className="footline"><span>© Pablo Cieslik · Ø UnderTango Club</span><span>Puerto Iguazú, Misiones, Argentina</span></div></footer>
</div>
    </div>
  );
}
