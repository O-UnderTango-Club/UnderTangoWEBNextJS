import {waitUntil} from "@vercel/functions";
import {createHmac} from "node:crypto";

const rpcUrl = "https://lqsnrqnmmeyzcnurfpos.supabase.co/rest/v1/rpc/ut360_wall_mail_v1";
const publicKey = "sb_publishable__CuXOZuhZBSOJ-DRgaLNag_qAZ6JxlO";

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

async function dispatchWallMail(cap: string, data: {id:string;receipt:string}): Promise<number> {
  const address = process.env.RITMO_MAIL_WEBHOOK_URL;
  if (process.env.VERCEL_ENV !== "production" || !address) return 503;
  const call = async (op: string) => {
    const response = await fetch(rpcUrl, {method:"POST", redirect:"error", cache:"no-store",
      headers:{apikey:publicKey,"Content-Type":"application/json","x-wall-capability":cap},
      body:JSON.stringify({p_id:data.id,p_receipt:data.receipt,p_op:op}), signal:AbortSignal.timeout(6000)});
    if (!response.ok) throw new Error("Wall notice RPC unavailable");
    return response.json();
  };
  try {
    const url = new URL(address);
    if (url.origin !== "https://script.google.com" || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) return 503;
    const claimed = await call("claim");
    if (claimed?.state !== "claimed") return 204;
    const check = claimed.check === true;
    const token = createHmac("sha256",cap).update("ut360-wall-828/email-event/v1").digest("hex");
    const registration = ["milonga","gaia"].includes(claimed.event);
    const event = registration ? claimed.event + "." + (check ? "check" : "registered") : "wall828." + (check ? "check" : "published");
    const entry = claimed.details;
    const details = registration && entry && !check
      ? "\nNombre: " + (entry.nombre || "Sin nombre") + "\nSala: " + entry.sala +
        (entry.contacto ? "\nContacto: " + entry.contacto : "") +
        "\nPedido musical: " + (entry.tema || "Sin pedido") +
        "\nComentario: " + (entry.comentario || "Sin comentario") + "\n"
      : "";
    const subject = registration ? {number:claimed.number,details} : {wall:claimed.wall};
    let state: MailState = "failed";
    try {
      state = await deliver(url, {event,...subject,
        id:data.id,when:claimed.created_at,token}, check);
    } catch { /* A later private retry uses the same event ID at the receiver. */ }
    await call(state);
    return state === "sent" ? 204 : 503;
  } catch { return 503; }
}

export function scheduleWallMail(cap: string, ticket: {id:string;receipt:string}) {
  waitUntil(dispatchWallMail(cap,ticket));
}
