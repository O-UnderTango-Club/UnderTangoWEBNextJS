import { createHmac, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { configuration, publishable, readBody, reply, rpcBase, visitorRate } from "../../../src/lib/wall360-server";
import { sameOrigin } from "../../../src/lib/panel-access";
import { emojis } from "../../../public/2027/emojis.js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

async function wall(request: NextRequest, before: number | null, post: object | null) {
  const cfg = configuration(request);
  if (!cfg) return reply({}, 503);
  const cookie = "__Host-ut2027editor";
  const saved = request.cookies.get(cookie)?.value;
  const editing = request.method === "PATCH";
  let key = saved && /^[a-f0-9]{64}$/.test(saved) ? saved : null;
  if (!key && editing) return reply({}, 403);
  if (!key && post) key = randomBytes(32).toString("hex");
  const headers = new Headers({apikey: publishable, "Content-Type":"application/json", "x-wall-capability":cfg.capability});
  if (key) headers.set("x-2027-editor", createHmac("sha256", cfg.capability)
    .update("2027/editor/" + cfg.scope + "/" + key).digest("hex"));
  const rate = post ? visitorRate(request, cfg.capability, "wall") : null;
  if (post && !rate) return reply({}, 503);
  try {
    const response = await fetch(rpcBase + "ut2027_wall_v1", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers,
      body: JSON.stringify({ p_scope: cfg.scope, p_before: before, p_post: post, p_rate: rate }),
    });
    if (!response.ok) return reply({}, 503);
    const data = await response.json();
    if (data.error === "wait") return reply({}, 429);
    if (data.error === "forbidden") return reply({}, 403);
    if (post && data.ok && Number.isSafeInteger(data.id)) {
      const result = reply({ok:true, id:data.id}, editing ? 200 : 201);
      result.headers.set("Set-Cookie", cookie+"="+key+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000");
      return result;
    }
    if (!post && Array.isArray(data.posts)) {
      return reply({ posts:data.posts.slice(0,12), more:data.posts.length > 12 });
    }
  } catch {
    // No devolver detalles internos ni el contenido de la publicación.
  }
  return reply({}, 503);
}

export function GET(request: NextRequest) {
  const before = Number(new URL(request.url).searchParams.get("before"));
  if (!Number.isSafeInteger(before) || before < 0) return reply({}, 400);
  return wall(request, before || null, null);
}

async function write(request: NextRequest) {
  if (!sameOrigin(request)) return reply({}, 403);
  let data;
  try {
    data = await readBody(request);
  } catch (error) {
    return reply({}, error instanceof RangeError ? 413 : 400);
  }
  const { symbols, alias, meaning, message = "" } = data || {};
  const editing = request.method === "PATCH";
  if (editing && (!Number.isSafeInteger(data?.id) || data.id < 1)) return reply({}, 400);
  if ((!editing && (!Array.isArray(symbols) || symbols.length !== 4 || new Set(symbols).size !== 4 ||
      symbols.some(s => !emojis.includes(s)))) ||
      [alias, meaning, message].some((s, i) =>
        typeof s !== "string" || s.length > (i ? 160 : 28) || (i !== 2 && !s.trim())
        || s.includes("\u0000"))) return reply({}, 400);
  return wall(request, editing ? data.id : null, {symbols:editing ? undefined : symbols, alias:alias.trim(), meaning:meaning.trim(), message:message.trim()});
}

export { write as POST, write as PATCH };
