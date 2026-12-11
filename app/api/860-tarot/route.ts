import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isTarotId } from "../../860-multiversos/tarot-links";
import { publicShowOrigin } from "../../860-multiversos/public-show-origin";
import cards from "../../860-multiversos/tarot-cards.json";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const catalog = new Map(cards.map(({ id, nombre, imagen, frase }) =>
  [id, { nombre, imagen: "/multiversos/tarot-argentino/" + imagen, frase }] as const));
const ids = [...catalog.keys()];

function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== publicShowOrigin(request)) return json({ error: "Origen inválido." }, 403);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return json({ error: "Se requiere JSON." }, 415);
  if (Number(request.headers.get("content-length")) > 512) return json({ error: "Solicitud inválida." }, 413);

  let input: unknown;
  try {
    const text = await request.text();
    if (text.length > 512) return json({ error: "Solicitud inválida." }, 413);
    input = JSON.parse(text);
  } catch {
    return json({ error: "Solicitud inválida." }, 400);
  }
  if (!input || typeof input !== "object" || !("session" in input) || !("reader" in input) ||
      !isTarotId(input.session) || !isTarotId(input.reader)) return json({ error: "El QR no es válido." }, 400);

  const url = process.env.ANALYTICS_SUPABASE_URL;
  const secret = process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if (!url || !secret) return json({ error: "El mazo todavía no está disponible." }, 503);
  const session = input.session.toLowerCase();
  const reader = createHash("sha256").update("tarot:" + session + ":" + input.reader.toLowerCase()).digest("hex");
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json", apikey: secret };
  if (secret.startsWith("eyJ")) headers.Authorization = "Bearer " + secret;

  try {
    const upstream = await fetch(new URL("/rest/v1/rpc/ut_860_tarot_draw", url), {
      method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(6500),
      body: JSON.stringify({ p_session: session, p_reader: reader, p_cards: ids }),
    });
    const result = await upstream.json();
    if (!upstream.ok) {
      if (result?.code === "PT404") return json({ error: "Este sorteo de Tarot Argentino ya cerró." }, 404);
      return json({ error: "El mazo todavía no está disponible." }, 503);
    }
    const card = typeof result === "string" ? catalog.get(result) : undefined;
    return card ? json({ card }) : json({ error: "El mazo todavía no está disponible." }, 503);
  } catch {
    return json({ error: "No pudimos conectar con el mazo." }, 503);
  }
}
