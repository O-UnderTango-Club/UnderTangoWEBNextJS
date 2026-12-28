import type { Metadata } from "next";
import s from "./museo-familiar.module.css";

export const metadata: Metadata = {
  title: "Museos familiares y espacios 3D | Ø UnderTango Club",
  description: "Un archivo familiar que se transforma en un museo 3D: fotografías, mapas, música original y una mascota que acompaña el recorrido. Creemos juntos tu próximo espacio.",
  alternates: { canonical: "/museo-familiar" },
  openGraph: {
    title: "Una casa para la memoria | Ø UnderTango Club",
    description: "Un museo familiar en tres dimensiones, vivo y en constante crecimiento.",
    url: "/museo-familiar",
    images: [{ url: "/zielinski-media/casa-navidad.jpg", width: 1200, height: 630, alt: "Ilustración de un álbum, una radio y una casa acompañados por un gato." }],
  },
};

const museum = "/zielinski?lang=es";
const contactEmail = "mailto:undertangoclub@gmail.com?subject=" + encodeURIComponent("Quiero crear un espacio 3D con Ø UnderTango") + "&body=" + encodeURIComponent("Hola, Ø UnderTango Club. Me gustaría contarles mi idea para crear un espacio 3D.\n\nMi proyecto es: ");
const contactWhatsapp = "https://wa.me/5493757618270?text=" + encodeURIComponent("Hola, Ø UnderTango Club. Vi el museo familiar y me gustaría conversar sobre una idea para crear un espacio 3D con ustedes.");

export default function MuseoFamiliarPage() {
  return (
    <main className={s.page}>
      <header className={s.nav}>
        <a href="/" className={s.brand}>Ø UnderTango Club</a>
        <a href="/#obras" className={s.navLink}>Volver a las obras ↗</a>
      </header>
      <section className={s.hero} aria-labelledby="intro">
        <div className={s.heroText}>
          <p className={s.kicker}>Ø 360 / Arquitectura digital / Diciembre 2026</p>
          <h1 id="intro">Una casa para <em>la memoria.</em></h1>
          <p>¿Y si la historia de una familia fuera un lugar al que pudiéramos entrar?</p>
          <p>Así nació <strong>Zieliński · Raíces</strong>: un museo virtual que transforma la investigación, las fotografías y los recuerdos de nuestra familia en una casa que se puede recorrer desde cualquier lugar del mundo.</p>
          <a href={museum} className={s.primary} target="_blank" rel="noopener noreferrer nofollow">Entrar al museo <span aria-hidden="true">↗</span></a>
        </div>
        <figure className={s.heroImage}>
          <img src="/zielinski-media/casa-navidad.jpg" width="1200" height="630" alt="Ilustración del universo del museo: una casa, un álbum abierto, una radio, un árbol y un gato." />
          <figcaption>La idea de la casa: reunir la memoria en un lugar que podamos habitar.</figcaption>
        </figure>
      </section>
      <section className={s.section} aria-labelledby="recorrido">
        <div className={s.heading}>
          <p className={s.kicker}>01 / Un recorrido real</p>
          <h2 id="recorrido">Un archivo que se puede caminar.</h2>
          <p>El espacio 3D conecta el presente con el pasado mediante mapas de migraciones, ramas del árbol familiar, documentos, cartas y fotografías. No hace falta instalar nada: se puede entrar desde el teléfono o la computadora.</p>
        </div>
        <figure className={s.wideFigure}>
          <img src="/museo-familiar-media/overview.webp" width="1024" height="568" alt="Captura real del museo 3D: el vestíbulo con los mapas del presente y del pasado, la radio y el gato guía." />
          <figcaption>Vestíbulo del museo: la memoria se organiza en salas, mapas e historias.</figcaption>
        </figure>
        <div className={s.cards}>
          <article className={s.card}>
            <img loading="lazy" src="/museo-familiar-media/gallery.webp" width="1024" height="568" alt="Captura de la galería del museo con fotografías históricas enmarcadas, un árbol y una pizarra de saludos." />
            <div><p className={s.kicker}>02 / Fotografías y relatos</p><h3>Las paredes cuentan historias.</h3><p>Las imágenes, los documentos y las anécdotas adquieren un contexto. Cada sala permite descubrir recuerdos de distintas generaciones y comprender cómo se conectan.</p></div>
          </article>
          <article className={s.card}>
            <img loading="lazy" src="/museo-familiar-media/radio.webp" width="1024" height="568" alt="Captura de la radio virtual vintage con tres canciones seleccionables en el museo." />
            <div><p className={s.kicker}>03 / Música original</p><h3>Una radio con memoria.</h3><p>Compusimos música especialmente para acompañar la historia familiar. La radio forma parte del espacio: se puede encender y cambiar entre tres canciones dedicadas a sus raíces, a Harbin y a las fotografías. Su volumen acompaña la distancia de quien recorre la casa.</p></div>
          </article>
        </div>
        <div className={s.details}>
          <article><p className={s.kicker}>04 / Un compañero</p><h3>El gato que conoce la casa.</h3><p>Bursztyn, nuestra mascota digital, se mueve por el museo, acompaña al visitante y comparte fragmentos de la historia.</p></article>
          <article><p className={s.kicker}>05 / Una obra que crece</p><h3>La memoria sigue escribiéndose.</h3><p>El museo se actualiza a medida que la investigación avanza. Hay lugar para nuevas imágenes, relatos, correcciones y aportes familiares. Se puede recorrer en español, inglés, polaco y portugués.</p></article>
        </div>
        <a href={museum} className={s.secondary} target="_blank" rel="noopener noreferrer nofollow">Visitá el museo familiar ↗</a>
      </section>
      <section className={s.invite} aria-labelledby="invitacion">
        <p className={s.kicker}>06 / Construyamos juntos</p>
        <h2 id="invitacion">¿Qué lugar te gustaría imaginar?</h2>
        <p>Si te gustó esta idea y querés que la implementemos con tu árbol familiar, para nosotros sería un gusto trabajar en tu proyecto.</p>
        <p>Y no nos limitamos a los museos familiares. Si tenés una idea arquitectónica en tres dimensiones, una galería, un espacio para tu obra o un lugar que todavía no existe, podemos darle forma juntos.</p>
        <div className={s.buttons}>
          <a className={s.primary} href={contactWhatsapp} target="_blank" rel="noopener noreferrer">Contanos tu idea por WhatsApp ↗</a>
          <a className={s.secondary} href={contactEmail}>Escribinos por mail ↗</a>
        </div>
        <p className={s.note}>Empecemos por conversar. Cada proyecto encuentra su propia escala y su propia forma.</p>
      </section>
      <footer className={s.footer}><a href="/">Ø UnderTango Club</a><span>Arte · Lógica · Tecnología</span></footer>
    </main>
  );
}
