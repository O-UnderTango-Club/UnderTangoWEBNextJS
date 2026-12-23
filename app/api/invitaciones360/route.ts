import {scheduleWallMail} from "../../../src/lib/wall360-mail";
import {configuration, rpcBase, publishable, reply, ref, privateText, readBody, visitorRate} from "../../../src/lib/wall360-server";
import {sameOrigin, DEVICE_COOKIE} from "../../../src/lib/panel-access";

export const runtime = "nodejs";
export const maxDuration = 50;
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({error:"origin"},403);
  if (Number(req.headers.get("content-length")) > 2048) return reply({error:"invalid"},413);
  const cfg = configuration(req);
  if (!cfg) return reply({error:"offline"},503);
  let data;
  try { data = await readBody(req); }
  catch (e) { return reply({error:"invalid"},e instanceof RangeError ? 413 : 400); }
  if (!data || !["8146","833"].includes(data.wall) || data.consent !== true || typeof data.ref !== "string" || !ref.test(data.ref)) return reply({error:"invalid"},400);
  const staff = (req.headers.get("cookie") || "").split(";").some(c => c.trim().startsWith(DEVICE_COOKIE + "="));
  if (cfg.scope === "live") {
    if (data.test === true) return reply({error:"internal"},403);
    if (staff && data.wall === "833") return reply({error:"internal"},403);
    // The organiser can attend the milonga from the same browser used for the panel.
    if (staff && data.intent !== "attend") return reply({error:"attendance"},403);
  }
  const optionalDefault = data.wall === "833" ? "" : undefined;
  const { comment: rawComment = optionalDefault, song: rawSong = optionalDefault } = data;
  const fields = [data.name,rawComment,rawSong];
  if (fields.some(value=>typeof value !== "string")) return reply({error:"invalid"},400);
  const [name,comment,song] = fields.map(value=>value.normalize("NFC").trim().replace(/\r?\n/g," "));
  if (!name || [...name].length>70 || [...comment].length>240 || [...song].length>100 || privateText.test([name,comment,song].join(" "))) return reply({error:"invalid"},400);
  const rate = visitorRate(req,cfg.capability,"invitation");
  if (!rate) return reply({error:"offline"},503);
  try {
    const response = await fetch(rpcBase + "ut360_invitacion_v1", {method:"POST",redirect:"error",cache:"no-store",
      signal:AbortSignal.timeout(12000),headers:{apikey:publishable,"Content-Type":"application/json","x-wall-capability":cfg.capability},
      body:JSON.stringify({p_scope:cfg.scope,p_wall:data.wall,p_ref:data.ref,p_rate:rate,p_nombre:name,p_comentario:comment,p_tema:song,p_consent:true})});
    if (!response.ok) return reply({error:"offline"},503);
    const result = await response.json();
    if (result.error) {
      const statuses: Record<string,number> = {closed:410,changed:409,wait:429,invalid:400};
      return reply({error:result.error},statuses[result.error] || 503);
    }
    if (!Number.isSafeInteger(result.number) || result.number<1) return reply({error:"offline"},503);
    if (cfg.scope === "live" && result._mail) scheduleWallMail(cfg.capability,result._mail);
    return reply({number:result.number,staging:cfg.scope === "staging"});
  } catch { return reply({error:"offline"},503); }
}
