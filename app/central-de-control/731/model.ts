export type Evento={id:number;user:string;kind:string;at:string;topic?:string;note?:string;source?:string;post?:string};
export const kinds:Record<string,string>={inicio:"Primer contacto",respuesta:"Respuesta recibida",envio:"Mensaje enviado",control:"Revisado sin novedades",reaccion:"Reacción",prueba:"Probó el recurso",devolucion:"Dejó una devolución",oferta:"Oferta realizada",pago:"Pago confirmado",cerrar:"Cerrar seguimiento",reabrir:"Reabrir seguimiento"};
// El registro comienza el 18. Los hilos anteriores se atienden sin sesgar el denominador.
export const base="2026-12-18";
export const local=(t:number)=>new Date(t-10800000).toISOString().slice(0,19);
export const day=(t:number)=>local(t).slice(0,10);
export const clock=(t:number)=>local(t).slice(11,16);
export const shift=(d:string,n:number)=>new Date(Date.parse(d+"T12:00:00Z")+n*86400000).toISOString().slice(0,10);
export const dateLabel=(d:string)=>d.slice(8,10)+"/"+d.slice(5,7);
export const ratio=(x:number,n:number)=>n?(100*x/n).toLocaleString("es-AR",{maximumFractionDigits:1})+" %":"—";
export const link=(user:string,id:string)=>"https://www.threads.com/@"+user+"/post/"+id;
const steps=[1,5,10,30,60,300,1440];
export function group(events:Evento[]){
  const map=new Map<string,Evento[]>();
  for(const e of events){if(!map.has(e.user))map.set(e.user,[]);map.get(e.user)!.push(e)}
  return Array.from(map.values()).map(history=>{
    const first=history.find(e=>e.kind==="inicio")!;
    const last=(...keys:string[])=>history.filter(e=>keys.includes(e.kind)).slice(-1)[0];
    const sent=last("inicio","envio"), received=last("respuesta"),seen=last("control");
    const post=last("inicio","respuesta","envio"), closed=last("cerrar","reabrir")?.kind==="cerrar";
    const pending=!closed && post.kind==="respuesta";
    const start=Date.parse(sent.at);
    const check=seen?Date.parse(seen.at):0;
    const step=steps.find(x=>start+x*60000>check);
    const due=closed?Infinity:pending?Date.parse(post.at):step?start+step*60000:Infinity;
    const status=closed?"Cerrado":pending?"Por responder":last("pago")?"Pagó":last("oferta")?"Oferta":last("devolucion")?"Devolución":last("prueba")?"Probó":received?"En diálogo":last("reaccion")?"Reacción":"Sin respuesta";
    return {first,history,post,due,step,pending,closed,status,check,answered:!!received,paid:!!last("pago"),
      date:day(Date.parse(first.at)),version:Math.max(...history.map(x=>x.id)),user:first.user};
  }).sort((a,b)=>Number(b.pending)-Number(a.pending)||a.due-b.due||a.user.localeCompare(b.user));
}
export type Contacto=ReturnType<typeof group>[number];
export function stats(list:Contacto[]){
  const total=list.length,answers=list.filter(x=>x.answered).length,paid=list.filter(x=>x.paid).length;
  return {total,answers,paid,rate:ratio(answers,total),conversion:ratio(paid,total)};
}
