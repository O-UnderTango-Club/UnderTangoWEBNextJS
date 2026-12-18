import { NextResponse } from "next/server";
import { deviceActor, sameOrigin } from "../../../../src/lib/panel-access";
import { operationsConfig, operationsSelected } from "../../../../src/lib/panel-operations";
import { isOperationsPreview } from "../../../../src/lib/panel-preview";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const headers = { "Cache-Control":"private, no-store, max-age=0", Vary:"Cookie", "X-Robots-Tag":"noindex, nofollow" };
const send = (body: unknown,status=200) => NextResponse.json(body,{status,headers});
const fail = (error: string,status:number) => send({error},status);
async function handle(req:Request,writing:boolean) {
  try {
    const actor=deviceActor(req);
    if(!actor || (writing && !sameOrigin(req))) return fail("Abrí 731 en el navegador habilitado para la Central de Control.",403);
    if(!operationsSelected() || isOperationsPreview()) return fail("La base operativa no está disponible en esta vista.",503);
    const {url,key}=operationsConfig();
    let body={};
    if(writing){
      const raw=await req.text();
      if(raw.length>2500) return fail("El registro es demasiado largo.",413);
      const e=JSON.parse(raw);
      if(!e || typeof e.user!=="string" || !/^[a-z0-9_.]{1,30}$/.test(e.user) ||
        !["inicio","envio","respuesta","reaccion","control","prueba","devolucion","oferta","pago","cerrar","reabrir"].includes(e.kind) ||
        (e.kind!=="inicio" && !Number.isSafeInteger(e.version)) ||
        (e.at && (!Number.isFinite(Date.parse(e.at)) || typeof e.at!=="string"))) return fail("Revisá la cuenta y la fecha.",400);
      body={p_evento:e,p_actor:actor};
    }
    const r=await fetch(url+"/rest/v1/rpc/ut_731_"+(writing?"guardar":"leer")+"_v1",{
      method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify(body),
      cache:"no-store",redirect:"error",signal:AbortSignal.timeout(16000)
    });
    if(r.status===409) return fail("Ya se registró ese contacto o cambió el hilo. Actualizá antes de continuar.",409);
    if(!r.ok && r.status===400) return fail("Revisá la fecha, el enlace o el ingreso confirmado.",400);
    if(!r.ok) throw new Error();
    const data=await r.json();
    return send(writing?{id:data}:{events:data,now:Date.now()});
  }catch {return fail("No se pudo confirmar la operación. Actualizá la vista para comprobar el estado.",503)}
}
export async function GET(req:Request){return handle(req,false)}
export async function POST(req:Request){return handle(req,true)}
