import {deviceActor} from "../../../src/lib/panel-access";
import {operationsConfig} from "../../../src/lib/panel-operations";
import {isOperationsPreview} from "../../../src/lib/panel-preview";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store",Vary:"Cookie","X-Robots-Tag":"noindex, nofollow"};
export async function GET(req:Request){
 if(!deviceActor(req)||isOperationsPreview())return new Response("Abrí la Central de Control en tu dispositivo habilitado para consultar las visitas.",{status:403,headers});
 if(new URL(req.url).searchParams.has("datos")){
  try{
   const {url,key}=operationsConfig();
   const r=await fetch(url+"/rest/v1/rpc/ut360_recent",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(6000)});
   if(r.ok)return Response.json(await r.json(),{headers})
  }catch{}
  return new Response(null,{status:503,headers});
 }
 return new Response(page,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
}
const page=`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Visitas · Ø 360</title><style>
body{background:#08131c;color:#f8f1e4;font:16px/1.55 system-ui;margin:5vh auto;max-width:860px;padding:0 5vw}
a,small,output{color:#91d8db}h1{font:normal clamp(34px,6vw,62px) Georgia;margin:18px 0}
button{background:#f7ce89;border:0;border-radius:22px;padding:11px 18px;cursor:pointer}
details{padding:16px 0;border-bottom:1px solid #305060}summary{cursor:pointer}p{overflow-wrap:anywhere}
</style><a href="/central-de-control">← Central de Control</a><h1>Ø 360 · Visitas</h1>
<button id="alerts">Activar avisos en este navegador</button>
<p><output id="status" role="status">Consultando entradas…</output></p>
<small>Últimas 100 visitas · Hora argentina · Hasta 100 acciones recientes por visita. Mantené abierta esta pestaña para recibir avisos del navegador.</small>
<main></main><script>
const btn=document.querySelector('button'),statusEl=document.querySelector('output'),list=document.querySelector('main');
const enabled=()=>window.Notification&&Notification.permission==='granted';
function update(){btn.textContent=enabled()?'Avisos activos con esta pestaña abierta':'Activar avisos en este navegador'}
btn.onclick=async()=>{if(!window.Notification){btn.textContent='Avisos no disponibles en este navegador';return}
 if(!enabled())await Notification.requestPermission();update();if(!enabled())btn.textContent='Habilitá las notificaciones en el navegador'};
update();
const stamp=d=>new Date(d).toLocaleString('es-AR',{timeZone:'America/Argentina/Cordoba'});
let seen=null;
async function refresh(){
 try{
  const res=await fetch('?datos=1',{cache:'no-store'});if(!res.ok)throw Error();
  const visits=await res.json(),opened=new Set([...list.querySelectorAll('details[open]')].map(d=>d.id));
  const fragment=document.createDocumentFragment();
  for(const v of visits){
   const d=document.createElement('details'),c=v.context;
   d.id=v.id;d.open=opened.has(v.id);
   const add=(tag,s)=>{const el=document.createElement(tag);el.textContent=s;d.append(el)};
   const label=stamp(v.entered_at)+' · '+c.country+' · '+c.device+' · '+v.entry+' → '+v.room;
   add('summary',label+' · '+v.active_seconds+' s activos');
   add('small',v.id.slice(0,8)+' · '+c.browser+' · '+c.lang+' · '+c.source+' · Última señal '+stamp(v.last_seen));
   add('p',(v.events||[]).map(([ms,event])=>Math.floor(ms/1000)+' s · '+event).join(' → '));
   fragment.append(d);
   if(seen&&!seen.has(v.id)&&enabled())try{new Notification('Ø 360 · Nueva entrada',{body:label,tag:v.id})}catch{}
  }
  seen=new Set(visits.map(v=>v.id));list.replaceChildren(fragment);
  statusEl.textContent=visits.length?'Última entrada · '+stamp(visits[0].entered_at):'Todavía no hay entradas registradas.';
  document.title=visits.length?'Ø 360 · '+stamp(visits[0].entered_at):'Ø 360 · Visitas';
 }catch{statusEl.textContent='No se pudo actualizar. Reintentando…'}
 setTimeout(refresh,10000)
}refresh()
</script></html>`;
