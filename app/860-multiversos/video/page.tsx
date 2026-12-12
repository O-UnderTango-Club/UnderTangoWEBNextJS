import type { Metadata } from "next";
import { isTarotId, TAROT_ROUTE } from "../tarot-links";
import { AudienceCapture } from "../votar/audience-capture";
import styles from "../votar/votar.module.css";

export const metadata: Metadata = {
  title: "Grabar 5 segundos · 860 Multiversos",
  robots: { index: false, follow: false },
};

export default function VideoPage({ searchParams }: {
  searchParams: { s?: string | string[]; live?: string | string[] };
}) {
  const { s, live } = searchParams;
  return <main className={styles.page}>
    <div className={styles.card}>
      <header>Ø 860 Multiversos</header>
      {isTarotId(s) && isTarotId(live)
        ? <AudienceCapture key={live} session={live} cardHref={TAROT_ROUTE+"?s="+s+"&live="+live} />
        : <p role="status">Escaneá el QR de la pantalla para participar.</p>}
    </div>
  </main>;
}
