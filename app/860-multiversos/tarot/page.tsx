import type { Metadata } from "next";
import { isTarotId } from "../tarot-links";
import { TarotReader } from "./reader";

export const metadata: Metadata = {
  title: "Tarot Argentino · Festival Multiversos",
  robots: { index: false, follow: false },
};

export default function TarotPage({ searchParams }: { searchParams: {s?:string|string[];live?:string|string[];v?:string|string[]} }) {
  const session = isTarotId(searchParams.s) ? searchParams.s.toLowerCase() : null;
  const live=session && isTarotId(searchParams.live) ? searchParams.live.toLowerCase() : null;
  const videoFirst=!!live && searchParams.v==="1";
  return <TarotReader key={session+":"+live+":"+videoFirst} session={session} live={live} videoFirst={videoFirst} />;
}
