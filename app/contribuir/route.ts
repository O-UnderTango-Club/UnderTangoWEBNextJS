import { NextResponse } from "next/server";
export const dynamic="force-dynamic";
// The seller has one open-amount link. Keep printed codes independent of its slug.
export function GET(){
  const res=NextResponse.redirect("https://link.mercadopago.com.ar/tarotargentino",302);
  res.headers.set("Cache-Control","no-store");
  return res;
}
