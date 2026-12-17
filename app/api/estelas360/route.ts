import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const reply = (data: unknown,status=200) => Response.json(data,{status, headers:{"Cache-Control":"private,no-store"}});
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(req.url).origin!==origin || !req.headers.get("content-type")?.startsWith("application/json")) return reply({},403);
  if (Number(req.headers.get("content-length"))>2400) return reply({},413);
  const url = process.env.ANALYTICS_SUPABASE_URL, key=process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if(!key||!url) return reply({},503);
  const hash=(s:string)=>createHmac("sha256",key).update(s).digest("hex");
  try {
    const raw=await req.text();
    if(raw.length>1600) return reply({},413);
    const {op,sala,token,id,body,signature,ink}=JSON.parse(raw);
    if(!["read","write","flag","erase"].includes(op)||!Number.isInteger(sala)||sala<1||sala>9||
      typeof token!=="string"||!/^[a-f0-9]{48}$/.test(token)) return reply({},400);
    if(["flag","erase"].includes(op)&& (typeof id!=="string"||!/^[a-f0-9-]{36}$/.test(id))) return reply({},400);
    const mensaje=typeof body==="string"?body.normalize("NFC").trim().replace(/\s+/gu," "):"";
    const firma=typeof signature==="string"?signature.trim():"";
    if(op==="write"&&(!Number.isInteger(ink)||ink<0||ink>3||mensaje.length<2||mensaje.length>180||
      !/^@?[\p{L}\p{N} _.-]{0,29}$/u.test(firma)|| /(?:https?:|www\.|[^\s@]+@[^\s@]+\.|(?:\d[ .()+-]*){7}|[\u0000-\u001f\u202a-\u202e\u2066-\u2069])/iu.test(mensaje+" "+firma)))return reply({error:"invalid"},400);
    const headers: Record<string,string>={apikey:key,"Content-Type":"application/json"};
    if(key.startsWith("eyJ")) headers.Authorization="Bearer "+key;
    const ip=(req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-forwarded-for")||"local").split(",")[0].trim();
    const resp=await fetch(new URL("/rest/v1/rpc/ut360_muro",url),{method:"POST",headers,cache:"no-store",
      signal:AbortSignal.timeout(5500),body:JSON.stringify({op,sala,quien:hash("rate/"+ip),llave:hash("owner/"+token),
      mensaje,firma,tinta:ink??0,referencia:op==="erase"||op==="flag"?id:null})});
    if(!resp.ok) return reply({},503);
    const result=await resp.json();
    return reply(result,result.error==="wait"?429:result.error?400:200);
  } catch {return reply({},400)}
}
