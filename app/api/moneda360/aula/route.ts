import { NextRequest, NextResponse } from "next/server";
import { randomUUID, createHmac, createHash } from "node:crypto";
import { operationsConfig } from "../../../../src/lib/panel-operations";
import { deviceActor } from "../../../../src/lib/panel-access";
import plan from "./plan.json";
import {scheduleAulaMail,checkAulaMail} from "../../../../src/lib/aula-mail";

export const dynamic="force-dynamic";
export const runtime="nodejs";
const guest="__Secure-ut-aula";
const cookie={secure:true,httpOnly:true,sameSite:"lax" as const,path:"/api/moneda360/aula"};
const headers={"Cache-Control":"private, no-store",Vary:"Cookie","X-Robots-Tag":"noindex"};
const json=(data:object,status=200)=>NextResponse.json(data,{status,headers});
const fail=(error:string,status=400)=>json({error},status);
const str=(v:unknown)=>typeof v==="string"?v.trim():"";
type Key=keyof typeof plan;
type Row={id:string;modulo:Key;dias:number[];revision:number;solicitud:string|null};
const visible=(r:Row)=>({key:r.modulo,done:r.dias,version:r.revision,requested:!!r.solicitud,days:plan[r.modulo]});
const fields="id,modulo,dias,revision,solicitud";
async function db(query:Record<string,string>,method="GET",body?:object,ignore=false) {
 const {url,key}=operationsConfig();
 return fetch(url+"/rest/v1/ut_aula_modulos?"+new URLSearchParams(query),{
  method,headers:{apikey:key,"Content-Type":"application/json",Prefer:(ignore?"resolution=ignore-duplicates,":"")+"return=representation"},
  body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8500),redirect:"error",cache:"no-store"
 });
}
async function rows(query:Record<string,string>):Promise<Row[]>{
 const res=await db(query);
 if(!res.ok)throw Error();
 return await res.json();
}
async function identity(req:NextRequest){
 const token=req.cookies.get("__Secure-ut360")?.value;
 if(!token)return "";
 const {url,key}=operationsConfig();
 const r=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8500)});
 if([401,403].includes(r.status))return "";
 if(!r.ok)throw Error();
 const u=await r.json();
 return u.id&&u.app_metadata?.provider==="google"?"u:"+u.id:"";
}
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!=="https://www.undertangoclub.com"||req.headers.get("content-type")!=="application/json")return fail("Abrí el taller en www.undertangoclub.com.",403);
 if(Number(req.headers.get("content-length"))>10000)return fail("Texto demasiado largo.",413);
 try{
  const raw=await req.text();
  if(raw.length>5000)return fail("Texto demasiado largo.",413);
  const b=JSON.parse(raw);
  if(!b||b.website)return fail("Revisá los datos.");
  if(b.op==="mail-check"){
   if(!deviceActor(req))return fail("Acceso privado.",403);
   return json({ok:await checkAulaMail()});
  }
  if(b.op==="inbox"){
   if(!deviceActor(req))return fail("Acceso privado.",403);
   const offset=Number.isSafeInteger(b.offset)&&b.offset>=0?b.offset:0;
   scheduleAulaMail();
   return json({items:await rows({select:"id,modulo,devolucion,nombre,correo,objetivo,solicitud,dias,creado,actualizado,piano_dia1,acomp_mail_state,acomp_mail_sent_at",order:"solicitud.desc.nullslast,actualizado.desc,id.desc",limit:"25",offset:String(offset)})});
  }
  const sid=req.cookies.get(guest)?.value;
  const secret=sid&&/^[a-f0-9-]{36}$/.test(sid)?sid:randomUUID();
  const local="g:"+createHash("sha256").update(secret).digest("hex");
  const user=await identity(req);
  const who=user||local;
  const mine={titular:"eq."+who,select:fields};
  if(b.op==="list"){
   const entries=await rows(mine);
   const pending=user&&sid?(await rows({titular:"eq."+local,select:"modulo"})).map(r=>r.modulo).filter(m=>!entries.some(e=>e.modulo===m)):[];
   const r=json({logged:!!user,entries:entries.map(visible),pending});
   if(!user&&sid!==secret)r.cookies.set(guest,secret,{...cookie,maxAge:15552000});
   return r;
  }
  if(b.op==="forget"){
   const r=json({ok:true});r.cookies.set(guest,"",{...cookie,maxAge:0});return r;
  }

  if(b.op==="piano-day1"){
   if(b.key!=="piano-sin-piano"||!b.answers||typeof b.answers!=="object")return fail("Revisá tus respuestas.");
   const a=b.answers, instrument=str(a.instrument),availability=str(a.availability),learning=str(a.learning),feeling=str(a.feeling),dream=str(a.dream),comment=str(a.comment);
   if(!["Piano o teclado","Computadora","Celular o tablet"].includes(instrument)||
      (a.availability!==undefined?!["Sí","Algunos días","Todavía no"].includes(availability):!["Escuchar","Ver las teclas","Mover los dedos","Todavía no lo sé"].includes(learning))||
      !["A gusto","Me costó un poco","Me cansé","Quiero practicar más"].includes(feeling)||
      dream.length>500||comment.length>800||!Number.isInteger(a.exercises)||a.exercises<0||a.exercises>3||typeof a.listened!=="boolean")return fail("Revisá tus respuestas.");
   const token=str(b.token);
   if(token&&!/^[a-f0-9]{64}$/.test(token))return fail("Usá el enlace personal que te enviamos.",403);
   if(!token&&!user&&sid!==secret)return fail("Abrí el enlace personal de acompañamiento para enviarnos tus respuestas.",403);
   const filter:Record<string,string>={modulo:"eq.piano-sin-piano",solicitud:"not.is.null",select:"id,dias,revision,piano_dia1"};
   if(token)filter.piano_dia1_token_hash="eq."+createHash("sha256").update(token).digest("hex");
   else filter.titular="eq."+who;
   const response=await db(filter);
   if(!response.ok)throw Error();
   const [entry]=await response.json();
   if(!entry)return fail("Abrí el enlace personal de acompañamiento para enviarnos tus respuestas.",403);
   if(entry.piano_dia1)return json({ok:true,alreadyReceived:true});
   const submitted=new Date().toISOString();
   const saved=await db({id:"eq."+entry.id,revision:"eq."+entry.revision,piano_dia1:"is.null",select:"id"},"PATCH",{
    piano_dia1:{instrument,...(availability?{availability}:{learning}),feeling,dream,comment,exercises:a.exercises,listened:a.listened,submitted},
    dias:Array.from(new Set<number>([...entry.dias,1])).sort((x,y)=>x-y),revision:entry.revision+1,actualizado:submitted
   });
   if(!saved.ok||!(await saved.json()).length)return fail("El avance cambió. Volvé a intentar para confirmarlo.",409);
   return json({ok:true});
  }
  const m=str(b.key) as Key;
  if(!Object.prototype.hasOwnProperty.call(plan,m))return fail("Módulo desconocido.");
  const query={...mine,modulo:"eq."+m};
  const now=new Date().toISOString();
  let enrolled=false;
  if(b.op==="import"){
   if(!user||!sid)return fail("Ingresá con Google.",403);
   const moved=await db({...query,titular:"eq."+local},"PATCH",{titular:user,actualizado:now});
   if(!moved.ok)return fail("Ya existe un avance o no se pudo vincular.",409);
  }else if(b.op==="review"){
   const review=str(b.review);
   if(!review||review.length>1200)return fail("Escribí una devolución de hasta 1200 caracteres.");
   if(!user&&sid!==secret)return fail("Activá las cookies de este sitio y actualizá antes de continuar.",409);
   const origin=createHmac("sha256",operationsConfig().key).update("aula/"+now.slice(0,13)+"/"+(req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-forwarded-for")||"local").split(",")[0]).digest("hex");
   if((await rows({origen_hash:"eq."+origin,select:"id",limit:"100"})).length>=100)return fail("Hay muchas solicitudes. Volvé a intentar más tarde.",429);
   const result=await db({on_conflict:"titular,modulo",select:"modulo"},"POST",{titular:who,modulo:m,devolucion:review,origen_hash:origin},true);
   if(!result.ok)throw Error();
  }else if(b.op==="enroll"){
   if(m!=="piano-sin-piano"&&m!=="escena"&&m!=="escribir")return fail("Este acceso no está disponible para ese módulo.");
   const nombre=str(b.name),correo=str(b.email),objetivo=str(b.goal);
   if(!nombre||nombre.length>90||!objetivo||objetivo.length>600||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(correo)||correo.length>254||b.consent!==true)return fail("Revisá tus datos y el permiso para contactarte.");
   if(!user&&sid!==secret)return fail("Activá las cookies de este sitio y actualizá antes de continuar.",409);
   const [prior]=await rows(query);
   if(!prior?.solicitud){
    const origin=createHmac("sha256",operationsConfig().key).update("aula/"+now.slice(0,13)+"/"+(req.headers.get("x-vercel-forwarded-for")||req.headers.get("x-forwarded-for")||"local").split(",")[0]).digest("hex");
    if((await rows({origen_hash:"eq."+origin,select:"id",limit:"100"})).length>=100)return fail("Hay muchas solicitudes. Volvé a intentar más tarde.",429);
    const patch={nombre,correo,objetivo,solicitud:now,actualizado:now};
    const saved=prior?await db({...query,revision:"eq."+prior.revision},"PATCH",{...patch,revision:prior.revision+1})
      :await db({on_conflict:"titular,modulo",select:fields},"POST",{titular:who,modulo:m,devolucion:null,origen_hash:origin,...patch},true);
    if(!saved.ok)throw Error();
    enrolled=(await saved.json()).length>0;
   }
  }else if(b.op==="progress"||b.op==="request"){
   const [prior]=await rows(query);
   if(!prior)return fail("Volvé a ingresar para recuperar tu módulo.",403);
   if(prior.revision!==b.version)return fail("El avance cambió en otra pestaña. Actualizá para verlo.",409);
   let patch;
   if(b.op==="progress"){
    if(!Number.isInteger(b.day)||b.day<1||b.day>7)return fail("Día inválido.");
    patch={dias:Array.from(new Set([...prior.dias,b.day])).sort()};
   }else{
    const nombre=str(b.name),correo=str(b.email),objetivo=str(b.goal);
    if(!nombre||nombre.length>90||!objetivo||objetivo.length>600||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(correo)||correo.length>254||b.consent!==true||prior.solicitud)return fail("Revisá tus datos y el permiso para contactarte.");
    patch={nombre,correo,objetivo,solicitud:now};
   }
   const saved=await db({...query,revision:"eq."+prior.revision},"PATCH",{...patch,actualizado:now,revision:prior.revision+1});
   if(!saved.ok||!(await saved.json()).length)return fail("No se confirmó el cambio. Actualizá para comprobarlo.",409);
  }else return fail("Acción inválida.");
  const [row]=await rows(query);
  if(!row||(b.op==="enroll"&&!row.solicitud))return fail("No se pudo confirmar el acceso. Actualizá para comprobarlo.",409);
  if(row.solicitud&&(b.op==="enroll"||b.op==="request"))scheduleAulaMail(row.id);
  return json({entry:visible(row),logged:!!user,...(b.op==="enroll"?{enrolled}:{})});
 }catch{return fail("No pudimos confirmar el cambio. Revisá tu conexión e intentá de nuevo.",503)}
}
