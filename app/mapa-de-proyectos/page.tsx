import type { Metadata } from "next";
import { operationsConfig, operationsSelected } from "../../src/lib/panel-operations";
import { isOperationsPreview } from "../../src/lib/panel-preview";
import { titles, resources, type Position, type Work } from "./catalog";
import PublicMap from "./PublicMap";

type Props = { searchParams?: { lang?: string | string[]; project?: string | string[]; cell?: string | string[] } };
const route = "/mapa-de-proyectos";

export function generateMetadata({ searchParams }: Props): Metadata {
  const en = searchParams?.lang === "en";
  const title = en ? "Map of works and projects · Ø UnderTango Club" : "Mapa de obras y proyectos · Ø UnderTango Club";
  const description = en
    ? "Explore Pablo Cieslik’s interactive map of UnderTango’s projects, from the 860 instrument to the tools behind each production."
    : "Recorré el mapa interactivo de Pablo Cieslik y los proyectos de UnderTango, desde el instrumento 860 hasta las herramientas de producción.";
  const canonical = en ? route + "?lang=en" : route;
  return {
    title, description,
    alternates: { canonical, languages: { es: route, en: route + "?lang=en" } },
    openGraph: { title, description, url: canonical, siteName: "Ø UnderTango Club", locale: en ? "en_US" : "es_AR", type: "website" },
  };
}

// Reviewed public positions, used only when the live source is unavailable.
// Never read the panel snapshot or pass operation records into a client component.
const edition: Position[] = [
  {slug: "", address: "", bridge: null, confirmed: false, status: "active", size: 8},
  {slug: "", address: "", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "", address: "", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "", address: "18", bridge: null, confirmed: false, status: "active", size: 4},
  {slug: "", address: "18", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "", address: "80", bridge: null, confirmed: false, status: "active", size: 2},
  {slug: "", address: "80", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "", address: "81", bridge: null, confirmed: false, status: "active", size: 14},
  {slug: "", address: "81", bridge: null, confirmed: false, status: "done", size: 10},
  {slug: "", address: "81", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "", address: "83", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "", address: "83", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "", address: "84", bridge: null, confirmed: false, status: "active", size: 2},
  {slug: "", address: "84", bridge: null, confirmed: false, status: "done", size: 3},
  {slug: "", address: "85", bridge: null, confirmed: false, status: "active", size: 2},
  {slug: "", address: "86", bridge: null, confirmed: false, status: "active", size: 2},
  {slug: "", address: "86", bridge: null, confirmed: false, status: "done", size: 2},
  {slug: "", address: "87", bridge: null, confirmed: false, status: "active", size: 3},
  {slug: "", address: "87", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "", address: "87", bridge: null, confirmed: false, status: "waiting", size: 2},
  {slug: "", address: "88", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "", address: "88", bridge: null, confirmed: false, status: "done", size: 2},
  {slug: "860", address: "860", bridge: "16", confirmed: false, status: "active", size: 1},
  {slug: "academy", address: "83", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "brain", address: "80", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "central", address: "88", bridge: "18", confirmed: false, status: "active", size: 1},
  {slug: "dimensions", address: "10", bridge: "13", confirmed: true, status: "active", size: 1},
  {slug: "gallery", address: "84", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "map", address: "00", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "multiversos", address: "85", bridge: "86", confirmed: false, status: "active", size: 1},
  {slug: "novel", address: "110", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "obra-10", address: "16", bridge: "86", confirmed: false, status: "active", size: 1},
  {slug: "obra-102", address: "88", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-11", address: "16", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "obra-110", address: "", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-18", address: "80", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "obra-23", address: "80", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-24", address: "80", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "obra-3", address: "111", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "obra-32", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-4", address: "117", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "obra-46", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-47", address: "81", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "obra-50", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-57", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-58", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-59", address: "82", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "obra-6", address: "14", bridge: "84", confirmed: false, status: "done", size: 1},
  {slug: "obra-61", address: "83", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-64", address: "83", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-65", address: "84", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "obra-69", address: "84", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-7", address: "14", bridge: "84", confirmed: false, status: "active", size: 1},
  {slug: "obra-73", address: "84", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "obra-77", address: "86", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-79", address: "86", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-8", address: "14", bridge: "13", confirmed: false, status: "active", size: 1},
  {slug: "obra-80", address: "86", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-81", address: "86", bridge: "16", confirmed: false, status: "active", size: 1},
  {slug: "obra-82", address: "86", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "obra-86", address: "86", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-87", address: "86", bridge: null, confirmed: false, status: "done", size: 1},
  {slug: "obra-88", address: "86", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-89", address: "86", bridge: null, confirmed: false, status: "waiting", size: 1},
  {slug: "obra-90", address: "86", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "obra-99", address: "88", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "poetry", address: "12", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "rave", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "shows", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "stage", address: "81", bridge: null, confirmed: false, status: "active", size: 1},
  {slug: "tanguedia", address: "160", bridge: null, confirmed: true, status: "active", size: 1},
  {slug: "theatre", address: "15", bridge: "85", confirmed: true, status: "active", size: 1},
];

function valid(row: Position) {
  return row && typeof row.slug === "string" && typeof row.confirmed === "boolean"
    && ["active", "waiting", "done", "archived"].includes(row.status)
    && Number.isSafeInteger(row.size) && row.size > 0
    && typeof row.address === "string" && (row.address === "" || /^(?:[0-8]{2}|89)[0-8]?$/.test(row.address))
    && (row.bridge === null || (typeof row.bridge === "string" && /^(?:[0-8]{2}|89)$/.test(row.bridge)));
}

async function positions(): Promise<Position[]> {
  try {
    if (!operationsSelected() || isOperationsPreview()) return edition;
    const { url, key } = operationsConfig();
    const response = await fetch(url + "/rest/v1/rpc/ut_map_selection_v1", {
      method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: "{}",
      redirect: "error", cache: "no-store", signal: AbortSignal.timeout(4200),
    });
    if (!response.ok) return edition;
    const data: Position[] = await response.json();
    if (!Array.isArray(data) || !data.every(valid)) return edition;
    return data;
  } catch {
    return edition;
  }
}

export default async function Page({ searchParams }: Props) {
  const en = searchParams?.lang === "en";
  const links = resources(en);
  const rows = await positions();
  const works: Work[] = [];
  for (const [slug, title] of Object.entries(titles)) {
    const row = rows.find(x => x.slug === slug);
    if (!row) continue;
    const { address, bridge, confirmed, status } = row;
    works.push({ slug, title, address, bridge, confirmed, status, size: 1, links: links[slug] ?? [] });
  }
  // Non-public titles contribute to aggregate counts only. This also handles newly added work.
  for (const { slug, size, address, bridge, confirmed, status } of rows) {
    if (slug && Object.prototype.hasOwnProperty.call(titles, slug)) continue;
    works.push({ slug: "", title: "", address, bridge, confirmed, status, size, links: [] });
  }
  const start = works.find(x => x.slug && x.slug === searchParams?.project);
  const cell = typeof searchParams?.cell === "string" && /^(?:[0-8]{1,2}|89)$/.test(searchParams.cell) ? searchParams.cell : "";
  return <PublicMap en={en} items={works} snapshot={rows === edition}
    initialId={start?.slug ?? ""} initialPath={start?.address.slice(0, 2) ?? cell} />;
}
