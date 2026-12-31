import { NextRequest, NextResponse } from "next/server";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { operationsConfig } from "../../../src/lib/panel-operations";

export const dynamic = "force-dynamic";
const site = "https://www.undertangoclub.com";
const path = "/api/moneda360";
const session = "__Secure-ut360";
const aulaReturn = "__Secure-ut-aula-return";
const verifier = "__Secure-ut360-pkce";
const cookie = { httpOnly:true, sameSite:"lax" as const, secure:true, path };
const headers = { "Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer" };
const json = (body: object, status=200) => NextResponse.json(body,{status,headers});
const pub = "sb_publishable__CuXOZuhZBSOJ-DRgaLNag_qAZ6JxlO";

function sign(value:string) {
  return createHmac("sha256",operationsConfig().key).update("ut360/v1/"+value).digest("base64url");
}
function stamp(kind:string,count:number) {
  const msg = [kind,count,Date.now()+3600000,randomBytes(12).toString("hex")].join(".");
  return msg+"."+sign(msg);
}
function read(ticket:unknown) {
  if(typeof ticket!=="string" || ticket.length>180) return null;
  const parts=ticket.split(".");
  if(parts.length!==5)return null;
  const signature=Buffer.from(parts.pop()!);
  const expected=Buffer.from(sign(parts.join(".")));
  if(signature.length!==expected.length || !timingSafeEqual(signature,expected) || Number(parts[2])<=Date.now())return null;
  return {kind:parts[0],count:Number(parts[1])};
}
async function auth(endpoint:string,options:RequestInit) {
  return fetch(operationsConfig().url+"/auth/v1/"+endpoint,{
    ...options,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8500),
    headers:{apikey:pub,"Content-Type":"application/json",...options.headers}
  });
}
// Google returns only to this fixed HTTPS callback. Never accept a return URL,
// account id, amount or account identity from the discovery UI.
export async function GET(req:NextRequest) {
  const home = (result:string) => {
    const destination=req.cookies.get(aulaReturn)?.value;
    const aula=destination==="1";
    const r=NextResponse.redirect(site+(destination==="2027"?"/2027?sesion=":aula?"/carrera.html?sesion=":"/360?premio=")+result,{status:303,headers});
    r.cookies.set(aulaReturn,"",{...cookie,maxAge:0});
    r.cookies.set(verifier,"",{...cookie,maxAge:0});
    return r;
  };
  const code=req.nextUrl.searchParams.get("code"),secret=req.cookies.get(verifier)?.value;
  if(!code||!secret)return home("retry");
  try {
    const res=await auth("token?grant_type=pkce",{method:"POST",body:JSON.stringify({auth_code:code,code_verifier:secret})});
    if(!res.ok)return home("retry");
    const data=await res.json();
    if(!data.access_token||data.user?.app_metadata?.provider!=="google")return home("retry");
    const response=home("return");
    response.cookies.set(session,data.access_token,{...cookie,maxAge:Math.min(3600,data.expires_in||3600)});
    return response;
  } catch { return home("retry"); }
}
export async function POST(req:NextRequest) {
  if(req.headers.get("origin")!==site || req.headers.get("content-type")!=="application/json")return json({},403);
  try {
    const body=await req.json().catch(()=>null);
    const op=body?.op,proof=read(body?.ticket);
    if(op==="visit" && body.code==="777")return json({ticket:stamp("777",1)});
    if(op==="tap"){
      const count=proof?.kind==="mota"?proof.count:0;
      if(count>=17 || (body.ticket&&!count))return json({},400);
      return json({ticket:stamp("mota",count+1)});
    }
    if(op==="logout"){
      const out=json({ok:true});
      out.cookies.set(session,"",{...cookie,maxAge:0});
      return out;
    }
    const valid=proof&&((proof.kind==="777"&&proof.count===1)||(proof.kind==="mota"&&proof.count===17));
    if(op!=="profile"&&op!=="profileLogin"&&!valid)return json({},403);
    if(op==="login"||op==="profileLogin"){
      const secret=randomBytes(48).toString("base64url");
      const url=new URL(operationsConfig().url+"/auth/v1/authorize");
      url.search=new URLSearchParams({provider:"google",redirect_to:site+path,prompt:"select_account",
        code_challenge_method:"s256",code_challenge:createHash("sha256").update(secret).digest("base64url")}).toString();
      const response=json({url:url.href});
      const destination=body.aula===true?"1":body.game2027===true?"2027":"";
      response.cookies.set(aulaReturn,destination,{...cookie,maxAge:destination?600:0});
      response.cookies.set(verifier,secret,{...cookie,maxAge:600});
      return response;
    }
    if(op!=="claim" && op!=="status" && op!=="profile")return json({},400);
    const token=req.cookies.get(session)?.value;
    if(!token)return json({login:true});
    const identity=await auth("user",{headers:{Authorization:"Bearer "+token}});
    if([401,403].includes(identity.status))return json({login:true});
    if(!identity.ok)throw Error();
    const user=await identity.json();
    if(!user.id||user.app_metadata?.provider!=="google")return json({login:true});
    if(op==="status")return json({login:false});
    const {url,key}=operationsConfig();
    if(op==="profile"){
      // Identity comes only from the validated HttpOnly session. Never accept
      // a user_id from the browser or return email, token or internal IDs.
      const query=new URLSearchParams({user_id:"eq."+user.id,select:"discovery,earned_at",order:"earned_at.desc"});
      const res=await fetch(url+"/rest/v1/ut360_discoveries?"+query,{
        headers:{apikey:key},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8500)
      });
      if(!res.ok)throw Error();
      const rows=await res.json();
      if(!Array.isArray(rows))throw Error();
      const displayName=user.user_metadata?.full_name||user.user_metadata?.name;
      const name=typeof displayName==="string"?displayName.trim().slice(0,80):"";
      return json({name,coins:rows.filter(row=>["777","mota"].includes(row.discovery))
        .map(row=>({source:row.discovery,earnedAt:row.earned_at}))});
    }
    if(!proof||!valid)return json({},403);
    const saved=await fetch(url+"/rest/v1/ut360_discoveries?on_conflict=user_id,discovery&select=discovery",{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8500),
      headers:{apikey:key,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=representation"},
      body:JSON.stringify({user_id:user.id,discovery:proof.kind})
    });
    if(!saved.ok)throw Error();
    const rows=await saved.json();
    if(!Array.isArray(rows))throw Error();
    return json({saved:true,already:rows.length===0});
  } catch {return json({retry:true},503)}
}

