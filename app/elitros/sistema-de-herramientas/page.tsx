import type { Metadata } from "next";
import ToolNetwork from "./ToolNetwork";

const url = "https://elitros.undertangoclub.com/elitros/sistema-de-herramientas";
const languages = { es: url, en: url + "?lang=en" };
type Props = { searchParams: Promise<{ lang?: string | string[] }> };

async function language({ searchParams }: Props) {
  return (await searchParams).lang === "en" ? "en" as const : "es" as const;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const lang = await language(props);
  const en = lang === "en";
  const title = en ? "Inside UnderTango’s brain | Interactive 3D map" : "Sistema de herramientas | UnderTango";
  const description = en
    ? "Explore the 3D map of how UnderTango’s team connects human decisions, AI, code and shared tools. Follow a project from the first request to a tested release."
    : "Explorá en 3D cómo UnderTango conecta personas, protocolos, inteligencia artificial, datos y herramientas de trabajo.";
  return {
    title, description,
    alternates: { canonical: languages[lang], languages },
    openGraph: {
      title, description, url: languages[lang], siteName: "Ø UnderTango · ÉLITROS 2026",
      locale: en ? "en_US" : "es_AR", type: "website", images: ["/elitros/og.png"],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/elitros/og.png"] },
  };
}

export default async function HerramientasPage(props: Props) {
  return <ToolNetwork lang={await language(props)} />;
}
