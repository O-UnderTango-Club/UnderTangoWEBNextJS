import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isLightingKey } from "../../860-multiversos/lighting-relay";
import { SHOW_SCENE_COUNT } from "../../860-multiversos/show-score";

export const runtime = "nodejs";

const hash = (key: string) => createHash("sha256").update(key).digest("hex");
function json(value: object, status = 200) {
  return NextResponse.json(value, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return json({ error: "Origen inválido." }, 403);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    return json({ error: "Se requiere JSON." }, 415);
  if (Number(request.headers.get("content-length")) > 1024) return json({ error: "Mensaje demasiado grande." }, 413);

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 1024) return json({ error: "Mensaje demasiado grande." }, 413);
    body = JSON.parse(text);
    if (!body || Array.isArray(body) || typeof body !== "object") throw new Error();
  } catch {
    return json({ error: "Mensaje inválido." }, 400);
  }
  const { action, scene, sequence, level, elapsed, held } = body;
  if (elapsed != null && (typeof elapsed !== "number" || !Number.isInteger(elapsed) || elapsed < 0 || elapsed > 2147483647))
    return json({ error: "Tiempo de escena inválido." }, 400);
  if (level != null && (typeof level !== "number" || !Number.isInteger(level) || level < 0 || level > 255))
    return json({ error: "Intensidad inválida." }, 400);
  if (action !== "create" && action !== "read" && action !== "send" && action !== "close")
    return json({ error: "Acción inválida." }, 400);
  const session = action === "create" ? randomUUID() : body.session;
  const key = action === "create" ? randomUUID() : body.key;
  const receiver = action === "create" ? randomUUID() : null;
  if (!isLightingKey(session) || !isLightingKey(key)) return json({ error: "Abrí el enlace de luces de la función." }, 403);
  if (action === "send" && ((scene !== null && (typeof scene !== "number" || !Number.isInteger(scene) || scene < 0 || scene > SHOW_SCENE_COUNT)) ||
      typeof sequence !== "number" || !Number.isInteger(sequence) || sequence < 1 || sequence > 2147483647))
    return json({ error: "Escena o mensaje inválido." }, 400);

  const url = process.env.ANALYTICS_SUPABASE_URL;
  const secret = process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if (!url || !secret) return json({ error: "La conexión de luces no está disponible." }, 503);
  const headers: Record<string, string> = { "Content-Type": "application/json", apikey: secret };
  if (secret.startsWith("eyJ")) headers.Authorization = "Bearer " + secret;
  try {
    const response = await fetch(new URL("/rest/v1/rpc/ut_860_lighting_backup", url), {
      method: "POST", cache: "no-store", headers, signal: AbortSignal.timeout(4500),
      body: JSON.stringify({
        p_action: action, p_session: session, p_key: hash(key), p_receiver: receiver ? hash(receiver) : null,
        p_elapsed: elapsed ?? null, p_held: held === true, p_level: action === "send" ? level ?? null : null, p_scene: action === "send" ? scene : null, p_sequence: action === "send" ? sequence : null,
      }),
    });
    if (response.ok) {
      if (action === "create") return json({ session, sender: key, receiver });
      const state = await response.json();
      if (action === "read" && state.sentAt) {
        state.ageMs = Math.max(0, Date.now() - Date.parse(state.sentAt));
      }
      return json(state);
    }
    if (response.status === 403) return json({ error: "El enlace no tiene permiso para esta acción." }, 403);
    if (response.status === 404) return json({ error: "La sesión de luces se cerró o venció." }, 404);
  } catch {
    // The receiver keeps its last light state if the relay is unavailable.
  }
  return json({ error: "No hay conexión con el enlace de luces." }, 503);
}
