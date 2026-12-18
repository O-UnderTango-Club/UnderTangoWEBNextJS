import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEVICE_COOKIE, verifyDevice } from "../../../src/lib/panel-access";
import MapView from "./MapView";

export const metadata: Metadata = { title: "Mapa de obras y proyectos", robots: { index: false, follow: false } };

export default function Page({ searchParams }: { searchParams?: { lang?: string | string[] } }) {
  if (searchParams?.lang === "en") redirect("/mapa-de-proyectos?lang=en");
  if (!verifyDevice(cookies().get(DEVICE_COOKIE)?.value ?? "")) redirect("/mapa-de-proyectos");
  return <MapView />;
}
