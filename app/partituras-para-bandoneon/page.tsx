import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "../components/header";
import Footer from "../components/footer";
import styles from "./partituras.module.css";
import ScoreComments from "./ScoreComments";

const brand = "Ø UnderTango Club";
const path = "/partituras-para-bandoneon";
const canonical = "https://www.undertangoclub.com" + path;
const title = "Partituras para bandoneón y backing tracks | Ø UnderTango Club";
const description =
  "Practicá Tango Chill con crescendo con partitura para bandoneón y pista de acompañamiento sin bandoneón. Descargá gratis la primera página y escuchá 25 segundos.";
const product = "Tango Chill con crescendo";
const assetRoot = "/musica/bandoneon/tango-chill-con-crescendo";
const scorePreview = assetRoot + "/primera-pagina.webp";
const scorePdf = assetRoot + "/primera-pagina.pdf";
const audioPreview = assetRoot + "/muestra-sin-bandoneon.mp3";
const price = 18_000;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: brand,
    title,
    description,
    url: path,
    images: [
      {
        url: "/marca/esmeralda-social.jpg",
        width: 600,
        height: 600,
        alt: "Emblema esmeralda de Ø UnderTango Club",
      },
    ],
  },
};

function mercadoPagoCheckout(raw: string | undefined) {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    const shortLink = url.hostname === "mpago.la" && /^\/[a-z0-9]+\/?$/i.test(url.pathname);
    const fullLink =
      ["www.mercadopago.com.ar", "mercadopago.com.ar"].includes(url.hostname) &&
      url.pathname.startsWith("/checkout/");
    return shortLink || fullLink ? url.href : null;
  } catch {
    return null;
  }
}

const contents = [
  {
    label: "PDF · 3 páginas",
    name: "Partitura para bandoneón",
    detail: "La parte completa de bandoneón, lista para leer en pantalla o imprimir.",
  },
  {
    label: "MP3 · tema completo",
    name: "Grabación de referencia",
    detail: "Escuchá el arreglo con bandoneón antes de tocar tu parte.",
  },
  {
    label: "MP3 · tema completo",
    name: "Backing track sin bandoneón",
    detail: "Tocá vos la parte del bandoneón sobre el acompañamiento.",
  },
];

export default function PartiturasBandoneonPage() {
  const checkoutUrl = mercadoPagoCheckout(
    process.env.BANDONEON_MERCADO_PAGO_URL ?? "https://mpago.la/2BZFegV",
  );
  const offer = checkoutUrl
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product + " — pack de práctica para bandoneón",
        description,
        image: "https://www.undertangoclub.com" + scorePreview,
        brand: { "@type": "Brand", name: brand },
        offers: {
          "@type": "Offer",
          url: canonical,
          price,
          priceCurrency: "ARS",
          availability: "https://schema.org/InStock",
        },
      }
    : null;

  return (
    <>
      <Header />
      <main className={styles.page} lang="es-AR">
        {offer && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(offer) }} />}
        <div className={styles.shell}>
          <header className={styles.hero}>
            <div>
              <p className={styles.eyebrow}>Ø UnderTango Club · Material de práctica</p>
              <h1>Partituras para bandoneón</h1>
              <p className={styles.lead}>
                Leé la parte, escuchá el arreglo y después tocá sobre la pista sin bandoneón.
              </p>
              <a className={styles.primary} href={scorePdf} download="Tango-Chill-con-crescendo-pagina-1.pdf">Descargar primera página gratis <span aria-hidden="true">↓</span></a>
              <p><a className={styles.textLink} href="#muestras">Escuchar el acompañamiento y ver la muestra</a></p>
            </div>
            <aside className={styles.productCard} aria-labelledby="nombre-de-la-obra">
              <p className={styles.eyebrow}>Tanguedia Nº 2 · Pablo Cieslik</p>
              <h2 id="nombre-de-la-obra">{product}</h2>
              <p className={styles.productLabel}>Partitura completa + 2 pistas de audio</p>
              <p className={styles.price}>$ 18.000 <span>ARS</span></p>
              {checkoutUrl ? (
                <>
                  <a className={styles.primary} data-undertango-event="subintent_click" data-undertango-intent="aprender_tango" data-undertango-subintent="partitura_mp" data-undertango-destination="mercado_pago" href={checkoutUrl}>Comprar con Mercado Pago <span aria-hidden="true">↗</span></a>
                  <p><a className={styles.textLink} href="#reintegro">¿Te grabás tocando? Te reintegramos el pack.</a></p>
                  <p className={styles.checkoutStatus}>
                    Después de pagar, mandanos el número de operación y el correo donde querés recibir el pack a{" "}
                    <a className={styles.textLink} href="mailto:undertangoclub@gmail.com?subject=Entrega%20del%20pack%20de%20bandone%C3%B3n">undertangoclub@gmail.com</a>.
                    Te enviamos el ZIP por correo una vez confirmado el pago. La descarga no es automática.
                  </p>
                </>
              ) : (
                <p className={styles.checkoutStatus}>La compra todavía no está habilitada.</p>
              )}
            </aside>
          </header>

          <div className={styles.promotion} id="reintegro" role="region" aria-labelledby="reintegro-title">
            <p className={styles.eyebrow}>La música crece cuando la compartimos</p>
            <h2 id="reintegro-title">Tocá Tango Chill y recuperá lo que pagaste.</h2>
            <p>
              Comprá el pack y publicá un video tocando <strong>{product}</strong>. Etiquetá a Ø UnderTango Club o compartinos el enlace por correo.
              Te reintegramos el importe que pagaste por el pack ($ 18.000 ARS al precio actual).
            </p>
            <p>
              Para solicitar el reintegro, envianos el enlace público de tu interpretación y el número de operación a{" "}
              <a className={styles.textLink} href="mailto:undertangoclub@gmail.com?subject=Reintegro%20Tango%20Chill">undertangoclub@gmail.com</a>.
              Un reintegro por compra verificada.
            </p>
            <p>La descarga de la primera página y los comentarios son gratis, sin necesidad de comprar.</p>
          </div>

          <div className={styles.previews} id="muestras" role="region" aria-labelledby="muestra-title">
            <div className={styles.previewCopy}>
              <p className={styles.eyebrow}>Muestra gratis</p>
              <h2 id="muestra-title">Backing tracks para practicar bandoneón</h2>
              <p>Escuchá 25 segundos de la pista sin bandoneón. El acompañamiento sigue sonando y deja libre tu parte para que la toques vos.</p>
              <figure className={styles.player}>
                <figcaption id="audio-label">{product} · Pista sin bandoneón</figcaption>
                <audio controls preload="none" aria-labelledby="audio-label">
                  <source src={audioPreview} type="audio/mpeg" />
                  Tu navegador no puede reproducir este audio. <a href={audioPreview}>Abrir la muestra MP3</a>.
                </audio>
              </figure>
              <p>Descargá gratis la primera página para leer y tocar el comienzo de la obra antes de decidir si querés practicarla completa.</p>
              <a className={styles.primary} href={scorePdf} download="Tango-Chill-con-crescendo-pagina-1.pdf">
                Descargar primera página gratis (PDF) <span aria-hidden="true">↓</span>
              </a>
            </div>
            <figure className={styles.score}>
              <Image src={scorePreview} alt="Primera página de la parte de bandoneón de Tango Chill con crescendo, de Pablo Cieslik" width={992} height={1404} sizes="(max-width: 780px) 86vw, 420px" />
              <figcaption>Muestra de la partitura · Página 1 de 3</figcaption>
            </figure>
          </div>

          <div className={styles.details} role="region" aria-labelledby="pack-title">
            <p className={styles.eyebrow}>El pack digital</p>
            <h2 id="pack-title">Qué incluye</h2>
            <ul className={styles.contents}>
              {contents.map((item) => (
                <li key={item.name}>
                  <p className={styles.eyebrow}>{item.label}</p>
                  <h3>{item.name}</h3>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className={styles.practice} role="region" aria-labelledby="practica-title">
            <h2 id="practica-title">Cómo practicar con el pack</h2>
            <ol>
              <li>Escuchá la grabación de referencia con la partitura a mano. Marcá dónde entra y dónde descansa el bandoneón.</li>
              <li>Estudiá esas frases por separado y probá sostener el pulso antes de sumar la pista.</li>
              <li>Tocá con el backing track. Grabate en el crescendo y escuchá cómo crece la intensidad sin apurar el pulso.</li>
            </ol>
            <Link className={styles.textLink} href="/867-producciones-musicales">Conocé la música de Ø UnderTango Club <span aria-hidden="true">↗</span></Link>
          </div>
          <ScoreComments />
        </div>
      </main>
      <Footer />
    </>
  );
}
