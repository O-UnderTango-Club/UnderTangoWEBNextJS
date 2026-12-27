import {scheduleWallMail} from "../../../src/lib/wall360-mail";
import {configuration, rpcBase, publishable, reply, ref, privateText, readBody, visitorRate} from "../../../src/lib/wall360-server";
import {sameOrigin, DEVICE_COOKIE} from "../../../src/lib/panel-access";

export const runtime = "nodejs";
export const maxDuration = 50;
export const dynamic = "force-dynamic";

const boards = ["8141","8144","8147"];
const consentVersion = 1;
type Config = NonNullable<ReturnType<typeof configuration>>;

async function rpc(cfg: Config, operation: string, params: Record<string,unknown>) {
  try {
    const response = await fetch(rpcBase + operation, {method:"POST",redirect:"error",cache:"no-store",
      signal:AbortSignal.timeout(12000),headers:{apikey:publishable,"Content-Type":"application/json","x-wall-capability":cfg.capability},
      body:JSON.stringify({p_scope:cfg.scope,...params})});
    if (!response.ok) return reply({error:"offline"},503);
    const result = await response.json();
    if (result.error) {
      const statuses: Record<string,number> = {closed:410,changed:409,wait:429,invalid:400};
      return reply({error:result.error},statuses[result.error] || 503);
    }
    if (params.p_op === "read") {
      if (!Array.isArray(result.rows) || result.rows.length>50 || typeof result.more !== "boolean") return reply({error:"offline"},503);
      const rows = [];
      for (const row of result.rows) {
        if (params.p_wall === "8144" && typeof row === "string") rows.push(row);
        else if (params.p_wall === "8141" && Number.isSafeInteger(row?.position) && row.position>0 && typeof row.name === "string")
          rows.push({position:row.position,name:row.name});
        else if (params.p_wall === "8147" && typeof row?.name === "string" && typeof row.song === "string")
          rows.push({name:row.name,song:row.song});
        else return reply({error:"offline"},503);
      }
      return reply({rows,more:result.more});
    }
    if (result.saved === true) return reply({saved:true,staging:cfg.scope === "staging"});
    if (!Number.isSafeInteger(result.number) || result.number<1) return reply({error:"offline"},503);
    if (cfg.scope === "live" && result._mail) scheduleWallMail(cfg.capability,result._mail);
    return reply({number:result.number,staging:cfg.scope === "staging"});
  } catch { return reply({error:"offline"},503); }
}

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams, wall = query.get("wall") || "";
  const offset = query.get("offset") ?? "0";
  if (!boards.includes(wall) || !/^\d{1,8}$/.test(offset)) return reply({error:"invalid"},400);
  const cfg = configuration(req);
  return cfg ? rpc(cfg,"ut360_listas_v1",{p_wall:wall,p_op:"read",p_offset:Number(offset)}) : reply({error:"offline"},503);
}

export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({error:"origin"},403);
  if (Number(req.headers.get("content-length")) > 2048) return reply({error:"invalid"},413);
  const cfg = configuration(req);
  if (!cfg) return reply({error:"offline"},503);
  let data;
  try { data = await readBody(req); }
  catch (e) { return reply({error:"invalid"},e instanceof RangeError ? 413 : 400); }
  if (!data || !["8146","833",...boards].includes(data.wall) || data.consent !== true ||
      typeof data.ref !== "string" || !ref.test(data.ref)) return reply({error:"invalid"},400);
  const staff = (req.headers.get("cookie") || "").split(";").some(c => c.trim().startsWith(DEVICE_COOKIE + "="));
  if (cfg.scope === "live") {
    if (data.test === true || (staff && data.wall === "833")) return reply({error:"internal"},403);
    if (staff && (data.wall === "8146" || data.wall === "8141") && data.intent !== "attend") return reply({error:"attendance"},403);
  }
  const gaia = data.wall === "833";
  const legacyPrivate = data.wall === "8146" && data.publicVersion === undefined && data.showName === undefined && data.postMessage === undefined;
  if (!gaia && !legacyPrivate && data.publicVersion !== consentVersion) return reply({error:"consent"},409);
  const clean = (value: unknown) => typeof value === "string" ? value.normalize("NFC").trim().replace(/\r?\n/g," ") : null;
  const name = clean(data.name ?? ""), comment = clean(data.comment ?? ""), song = clean(data.song ?? "");
  if (name === null || comment === null || song === null || [...name].length>70 || [...comment].length>240 || [...song].length>100 ||
      privateText.test([name,comment,song].join(" "))) return reply({error:"invalid"},400);
  if (data.wall === "8144" ? (name || !comment || song) : !name) return reply({error:"invalid"},400);
  if (data.wall === "8147" && (!song || comment) || data.wall === "8141" && (song || comment)) return reply({error:"invalid"},400);
  const rate = visitorRate(req,cfg.capability,"invitation");
  if (!rate) return reply({error:"offline"},503);
  const contact = typeof data.contact === "string" ? data.contact.normalize("NFC").trim() : data.contact == null ? "" : null;
  if (contact === null || [...contact].length > 160 || /[<>\p{Cc}]/u.test(contact)) return reply({error:"invalid"},400);
  if (contact) {
    if (!gaia && (legacyPrivate || !["8141","8146"].includes(data.wall) ||
        typeof data.showName !== "boolean" || typeof data.postMessage !== "boolean")) return reply({error:"invalid"},400);
    return rpc(cfg,"ut360_contacto_v1",{p_wall:data.wall,p_ref:data.ref,p_rate:rate,p_name:name,p_body:comment,
      p_song:song,p_contact:contact,p_version:consentVersion,p_list_name:data.showName===true,p_post_message:data.postMessage===true});
  }
  if (gaia || legacyPrivate) return rpc(cfg,"ut360_invitacion_v1",{p_wall:data.wall,p_ref:data.ref,p_rate:rate,p_nombre:name,p_comentario:comment,p_tema:song,p_consent:true});
  const attendance = data.wall === "8146" || data.wall === "8141";
  if (attendance && (typeof data.showName !== "boolean" || typeof data.postMessage !== "boolean")) return reply({error:"consent"},409);
  return rpc(cfg,"ut360_listas_v1",{p_list_name:data.showName === true,p_post_message:data.postMessage === true,p_wall:data.wall,p_ref:data.ref,p_rate:rate,p_op:"publish",p_version:consentVersion,p_name:name,p_body:comment,p_song:song});
}
