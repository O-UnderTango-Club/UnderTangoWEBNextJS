import { NextResponse } from "next/server";
import { authorize, PanelError } from "../../../../src/lib/panel-server";
import { sameOrigin } from "../../../../src/lib/panel-access";
import { operationsConfig, operationsSelected } from "../../../../src/lib/panel-operations";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = {"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow",Vary:"Cookie, Authorization"};
const reply = (body:object,status=200) => NextResponse.json(body,{headers,status});
function failed(e:unknown) {
  return reply({error:e instanceof PanelError ? e.message : "No se pudo consultar la conciliación."},e instanceof PanelError ? e.status : 503);
}
async function rpc(name:"ut_followup_inventory_v1"|"ut_followup_desktop_observation_v1",args:object){
  if(process.env.VERCEL_ENV==="preview")throw new PanelError("La conciliación privada se consulta en producción.",409);
  if(!operationsSelected())throw new PanelError("El seguimiento necesita Supabase.",503);
  const {url,key}=operationsConfig();
  const r=await fetch(`${url}/rest/v1/rpc/${name}`,{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify(args),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new PanelError("No se pudo confirmar la lectura o el registro de observación.",503);
  return name==="ut_followup_inventory_v1"?r.json():null;
}
export async function GET(req:Request){
  try{await authorize(req);return reply(await rpc("ut_followup_inventory_v1",{}));}catch(e){return failed(e);}
}
export async function POST(req:Request){
  try{
    if(!sameOrigin(req))throw new PanelError("Solicitud no permitida.",403);
    await authorize(req);
    if(process.env.VERCEL_ENV==="preview")throw new PanelError("Registrá la observación en producción.",409);
    const raw=await req.text();
    if(raw.length>1000)throw new PanelError("Solicitud demasiado larga.",413);
    let payload;try{payload=JSON.parse(raw);}catch{throw new PanelError("Solicitud inválida.");}
    if(!payload||!Number.isInteger(payload.count)||payload.count<0||payload.count>500||typeof payload.title!=="string"||payload.title.length>240)throw new PanelError("Indicá cuántas tareas ves y, si hay una, su título.");
    await rpc("ut_followup_desktop_observation_v1",{p_count:payload.count,p_title:payload.title});
    return reply({ok:true});
  }catch(e){return failed(e);}
}
