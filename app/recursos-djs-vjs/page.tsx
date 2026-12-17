import type { Metadata } from "next";
import Link from "next/link";
import Header from "../components/header";
import Footer from "../components/footer";
import ResourceFilters from "./resource-filters";
import styles from "./resources.module.css";

const path = "/recursos-djs-vjs";
const assets = "/recursos-djs-vjs-media";
const title = "Cortinas de tango y loops visuales gratis para DJs y VJs";
const description =
  "Descargá gratis cortinas para DJs de tango y milonga y loops visuales para VJs de electrotango, música electrónica, shows y eventos. Sin registro.";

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
            <p>Descargá cortinas para DJs de tango y visuales en loop para VJs. Nacieron entre la milonga y el electrotango, y también podés usarlas en sets de música electrónica, shows y eventos. Sin cuenta, sin registro y sin pagar.</p>
          </header>
          <ResourceFilters dj={
            <article className={styles.card} id="djs">
              <p className={styles.kicker}>01 / DJs · Tango y milonga</p>
              <h2>Cortina de tango: Viaje a la Luna</h2>
              <p>Un corte de 25 segundos de UnderTango para cerrar una tanda y darle aire a la siguiente.</p>
              <audio className={styles.audio} controls preload="none" aria-label="Escuchar la cortina Viaje a la Luna" src={assets + "/viaje-a-la-luna-cortina.mp3"} />
              <a className={styles.download} href={assets + "/viaje-a-la-luna-cortina.mp3"} download>Descargar cortina gratis · MP3</a>
            </article>
          } vj={
            <article className={styles.card} id="vjs">
              <p className={styles.kicker}>02 / VJs · Loops visuales</p>
              <h2>Loop visual de 860: Contratiempo</h2>
              <p>Un loop geométrico de seis segundos, sin sonido, para proyectar o mezclar con tus propias capas.</p>
              <video className={styles.video} controls loop muted playsInline preload="none" width={1280} height={720} aria-label="Ver el loop Contratiempo de 860" poster={assets + "/contratiempo-860.webp"} src={assets + "/contratiempo-860.mp4"} />
              <a className={styles.download} href={assets + "/contratiempo-860.mp4"} download>Descargar loop gratis · MP4</a>
            </article>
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
