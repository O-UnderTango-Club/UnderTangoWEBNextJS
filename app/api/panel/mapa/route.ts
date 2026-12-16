import { NextResponse } from "next/server";
import { deviceActor, sameOrigin } from "../../../../src/lib/panel-access";
import { operationsConfig, operationsSelected, readOperationsSnapshot } from "../../../../src/lib/panel-operations";
import { isOperationsPreview } from "../../../../src/lib/panel-preview";
import { F } from "../../../../src/lib/panel-model";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;
const headers = { "Cache-Control":"private, no-store, max-age=0", "X-Robots-Tag":"noindex, nofollow", Vary:"Cookie" };
const reply = (value: unknown, status=200) => NextResponse.json(value, { status, headers });
class Conflict extends Error {}
type Entry = { project_id:string; address:string|null; bridge:string|null; confirmed:boolean; revision:number; note:string; resources:{label:string;url:string}[] };
async function rpc(name: "read"|"place", body:Record<string,unknown>={}) {
  const {url,key}=operationsConfig();
  const r=await fetch(url+"/rest/v1/rpc/ut_project_map_"+name+"_v1",{
    method:"POST",headers:{apikey:key,"Content-Type":"application/json"}, body:JSON.stringify(body),
    redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000)
  });
  if (r.status===409) throw new Conflict();
  if(!r.ok) throw new Error();
  return r.json();
}
function visible(e:Entry|undefined) {
  return { address:e?.address??"",bridge:e?.bridge??"",confirmed:!!e?.confirmed,revision:e?.revision??0,
    note:e?.note??"",resources:e?.resources??[] };
}
function enabled() { return operationsSelected() && !isOperationsPreview(); }
export async function GET(request: Request) {
  try {
    if(!deviceActor(request)) return reply({error:"Abrí el mapa desde el navegador habilitado para tu panel privado."},401);
    if(!enabled()) return reply({error:"El mapa requiere el panel operativo de Supabase."},503);
    const [s,rows]:[Awaited<ReturnType<typeof readOperationsSnapshot>>,Entry[]]=await Promise.all([readOperationsSnapshot(),rpc("read")]);
    const positions=new Map(rows.map(e=>[e.project_id,e]));
    const p=F.projects;
    return reply({items:s.projects.filter(r=>r.fields[p.status]!=="Descartado").map(r=>({
      id:r.id,name:String(r.fields[p.name]||""),status:String(r.fields[p.status]||""),
      doc:String(r.fields[p.doc]||""),...visible(positions.get(r.id))
    }))});
  } catch { return reply({error:"No se pudo leer el mapa privado. Volvé a intentar."},503); }
}
export async function POST(request: Request) {
  try {
    const actor=deviceActor(request);
    if(!actor || !sameOrigin(request)) return reply({error:"Volvé a abrir el panel desde tu navegador habilitado."},403);
    if(!enabled()) return reply({error:"La vista previa es de solo lectura."},403);
    const raw=await request.text();
    if(raw.length>600) return reply({error:"Solicitud demasiado larga."},413);
    const {id,address,bridge,revision}=JSON.parse(raw);
    if(typeof id!=="string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) ||
       typeof address!=="string" || (address!==""&&!/^[0-8]{2,3}$/.test(address)) ||
       typeof bridge!=="string" || (bridge!==""&&(!address||!/^[0-8]{2}$/.test(bridge)||address.startsWith(bridge))) ||
       !Number.isSafeInteger(revision)||revision<0)
      return reply({error:"Revisá la dirección y el vínculo."},400);
    const saved:Entry=await rpc("place",{p_id:id,p_address:address||null,p_bridge:bridge||null,p_revision:revision,p_actor:actor});
    if(saved.project_id!==id || saved.revision!==revision+1 || (saved.address??"")!==address || (saved.bridge??"")!==bridge) throw new Error();
    return reply({saved:visible(saved)});
  } catch(error) {
    if(error instanceof Conflict) return reply({error:"La ubicación cambió en otra sesión. Actualizá antes de volver a moverla."},409);
    return reply({error:"No pude confirmar el guardado. Actualizá para ver la ubicación vigente."},503);
  }
}
