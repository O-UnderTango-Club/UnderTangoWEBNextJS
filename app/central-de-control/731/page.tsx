import type { Metadata } from "next";
import Seguimiento from "./Seguimiento";
export const metadata: Metadata = {
  title: "731 · Conversaciones de Threads | UnderTango",
  robots: { index: false, follow: false },
};
export default function Page() { return <Seguimiento />; }
