import { configuration, privateText, publishable, readBody, ref, reply, rpcBase, visitorRate } from "../../../src/lib/wall360-server";
import { sameOrigin } from "../../../src/lib/panel-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Config = NonNullable<ReturnType<typeof configuration>>;
function scoreConfiguration(req: Request): Config | null {
  const existing = configuration(req);
  if (existing) return existing;
  const capability = process.env.SCORE_COMMENTS_STAGING_CAPABILITY;
  if (process.env.VERCEL_ENV === "preview" && capability && /^[a-f0-9]{64}$/.test(capability)) return {scope:"staging",capability};
  return null;
}

async function rpc(cfg: Config, params: Record<string,unknown>) {
  try {
    const response = await fetch(rpcBase + "ut_partituras_comments_v1", {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { apikey: publishable, "Content-Type": "application/json", "x-wall-capability": cfg.capability },
      body: JSON.stringify({ p_scope: cfg.scope, ...params })
    });
    if (!response.ok) return reply({ error: "offline" }, 503);
    const result = await response.json();
    if (result.error) {
      const statuses: Record<string,number> = { invalid:400, changed:409, wait:429 };
      return reply({ error: result.error }, statuses[result.error] || 503);
    }
    if (!Array.isArray(result.rows) || result.rows.length > 30 || typeof result.more !== "boolean") return reply({ error: "offline" }, 503);
    const rows = [];
    for (const row of result.rows) {
      if (!row || typeof row.id !== "string" || !ref.test(row.id) || typeof row.alias !== "string" || typeof row.body !== "string") return reply({ error: "offline" }, 503);
      rows.push({ id: row.id, alias: row.alias, body: row.body });
    }
    return reply({ rows, more: result.more });
  } catch { return reply({ error: "offline" }, 503); }
}

export async function GET(req: Request) {
  const offset = new URL(req.url).searchParams.get("offset") ?? "0";
  if (!/^\d{1,5}$/.test(offset) || Number(offset)>10000) return reply({error:"invalid"},400);
  const cfg = scoreConfiguration(req);
  return cfg ? rpc(cfg,{p_op:"read",p_offset:Number(offset)}) : reply({error:"offline"},503);
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({ error:"origin" },403);
  if (Number(req.headers.get("content-length")) > 2048) return reply({error:"invalid"},413);
  const cfg=scoreConfiguration(req);
  if (!cfg) return reply({error:"offline"},503);
  let raw: unknown;
  try { raw=await readBody(req); }
  catch(e) { return reply({error:"invalid"},e instanceof RangeError ? 413 : 400); }
  if (!raw || typeof raw!=="object" || Array.isArray(raw)) return reply({error:"invalid"},400);
  const data=raw as Record<string,unknown>;
  if (typeof data.ref!=="string" || !ref.test(data.ref)) return reply({error:"invalid"},400);
  const rate=visitorRate(req,cfg.capability,"score-comment");
  if (!rate) return reply({error:"offline"},503);
  if (data.op==="report") return rpc(cfg,{p_op:"report",p_ref:data.ref,p_rate:rate});
  if (data.op!=="write" || data.consent!==true || data.website!=="" || typeof data.alias!=="string" || typeof data.body!=="string") return reply({error:"invalid"},400);
  const clean=(value:string)=>value.normalize("NFC").replace(/\s+/gu," ").trim();
  const alias=clean(data.alias), body=clean(data.body);
  if ([...alias].length<1 || [...alias].length>40 || [...body].length<2 || [...body].length>350 || privateText.test(alias+" "+body)) return reply({error:"invalid"},400);
  return rpc(cfg,{p_op:"write",p_ref:data.ref,p_rate:rate,p_alias:alias,p_body:body,p_consent:true});
}
