import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 40;

function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin !== "https://www.undertangoclub.com" && origin !== "https://undertangoclub.com") {
    return fail("Origen no permitido.", 403);
  }
  const endpoint = process.env.RITMO_MAIL_WEBHOOK_URL;
  if (!endpoint) return fail("El envío está temporalmente indisponible. Probá más tarde.", 503);
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.hostname !== "script.google.com" || !url.pathname.endsWith("/exec"))
      return fail("El envío está temporalmente indisponible.", 503);
    if (Number(request.headers.get("content-length") || 0) > 10000)
      return fail("Los datos son demasiado largos.", 413);
    const raw = await request.text();
    if (raw.length > 6000) return fail("Los datos son demasiado largos.", 413);
    let data;
    try { data = JSON.parse(raw); } catch { return fail("Datos inválidos."); }
    if (!data || typeof data !== "object") return fail("Datos inválidos.");
    const name = typeof data.name === "string" ? data.name.trim() : "";
    const email = typeof data.email === "string" ? data.email.trim() : "";
    const goals = typeof data.goals === "string" ? data.goals.trim() : "";
    if (!name || name.length > 100 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254 ||
        !goals || goals.length > 2000 || data.website)
      return fail("Revisá tu nombre, correo y mensaje.");
    const style = data.style === "Aprende" ? "Aprende" : data.style === "Escritura" ? "Escritura" : data.style === "Bachata" ? "Bachata" : "Salsa";
    const response = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, goals: style === "Aprende" ? "Método Aprende · 7 días — " + goals : goals, style }),
      cache: "no-store", signal: AbortSignal.timeout(28000),
    });
    if (!response.ok) return fail("No pudimos enviar la inscripción. Intentá nuevamente.", 502);
    const result = await response.json();
    if (result?.ok !== true) return fail("No pudimos enviar la inscripción. Intentá nuevamente más tarde.", 502);
    return NextResponse.json({ ok: true });
  } catch {
    return fail("No pudimos confirmar el envío. Intentá nuevamente.", 502);
  }
}
