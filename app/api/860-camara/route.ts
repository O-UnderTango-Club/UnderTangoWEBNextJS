import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import makeQR from "qrcode-generator";
import { publicShowOrigin } from "../../860-multiversos/public-show-origin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const id = (s: unknown): s is string => typeof s === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(s);
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const reply = (data: unknown, status = 200) =>
  NextResponse.json(data, {status, headers: {"Cache-Control":"private, no-store"}});

async function readBody(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 34000) { await reader.cancel(); throw new Error(); }
    parts.push(value);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

// Only encrypted setup packets pass through here. Media goes peer to peer.
export async function POST(request: NextRequest) {
  const origin = publicShowOrigin(request);
  if (request.headers.get("origin") !== origin) return reply({},403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({},415);
  const body = await readBody(request).catch(() => null);
  const {action, room, token, guest, packet} = body || {};
  const hasPacket = action === "create" || action === "answer";
  if (!["create","offer","answer","status","close"].includes(action) || !id(room) || !id(token) ||
      (action === "create" && (!id(guest) || guest === token)) ||
      (hasPacket && (typeof packet !== "string" || packet.length < 48 || packet.length > 32000 ||
        !/^[A-Za-z0-9+/]+=*$/.test(packet)))) return reply({},400);

  const url = process.env.ANALYTICS_SUPABASE_URL;
  const key = process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if (!url || !key) return reply({},503);
  try {
    const headers: Record<string,string> = { "Content-Type":"application/json", apikey:key };
    if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;
    const res = await fetch(new URL("/rest/v1/rpc/ut_860_enlace_camara",url),{
      method:"POST", cache:"no-store", headers, signal:AbortSignal.timeout(5500),
      body: JSON.stringify({accion:action, id_sala:room, clave:hash(token),
        visitante:action === "create" ? hash(guest) : null, datos:hasPacket ? packet : null}),
    });
    if (!res.ok) return reply({},503);
    const result = await res.json();
    if (result.error) return reply({},result.error === "full" ? 429 : 410);
    if (action !== "create") return reply(result);
    const link = new URL("/860-multiversos/camara",origin);
    link.hash = room+"."+guest;
    const qr = makeQR(0,"M");
    qr.addData(link.href);
    qr.make();
    return reply({qr:qr.createDataURL(5,20),link:link.href});
  } catch { return reply({},503); }
}
