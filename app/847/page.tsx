import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DEVICE_COOKIE, verifyDevice } from "@/src/lib/panel-access";
import PublicationPanel from "../84/PublicationPanel";
import WebArchive from "./WebArchive";
import { campaign, directory } from "./server";
import LedgerView from "./LedgerView";
import s from "./private.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "847 · Publicaciones privadas | UnderTango Club",
  alternates: { canonical: "/847" },
  robots: { index: false, follow: false },
};
export default async function PrivatePage() {
  const cookie = (await cookies()).get(DEVICE_COOKIE)?.value;
  if (!cookie || !verifyDevice(cookie))
    return (
      <main className={s.page}>
        <div className={s.wrap}>
          <small>Ø UnderTango Club · 847</small>
          <h1>Acceso privado</h1>
          <p>
            Entrá al panel desde un dispositivo autorizado y volvé a abrir esta
            página.
          </p>
          <a href="/panel-de-control">Ir al panel →</a> ·{" "}
          <a href="/84">Ver canales públicos</a>
        </div>
      </main>
    );
  const data = await campaign().catch(() => null);
  return (
    <main className={s.page}>
      <div className={s.wrap}>
        <div className={s.flex}>
          <a href="/central-de-control">← Central de control</a>
          <a href="/84">84 público ↗</a>
          <a href="/central-de-control/publicaciones">Conexiones</a>
          <a href="#preparar">Preparar video ↓</a>
        </div>
        <h1>847 · Publicaciones</h1>
        <p>
          Campaña{" "}
          <a href="/2027" target="_blank" rel="noopener noreferrer">
            2027 en emojis ↗
          </a>{" "}
          · 31 de diciembre de 2026 · Cierre simbólico a medianoche, hora de
          Iguazú.
        </p>
        <LedgerView initial={data} directory={directory} />
      </div>
      <PublicationPanel />
      <details id="archivo" className={s.archive}>
        <summary>
          Archivo de la mesa web · Primera voluntad y guía editorial
        </summary>
        <WebArchive />
      </details>
    </main>
  );
}
