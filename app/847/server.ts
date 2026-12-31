import "server-only";
import { channels, type Channel } from "../84/channels";
import {
  operationsSelected,
  operationsConfig,
} from "@/src/lib/panel-operations";
import type { Ledger } from "./model";

function personal(
  id: string,
  name: string,
  account: string,
  url: string,
  idea: string,
): Channel {
  return { id, name, account, url, idea, group: "Pablo", about: "" };
}
export const directory: Channel[] = [
  ...channels,
  personal(
    "pc-ig",
    "Instagram",
    "@pablocieslik",
    "https://www.instagram.com/pablocieslik/",
    "Historia en primera persona con tu resultado y el enlace.",
  ),
  personal(
    "pc-th",
    "Threads",
    "@pablocieslik",
    "https://www.threads.com/@pablocieslik",
    "Contá qué te sorprendió de tu tirada y abrí la conversación.",
  ),
  personal(
    "pc-fb",
    "Facebook",
    "Pablo Cieslik",
    "https://www.facebook.com/pablo.cieslik/",
    "Compartí la publicación del club con un saludo personal.",
  ),
  personal(
    "pc-tt",
    "TikTok",
    "@pablocieslik",
    "https://www.tiktok.com/@pablocieslik",
    "Grabá tu primera reacción e invitá a un dúo.",
  ),
  personal(
    "pc-li",
    "LinkedIn",
    "Pablo Cieslik",
    "https://www.linkedin.com/in/pablo-cieslik/",
    "Contá qué aprendiste creando el juego y reconocé al equipo.",
  ),
  {
    id: "muro",
    name: "Muro 2027",
    account: "UnderTango Club",
    group: "Comunidad",
    url: "https://www.undertangoclub.com/2027",
    about: "",
    idea: "Compartí una tirada propia con un deseo para el año nuevo. Revisá la imagen antes de hacerla pública.",
  },
  {
    id: "web",
    name: "Web del club",
    account: "Portada",
    group: "Comunidad",
    url: "https://www.undertangoclub.com/",
    about: "",
    idea: "Destacá el acceso a la ruleta y probá el recorrido en un celular.",
  },
  {
    id: "red",
    name: "Red UnderTango",
    account: "Avisos internos",
    group: "Comunidad",
    url: "",
    about: "",
    idea: "Avisá al equipo dónde está el juego y acercales una pieza para compartir si quieren.",
  },
];

export async function campaign(data?: Ledger): Promise<Ledger | null> {
  if (process.env.VERCEL_ENV !== "production" || !operationsSelected())
    throw Error("Sin acceso operativo");
  const { url, key } = operationsConfig();
  const res = await fetch(url + "/rest/v1/rpc/ut_84_campaign_v1", {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({
      expected: data?.revision ?? null,
      payload: data ? { extra: data.extra, entries: data.entries } : null,
    }),
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok) throw Error("Registro no disponible");
  const row = await res.json();
  if (row?.conflict) return null;
  if (!row || !Array.isArray(row.entries) || !Array.isArray(row.extra))
    throw Error("Respuesta inválida");
  return row;
}
