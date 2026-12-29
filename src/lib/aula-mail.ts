import {waitUntil} from "@vercel/functions";
import {createHmac,randomUUID} from "node:crypto";
import {operationsConfig} from "./panel-operations";

type State="sent"|"failed"|"uncertain";
type Enrollment={id:string;modulo:string;solicitud:string;nombre:string|null;correo:string|null;objetivo:string|null;devolucion:string|null};
type Notice=Enrollment & {acomp_mail_attempts:number;acomp_mail_attempted_at:string|null;acomp_mail_state:string};
const fields="id,modulo,solicitud,nombre,correo,objetivo,devolucion,acomp_mail_attempts,acomp_mail_attempted_at,acomp_mail_state";
async function db(query:Record<string,string>,body?:object){
 const {url,key}=operationsConfig();
 const res=await fetch(url+"/rest/v1/ut_aula_modulos?"+new URLSearchParams(query),{
   method:body?"PATCH":"GET",headers:{apikey:key,"Content-Type":"application/json",Prefer:"return=representation"},
   body:body?JSON.stringify(body):undefined,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6500)
 });
 if(!res.ok)throw Error("Notice state unavailable");
 return await res.json() as Notice[];
}
function config(){
 const address=process.env.RITMO_MAIL_WEBHOOK_URL,cap=process.env.WALL360_CAPABILITY;
 if(process.env.VERCEL_ENV!=="production"||!address||!cap)return null;
 const url=new URL(address);
 if(url.origin!=="https://script.google.com"||!/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname))return null;
 return {url,token:createHmac("sha256",cap).update("ut360-wall-828/email-event/v1").digest("hex")};
}
async function deliver(notice:Enrollment,check=false):Promise<State>{
 const c=config();
 if(!c)return "failed";
 let response=await fetch(c.url,{method:"POST",redirect:"manual",cache:"no-store",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({event:check?"aula.check":"aula.requested",id:notice.id,module:notice.modulo,when:notice.solicitud,token:c.token,
    // Only pass submitted enrollment data to the existing private notification service.
    ...(!check?{nombre:notice.nombre,correo:notice.correo,objetivo:notice.objetivo,devolucion:notice.devolucion}:{})
  }),signal:AbortSignal.timeout(21000)});
 if(response.status===302||response.status===303){
  const next=new URL(response.headers.get("location")||"",c.url);
  if(next.protocol!=="https:"||next.hostname!=="script.googleusercontent.com")return "failed";
  response=await fetch(next,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000)});
 }
 if(!response.ok)return "failed";
 const data=await response.json();
 if(data?.state==="uncertain")return "uncertain";
 return data?.ok===true&&data.state===(check?"check":"sent")?"sent":"failed";
}
const eligible=()=>`(acomp_mail_state.eq.pending,and(acomp_mail_state.eq.failed,acomp_mail_attempted_at.lt.${new Date(Date.now()-60000).toISOString()}),and(acomp_mail_state.eq.sending,acomp_mail_attempted_at.lt.${new Date(Date.now()-120000).toISOString()}))`;
async function dispatch(row:Notice){
 const at=new Date().toISOString(),attempt=row.acomp_mail_attempts+1;
 const filter={id:"eq."+row.id,acomp_mail_attempts:"eq."+row.acomp_mail_attempts,acomp_mail_state:"eq."+row.acomp_mail_state,select:fields};
 const [claimed]=await db(filter,{acomp_mail_state:"sending",acomp_mail_attempts:attempt,acomp_mail_attempted_at:at});
 if(!claimed)return;
 let state:State="failed";
 try{state=await deliver(claimed)}catch{/* retry with the identical request id; the mail receiver is idempotent */}
 await db({id:"eq."+row.id,acomp_mail_attempts:"eq."+attempt,acomp_mail_state:"eq.sending",select:"id"},
   {acomp_mail_state:state,...(state==="sent"?{acomp_mail_sent_at:new Date().toISOString()}:{})});
}
async function sendPending(id?:string){
 try{
  if(!config())return;
  const rows=await db({...(id?{id:"eq."+id}:{}),solicitud:"not.is.null",acomp_mail_attempts:"lt.4",or:eligible(),select:fields,limit:"8",order:"solicitud.asc"});
  await Promise.allSettled(rows.map(dispatch));
 }catch{/* Persisted state is left for the next private dashboard refresh. */}
}
export function scheduleAulaMail(id?:string){waitUntil(sendPending(id))}
export async function checkAulaMail(){
 try{return await deliver({id:randomUUID(),modulo:"piano-sin-piano",solicitud:new Date().toISOString(),nombre:null,correo:null,objetivo:null,devolucion:null},true)==="sent"}catch{return false}
}
