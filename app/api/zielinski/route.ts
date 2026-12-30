import { createHmac } from 'node:crypto';

import {waitUntil} from '@vercel/functions';
export const maxDuration=50;
type Rpc=(op:string,p:Record<string,unknown>)=>Promise<Record<string,unknown>>;
async function sendMuseumNotice(rpc:Rpc){
  const endpoint=process.env.RITMO_MAIL_WEBHOOK_URL,cap=process.env.WALL360_CAPABILITY;
  if(process.env.VERCEL_ENV!=='production'||!endpoint||!cap)return;
  const url=new URL(endpoint);
  if(url.origin!=='https://script.google.com'||!/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname))return;
  const item=await rpc('claim',{});
  if(!item.id)return;
  const token=createHmac('sha256',cap).update('ut360-wall-828/email-event/v1').digest('hex');
  let state='failed';
  try{
    let res=await fetch(url,{method:'POST',cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(21000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify({event:'museo.'+item.tipo,id:item.id,when:item.fecha,
      token,topic:item.ficha,message:item.mensaje,contact:item.contacto})});
    if([302,303].includes(res.status)){
      const dest=new URL(res.headers.get('location')||'',url);
      if(dest.origin!=='https://script.googleusercontent.com')throw Error();
      res=await fetch(dest,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(7000)});
    }
    if(res.ok){
      const data=await res.json();
      if(data.channel==='museo'&&data.ok===true&&data.state==='sent')state='sent';
      else if(data.state==='uncertain')state='uncertain';
    }
  }catch{/* Preserve the same event ID across retries. */}
  await rpc('finish',{id:item.id,attempt:item.intento,state});
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function reply(data: unknown, status=200) {
  return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, noarchive'}});
}

export async function POST(req: Request) {
  if(req.headers.get('origin')!==new URL(req.url).origin || !req.headers.get('content-type')?.startsWith('application/json')) return reply({},403);
  if(Number(req.headers.get('content-length'))>4096) return reply({},413);
  const url=process.env.ANALYTICS_SUPABASE_URL, key=process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if(!key || !url) return reply({},503);
  const hash=(value:string)=>createHmac('sha256',key).update(value).digest('hex');
  const clean=(val:unknown)=>typeof val==='string'?val.normalize('NFC').trim().replace(/\s+/gu,' '):'';
  try {
    const raw=await req.text();
    if(raw.length>2000) return reply({},413);
    const {op,token,id,body,signature,before,topic,contact,event}=JSON.parse(raw);
    if(!['read','write','erase','count','note'].includes(op)||typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token)) return reply({},400);
    if(op==='erase'&&(typeof id!=='string'||!/^[\da-f-]{36}$/.test(id)))return reply({},400);
    if(before!=null && (op!=='read'||typeof before!=='string'||before.length>40||!Number.isFinite(Date.parse(before))))return reply({},400);
    const mensaje=clean(body),nombre=clean(signature);
    if(op==='write'&&(!mensaje||mensaje.length>360||!nombre||nombre.length>40||
      !/[\p{L}]/u.test(nombre)||/(?:https?:|www\.|[^\s@]+@[^\s@]+\.|(?:\d[ .()+-]*){7}|[\u0000-\u001f\u202a-\u202e\u2066-\u2069])/iu.test(mensaje+' '+nombre)))return reply({error:'invalid'},400);
    const headers: Record<string,string>={apikey:key,'Content-Type':'application/json'};
    if(key.startsWith('eyJ')) headers.Authorization='Bearer '+key;
    const ip=(req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'shared').split(',')[0].trim();
    const rpc:Rpc=async(action,p)=>{
      const result=await fetch(new URL('/rest/v1/rpc/zielinski_museo_v1',url),{method:'POST',headers,cache:'no-store',
        signal:AbortSignal.timeout(6500),body:JSON.stringify({op:action,p})});
      if(!result.ok)throw Error('Museum request failed');
      return result.json();
    };
    const notify=()=>waitUntil(sendMuseumNotice(rpc).catch(()=>console.warn('Museum dispatch unavailable')));
    if(op==='count'||op==='note'){
      if(process.env.VERCEL_ENV!=='production')return reply({},503);
      const net=hash('museum/'+new Date().toISOString().slice(0,10)+'/'+ip);
      const ficha=clean(topic),contacto=clean(contact);
      if(op==='note'&&(!mensaje||mensaje.length>1000||!ficha||ficha.length>150||contacto.length>120||
        /[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/u.test(mensaje+ficha+contacto)))return reply({},400);
      if(op==='count'&&!['visit','estella','baku','wilno','board','whatsapp'].includes(event))return reply({},400);
      const result=await rpc(op,op==='count'?{event,session:hash('museum/session/'+token)}:{net,message:mensaje,topic:ficha,contact:contacto}).catch(()=>null);
      if(!result)return reply({},503);
      if(result.ok&&(op==='note'||event==='visit'))notify();
      return reply(result,result.error==='wait'?429:result.ok?200:400);
    }
    const db=await fetch(new URL('/rest/v1/rpc/zielinski_pizarra_v1',url),{method:'POST',headers,cache:'no-store',signal:AbortSignal.timeout(6500),
      body:JSON.stringify({accion:op,llave:hash('zielinski/owner/'+token),red:hash('zielinski/'+new Date().toISOString().slice(0,10)+'/'+ip),
        mensaje,nombre,referencia:op==='erase'?id:null,antes:before??null})});
    if(!db.ok)return reply({},503);
    const data=await db.json();
    if(!data.error&&op!=="erase")notify();
    return reply(data,data.error==='wait'?429:data.error?400:200);
  } catch {return reply({},400)}
}