import {scheduleWallMail} from "../../../src/lib/wall360-mail";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { DEVICE_COOKIE, sameOrigin } from "../../../src/lib/panel-access";

export const runtime = "nodejs";
export const maxDuration = 50;
export const dynamic = "force-dynamic";
const wallCode = /^[1-8]{3,4}$/;
const roomCode = /^(?:[1-8]{2,3}|29|40)$/;
const endpoint = "https://lqsnrqnmmeyzcnurfpos.supabase.co/rest/v1/rpc/ut360_wall_v1";
const publishable = "sb_publishable__CuXOZuhZBSOJ-DRgaLNag_qAZ6JxlO";
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
const reply = (value: object, status = 200) => Response.json(value, { headers, status });
const ref = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const privateText = /[<>@\p{Cc}\p{Cf}]|(?:https?:|www\.|[\p{L}\d-]+\.(?:com|net|org|ar|io)\b)|(?:\d[ .()+-]*){7}/iu;

function configuration(req: Request) {
  const capability = process.env.WALL360_CAPABILITY;
  const host = new URL(req.url).hostname;
  if (!capability || !/^[a-f0-9]{64}$/.test(capability)) return null;
  if (process.env.VERCEL_ENV === "production")
    return ["www.undertangoclub.com", "undertangoclub.com"].includes(host) ? {scope:"live", capability} : null;
  if (process.env.VERCEL_ENV === "preview" || ["localhost","127.0.0.1","[::1]"].includes(host))
    return {scope:"staging", capability};
  return null;
}

async function rpc(req: Request, wall: string, args: Record<string,unknown>) {
  const cfg = configuration(req);
  if (!cfg) return reply({error:"offline"},503);
  try {
    const r = await fetch(endpoint, {
      method:"POST", cache:"no-store", redirect:"error", signal:AbortSignal.timeout(12000),
      headers:{apikey:publishable,"Content-Type":"application/json","x-wall-capability":cfg.capability},
      body:JSON.stringify({p_scope:cfg.scope,p_wall:wall,...args})
    });
    if (!r.ok) return reply({error:"offline"},503);
    const data = await r.json();
    const status: Record<string,number> = {closed:404, occupied:409, changed:409, wait:429, invalid:400};
    if (data.error) return reply({error:data.error}, status[data.error] || 503);
    if (cfg.scope === "live" && data._mail) {
      scheduleWallMail(cfg.capability, data._mail);
    }
    if (args.p_op === "room") {
      if (cfg.scope === "live") for (const ticket of data._tickets || []) scheduleWallMail(cfg.capability,ticket);
      return reply({walls:data.walls, staging:cfg.scope === "staging"});
    }
    return reply({note:data.note, staging:cfg.scope === "staging"});
  } catch { return reply({error:"offline"},503); }
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const room = params.get("room"), wall = params.get("wall");
  if (room && roomCode.test(room) && !wall) return rpc(req,room,{p_op:"room"});
  if (wall && wallCode.test(wall) && !room) return rpc(req,wall,{p_op:"read"});
  return reply({error:"closed"},404);
}

// Enforce the limit even on chunked requests without Content-Length.
async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  let bytes = 0;
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let raw = "";
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 2048) { await reader.cancel(); throw new RangeError(); }
    raw += decoder.decode(value,{stream:true});
  }
  return JSON.parse(raw + decoder.decode());
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({error:"origin"},403);
  if (Number(req.headers.get("content-length")) > 2048) return reply({},413);
  let data;
  try { data = await readBody(req); }
  catch (e) { return reply({error:"invalid"},e instanceof RangeError ? 413 : 400); }
  if (typeof data?.wall !== "string" || !wallCode.test(data.wall) || !["write","report"].includes(data.op) || typeof data.ref !== "string" || !ref.test(data.ref))
    return reply({error:"invalid"},400);
  if (data.op === "report") return rpc(req,data.wall,{p_op:"report",p_ref:data.ref});
  const cfg = configuration(req);
  if (!cfg) return reply({error:"offline"},503);
  const internal = (req.headers.get("cookie") || "").split(";").some(c => c.trim().startsWith(DEVICE_COOKIE+"="));
  if (cfg.scope === "live" && (internal || data.test === true)) return reply({error:"internal"},403);
  if (data.consent !== true || typeof data.body !== "string" || typeof data.alias !== "string") return reply({error:"invalid"},400);
  const body = data.body.normalize("NFC").trim();
  const alias = data.alias.normalize("NFC").trim();
  if ([...body].length < 2 || [...body].length > 140 || [...alias].length > 24 ||
      !/^[\p{L}\p{M}\p{N} ._'-]*$/u.test(alias) || privateText.test(body+" "+alias))
    return reply({error:"invalid"},400);
  const ip = process.env.VERCEL_ENV ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : "127.0.0.1";
  if (!ip || !isIP(ip)) return reply({error:"offline"},503);
  const day = new Date().toISOString().slice(0,10);
  const rateTag = createHmac("sha256",cfg.capability).update("wall/rate/"+day+"/"+ip).digest("hex");
  return rpc(req,data.wall,{p_op:"write",p_ref:data.ref,p_body:body,p_alias:alias,p_consent:true,p_rate:rateTag});
}
