import {scheduleWallMail} from "../../../src/lib/wall360-mail";
import {configuration, rpcBase, publishable, reply, ref, privateText, readBody, visitorRate} from "../../../src/lib/wall360-server";
import { DEVICE_COOKIE, sameOrigin } from "../../../src/lib/panel-access";

export const runtime = "nodejs";
export const maxDuration = 50;
export const dynamic = "force-dynamic";
const wallCode = /^[1-8]{3,4}$/;
const roomCode = /^(?:[1-8]{2,3}|29|40)$/;
const endpoint = rpcBase + "ut360_wall_v1";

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
      return reply({walls:data.walls, ...(['814','83'].includes(wall) ? {invitation:data.invitation === true} : {}), ...(wall === "814" ? {boards:Array.isArray(data.boards) ? data.boards : []} : {}), staging:cfg.scope === "staging"});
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
  const rateTag = visitorRate(req,cfg.capability,"wall");
  if (!rateTag) return reply({error:"offline"},503);
  return rpc(req,data.wall,{p_op:"write",p_ref:data.ref,p_body:body,p_alias:alias,p_consent:true,p_rate:rateTag});
}
