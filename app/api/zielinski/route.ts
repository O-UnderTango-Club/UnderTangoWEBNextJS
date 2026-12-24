import { createHmac } from 'node:crypto';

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
    const {op,token,id,body,signature,before}=JSON.parse(raw);
    if(!['read','write','erase'].includes(op)||typeof token!=='string'||!/^[a-f0-9]{48}$/.test(token)) return reply({},400);
    if(op==='erase'&&(typeof id!=='string'||!/^[\da-f-]{36}$/.test(id)))return reply({},400);
    if(before!=null && (op!=='read'||typeof before!=='string'||before.length>40||!Number.isFinite(Date.parse(before))))return reply({},400);
    const mensaje=clean(body),nombre=clean(signature);
    if(op==='write'&&(!mensaje||mensaje.length>360||!nombre||nombre.length>40||
      !/[\p{L}]/u.test(nombre)||/(?:https?:|www\.|[^\s@]+@[^\s@]+\.|(?:\d[ .()+-]*){7}|[\u0000-\u001f\u202a-\u202e\u2066-\u2069])/iu.test(mensaje+' '+nombre)))return reply({error:'invalid'},400);
    const headers: Record<string,string>={apikey:key,'Content-Type':'application/json'};
    if(key.startsWith('eyJ')) headers.Authorization='Bearer '+key;
    const ip=(req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for')||'shared').split(',')[0].trim();
    const db=await fetch(new URL('/rest/v1/rpc/zielinski_pizarra_v1',url),{method:'POST',headers,cache:'no-store',signal:AbortSignal.timeout(6500),
      body:JSON.stringify({accion:op,llave:hash('zielinski/owner/'+token),red:hash('zielinski/'+new Date().toISOString().slice(0,10)+'/'+ip),
        mensaje,nombre,referencia:op==='erase'?id:null,antes:before??null})});
    if(!db.ok)return reply({},503);
    const data=await db.json();
    return reply(data,data.error==='wait'?429:data.error?400:200);
  } catch {return reply({},400)}
}