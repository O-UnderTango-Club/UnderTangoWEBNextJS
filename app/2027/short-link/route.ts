import { createHmac } from "node:crypto";
import { configuration, readBody, reply, visitorRate } from "../../../src/lib/wall360-server";
import { operationsConfig } from "../../../src/lib/panel-operations";

export const dynamic = "force-dynamic";
export async function POST(req:Request) {
  const cfg=configuration(req);
  if(cfg?.scope!=="live" || req.headers.get("origin")!==new URL(req.url).origin ||
     req.headers.get("content-type")!=="application/json") return reply({},403);
  try {
    const body=await readBody(req,18000);
    if(typeof body?.id!=="string"||! /^[a-f0-9]{64}$/.test(body.id))return reply({},400);
    const {url,key}=operationsConfig();
    const headers={apikey:key,"Content-Type":"application/json"};
    const options={headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6000)} as const;
    if(body.op==="create"){
      if(typeof body.ciphertext!=="string"||body.ciphertext.length<38||body.ciphertext.length>16384||!/^[A-Za-z0-9_-]+$/.test(body.ciphertext))return reply({},400);
      const rate=visitorRate(req,cfg.capability,"wall");
      if(!rate)return reply({},503);
      const rateTag=createHmac("sha256",cfg.capability).update("2027-short/"+rate).digest("hex");
      const result=await fetch(url+"/rest/v1/rpc/ut2027_short_create_v1",{...options,method:"POST",body:JSON.stringify({p_id:body.id,p_ciphertext:body.ciphertext,p_rate_tag:rateTag})});
      if(!result.ok)return reply({},503);
      return await result.json()===true?reply({ok:true},201):reply({},429);
    }
    if(body.op!=="read")return reply({},400);
    const endpoint=new URL(url+"/rest/v1/ut2027_short_links");
    endpoint.searchParams.set("id","eq."+body.id);
    endpoint.searchParams.set("select","ciphertext");
    endpoint.searchParams.set("limit","1");
    const result=await fetch(endpoint,options);
    if(!result.ok)return reply({},503);
    const rows=await result.json();
    return rows.length===1?reply({ciphertext:rows[0].ciphertext}):reply({},404);
  } catch(err){return reply({},err instanceof RangeError?413:503);}
}
