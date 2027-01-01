import type { Metadata } from "next";
import Link from "next/link";
import Header from "../components/header";
import Footer from "../components/footer";
import { FixedSiteLanguage, type SiteLanguage } from "../components/home-language";
import styles from "../produccion-artistica/produccion-artistica.module.css";
import local from "./shows.module.css";
import { showLanguages, showsCopy } from "./shows-copy";
import { bandLanguages } from "../867-producciones-musicales/band-copy";
import BandSpot from "../867-producciones-musicales/BandSpot";

const site = "https://www.undertangoclub.com";
const brand = "Ø UnderTango Club";
const iframePermissions = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
const languages = Object.keys(showLanguages) as SiteLanguage[];

const activationCopy = {
  es: {
    label: "PRIMER ENCUENTRO",
    title: "¿Les sirve lo que hacemos?",
    description: "Nos gustaría conocer qué están buscando. Si alguna de nuestras propuestas puede aportar a su institución o evento, hagánnoslo saber. Este primer gesto no implica ningún compromiso.",
    button: "Activar una colaboración",
    instruction: "Se abrirá un correo para que nos cuenten qué les interesa. La activación ocurre cuando nos envían el mensaje. Si no se abre, escríbannos a la dirección de abajo.",
    body: "Hola, equipo de Ø UnderTango:\n\nMe interesa activar una posible colaboración.\n\nInstitución / empresa:\nQué estamos buscando (opcional):\n\nGracias.",
  },
  pt: {
    label: "PRIMEIRO ENCONTRO",
    title: "O que fazemos pode ajudar vocês?",
    description: "Gostaríamos de conhecer o que vocês estão buscando. Se alguma das nossas propostas puder contribuir com a instituição ou o evento, contem para nós. Este primeiro contato não implica compromisso.",
    button: "Ativar uma colaboração",
    instruction: "Será aberto um e-mail para contar o que interessa a vocês. A ativação acontece quando a mensagem é enviada. Se não abrir, escrevam para o endereço abaixo.",
    body: "Olá, equipe do Ø UnderTango:\n\nTenho interesse em ativar uma possível colaboração.\n\nInstituição / empresa:\nO que estamos buscando (opcional):\n\nObrigado.",
  },
  en: {
    label: "FIRST CONNECTION",
    title: "Could our work be useful to you?",
    description: "We would love to hear what you are looking for. If any of our work could contribute to your institution or event, let us know. This first step carries no commitment.",
    button: "Activate a collaboration",
    instruction: "This opens an email so you can share what interests you. The activation happens when you send the message. If no draft opens, write to the address below.",
    body: "Hello Ø UnderTango team,\n\nI am interested in activating a possible collaboration.\n\nInstitution / company:\nWhat we are looking for (optional):\n\nThank you.",
  },
} satisfies Record<SiteLanguage, { label: string; title: string; description: string; button: string; instruction: string; body: string }>;

export function showsMetadata(language: SiteLanguage): Metadata {
  const copy = showsCopy[language];
  const current = showLanguages[language];
  const title = `${copy.title} | ${brand}`;

  return {
    title,
    description: copy.description,
    keywords: language === "es" ? [
      "producción artística Triple Frontera",
      "producción de shows Puerto Iguazú",
      "produção artística Foz do Iguaçu",
      "shows para eventos Foz do Iguaçu",
      "artistas para eventos Ciudad del Este",
      "show de samba",
      "danza paraguaya con arpa",
      "show de tango",
      "música en vivo para eventos",
      "performers fuego zancos",
    ] : undefined,
    alternates: {
      canonical: current.path,
      languages: {
        "es-AR": showLanguages.es.path,
        "pt-BR": showLanguages.pt.path,
        en: showLanguages.en.path,
        "x-default": showLanguages.es.path,
      },
    },
    openGraph: {
      title,
      description: copy.shareDescription,
      url: current.path,
      siteName: brand,
      locale: current.locale,
      alternateLocale: languages.filter((option) => option !== language).map((option) => showLanguages[option].locale),
      type: "website",
      images: [{ url: "/shows/opengraph-image", width: 1200, height: 630, alt: copy.videoTitle }],
    },
  };
}

export default function ShowsPage({ language }: { language: SiteLanguage }) {
  const copy = showsCopy[language];
  const current = showLanguages[language];
  const whatsapp = `https://wa.me/5493757618270?text=${encodeURIComponent(copy.whatsapp)}`;
  const activation = activationCopy[language];
  const activationEmail = `mailto:undertangoclub@gmail.com?subject=${encodeURIComponent("ACTIVAR | Ø UnderTango Club")}&body=${encodeURIComponent(activation.body.replace(/\r?\n/g, "\r\n"))}`;
  const catalog = [
    { id: "5x1oUmMOsaY", title: "Raíces da Fronteira", description: copy.roots },
    { id: "band-spot", title: copy.band, description: copy.bandDetail },
    { id: "scBf8VkYdPQ", title: copy.duo, description: copy.duoDetail },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: brand,
    url: `${site}${current.path}`,
    telephone: "+54 9 3757 61-8270",
    description: copy.description,
    areaServed: ["Puerto Iguazú", "Foz do Iguaçu", "Ciudad del Este"].map((name) => ({ "@type": "City", name })),
    knowsAbout: ["Tango", "Samba", "Danza paraguaya", "Arpa paraguaya", "Música en vivo", "Producción de espectáculos", "Performers", "Manipulación de fuego", "Zancos"],
  };

  return (
    <FixedSiteLanguage language={language}>
      <div lang={current.tag}>
        <Header showsHref={current.path} />
        <main className={styles.page}>
          <nav className={local.languageSwitch} aria-label={copy.languageLabel}>
            {languages.map((option) => {
              const { label, tag, path } = showLanguages[option];
              return (
                <Link key={option} href={path} hrefLang={tag} lang={tag} aria-current={option === language ? "page" : undefined}>
                  {label}
                </Link>
              );
            })}
          </nav>

          <section className={styles.hero}>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>{copy.eyebrow}</p>
              <h1><span>{copy.headline[0]}</span>{" "}<span>{copy.headline[1]}</span></h1>
              <p className={styles.lead}>{copy.intro} <strong>{copy.promise}</strong></p>
              <div className={styles.heroActions}>
                <a
                  className={styles.primaryCta}
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-undertango-event="intent_click"
                  data-undertango-intent="contratar_show"
                  data-undertango-subintent="produccion_artistica_integral"
                  data-undertango-cta="Diseñar mi espectáculo"
                >
                  {copy.contact}
                </a>
                <Link className={styles.secondaryCta} href="#catalogo">{copy.explore}</Link>
              </div>
              <div className={styles.heroProof} aria-label={copy.proofLabel}>
                <span>{copy.countries}</span>
                <span>{copy.expertise}</span>
              </div>
            </div>

            <div className={styles.heroVideoWrap}>
              <div className={styles.videoTopline}><span>{copy.videoLabel}</span><span>01:00</span></div>
              <div className={styles.videoFrame}>
                <iframe
                  src="https://www.youtube.com/embed/ONRopDSKkro?rel=0&playsinline=1"
                  title={copy.videoTitle}
                  allow={iframePermissions}
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
              <p className={styles.videoCaption}>{copy.videoCaption}</p>
            </div>
          </section>

          <section id="catalogo" className={styles.section} aria-labelledby="videos-produccion-title">
            <div className={styles.sectionHeading}>
              <p className={styles.eyebrow}>{copy.catalogLabel}</p>
              <h2 id="videos-produccion-title">{copy.catalogTitle}</h2>
              <p>{copy.catalogIntro}</p>
            </div>
            <div className={styles.showVideoGrid}>
              {catalog.map(({ id, title, description }) => (
                <article className={styles.showVideoCard} key={id}>
                  <h3>{title}</h3>
                  <p>{description}</p>
                  {id === "band-spot" ? (
                    <>
                      <BandSpot title={title} />
                      <Link href={bandLanguages[language].path} hrefLang={bandLanguages[language].tag}>
                        {copy.bandLink} →
                      </Link>
                    </>
                  ) : (
                    <>
                      <div className={styles.portraitVideo}>
                        <iframe
                          src={`https://www.youtube.com/embed/${id}?rel=0&playsinline=1`}
                          title={title}
                          allow={iframePermissions}
                          allowFullScreen
                          loading="lazy"
                          referrerPolicy="strict-origin-when-cross-origin"
                        />
                      </div>
                      <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">
                        {copy.youtube} ↗
                      </a>
                    </>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section id="activar" className={styles.splitDecision} aria-labelledby="activar-title">
            <div>
              <p className={styles.eyebrow}>{activation.label}</p>
              <h2 id="activar-title">{activation.title}</h2>
              <p>{activation.description}</p>
            </div>
            <div className={styles.splitPrimary}>
              <a className={styles.primaryCta} href={activationEmail}>{activation.button}</a>
              <p>{activation.instruction}</p>
              <p><a href={activationEmail}>undertangoclub@gmail.com</a></p>
            </div>
          </section>

          <section id="produccion" className={styles.splitDecision}>
            <div>
              <p className={styles.eyebrow}>{copy.formatsLabel}</p>
              <h2>{copy.formatsTitle}</h2>
              <p>{copy.formatsText}</p>
            </div>
            <div className={styles.splitPrimary}>
              <p className={styles.eyebrow}>{copy.customLabel}</p>
              <h2>{copy.customTitle}</h2>
              <p>{copy.customText}</p>
              <a className={styles.primaryCta} href={whatsapp} target="_blank" rel="noopener noreferrer">{copy.customContact}</a>
            </div>
          </section>

          <div className={local.bandDiscovery}>
            <Link className={styles.secondaryCta} href={bandLanguages[language].path} hrefLang={bandLanguages[language].tag}>
              {copy.bandLink} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <Footer />
      </div>
    </FixedSiteLanguage>
  );
}
