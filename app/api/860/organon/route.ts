import {createHash} from "node:crypto";
import {operationsConfig} from "../../../../src/lib/panel-operations";
import {sameOrigin} from "../../../../src/lib/panel-access";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"no-store"};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers});

async function table(query:string,options:RequestInit={}){
  const {url,key}=operationsConfig();
  return fetch(url+"/rest/v1/multiversos_organon?id=eq.1&"+query,{
    ...options,cache:"no-store",signal:AbortSignal.timeout(12000),
    headers:{apikey:key,"Content-Type":"application/json",Prefer:"return=representation"}
  });
}

export async function GET(){
  try{
    const result=await table("select=snapshot");
    if(!result.ok) return reply({error:"No se pudo leer el Órganon."},503);
    const [row]=await result.json();
    return row?.snapshot ? reply(row.snapshot) : reply({error:"Todavía no hay una versión publicada."},404);
  }catch{return reply({error:"El Órganon no está disponible."},503);}
}

export async function POST(request:Request){
  const secret=request.headers.get("x-860-publisher") || "";
  if(process.env.VERCEL_ENV==="preview" || !sameOrigin(request) || !/^[a-f0-9]{64}$/.test(secret))return reply({},403);
  const hash=createHash("sha256").update(secret).digest("hex");
  try{
    // Public fingerprint enrolled from the desktop; the random signing credential stays there.
    if(hash!=="557bf1f2a7e260abc235d33fb4a06594066b2ca24061dedb83ae5c2e452b639c")return reply({},403);
    const filter="or=(writer_hash.is.null,writer_hash.eq."+hash+")";
    const auth=await table(filter+"&select=id");
    if(!auth.ok)return reply({},503);
    if(!(await auth.json()).length)return reply({},403);
    const raw=await request.text();
    if(Buffer.byteLength(raw)>1500000)return reply({},413);
    const snapshot=JSON.parse(raw);
    if(snapshot?.format!=="undertango-860/automatizaciones-v1" || snapshot.controls?.format!=="undertango-860/controles-v1" || !snapshot.controls.settings || !snapshot.settings)return reply({},400);
    const result=await table(filter+"&select=id",{method:"PATCH",body:JSON.stringify({writer_hash:hash,snapshot,updated_at:new Date().toISOString()})});
    if(!result.ok)return reply({},503);
    return (await result.json()).length ? reply({saved:true}) : reply({},403);
  }catch{return reply({error:"No se pudo publicar."},503);}
}
