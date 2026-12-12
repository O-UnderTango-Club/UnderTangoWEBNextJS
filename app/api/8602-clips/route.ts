import {createHash} from "node:crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const valid = (s:unknown):s is string => typeof s==="string" && uuid.test(s);
const actions = new Set(["create","set","renew","status","read","discard","clear","submit"]);
const frameCount = 30, maxChars = 26000, maxBytes = frameCount*(maxChars+4)+2048;
const hash = (s:string) => createHash("sha256").update("8602:"+s).digest("hex");
const modes = [false,true] as const;
type Body = Record<string,unknown>;
class Failure extends Error {
  constructor(readonly status:number) { super("Ensayo 8602"); }
}
const messages:Record<number,string> = {
  400:"Solicitud o toma inválida.", 403:"Acceso no autorizado.", 404:"La prueba o el clip caducó.",
  409:"La recepción se cerró o cambió de modo. Revisá el aviso antes de volver a enviar.",
  413:"El clip supera el tamaño permitido.", 415:"Se requiere JSON.",
  429:"La cola está llena. Probá de nuevo en un momento.", 503:"No se pudo contactar la cabina de prueba.",
};
const json = (data:unknown,status=200) => Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});

// Separate UUIDv5 keys for manual and automatic intake. The original 860 routes
// only accept UUIDv4. A caller can never pass the actual database key to this API.
function windowId(session:string,auto:boolean) {
  const ns=Buffer.from("6ba7b8119dad11d180b400c04fd430c8","hex");
  const bytes=createHash("sha1").update(ns).update("https://www.undertangoclub.com/8602/"+session+"/"+(auto?"auto":"manual")).digest();
  bytes[6]=(bytes[6]&15)|0x50;
  bytes[8]=(bytes[8]&63)|0x80;
  const s=bytes.toString("hex");
  return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20,32)].join("-");
}

function frame(value:unknown) {
  if(typeof value!=="string" || value.length>maxChars || value.length%4!==0 ||
    !value.startsWith("/9j/") || !/^[A-Za-z0-9+/]+={0,2}$/.test(value))return false;
  const b=Buffer.from(value,"base64");
  if(b.length<32 || b.readUInt16BE(b.length-2)!==0xffd9)return false;
  let sized=false;
  for(let i=2;i+4<b.length;){
    if(b[i++]!==255)return false;
    while(b[i]===255)i++;
    if(i+3>=b.length)return false;
    const marker=b[i++],length=b.readUInt16BE(i);
    if(length<2 || i+length>b.length-2)return false;
    if(marker===0xda)return sized && length>=6 && i+length<b.length-2;
    if(marker>=0xc0 && marker<=0xcf && ![0xc4,0xc8,0xcc].includes(marker)){
      if(sized || ![0xc0,0xc1,0xc2].includes(marker) || length<8 ||
        b[i+2]!==8 || b.readUInt16BE(i+3)!==288 || b.readUInt16BE(i+5)!==384)return false;
      sized=true;
    }
    i+=length;
  }
  return false;
}

async function readBody(request:Request):Promise<Body>{
  if(Number(request.headers.get("content-length"))>maxBytes)throw new Failure(413);
  const reader=request.body?.getReader();
  if(!reader)throw new Failure(400);
  const chunks:Uint8Array[]=[];
  let n=0;
  try{
    for(;;){
      const item=await reader.read();
      if(item.done)break;
      n+=item.value.byteLength;
      if(n>maxBytes){await reader.cancel().catch(()=>{});throw new Failure(413);}
      chunks.push(item.value);
    }
    const body=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(!body || typeof body!=="object" || Array.isArray(body))throw new Failure(400);
    return body;
  }catch(error){throw error instanceof Failure?error:new Failure(400);}
  finally{reader.releaseLock();}
}

async function handle(request:Request){
  const url=new URL(request.url), origin=request.headers.get("origin"), httpHost=request.headers.get("host");
  const local=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  const expected=local && httpHost && /^(?:[a-z0-9.-]+|\[[0-9a-f:.]+\])(?::[0-9]{1,5})?$/i.test(httpHost) ? url.protocol+"//"+httpHost : url.origin;
  if(origin && origin!==expected)throw new Failure(403);
  if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")throw new Failure(415);
  const {action,session:raw,hostToken,auto,open,frames,id,requestId}=await readBody(request);
  if(!valid(raw) || typeof action!=="string" || !actions.has(action))throw new Failure(400);
  const session=raw.toLowerCase();
  const guest=action==="submit" || (action==="status" && hostToken===undefined);
  if(!guest && (!valid(hostToken) || hostToken.toLowerCase()===session))throw new Failure(403);
  if(action==="renew" && typeof auto!=="boolean")throw new Failure(400);
  if(action==="set" && (typeof open!=="boolean" || typeof auto!=="boolean"))throw new Failure(400);
  if((action==="read"||action==="discard") && !valid(id))throw new Failure(400);
  if(action==="submit" && (!valid(requestId)||typeof auto!=="boolean"||!Array.isArray(frames)||
    frames.length!==frameCount || !frames.every(frame)))throw new Failure(400);

  const base=process.env.ANALYTICS_SUPABASE_URL, key=process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if(!base || !key)throw new Failure(503);
  const headers:Record<string,string>={"Content-Type":"application/json",apikey:key};
  if(key.startsWith("eyJ"))headers.Authorization="Bearer "+key;
  const host=valid(hostToken)&&!guest?hash("host:"+session+":"+hostToken.toLowerCase()):null;
  const signal=AbortSignal.timeout(8500);
  async function rpc(mode:boolean,op:string):Promise<Body>{
    const sid=windowId(session,mode);
    const reader=hash("reader:"+sid+":"+(op==="submit"?String(requestId).toLowerCase():"status"));
    const create=op==="create",pub=op==="submit"||op==="status";
    const body={
      p_session:sid,p_action:op,p_host:pub?null:host,
      ...(create?{p_voter:reader,p_scene:null,p_duration:null,p_color:null,p_sound:null}:
        {p_reader:pub?reader:null,p_clip:op==="read"||op==="discard"?id:null,p_frames:op==="submit"?frames:null}),
    };
    const res=await fetch(new URL("/rest/v1/rpc/"+(create?"ut_860_poll":"ut_860_clips"),base),{
      method:"POST",headers,body:JSON.stringify(body),cache:"no-store",signal,
    });
    const data=await res.json();
    if(!res.ok)throw new Failure(/^PT(400|403|404|409|429)$/.test(data?.code)?Number(data.code.slice(2)):503);
    if(!data || typeof data!=="object")throw new Failure(503);
    return data;
  }
  const closed={ok:true,open:false,auto:false,queue:[]};
  async function renew(mode:boolean){
    // The existing transaction renews for 35 s and returns unexpired IDs in FIFO order.
    const data=await rpc(mode,"open");
    if(data.open!==true || !Array.isArray(data.queue) || !data.queue.every(valid))throw new Failure(503);
    return {...closed,open:true,auto:mode,queue:data.queue};
  }
  if(action==="create"){
    await Promise.all(modes.map(mode=>rpc(mode,"create")));
    return json({...closed,session});
  }
  // Host-only heartbeat after set. The control desk serializes it with mode changes.
  if(action==="renew")return json(await renew(auto===true));
  if(action==="set"){
    // Closing the old window cascades to its clips. No manual submission is ever
    // eligible for automatic playback, even if a delayed request arrives mid-switch.
    if(!open){await Promise.all(modes.map(mode=>rpc(mode,"close")));return json(closed);}
    await rpc(!auto,"close");
    return json(await renew(auto===true));
  }
  if(action==="submit"){
    const result=await rpc(auto===true,"submit");
    if(result.accepted!==true)throw new Failure(503);
    return json({ok:true});
  }
  if((action==="read" || action==="discard") && typeof auto==="boolean"){
    const clip=await rpc(auto,action);
    return json(action==="read"?{id:clip.id,frames:clip.frames}:{ok:true});
  }
  const [manual,automatic]=await Promise.all(modes.map(mode=>rpc(mode,"status")));
  if(manual.open && automatic.open)throw new Failure(409);
  const active=automatic.open===true,receiving=active || manual.open===true;
  if(guest)return json({open:receiving,auto:active});
  if(!receiving)return action==="read"||action==="discard"?json({error:messages[409]},409):json(closed);
  if(action==="status")return json(await renew(active));
  if(action==="clear"){
    await rpc(active,"close");
    return json(await renew(active));
  }
  const clip=await rpc(active,action);
  return json(action==="read"?{id:clip.id,frames:clip.frames}:{ok:true});
}

export async function POST(request:Request){
  try{return await handle(request);}
  catch(error){
    const status=error instanceof Failure?error.status:503;
    return json({error:messages[status]},status);
  }
}

