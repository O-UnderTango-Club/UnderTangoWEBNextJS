import type { Metadata } from "next";
import Image from "next/image";

const canonical = "https://www.undertangoclub.com/pablocieslik";
const title = "Pablo Guillermo Cieslik | Tecnología creativa, escritura y música";
const description = "Obra seleccionada de Pablo Cieslik: escritura, dirección creativa, música y arte generativo desde Puerto Iguazú.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical, languages: { es: canonical, en: canonical + "?lang=en", "x-default": canonical } },
  openGraph: { title, description, url: canonical, type: "profile", locale: "es_AR", alternateLocale: ["en_US"], siteName: "Ø UnderTango Club", images: [{ url: "/marca/esmeralda-social.jpg", width: 600, height: 600, alt: "Ø UnderTango Club" }] },
};

const links = {
  novel: "https://www.elterritorio.com.ar/noticias/2012/07/06/309020-volviendo-a-casa-el-primer-libro-de-pablo-cieslik",
  author: "https://tintalibre.com.ar/author/19/Pablo_Guillermo_Cieslik",
  article: "https://pablocieslik.wixsite.com/undertango/post/10-hot-questions-about-tango-answered-by-a-professional-tango-dancer",
  directory: "https://cancilleria.gob.ar/en/argentina-creativa-directories/performing-arts-production-companies/o-undertango-club",
};

const copies = {
  es: {
    index: "Obra seleccionada", contact: "Contacto", language: "English",
    location: "Puerto Iguazú · Triple Frontera",
    role: "Tecnología creativa, escritura y música.",
    intro: "Fundé Ø UnderTango Club en la Triple Frontera. Diseño herramientas para coordinar producciones entre Argentina, Brasil y Paraguay, escribo ficción y compongo música para la escena. Trabajo en español, inglés y portugués.",
    discover: "Explorar la obra", label: "Estudio de frecuencia · 111 / 222 / 333 Hz",
    selected: "Obra seleccionada", introWork: "Producto digital, performance en vivo y ficción desde Puerto Iguazú.",
    featured: "Performance audiovisual · 2026",
    workText: "Programo 860 Multiversos con Claude. La obra reúne IA, código, arte generativo y síntesis modular. En Primera voluntad, el mismo teclado con el que improviso al piano transforma la imagen en vivo.",
    demo: "Explorar la obra interactiva", ficha: "Ver la ficha de la obra",
    web: "Experiencia web", webText: "Una pregunta, doce segundos y un Ø que aparece en tu pantalla. Una invitación a jugar con la cámara, con alternativa sin cámara.",
    webAction: "Abrir la experiencia sin cámara",
    book: "Literatura", bookText: "Mi primera novela, publicada por Tinta Libre, vuelve sobre las historias y la memoria cultural de Misiones.",
    bookAction: "Leer la nota en El Territorio",
    writing: "Escritura y edición", english: "Una entrada al tango para lectores nuevos, en diez preguntas.",
    englishLink: "Leer el artículo en inglés", editorial: "Corrección literaria y publicación de cuentos en el periódico.",
    editorialLink: "Ver mi ficha de autor en Tinta Libre",
    footer: "¿Tenés una idea para trabajar juntos?", write: "Escribime",
    directory: "Ficha de Ø UnderTango Club en Argentina Creativa",
  },
  en: {
    index: "Selected work", contact: "Contact", language: "Español",
    location: "Puerto Iguazú · Triple Frontier",
    role: "Creative technology director, writer and musician.",
    intro: "I founded Ø UnderTango Club on the border of Argentina, Brazil and Paraguay. I build tools to coordinate productions across the three countries, write fiction and compose for the stage. I work in Spanish, English and Portuguese.",
    discover: "Explore the work", label: "Frequency study · 111 / 222 / 333 Hz",
    selected: "Selected work", introWork: "Digital products, live performance and fiction from Puerto Iguazú.",
    featured: "Audiovisual performance · 2026",
    workText: "I use Claude to program 860 Multiversos, a live work that brings together AI, code, generative art and modular synthesis. In Primera voluntad, the keyboard I improvise on also shapes the image in real time.",
    demo: "Explore the interactive work", ficha: "See the project page",
    web: "Web experience", webText: "One question, twelve seconds and a Ø on your screen. Play with your camera or try the camera-free version.",
    webAction: "Open the camera-free experience",
    book: "Fiction", bookText: "My first novel, published by Tinta Libre, draws on the stories and cultural memory of Misiones.",
    bookAction: "Read the El Territorio feature",
    writing: "Writing and editing", english: "An introduction to tango for new readers, in ten questions.",
    englishLink: "Read the article in English", editorial: "Literary proofreading and short fiction published in the newspaper.",
    editorialLink: "See my Tinta Libre author profile",
    footer: "Have something in mind for us to work on together?", write: "Get in touch",
    directory: "Ø UnderTango Club in the Argentina Creativa directory",
  },
};

function FrequencyStudy() {
  return (
    <svg viewBox="0 0 480 480" role="presentation" aria-hidden="true" className="pc2-graph">
      <defs>
        <pattern id="pc2-grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" stroke="#725375" fill="none" strokeOpacity=".55" />
        </pattern>
        <linearGradient id="pc2-ink" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop stopColor="#f0a177" /><stop offset=".52" stopColor="#e5b4fd" /><stop offset="1" stopColor="#9dffdc" />
        </linearGradient>
      </defs>
      <rect width="480" height="480" fill="url(#pc2-grid)" />
      <path d="M0 240h480M240 0v480" stroke="#b995b9" strokeOpacity=".45" />
      <g transform="rotate(-26 240 240)">
        {Array.from({ length: 24 }, (_, i) => (
          <ellipse key={i} cx={240 + Math.sin(i / 3) * 31} cy={240 + Math.cos(i / 4) * 12} rx={48 + i * 6.15} ry={28 + i * 6.8} transform={"rotate(" + i * 7 + " 240 240)"} fill="none" stroke="url(#pc2-ink)" strokeWidth={i % 6 === 0 ? 2 : 1} opacity={.85 - i * .014} />
        ))}
        <path d="M120 240h240" stroke="#e1ffef" strokeWidth="3" strokeLinecap="round" />
      </g>
      <circle cx="240" cy="240" r="5" fill="#fff4e9" />
      <circle cx="359" cy="133" r="5" fill="#f0a177" />
      <circle cx="143" cy="367" r="3.5" fill="#9dffdc" />
    </svg>
  );
}

const styles = `
.pc2{--paper:#f7f1e8;--ink:#28192e;--muted:#66516a;--line:#cbb7c4;--plum:#24152b;--peach:#ffae8c;min-height:100vh;background:var(--paper);color:var(--ink);color-scheme:light;font:400 1rem/1.58 var(--font-undertango-sans),system-ui,sans-serif;padding:0 clamp(1rem,5vw,5rem);overflow:clip}
.pc2,.pc2 *,.pc2 *::before,.pc2 *::after{box-sizing:border-box}
.pc2 h1,.pc2 h2,.pc2 h3,.pc2 p,.pc2 figure{margin:0}
.pc2 a{color:inherit;text-underline-offset:.26em}
.pc2 a:focus-visible{outline:3px solid #9b3fc2;outline-offset:4px}
.pc2 p{font-family:inherit}
.pc2 section{padding:0;opacity:1;transform:none;transition:none}
.pc2 section h2{display:block;text-align:start}
.pc2 section h2::after,.pc2 footer::before{content:none}
.pc2 .pc2-wrap{width:min(100%,76rem);margin:auto}
.pc2 .pc2-bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.7rem;border-bottom:1px solid var(--line);padding:1rem 0}
.pc2 .pc2-bar nav,.pc2 .pc2-actions{display:flex;flex-wrap:wrap;align-items:center;gap:.65rem 1.25rem}
.pc2 .pc2-bar a{font-size:.9rem;font-weight:700}
.pc2 .pc2-brand{text-decoration:none;letter-spacing:.045em}
.pc2 .pc2-eyebrow,.pc2 .pc2-art figcaption{font:600 .72rem/1.5 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase}
.pc2 .pc2-hero{display:grid;grid-template-columns:minmax(0,1.22fr) minmax(0,.9fr);gap:clamp(1.35rem,5vw,5rem);align-items:center;padding:clamp(2.25rem,7vw,5.4rem) 0 clamp(2rem,6vw,4.5rem)}
.pc2 h1,.pc2 h2,.pc2 h3{color:inherit;font-family:var(--font-undertango-editorial),Georgia,serif;font-weight:400;letter-spacing:-.054em}
.pc2 h1{font-size:clamp(3rem,8.8vw,8.4rem);line-height:.84;margin:.28em 0 .24em}
.pc2 h1 span{display:block}
.pc2 .pc2-role{font-size:clamp(1.12rem,2.6vw,2rem);font-weight:680;letter-spacing:-.035em}
.pc2 .pc2-intro{max-width:41ch;color:var(--muted);margin:.58rem 0 1.3rem}
.pc2 .pc2-button{display:inline-flex;align-items:center;gap:.65em;padding:.66em .98em;background:var(--ink);color:#fff7ef;text-decoration:none;font-weight:650;border-radius:2px}
.pc2 .pc2-button:hover{background:#57305f}
.pc2 .pc2-art{color:#fff7ef;background:#281a2b;border:1px solid #59405f;padding:.7rem}
.pc2 .pc2-graph{display:block;width:100%;max-height:27rem;background:radial-gradient(at 72% 24%,#482e4c,#241727 62%)}
.pc2 .pc2-art figcaption{padding:.65rem .2rem .08rem;color:#f8c9b9}
.pc2 .pc2-rule{border-top:1px solid var(--line);padding:clamp(1.7rem,4vw,3rem) 0}
.pc2 h2{font-size:clamp(2.25rem,5.4vw,4.6rem);line-height:1}
.pc2 .pc2-lead{margin:.6rem 0 1.4rem;color:var(--muted)}
.pc2 .pc2-feature{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.75fr);background:var(--plum);color:#fff7ef;overflow:hidden}
.pc2 .pc2-feature-copy{align-self:center;padding:clamp(1.3rem,5vw,4.5rem)}
.pc2 .pc2-feature .pc2-eyebrow{color:#ffc4a9}
.pc2 .pc2-feature h3{font-size:clamp(2.5rem,6.5vw,5.8rem);line-height:.98;margin:.16em 0 .24em}
.pc2 .pc2-feature-copy p:not(.pc2-eyebrow){color:#ead9e8;max-width:45ch;margin-bottom:1rem}
.pc2 .pc2-feature .pc2-button{background:var(--peach);color:#28192e}
.pc2 .pc2-feature .pc2-button:hover{background:#ffd0b8}
.pc2 .pc2-poster-frame{display:grid;place-items:center;padding:1rem;background:#332238}
.pc2 .pc2-poster{display:block;width:min(100%,16rem);height:auto;object-fit:contain}
.pc2 .pc2-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem;margin-top:1rem}
.pc2 .pc2-card{min-width:0;display:flex;flex-direction:column;align-items:start;padding:clamp(1.15rem,3vw,2rem);border:1px solid var(--line);gap:.55rem}
.pc2 .pc2-card h3,.pc2 .pc2-row h3{font-size:clamp(1.65rem,3.5vw,2.6rem);line-height:1.1}
.pc2 .pc2-card p:not(.pc2-eyebrow),.pc2 .pc2-row p{color:var(--muted)}
.pc2 .pc2-card a{margin-top:auto;font-weight:700}
.pc2 .pc2-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:.45rem 1rem;padding:1rem 0;border-bottom:1px solid var(--line)}
.pc2 .pc2-row a{font-weight:700}
.pc2 .pc2-footer{background:transparent;display:flex;justify-content:space-between;flex-wrap:wrap;align-items:center;gap:1rem 2rem;padding:1.5rem 0 2rem;color:var(--ink);border-top:1px solid var(--line)}
.pc2 .pc2-footer p{font-size:1.2rem;font-weight:700}
@media(max-width:45rem){.pc2 .pc2-hero,.pc2 .pc2-feature,.pc2 .pc2-pair,.pc2 .pc2-row{grid-template-columns:minmax(0,1fr)}.pc2 .pc2-art{width:min(100%,27rem)}.pc2 .pc2-graph{max-height:20rem}.pc2 .pc2-poster{width:min(100%,14rem)}.pc2 h1{font-size:clamp(2.85rem,12vw,5.6rem)}}
`;

export default function PabloCieslikPortfolio({ searchParams }: { searchParams?: { lang?: string | string[] } }) {
  const en = searchParams?.lang === "en";
  const t = en ? copies.en : copies.es;
  return (
    <main className="pc2" lang={en ? "en" : "es-AR"}>
      <style>{styles}</style>
      <div className="pc2-wrap">
        <header className="pc2-bar">
          <a className="pc2-brand" href="/">Ø UnderTango Club</a>
          <nav aria-label={en ? "Portfolio" : "Portafolio"}>
            <a href="#obra">{t.index}</a><a href="#pc2-writing">{t.writing}</a><a href="#contacto">{t.contact}</a>
            <a href={en ? "/pablocieslik" : "/pablocieslik?lang=en"} hrefLang={en ? "es" : "en"} lang={en ? "es" : "en"}>{t.language}</a>
          </nav>
        </header>
        <section className="pc2-hero" aria-labelledby="pc2-name">
          <div>
            <p className="pc2-eyebrow">{t.location}</p>
            <h1 id="pc2-name"><span>Pablo Guillermo</span>{" "}<span>Cieslik</span></h1>
            <p className="pc2-role">{t.role}</p>
            <p className="pc2-intro">{t.intro}</p>
            <a className="pc2-button" href="#obra">{t.discover} <span aria-hidden="true">↓</span></a>
          </div>
          <figure className="pc2-art"><FrequencyStudy /><figcaption>{t.label}</figcaption></figure>
        </section>
        <section id="obra" className="pc2-rule" aria-labelledby="pc2-work">
          <h2 id="pc2-work">{t.selected}</h2>
          <p className="pc2-lead">{t.introWork}</p>
          <article className="pc2-card">
            <h3>UnderTango Red</h3>
            <p>{en ? "When artists, rehearsals and shows are spread across three countries, even finding a common date takes work. I developed UnderTango Red to bring those schedules and production tasks into one place. I use Gemini to review the engineering of the platform." : "Cuando los músicos, los ensayos y las funciones están repartidos entre tres países, hasta encontrar una fecha lleva trabajo. Desarrollé UnderTango Red para reunir agendas y tareas de producción. Uso Gemini para revisar la ingeniería de la plataforma."}</p>
            <p>{en ? "With ChatGPT I built a three-dimensional map of the tools our team uses. I also serve as CTO of KinesioLabs and represented UnderTango in the ÉLITROS entrepreneurship program." : "Con ChatGPT construí un mapa tridimensional de las herramientas que usa nuestro equipo. También soy CTO de KinesioLabs y representé a UnderTango en el programa de emprendimientos ÉLITROS."}</p>
            <a href="https://red.undertangoclub.com/">{en ? "Visit UnderTango Red" : "Visitar UnderTango Red"} ↗</a>
          </article>
          <article className="pc2-feature">
            <div className="pc2-feature-copy">
              <p className="pc2-eyebrow">{t.featured}</p>
              <h3>Primera voluntad</h3>
              <p>{t.workText}</p>
              <div className="pc2-actions">
                <a className="pc2-button" href="/860-multiversos">{t.demo} <span aria-hidden="true">↗</span></a>
                <a href="/847/primera-voluntad?vista=ficha">{t.ficha}</a>
              </div>
            </div>
            <div className="pc2-poster-frame"><Image className="pc2-poster" src="/847/primera-voluntad.svg" alt={en ? "Primera voluntad poster, Multiversos 2026" : "Afiche de Primera voluntad, Multiversos 2026"} width={720} height={900} unoptimized /></div>
          </article>
          <div className="pc2-pair">
            <article className="pc2-card">
              <p className="pc2-eyebrow">{t.web}</p><h3>Un Ø aparece</h3><p>{t.webText}</p>
              <a href="/847/primera-voluntad/experiencia.html?v=toma14#sin-camara">{t.webAction} <span aria-hidden="true">↗</span></a>
            </article>
            <article className="pc2-card">
              <p className="pc2-eyebrow">{t.book}</p><h3>Volviendo a casa</h3><p>{t.bookText}</p>
              <a href={links.novel}>{t.bookAction} <span aria-hidden="true">↗</span></a>
            </article>
          </div>
        </section>
        <section className="pc2-rule" aria-labelledby="pc2-writing">
          <h2 id="pc2-writing">{t.writing}</h2>
          <p className="pc2-lead">{en ? "I have worked as a literary copyeditor and written for newspapers, magazines and radio programs. In Argentine Spanish, the choice between vos and usted can change the relationship between a speaker and a listener. That attention to register also guides how I read AI-generated text." : "Trabajé como corrector literario y escribí para diarios, revistas y programas de radio. En el español argentino, elegir entre vos y usted cambia la relación entre quien habla y quien escucha. Con esa atención al registro también leo textos generados por IA."}</p>
          <article className="pc2-row"><div><h3 lang="en">10 Hot Questions About Tango</h3><p>{t.english}</p></div><a href={links.article}>{t.englishLink} ↗</a></article>
          <article className="pc2-row"><div><h3>El Nuevo Iguazú</h3><p>{t.editorial}</p></div></article>
          <p><a href={links.author}>{t.editorialLink} ↗</a></p>
        </section>
        <footer className="pc2-footer" id="contacto"><div><p>{t.footer}</p><a href="mailto:pablocieslik@gmail.com">{t.write} ↗</a></div><a href={links.directory}>{t.directory} ↗</a></footer>
      </div>
    </main>
  );
}
