import {scheduleWallMail} from "../../../../src/lib/wall360-mail";

export const runtime = "nodejs";
export const maxDuration = 50;
const empty = (status: number) => new Response(null, {status, headers:{"Cache-Control":"no-store"}});
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;

export async function POST(req: Request) {
  if (process.env.VERCEL_ENV !== "production" || new URL(req.url).hostname !== "www.undertangoclub.com") return empty(404);
  const cap = process.env.WALL360_CAPABILITY;
  if (!cap) return empty(503);
  // A manual diagnostic or recovery requires its private, single-event receipt.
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
  scheduleWallMail(cap,data);
  return empty(202);
}
