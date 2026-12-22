import { operationsConfig } from "../../../src/lib/panel-operations";
export const dynamic="force-dynamic";
export async function GET(){
  try {
    const {url,key}=operationsConfig();
    const r=await fetch(url+"/rest/v1/rpc/ut777_stars",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",cache:"no-store"});
    if(r.ok){
      const count=await r.json();
      if(Number.isSafeInteger(count)&&count>=0)return Response.json({count},{headers:{"Cache-Control":"public, max-age=30, s-maxage=30"}});
    }
  } catch {}
  return new Response(null,{status:503});
}
