import { NextResponse } from "next/server";
import { authorize, PanelError } from "../../../../src/lib/panel-server";
import { sameOrigin } from "../../../../src/lib/panel-access";
import { operationsConfig } from "../../../../src/lib/panel-operations";
import { amountInput, isObject } from "../../../../src/lib/finance-model";
import {parseBreakdown,totalReserve} from "../../../../src/lib/reserve-currencies";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow",Vary:"Authorization, Cookie"};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function invalid():never {throw new PanelError("Revisá los datos del remanente.",400);}
function amount(value:unknown, positive=false) {
  let result:string|null;
  try {result=amountInput(value);} catch {return invalid();}
  if(result===null || (positive && result==="0.00")) return invalid();
  return result;
}
function config(){
  if(process.env.VERCEL_ENV==="preview" || process.env.PANEL_DATA_SOURCE!=="supabase") throw new PanelError("El termómetro está disponible solo en el panel operativo.",409);
  return operationsConfig();
}
async function rpc(name:string,body:Record<string,unknown>){
  const {url,key}=config();
  let response:Response;
  try{response=await fetch(`${url}/rest/v1/rpc/${name}`,{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store",redirect:"error",signal:AbortSignal.timeout(20000)});}
  catch{throw new PanelError("No se pudo confirmar la operación. Actualizá antes de reintentar.",503);}
  if(!response.ok) {
    if(response.status===409)throw new PanelError("Los datos cambiaron. Actualizá y volvé a confirmar.",409);
    if(response.status===400)throw new PanelError("Revisá los importes y el estado del proyecto.",400);
    throw new PanelError("Supabase no pudo confirmar la operación.",503);
  }
  return response.json();
}
function failure(e:unknown){return NextResponse.json({error:e instanceof PanelError?e.message:"No se pudo completar la operación privada."},{status:e instanceof PanelError?e.status:503,headers});}
export async function GET(request:Request){
  try{
    await authorize(request);
    const [value,rates]=await Promise.all([rpc("ut_reserve_snapshot_v2",{}),rpc("ut_reserve_rates_v1",{})]);
    if(!isObject(value)||value.contract!==1) throw new PanelError("Lectura incompleta.",503);
    if(!isObject(rates))throw new PanelError("No se pudieron leer las cotizaciones.",503);
    return NextResponse.json({...value,rates},{headers});
  }catch(e){return failure(e);}
}
export async function POST(request:Request){
  try{
    if(!sameOrigin(request))throw new PanelError("Solicitud no permitida.",403);
    const actor=await authorize(request);
    const raw=await request.text();if(raw.length>3000)invalid();
    let body:unknown;try{body=JSON.parse(raw);}catch{return invalid();}
    if(!isObject(body))return invalid();
    if(body.action==="rate"){
      if(typeof body.currency!=="string"||!["BRL","USD","PYG"].includes(body.currency)||typeof body.rate!=="string"||!/^(0|[1-9]\d{0,14})(\.\d{1,6})?$/.test(body.rate)||Number(body.rate)<=0)return invalid();
      const v=await rpc("ut_reserve_rate_save_v1",{p_currency:body.currency,p_rate:body.rate,p_actor:actor});
      if(!isObject(v)||v.ok!==true||v.currency!==body.currency||typeof v.rate!=="string")throw new PanelError("Cotización no verificada.",503);
      return NextResponse.json(v,{headers});
    }
    if(body.action==="record"){
      if(typeof body.id!=="string"||!uuid.test(body.id)||typeof body.watermark!=="string"||!/^\d{1,18}$/.test(body.watermark)
        ||(body.previous!==null&&(typeof body.previous!=="string"||!uuid.test(body.previous)))||body.confirmed!==true)return invalid();
      let breakdown;try {breakdown=parseBreakdown(body.breakdown);totalReserve(breakdown);}catch{return invalid();}
      const v=await rpc("ut_reserve_record_v2",{p_id:body.id,p_breakdown:breakdown,p_expected_watermark:body.watermark,p_expected_snapshot:body.previous,p_actor:actor});
      if(!isObject(v)||v.ok!==true||v.id!==body.id)throw new PanelError("Comprobante no verificado. Actualizá antes de reintentar.",503);
      return NextResponse.json(v,{headers});
    }
    if(body.action==="gate"){
      if(typeof body.projectId!=="string"||!body.projectId||body.projectId.length>100||body.confirmed!==true)return invalid();
      const previous=body.previous===null?null:amount(body.previous,true);
      const v=await rpc("ut_reserve_gate_v1",{p_project:body.projectId,p_threshold:amount(body.threshold,true),p_expected_threshold:previous,p_actor:actor});
      if(!isObject(v)||v.ok!==true||v.projectId!==body.projectId)throw new PanelError("Comprobante no verificado. Actualizá antes de reintentar.",503);
      return NextResponse.json(v,{headers});
    }
    return invalid();
  }catch(e){return failure(e);}
}
