import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "UnderTango Club · Shows, clases y reservas",
  alternates: { canonical: "/club" }
};
export default function ClubLayout({children}:{children:ReactNode}) { return children; }
