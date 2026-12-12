import type { Metadata } from "next";
import { isTarotId } from "../tarot-links";
import { TarotReader } from "./reader";

export const metadata: Metadata = {
  title: "Tarot Argentino · Festival Multiversos",
  robots: { index: false, follow: false },
};

export default function TarotPage({ searchParams }: { searchParams: {s?:string|string[];live?:string|string[]} }) {
  const session = isTarotId(searchParams.s) ? searchParams.s.toLowerCase() : null;
  const live=session && isTarotId(searchParams.live) ? searchParams.live.toLowerCase() : null;
  return <TarotReader key={session} session={session} live={live} />;
}
