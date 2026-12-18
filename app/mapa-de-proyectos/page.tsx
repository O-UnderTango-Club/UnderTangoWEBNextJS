import type { Metadata } from "next";
import { positions, edition } from "./positions";
import { titles, resources, type Work } from "./catalog";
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
