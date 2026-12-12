import {createHash,randomUUID} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {CLIP_FRAME_COUNT,CLIP_HEIGHT,CLIP_WIDTH,LEGACY_CLIP_WIDTH,LEGACY_CLIP_HEIGHT,MAX_CLIP_REQUEST_BYTES,MAX_FRAME_CHARS} from "../../860-multiversos/audience-clips";
import {publicShowOrigin} from "../../860-multiversos/public-show-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const actions = ["status","submit","open","read","discard","close","message","messages","removeMessage"];
const readerCookie = "ut860_camara";
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const isId = (value:unknown):value is string => typeof value === "string" && idPattern.test(value);
const hash = (value:string) => createHash("sha256").update(value,"utf8").digest("hex");

async function readBody(request:NextRequest) {
  const stream = request.body?.getReader();
  if (!stream) throw new SyntaxError();
  let size = 0;
  const chunks:Uint8Array[] = [];
  try {
    for (;;) {
      const part = await stream.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > MAX_CLIP_REQUEST_BYTES) {
        await stream.cancel().catch(() => {});
        throw new RangeError();
      }
      chunks.push(part.value);
    }
  } finally { stream.releaseLock(); }
  const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new SyntaxError();
  return body as Record<string,unknown>;
}

function isClipFrame(value:unknown) {
  if (typeof value !== "string" || value.length > MAX_FRAME_CHARS || value.length % 4 !== 0 ||
    !value.startsWith("/9j/") || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
  const bytes = Buffer.from(value,"base64");
  if (bytes.length < 32 || bytes.readUInt16BE(bytes.length - 2) !== 0xffd9) return false;
  for (let offset = 2; offset + 9 < bytes.length;) {
    if (bytes[offset++] !== 0xff) return false;
    while (bytes[offset] === 0xff) offset++;
    if (offset + 9 >= bytes.length) return false;
    const marker = bytes[offset++];
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length || marker === 0xda) return false;
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      if(length<8||bytes[offset+2]!==8)return false;
      const height=bytes.readUInt16BE(offset+3),width=bytes.readUInt16BE(offset+5);
      return (height===CLIP_HEIGHT&&width===CLIP_WIDTH)||(height===LEGACY_CLIP_HEIGHT&&width===LEGACY_CLIP_WIDTH);
    }
    offset += length;
  }
  return false;
}

export async function POST(request:NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== publicShowOrigin(request)) return NextResponse.json({error:"Origen inválido."},{status:403});
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({error:"Se requiere JSON."},{status:415});
  }
  const cookie = request.cookies.get(readerCookie)?.value;
  const reader = isId(cookie) ? cookie : randomUUID();
  const reply = (value:unknown,status = 200,setCookie = false) => {
    const response = NextResponse.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
    if (setCookie && !isId(cookie)) response.cookies.set(readerCookie,reader,{
      httpOnly:true,sameSite:"strict",secure:request.nextUrl.protocol === "https:",path:"/api/860-clips",maxAge:86400,
    });
    return response;
  };
  const tooLarge = () => reply({error:"El clip supera el tamaño permitido."},413);
  if (Number(request.headers.get("content-length")) > MAX_CLIP_REQUEST_BYTES) return tooLarge();

  let body:Record<string,unknown>;
  try { body = await readBody(request); }
  catch (error) { return error instanceof RangeError ? tooLarge() : reply({error:"Solicitud inválida."},400); }
  const {session,action,hostToken,clip,frames} = body;
  if (!isId(session) || typeof action !== "string" || !actions.includes(action)) return reply({error:"Solicitud inválida."},400);
  const guestAction = action === "status" || action === "submit" || action === "message";
  const messageAction = action==="message" || action==="messages" || action==="removeMessage";
  const words = typeof body.text==="string" ? body.text.normalize("NFKC")
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g," ").replace(/\s+/g," ").trim() : "";
  if(action==="message"){
    if(!isId(cookie))return reply({error:"Actualizá la página para enviar."},428,true);
    if(!words || [...words].length>72)return reply({error:"Escribí entre 1 y 72 caracteres."},400);
  }
  if (!guestAction && !isId(hostToken)) return reply({error:"Falta el permiso de cabina."},403);
  if ((action === "read" || action === "discard" || action==="removeMessage") && !isId(clip)) return reply({error:"Clip inválido."},400);
  if (action === "submit") {
    if (!isId(cookie)) return reply({error:"Actualizá la página para volver a enviar."},428,true);
    if (!Array.isArray(frames) || frames.length !== CLIP_FRAME_COUNT || !frames.every(isClipFrame)) {
      return reply({error:"Se necesita una toma válida de cinco segundos."},400);
    }
  }
  const url = process.env.ANALYTICS_SUPABASE_URL;
  const key = process.env.ANALYTICS_SUPABASE_SECRET_KEY;
  if (!url || !key) return reply({error:"El envío de clips está fuera de línea."},503);
  try {
    const headers:Record<string,string> = {"Content-Type":"application/json",apikey:key};
    if (key.startsWith("eyJ")) headers.Authorization = "Bearer " + key;
    const upstream = await fetch(new URL(messageAction ? "/rest/v1/rpc/ut_860_mensajes" : "/rest/v1/rpc/ut_860_clips",url),{
      method:"POST",cache:"no-store",signal:AbortSignal.timeout(6500),headers,
      body:JSON.stringify({
        p_action:action,p_session:session,p_reader:guestAction ? hash("clip:" + session + ":" + reader) : null,
        p_host:!guestAction && isId(hostToken) ? hash(hostToken) : null,
        p_clip:isId(clip) ? clip : null,
        ...(messageAction ? {p_text:action==="message"?words:null} : {p_frames:action === "submit" ? frames : null}),
      }),
    });
    const result = await upstream.json();
    if (upstream.ok) return reply(result,200,action === "status");
    if (result.code === "PT404") return reply({error:"La función o el clip ya no está disponible."},404);
    if (result.code === "PT403") return reply({error:"La revisión de clips es privada de cabina."},403);
    if (result.code === "PT409") return reply({error:"El envío está cerrado."},409);
    if (result.code === "PT429") return reply({error:action==="message"?"Ya hay un mensaje pendiente o la sala está llena. Probá en un momento.":"La cola de la sala está llena. Podés reintentar en un momento."},429);
    if (result.code === "PT400") return reply({error:"Toma inválida."},400);
  } catch { /* Keep database details and credentials out of the reply. */ }
  return reply({error:"No se pudo contactar a la sala."},503);
}
