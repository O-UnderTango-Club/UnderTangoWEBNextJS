import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { deviceActor, sameOrigin } from "@/src/lib/panel-access";
import { operationsConfig, operationsSelected } from "@/src/lib/panel-operations";
import { isOperationsPreview } from "@/src/lib/panel-preview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
const origin = "https://www.undertangoclub.com";
const callback = origin + "/api/panel/publicaciones/instagram/callback";
const page = origin + "/central-de-control/publicaciones";
const cookie = "__Host-ut-instagram";
const headers = { "Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer", "X-Robots-Tag":"noindex, nofollow", Vary:"Cookie" };
const json = (data:unknown,status=200) => NextResponse.json(data,{status,headers});
const id = process.env.META_APP_ID;
const secret = process.env.META_APP_SECRET;
const config = process.env.META_INSTAGRAM_CONFIG_ID;
const configured = Boolean(id && /^\d+$/.test(id) && config && /^\d+$/.test(config) && secret);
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
      const res=await fetch(url+"/rest/v1/rpc/"+(targets?"ut_social_targets_v1":"ut_social_instagram_v1"),{
        method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify(targets?{}:{op,data}),
        cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)
      });
      if(!res.ok) {
        console.warn("Instagram storage",op,res.status);
        throw new Error("storage");
      }
      return await res.json();
    }catch{
      if(i>0 || !(targets || op==="list" || op==="read")){
        console.warn("Instagram storage failed",op);
        throw new Error("storage");
      }
    }
  }
  throw new Error("storage");
}

// Meta returns a system user. Match the selected account by username and
// validate its stable ID on every subsequent check.
const graph = "https://graph.facebook.com/v27.0/";
async function meta(path:string,token?:string){
  const response=await fetch(graph+path,{
    headers:token ? {Authorization:"Bearer "+token} : {},
    redirect:"error",cache:"no-store",signal:AbortSignal.timeout(10000)
  });
  if(!response.ok) throw new Error("meta");
  const body=await response.json();
  if(body.error) throw new Error("meta");
  return body;
}
async function identity(token:string,handle:string){
  const result=await meta("me/assigned_instagram_accounts?fields=id,username&limit=100",token);
  if(!Array.isArray(result.data))return null;
  const account=result.data.find((a:{username?:string})=>a.username?.toLowerCase()===handle);
  return typeof account?.id==="string" && /^\d{1,30}$/.test(account.id) ? account.id as string : null;
}
function finish(message:string) {
  const res=NextResponse.redirect(page+"?instagram="+message,{status:303,headers});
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
  const params=new URLSearchParams({client_id:id!,client_secret:secret!,redirect_uri:callback,code});
  const auth=await meta("oauth/access_token?"+params);
  if(typeof auth.access_token!=="string" || !auth.access_token)return finish("fallo");
  const token:string=auth.access_token;
  const uid=await identity(token,handle);
  if(!uid)return finish("identidad");
  // Configuration is fixed at 60 days. Apply a conservative local cap if
  // the code exchange omits expires_in. Never assume indefinite access.
  const seconds=Math.min(Number(auth.expires_in??60*86400),60*86400);
  if(!Number.isFinite(seconds)||seconds<=60)return finish("fallo");
  const expires=new Date(Date.now()+(seconds-60)*1000).toISOString();
  await rpc("connected",{handle,actor,id:uid,token,expires});
  return finish("conectada");
}

export async function GET(req:Request){
  const u=new URL(req.url);
  const returning=u.pathname==="/api/panel/publicaciones/instagram/callback";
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
      const params=new URLSearchParams({client_id:id!,config_id:config!,redirect_uri:callback,response_type:"code",prompt:"login",state});
      const response=json({url:"https://www.facebook.com/dialog/oauth?"+params});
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
    await rpc("verified",record);
    return json({ok:true});
  }catch{return json({error:"No se pudo completar la operación. Actualizá el estado antes de reintentar."},503)}
}
