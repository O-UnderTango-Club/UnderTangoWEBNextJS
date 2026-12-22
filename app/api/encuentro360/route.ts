import {NextRequest,NextResponse} from "next/server";
import {randomUUID,createHmac} from "node:crypto";
import {operationsConfig} from "../../../src/lib/panel-operations";

const path="/api/encuentro360", cookie="__Secure-encuentro360";
function reply(body:object,status=200){
 return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(req:NextRequest){
 const host="https://www.undertangoclub.com";
 if(req.headers.get("origin")!==host || req.headers.get("content-type")!=="application/json" ||
 Number(req.headers.get("content-length"))>512)return reply({},403);
 try{
  const {url,key}=operationsConfig();
  const sign=(id:string)=>createHmac("sha256",key).update("encuentro/"+id).digest("hex");
  const [v,s]=(req.cookies.get(cookie)?.value||"").split(".");
  if(!/^[a-f0-9-]{36}$/.test(v)||sign(v)!==s){
   const id=randomUUID(), response=reply({ready:true});
   response.cookies.set(cookie,id+"."+sign(id),{path,secure:true,httpOnly:true,sameSite:"strict",maxAge:31536000});
   return response;
  }
  const {r,px,py,pz}=await req.json();
  if(r!==null && (typeof r!=="string"||!/^([1-8]{0,2}|29|40|814|111|112|113|114|115|148|427|0)$/.test(r) ||
   ![px,py,pz].every(a=>Number.isFinite(a)&&Math.abs(a)<=8)))return reply({},400);
  const response=await fetch(url+"/rest/v1/rpc/ut360_pulse",{
   method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(4500),
   headers:{apikey:key,"Content-Type":"application/json"},
   body:JSON.stringify({v,r,px:r===null?0:px,py:r===null?0:py,pz:r===null?0:pz})
  });
  if(response.ok)return reply(await response.json());
 }catch{}
 return reply({},503);
}
