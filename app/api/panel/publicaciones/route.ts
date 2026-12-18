import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { deviceActor, sameOrigin } from "@/src/lib/panel-access";
import { operationsConfig, operationsSelected } from "@/src/lib/panel-operations";
import { isOperationsPreview } from "@/src/lib/panel-preview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const origin = "https://www.undertangoclub.com";
const callback = origin + "/api/panel/publicaciones/threads";
const page = origin + "/central-de-control/publicaciones";
const cookie = "__Host-ut-threads";
const headers = { "Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer", "X-Robots-Tag":"noindex, nofollow", Vary:"Cookie" };
const json = (data:unknown,status=200) => NextResponse.json(data,{status,headers});
const id = process.env.THREADS_APP_ID;
const secret = process.env.THREADS_APP_SECRET;
const configured = Boolean(id && /^\d+$/.test(id) && secret);
const available = (req:Request) => operationsSelected() && !isOperationsPreview() && new URL(req.url).origin===origin && process.env.VERCEL_ENV==='production';
const nonce = () => randomBytes(32).toString("hex");
const digest = (state:string,binding:string) => createHash("sha256").update(state+":"+binding).digest("hex");
const options = { path:"/", httpOnly:true, secure:true, sameSite:"lax" as const };
type Target={slot:string; label:string; handle:string};
type Row={handle:string; verified:string; expires:string};

async function rpc<T>(op:string,data:Record<string,string>={}):Promise<T>{
  const {url,key}=operationsConfig();
  const targets=op==="targets";
  // Retry only idempotent reads. Never replay an OAuth code or a mutation.
  for(let i=0;i<2;i++){
    try {
      const res=await fetch(url+"/rest/v1/rpc/"+(targets?"ut_social_targets_v1":"ut_social_threads_v1"),{
        method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify(targets?{}:{op,data}),
        cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
      });
      if(!res.ok) {
        console.warn("Threads storage",op,res.status);
        throw new Error("storage");
      }
      return await res.json();
    }catch{
      if(i>0 || !(targets || op==="list" || op==="read")){
        console.warn("Threads storage failed",op);
        throw new Error("storage");
      }
    }
  }
  throw new Error("storage");
}

async function graph(path:string,token?:string,form?:URLSearchParams){
  const endpoint=path.split("?")[0];
  const dest=new URL("https://graph.threads.com/"+path);
  if(token) dest.searchParams.set("access_token",token);
  const body=form?new FormData():undefined;
  form?.forEach((value,key)=>body!.set(key,value));
  // Only emit a fixed endpoint name and numeric status, never a URL or payload.
  try{
    const res=await fetch(dest,{
      method:body?"POST":"GET",body,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(9000)
    });
    const result=await res.json();
    if(!res.ok || result.error) {
      console.warn("Threads response",endpoint,res.status,Number(result.error?.code)||0,Number(result.error?.error_subcode)||0);
      throw new Error("provider");
    }
    return result;
  } catch {
    console.warn("Threads request failed",endpoint);
    throw new Error("provider");
  }
}

async function identity(token:string,handle:string){
  const profile=await graph("v1.0/me?fields=id,username",token);
  if(typeof profile.id!=="string" || !/^\d+$/.test(profile.id) || profile.username?.toLowerCase()!==handle) return null;
  return profile.id as string;
}

function credential(value:{access_token?:string;expires_in?:number}){
  const seconds=Number(value.expires_in);
  if(!value.access_token || !Number.isFinite(seconds) || seconds<=0 || seconds>86400*65) throw new Error("expiry");
  return {token:value.access_token,expires:new Date(Date.now()+seconds*1000).toISOString()};
}

function finish(message:string) {
  const res=NextResponse.redirect(page+"?estado="+message,{status:303,headers});
  res.cookies.set(cookie,"",{...options,maxAge:0});
  return res;
}

// A cross-site return cannot rely on the Strict panel cookie. Bind a separate
// short-lived nonce to the owner's authenticated start and consume it once.
async function complete(req:Request,url:URL){
  const binding=req.headers.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith(cookie+"="))?.slice(cookie.length+1);
  const state=url.searchParams.get("state");
  if(!configured || !state || !binding || ![binding,state].every(v=>/^[a-f0-9]{64}$/.test(v))) return finish("vencido");
  const {handle,actor}=await rpc<{handle?:string;actor?:string}>("consume",{digest:digest(state,binding)});
  if(!actor || !handle) return finish("vencido");
  const code=url.searchParams.get("code");
  if(!code || url.searchParams.has("error")) return finish("cancelado");
  if(!(await rpc<Target[]>("targets")).some(t=>t.handle===handle))return finish("identidad");
  const short=await graph("oauth/access_token",undefined,new URLSearchParams({
    client_id:id!,client_secret:secret!,grant_type:"authorization_code",redirect_uri:callback,code
  }));
  if(!short.access_token) { console.warn("Threads missing credential"); return finish("fallo"); }
  const uid=await identity(short.access_token,handle);
  if(!uid) return finish("identidad");
  const params=new URLSearchParams({grant_type:"th_exchange_token",client_secret:secret!});
  const saved=credential(await graph("access_token?"+params,short.access_token));
  if(await identity(saved.token,handle)!==uid) return finish("identidad");
  await rpc("connected",{handle,actor,id:uid,...saved});
  return finish("conectada");
}

export async function GET(req:Request){
  const u=new URL(req.url);
  const returning=u.pathname==="/api/panel/publicaciones/threads";
  try{
    if(!available(req)) return json({error:"Abrí la Central en www.undertangoclub.com."},403);
    if(returning) return await complete(req,u);
    if(!deviceActor(req))return json({error:"Abrí la Central desde un navegador habilitado."},403);
    const [targets,rows]=await Promise.all([rpc<Target[]>("targets"),rpc<Row[]>("list")]);
    return json({configured,callback,accounts:targets.map(t=>({...t,...rows.find(a=>a.handle===t.handle)}))});
  } catch {return returning?finish("fallo"):json({error:"No se pudo consultar el estado. Volvé a intentar."},503)}
}

export async function POST(req:Request){
  try{
    const actor=deviceActor(req);
    if(!actor || !sameOrigin(req) || !available(req))return json({error:"Acceso restringido."},403);
    const raw=await req.text();
    if(raw.length>300)return json({error:"Solicitud inválida."},400);
    const {op,handle}=JSON.parse(raw);
    if(!["start","check","remove"].includes(op)||typeof handle!=="string"||!(await rpc<Target[]>("targets")).some(t=>t.handle===handle))return json({error:"Cuenta desconocida."},400);
    if(op==="start"){
      if(!configured) return json({error:"Falta configurar la aplicación de Meta."},409);
      const state=nonce(),binding=nonce();
      await rpc("start",{handle,actor,digest:digest(state,binding)});
      const params=new URLSearchParams({client_id:id!,redirect_uri:callback,response_type:"code",scope:"threads_basic,threads_content_publish",state});
      const response=json({url:"https://www.threads.com/oauth/authorize?"+params});
      response.cookies.set(cookie,binding,{...options,maxAge:600});
      return response;
    }
    if(op==="remove"){
      const current=(await rpc<Row[]>("list")).find(a=>a.handle===handle);
      if(!current)return json({error:"La cuenta ya no está conectada."},409);
      await rpc("removed",{actor,handle,version:current.verified});
      return json({ok:true});
    }
    const account=await rpc<{token:string;id:string;version:string;expires:string}>("read",{actor,handle});
    if(!account.token || await identity(account.token,handle)!==account.id)return json({error:"No se pudo verificar la identidad. Volvé a conectar la cuenta."},409);
    const record={actor,handle,id:account.id,version:account.version};
    if(Date.parse(account.expires)-Date.now()<15*86400000){
      const saved=credential(await graph("refresh_access_token?grant_type=th_refresh_token",account.token));
      if(await identity(saved.token,handle)!==account.id)throw new Error("mismatch");
      await rpc("renewed",{...record,...saved});
    }else await rpc("verified",record);
    return json({ok:true});
  }catch{return json({error:"No se pudo completar la operación. Actualizá el estado antes de reintentar."},503)}
}
