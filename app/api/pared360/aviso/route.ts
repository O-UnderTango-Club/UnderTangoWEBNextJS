import {createHmac} from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 50;
const rpcUrl = "https://lqsnrqnmmeyzcnurfpos.supabase.co/rest/v1/rpc/ut360_wall_mail_v1";
const publicKey = "sb_publishable__CuXOZuhZBSOJ-DRgaLNag_qAZ6JxlO";
const empty = (status: number) => new Response(null, {status, headers:{"Cache-Control":"no-store"}});
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

type MailState = "sent" | "failed" | "uncertain";
async function deliver(endpoint: URL, payload: object, check: boolean): Promise<MailState> {
  let response = await fetch(endpoint, {method:"POST", redirect:"manual", cache:"no-store",
    headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload), signal:AbortSignal.timeout(21000)});
  // Apps Script executes the POST, then serves ContentService JSON from a one-time GET URL.
  if (response.status === 302 || response.status === 303) {
    const next = new URL(response.headers.get("location") || "", endpoint);
    if (next.protocol !== "https:" || next.hostname !== "script.googleusercontent.com") return "failed";
    response = await fetch(next, {redirect:"error", cache:"no-store", signal:AbortSignal.timeout(7000)});
  }
  if (!response.ok) return "failed";
  const result = await response.json();
  if (result?.channel !== "wall828") return "failed";
  if (result.state === "uncertain") return "uncertain";
  return result.ok === true && result.state === (check ? "check" : "sent") ? "sent" : "failed";
}

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV !== "production" || new URL(req.url).hostname !== "www.undertangoclub.com") return empty(404);
  const cap = process.env.WALL360_CAPABILITY;
  const address = process.env.RITMO_MAIL_WEBHOOK_URL;
  if (!cap || !/^[a-f0-9]{64}$/.test(cap) || !address) return empty(503);
  // Only pg_net's bounded request is accepted, with its private single-event receipt.
  const size = Number(req.headers.get("content-length"));
  if (!(size > 0 && size <= 320)) return empty(413);
  const reader = req.body?.getReader();
  if (!reader) return empty(400);
  const bytes = new Uint8Array(size);
  let count = 0;
  let data;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (count + chunk.value.length > size) { await reader.cancel(); return empty(413); }
      bytes.set(chunk.value, count);
      count += chunk.value.length;
    }
    if (count !== size) return empty(400);
    data = JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(bytes));
  } catch { return empty(400); }
  if (typeof data?.id !== "string" || !uuid.test(data.id) ||
      typeof data.receipt !== "string" || !/^[a-f0-9]{64}$/.test(data.receipt)) return empty(400);
  const call = async (op: string) => {
    const response = await fetch(rpcUrl, {method:"POST", redirect:"error", cache:"no-store",
      headers:{apikey:publicKey,"Content-Type":"application/json","x-wall-capability":cap},
      body:JSON.stringify({p_id:data.id,p_receipt:data.receipt,p_op:op}), signal:AbortSignal.timeout(6000)});
    if (!response.ok) throw new Error("Wall notice RPC unavailable");
    return response.json();
  };
  try {
    const url = new URL(address);
    if (url.origin !== "https://script.google.com" || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) return empty(503);
    const claimed = await call("claim");
    if (claimed?.state !== "claimed") return empty(204);
    const check = claimed.check === true;
    const token = createHmac("sha256",cap).update("ut360-wall-828/email-event/v1").digest("hex");
    let state: MailState = "failed";
    try {
      state = await deliver(url, {event:check ? "wall828.check" : "wall828.published",wall:"828",
        id:data.id,when:claimed.created_at,token}, check);
    } catch { /* A later private retry uses the same event ID at the receiver. */ }
    await call(state);
    return empty(state === "sent" ? 204 : 503);
  } catch { return empty(503); }
}
