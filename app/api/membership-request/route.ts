import {NextRequest,NextResponse} from "next/server";
import {operationsConfig} from "../../../src/lib/panel-operations";
export const runtime="nodejs";
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export async function POST(req:NextRequest){
 if(req.headers.get("origin")!==req.nextUrl.origin && !["https://undertangoclub.com","https://www.undertangoclub.com"].includes(req.headers.get("origin")||""))return reply({error:"origin"},403);
 if(!req.headers.get("content-type")?.startsWith("application/json"))return reply({error:"format"},415);
 if(Number(req.headers.get("content-length"))>4096)return reply({error:"size"},413);
 try{
 const raw=await req.text();if(raw.length>4096)return reply({error:"size"},413);
 const data=JSON.parse(raw);if(!data||typeof data!=="object"||data.website)return reply({error:"invalid"},400);
 const clean=(v:unknown,max:number)=>typeof v==="string"&&v.trim().length<=max&&!/[\u0000-\u001f\u007f]/.test(v.trim())?v.trim():null;
 const name=clean(data.name,100),contact=clean(data.contact,200),location=clean(data.location,120),discipline=clean(data.discipline,300);
 if(typeof data.id!=="string"||!idPattern.test(data.id)||!name||name.length<2||contact===null||location===null||discipline===null||data.consent!==true||!["es","en","pt"].includes(data.language))return reply({error:"invalid"},400);
 const {url,key}=operationsConfig();
 const res=await fetch(url+"/rest/v1/ut_membership_requests?on_conflict=id",{method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7000),headers:{apikey:key,"Content-Type":"application/json",Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify({id:data.id,name,contact:contact||null,location:location||null,discipline:discipline||null,language:data.language,consent:true})});
 if(!res.ok)return reply({error:"unavailable"},503);
 return reply({ok:true},201);
 }catch{return reply({error:"unavailable"},503)}
}
