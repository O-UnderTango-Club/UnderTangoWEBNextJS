import {createHmac} from "node:crypto";
import {isIP} from "node:net";

export const rpcBase = "https://lqsnrqnmmeyzcnurfpos.supabase.co/rest/v1/rpc/";
export const publishable = "sb_publishable__CuXOZuhZBSOJ-DRgaLNag_qAZ6JxlO";
const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" };
export const reply = (value: object, status = 200) => Response.json(value, { headers, status });
export const ref = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const privateText = /[<>@\p{Cc}\p{Cf}]|(?:https?:|www\.|[\p{L}\d-]+\.(?:com|net|org|ar|io)\b)|(?:\d[ .()+-]*){7}/iu;

export function configuration(req: Request) {
  const capability = process.env.WALL360_CAPABILITY;
  const host = new URL(req.url).hostname;
  if (!capability || !/^[a-f0-9]{64}$/.test(capability)) return null;
  if (process.env.VERCEL_ENV === "production")
    return ["www.undertangoclub.com", "undertangoclub.com"].includes(host) ? {scope:"live", capability} : null;
  if (process.env.VERCEL_ENV === "preview" || ["localhost","127.0.0.1","[::1]"].includes(host))
    return {scope:"staging", capability};
  return null;
}

// Enforce the limit even on chunked requests without Content-Length.
export async function readBody(req: Request, limit = 2048) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  let bytes = 0;
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let raw = "";
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > limit) { await reader.cancel(); throw new RangeError(); }
    raw += decoder.decode(value,{stream:true});
  }
  return JSON.parse(raw + decoder.decode());
}


export function visitorRate(req: Request, capability: string, kind: "wall" | "invitation" | "score-comment") {
  const ip = process.env.VERCEL_ENV ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() : "127.0.0.1";
  if (!ip || !isIP(ip)) return null;
  const day = new Date().toISOString().slice(0,10);
  return createHmac("sha256", capability).update(kind + "/rate/" + day + "/" + ip).digest("hex");
}
