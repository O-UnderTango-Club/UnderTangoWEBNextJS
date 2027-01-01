import { operationsConfig } from "../../../src/lib/panel-operations";
import { deviceActor, sameOrigin } from "../../../src/lib/panel-access";
export const dynamic="force-dynamic";
const send=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie"}});
const owner=(req:Request)=>deviceActor(req)==="pablocieslik@gmail.com";
async function rpc(mode:string,expected?:number,pages?:string[]){
 const {url,key}=operationsConfig();
 const r=await fetch(url+"/rest/v1/rpc/ut360_poetry_v1",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({mode,expected,pages}),cache:"no-store",signal:AbortSignal.timeout(9000)});
 if(!r.ok)throw Error();
 return r.json();
}
export async function GET(req:Request){
 try{
  const edit=owner(req);
  if(new URL(req.url).searchParams.has("history"))return edit?send(await rpc("history")):send({},403);
  return send({...await rpc("public"),edit});
 }catch{return send({},503)}
}
export async function POST(req:Request){
 if(!sameOrigin(req)||!owner(req))return send({},403);
 try{
  const {mode,expected,pages}=await req.json();
  if(!["draft","publish"].includes(mode)||!Number.isSafeInteger(expected)||!Array.isArray(pages)||!pages.length||pages.length>60||pages.some(p=>typeof p!=="string"||!p.trim()||p.length>600||p.split("\n").length>8))return send({},400);
  const versions=await rpc(mode,expected,pages);
  return send(versions,versions.conflict?409:200);
 }catch{return send({},503)}
}