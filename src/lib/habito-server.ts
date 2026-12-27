import {createHash, createHmac} from "node:crypto";
import {isIP} from "node:net";
import {publishable, rpcBase, reply, ref, readBody} from "./wall360-server";
export {reply, ref, readBody};
export function habitConfig(req:Request,purpose:"participant"|"operator") {
  const secret=process.env.HABITO_CAPABILITY;
  const host=new URL(req.url).hostname;
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) return null;
  if (process.env.VERCEL_ENV === "production" && !["undertangoclub.com","www.undertangoclub.com"].includes(host)) return null;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return null;
  if (!process.env.VERCEL_ENV && !["localhost","127.0.0.1","[::1]"].includes(host)) return null;
  return {secret,capability:createHmac("sha256",secret).update("undertango/habito/v1/"+purpose).digest("hex")};
}
export type HabitConfig=NonNullable<ReturnType<typeof habitConfig>>;
export async function habitRpc(cfg:HabitConfig,operation:string,params:Record<string,unknown>) {
  try {
    const res=await fetch(rpcBase+operation,{method:"POST",cache:"no-store",redirect:"error",headers:{apikey:publishable,"Content-Type":"application/json","x-habit-capability":cfg.capability},body:JSON.stringify(params),signal:AbortSignal.timeout(12000)});
    if(!res.ok)return reply({error:"offline"},503);
    const result=await res.json();
    if(!result || typeof result !== "object")return reply({error:"offline"},503);
    if(result.error){const codes:Record<string,number>={invalid:400,missing:404,wait:429,active:409};return reply({error:result.error},codes[result.error]||503);}
    return reply(result);
  }catch{return reply({error:"offline"},503);}
}
export function hashAccess(token:string){return createHash("sha256").update(token).digest("hex");}
export function habitRate(req:Request,cfg:HabitConfig){
  const ip=process.env.VERCEL_ENV ? req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() : "127.0.0.1";
  if(!ip||!isIP(ip))return null;
  return createHmac("sha256",cfg.secret).update("undertango/habito/rate/v1/"+new Date().toISOString().slice(0,10)+"/"+ip).digest("hex");
}
export function clean(value:unknown,max:number,min=0){
  if(typeof value!=="string")return null;
  const v=value.normalize("NFC").replace(/\s+/gu," ").trim();
  if(v.length<min||v.length>max||/[<>\p{Cc}\p{Cf}]/u.test(v))return null;
  return v;
}
