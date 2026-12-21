import type { Metadata } from "next";
import Link from "next/link";
import Header from "../components/header";
import Footer from "../components/footer";
import ResourceFilters from "./resource-filters";
import styles from "./resources.module.css";

const path = "/recursos-djs-vjs";
const assets = "/recursos-djs-vjs-media";
const milongaQueue = "https://www.youtube.com/watch_videos?video_ids=4WiCm7WFbtY,J4y_CCyFJJY,7S_OObs2aIc,oqg1E15jsuA,DH76CZbqoqI,oXUDBRKKEBo,S-c20qyCECQ,O-z6v5bEm7g,xRQGSejRVwU,-ntdByfgwDQ,vvLNbxgYlMU,pKvYHKJmOMU,Llf2RvCLq3Y,GrfBFswBX_s,iOV5yeYHpuo,eerlrnytxQs,5Sl_sxWVVgw,8B1oIXGX0Io,lVlblqSV66s,gM2IF-2mFAo,kBtK8bQdKkY,XwSMe42WZ9I,XwDsm97ocbI,4nYCWaLpMsA,npmuZcbrhoo,EE1poDU87AE,5WFmM0Ceuy4,4qRDYoTCEWA,RWuVbt6SD9s,nC3eYKyddEc,SuSSzl50cKA,aIZj1m-rt1c,nJt5L_-vZ5w,7KxkMLAZlzw,Nf6rM6onzG8,xb2E5J5scYU,j_ccy_lgfIg,-964y_h9V9w,t4zN2hm_nbY,a5UUpiSKJnM,pveqX1XUf2g,EK-tVhg-ZjE,iRv9q0kmJpg,aAshYr0xPC0,U7K3X79gcFQ,iwCNH5y3oig,HrvCOKQKLvA,7qsCSvaRQt0,XUWV0N8IxLE,RlJAlla0y9E";
const visualsVideo = "IgaGCCrXZYk";
const title = "Playlist de milonga, cortinas de tango y loops gratis para DJs y VJs";
const description =
  "Abrí una playlist de milonga de tres horas y descargá cortinas de tango y loops visuales gratis para DJs y VJs. Sin registro.";

export const metadata: Metadata = {
  title: { absolute: title + " | Ø UnderTango Club" },
  description,
  alternates: { canonical: path },
  openGraph: { title, description, type: "website", url: path, locale: "es_AR", images: [assets + "/contratiempo-860.webp"] },
};

export default function ResourcesPage() {
  return (
    <>
      <Header />
      <main className={styles.main} id="contenido">
        <div className={styles.inner}>
          <header className={styles.intro}>
            <p className={styles.kicker}>Ø UnderTango Club · Recursos abiertos</p>
            <h1>Recursos gratis para DJs y VJs</h1>
            <p>Abrí una milonga de tres horas, descargá cortinas para DJs de tango y encontrá visuales para VJs. Nacieron entre la milonga y el electrotango, y también podés usarlas en sets de música electrónica, shows y eventos. Sin cuenta, sin registro y sin pagar.</p>
          </header>
          <ResourceFilters dj={
            <div className={styles.stack} id="djs">
              <article className={styles.card} aria-labelledby="milonga-la-estacion">
                <p className={styles.kicker}>01 / DJs · Tango y milonga</p>
                <h2 id="milonga-la-estacion">Playlist de La Estación · 3 h 05 min</h2>
                <p>50 temas en orden para pasar de la clase a la pista, en un solo enlace.</p>
                <ol className={styles.structure}>
                  <li><strong>Clase · 1 h:</strong> unos 30 minutos de tango electrónico, de tranquilo a enérgico, para técnica y entrada en calor. Después, unos 30 minutos de tango tradicional, de lo moderno a lo clásico, para la secuencia.</li>
                  <li><strong>Dos cortinas · 8 min:</strong> jazz y música brasileña para marcar el cambio de la clase a la milonga.</li>
                  <li><strong>Milonga · 1 h 56 min:</strong> alterna tango tradicional y electrónico, con chacarera, cumbia, salsa, blues, cuarteto, forró y candombe electrónico. Cierra con «La Cumparsita».</li>
                </ol>
                <p className={styles.runtime}>Duración aproximada, sin contar anuncios o pausas.</p>
                <a className={styles.download} href={milongaQueue}>Abrir la playlist en YouTube</a>
              </article>
              <article className={styles.card}>
                <p className={styles.kicker}>01 / DJs · Tango y milonga</p>
                <h2>Cortina de tango: Viaje a la Luna</h2>
                <p>Un corte de 25 segundos de UnderTango para cerrar una tanda y darle aire a la siguiente.</p>
                <audio className={styles.audio} controls preload="none" aria-label="Escuchar la cortina Viaje a la Luna" src={assets + "/viaje-a-la-luna-cortina.mp3"} />
                <a className={styles.download} href={assets + "/viaje-a-la-luna-cortina.mp3"} download>Descargar cortina gratis · MP3</a>
              </article>
            </div>
          } vj={
            <div className={styles.stack} id="vjs">
              <article className={styles.card} aria-labelledby="audiovisual-tango-rave">
                <p className={styles.kicker}>02 / VJs · Visuales para tango y electrónica</p>
                <h2 id="audiovisual-tango-rave">Ø Tango Rave · Audiovisual de 30 min</h2>
                <p>La pieza visual de 30:09 preparada para el show en Bernardo de Irigoyen. Reproducila desde acá o abrila en YouTube, en el canal Ø UnderTango Rave (music).</p>
                <iframe className={styles.embed} src={"https://www.youtube-nocookie.com/embed/" + visualsVideo} title="Ø Tango Rave · Audiovisual oficial" width={560} height={315} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowFullScreen />
                <a className={styles.download} href={"https://www.youtube.com/watch?v=" + visualsVideo}>Ver el audiovisual en YouTube</a>
              </article>
              <article className={styles.card}>
                <p className={styles.kicker}>02 / VJs · Loops visuales</p>
                <h2>Loop visual de 860: Contratiempo</h2>
                <p>Un loop geométrico de seis segundos, sin sonido, para proyectar o mezclar con tus propias capas.</p>
                <video className={styles.video} controls loop muted playsInline preload="none" width={1280} height={720} aria-label="Ver el loop Contratiempo de 860" poster={assets + "/contratiempo-860.webp"} src={assets + "/contratiempo-860.mp4"} />
                <a className={styles.download} href={assets + "/contratiempo-860.mp4"} download>Descargar loop gratis · MP4</a>
              </article>
            </div>
          } />
          <section id="apoyar" className={styles.support}>
            <h2>¿Te sirvió?</h2>
            <p>Usá los archivos en tus sets y proyecciones. Si querés y podés, tu aporte nos ayuda a hacer más. La descarga es la misma aportes o no.</p>
            <p><a href="mailto:undertangoclub@gmail.com?subject=Quiero%20apoyar%20los%20recursos%20de%20UnderTango">Consultar cómo hacer un aporte</a></p>
          </section>
          <p className={styles.note}>Recursos de Ø UnderTango Club. No revendas ni redistribuyas los archivos por separado. <Link href="/860">Conocé la obra 860</Link>.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
