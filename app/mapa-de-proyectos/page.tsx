import type { Metadata } from "next";
import { operationsConfig, operationsSelected } from "../../src/lib/panel-operations";
import { isOperationsPreview } from "../../src/lib/panel-preview";
import { catalog, type Position, type Work } from "./catalog";
import PublicMap from "./PublicMap";

type Props = { searchParams?: { lang?: string | string[]; project?: string | string[]; cell?: string | string[] } };
const route = "/mapa-de-proyectos";

export function generateMetadata({ searchParams }: Props): Metadata {
  const en = searchParams?.lang === "en";
  const title = en ? "Map of works and projects · Ø UnderTango Club" : "Mapa de obras y proyectos · Ø UnderTango Club";
  const description = en
    ? "Explore Pablo Cieslik’s interactive map of UnderTango’s active projects, from the 860 instrument to the tools behind each production."
    : "Recorré el mapa interactivo de Pablo Cieslik y los proyectos activos de UnderTango, desde el instrumento 860 hasta las herramientas de producción.";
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
  {slug: "860", address: "860", bridge: "16", confirmed: false},
  {slug: "multiversos", address: "85", bridge: "86", confirmed: false},
  {slug: "brain", address: "80", bridge: null, confirmed: false},
  {slug: "map", address: "00", bridge: null, confirmed: true},
  {slug: "dimensions", address: "10", bridge: "13", confirmed: true},
  {slug: "poetry", address: "12", bridge: null, confirmed: true},
  {slug: "stage", address: "81", bridge: null, confirmed: false},
  {slug: "rave", address: "81", bridge: null, confirmed: false},
  {slug: "shows", address: "81", bridge: null, confirmed: false},
  {slug: "academy", address: "83", bridge: null, confirmed: false},
  {slug: "gallery", address: "84", bridge: null, confirmed: false},
  {slug: "central", address: "88", bridge: "18", confirmed: false},
  {slug: "theatre", address: "15", bridge: "85", confirmed: true},
  {slug: "tanguedia", address: "160", bridge: null, confirmed: true},
  {slug: "novel", address: "110", bridge: null, confirmed: true},
];

function valid(row: Position) {
  return row && typeof row.slug === "string" && typeof row.confirmed === "boolean"
    && typeof row.address === "string" && /^[0-8]{2,3}$/.test(row.address)
    && (row.bridge === null || (typeof row.bridge === "string" && /^[0-8]{2}$/.test(row.bridge)));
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
  const copy = catalog(en);
  const rows = await positions();
  const works: Work[] = [];
  for (const { slug } of edition) {
    const row = rows.find(x => x.slug === slug);
    if (!row || !copy[slug]) continue;
    works.push({ slug, address: row.address, bridge: row.bridge, confirmed: row.confirmed, ...copy[slug] });
  }
  const start = works.find(x => x.slug === searchParams?.project);
  const cell = typeof searchParams?.cell === "string" && /^[0-8]{1,2}$/.test(searchParams.cell) ? searchParams.cell : "";
  return <PublicMap en={en} items={works} snapshot={rows === edition}
    initialId={start?.slug ?? ""} initialPath={start?.address.slice(0, 2) ?? cell} />;
}
