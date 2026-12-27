import {operationsConfig} from "../../../src/lib/panel-operations";
import {sameOrigin} from "../../../src/lib/panel-access";

const reply=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"no-store"}});
type Event360={n:number;ms:number;label:string};
export async function POST(req:Request){
 if(!sameOrigin(req)||new URL(req.url).hostname!=="www.undertangoclub.com"||Number(req.headers.get("content-length"))>8192)return reply(403);
 try{
  const raw=await req.text();
  if(raw.length>8192)return reply(413);
  const {sid,place,entry,events,seconds_active,lang,source}=JSON.parse(raw);
  const piano=place==="piano-sin-piano";
  const pianoEvent=/^Piano (entrada|primera nota|ejercicio [1-5]|completado|formulario abierto|solicitud confirmada|extras iniciados|extra [1-3]|extras completos|video reproducido)$/;
  if(typeof sid!=="string"||!(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/).test(sid)||
    typeof place!=="string"||!piano&&!/^([0-9]{1,4}|Ø)$/.test(place)||!Number.isSafeInteger(seconds_active)||seconds_active<0||seconds_active>31536000||
    !Array.isArray(events)||events.length>50||events.some((a:Event360)=>!Number.isInteger(a.n)||a.n<1||a.n>1000000||!Number.isInteger(a.ms)||a.ms<0||a.ms>2147483647||typeof a.label!=="string"||!(piano?pianoEvent:/^(Sala (Ø|[0-9]{1,4})|Mota|Mapa|Pausa|Regreso|Video [0-9]{1,4}|Leer [0-9]{1,4}|Página [0-9]{1,4} [0-9]{1,5})$/).test(a.label)))return reply(400);
  const ua=req.headers.get("user-agent")||"";
  const meta={
   entry:piano?"piano-sin-piano":typeof entry==="string"&&/^[0-9]{1,4}$/.test(entry)?entry:"Ø",
   device:/tablet|ipad/i.test(ua)?"Tablet":/mobile|android/i.test(ua)?"Móvil":"Escritorio",
   browser:/Edg\//.test(ua)?"Edge":/Firefox|FxiOS/.test(ua)?"Firefox":/Chrome|CriOS/.test(ua)?"Chrome":/Safari/.test(ua)?"Safari":"Otro",
   country:(req.headers.get("x-vercel-ip-country")||"").match(/^[A-Z]{2}$/)?.[0]||"—",
   lang:typeof lang==="string"&&/^[a-zA-Z-]{2,12}$/.test(lang)?lang:"—",
   source:typeof source==="string"&&/^[a-z0-9.-]{1,100}$/.test(source)?source:"Directo"
  };
  const {url,key}=operationsConfig();
  const result=await fetch(url+"/rest/v1/rpc/ut360_record",{method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5500),
   headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({sid,place,meta,events,seconds_active})});
  return reply(result.ok?204:503)
 }catch{return reply(503)}
}
