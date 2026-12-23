// Runs entirely offline. pg_net and Google mail are replaced by local capture queues.
import {readFile,readdir} from "node:fs/promises";
import assert from "node:assert/strict";
import {createHash,createHmac,randomUUID} from "node:crypto";
import {runInNewContext} from "node:vm";
import ts from "typescript";
const {PGlite}=await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const db=new PGlite();
const read=(p)=>readFile(new URL(p,import.meta.url),"utf8");
const rows=async (sql,params=[]) => (await db.query(sql,params)).rows;
await db.exec(`create role anon; create role authenticated; create role service_role;
create table public.test_catalog(works jsonb);
insert into public.test_catalog values ('[{"slug":"obra-59","address":"82"}]');
create function public.ut_map_selection_v1() returns jsonb language sql as 'select works from public.test_catalog';
create schema extensions; create schema net;
create function extensions.gen_random_bytes(integer) returns bytea language sql as 'select sha256(convert_to(gen_random_uuid()::text,''UTF8''))';
create table net.http_request_queue(id bigserial primary key, url text, body jsonb);
create table net._http_response(id bigint);
create function net.http_post(url text,body jsonb,headers jsonb,timeout_milliseconds integer) returns bigint language sql as
'insert into net.http_request_queue(url,body) values($1,$2) returning id';`);
await db.exec(await read("../supabase/migrations/20261222201224_ut360_pared_participativa.sql"));
await db.exec((await read("../supabase/migrations/20261222211043_ut360_pared_aviso.sql")).replace("create extension if not exists pg_net with schema extensions;",""));
await db.exec(await read("../supabase/migrations/20261222212025_ut360_pared_aviso_privado.sql"));
const dir=new URL("../supabase/migrations/",import.meta.url);
await db.exec(await readFile(new URL((await readdir(dir)).find(f=>f.endsWith("_ut360_paredes_libres.sql")),dir),"utf8"));
await db.exec(await readFile(new URL((await readdir(dir)).find(f=>f.endsWith("_ut360_invitaciones_diciembre.sql")),dir),"utf8"));
await db.exec(await readFile(new URL((await readdir(dir)).find(f=>f.endsWith("_ut360_invitacion_listas.sql")),dir),"utf8"));
const cap="21".repeat(32);
await rows("insert into ut360_wall.keys values ('live',sha256(convert_to($1,'UTF8'))),('staging',sha256(convert_to('stage','UTF8')))",[cap]);
async function session(key) {
  await db.exec("reset role");
  await rows("select set_config('request.headers',$1,false)",[JSON.stringify({"x-wall-capability":key})]);
  await db.exec("set role anon");
}
const publish=(scope,ref,wall="364")=>rows("select public.ut360_wall_v1($1,$2,'write',$3,repeat('a',64),'Texto privado del ensayo','Firma del ensayo',true)",[scope,wall,ref]);
await session("stage"); await publish("staging",randomUUID());
await db.exec("reset role");
assert.equal((await rows("select id from ut360_wall.mail_events")).length,0);
const ref=randomUUID();
await session(cap); await db.exec("begin"); await publish("live",ref); await db.exec("rollback; reset role");
assert.equal((await rows("select id from net.http_request_queue")).length,0);
await session(cap); const published=(await publish("live",ref))[0].ut360_wall_v1; const replay=(await publish("live",ref))[0].ut360_wall_v1; assert.equal(replay._mail,undefined);
await assert.rejects(rows("select * from ut360_wall.mail_events"),/permission/i);
await db.exec("reset role");
const [{id:eventId}]=await rows("select id from ut360_wall.mail_events");
const [ticketReceived]=await rows("select state from ut360_wall.mail_events where id=$1",[eventId]);
assert.equal(ticketReceived.state,"queued");
const job={url:"https://www.undertangoclub.com/api/pared360/aviso",body:published._mail};
assert.equal((await rows("select id from ut360_wall.mail_events")).length,1);
assert.deepEqual(Object.keys(job.body).sort(),["id","receipt"]);

const token=createHmac("sha256",cap).update("ut360-wall-828/email-event/v1").digest("hex");
const verifier=createHash("sha256").update(token).digest("hex");
const sent=[],props=new Map(); let uncertain=false,mailQuota=3;
const GAS={Utilities:{DigestAlgorithm:{SHA_256:1},computeDigest:(_,s)=>Array.from(createHash("sha256").update(s).digest()),formatDate:()=>"22/12/2026 18:00"},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})},
  MailApp:{getRemainingDailyQuota:()=>mailQuota,sendEmail:msg=>{sent.push(msg);if(uncertain)throw Error("Sin recibo");}}};
const receiver=runInNewContext((await read("./pared828-aviso.gs")).replace(/const verifier = '[a-f0-9]{64}'/,"const verifier = '"+verifier+"'")+"\nwall828Mail",GAS);
let reply;
const fakeFetch=async (url,opts={})=>{
  if(String(url).endsWith("/ut360_listas_v1")){
    const p=JSON.parse(opts.body);
    await session(opts.headers["x-wall-capability"]);
    const [row]=await rows("select public.ut360_listas_v1($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as result",
      [p.p_scope,p.p_wall,p.p_op,p.p_ref??null,p.p_rate??null,p.p_name??"",p.p_body??"",p.p_song??"",p.p_version??null,p.p_offset??0,p.p_list_name??false,p.p_post_message??false]);
    await db.exec("reset role");return Response.json(row.result);
  }
  if(String(url).endsWith("/ut360_invitacion_v1")){
    const p=JSON.parse(opts.body);
    await session(opts.headers["x-wall-capability"]);
    const [row]=await rows("select public.ut360_invitacion_v1($1,$2,$3,$4,$5,$6,$7,$8) as result",
      [p.p_scope,p.p_wall,p.p_ref,p.p_rate,p.p_nombre,p.p_comentario,p.p_tema,p.p_consent]);
    await db.exec("reset role");return Response.json(row.result);
  }
  if(String(url).endsWith("/ut360_wall_v1")){
    const p=JSON.parse(opts.body);await session(opts.headers["x-wall-capability"]); const [r]=await rows("select public.ut360_wall_v1($1,$2,$3,$4,$5,$6,$7,$8) as result",[p.p_scope,p.p_wall,p.p_op,p.p_ref||null,p.p_rate||null,p.p_body||null,p.p_alias??null,p.p_consent||false]); await db.exec("reset role"); return Response.json(r.result);
  }
  if(String(url).includes(".supabase.co/")){
    const p=JSON.parse(opts.body);await session(opts.headers["x-wall-capability"]);
    const [r]=await rows("select public.ut360_wall_mail_v1($1,$2,$3) as result",[p.p_id,p.p_receipt,p.p_op]);await db.exec("reset role");return Response.json(r.result);
  }
  if(String(url).startsWith("https://script.google.com/")){
    const p=JSON.parse(opts.body);assert.deepEqual(Object.keys(p).sort(),!p.event.startsWith("wall828.")?["event","id","number","token","when"]:["event","id","token","wall","when"]);
    reply=receiver(p);return new Response(null,{status:302,headers:{location:"https://script.googleusercontent.com/macros/echo?test=1"}});
  }
  assert.equal(opts.method,undefined);return Response.json(reply);
};
const pending=[];
const env={VERCEL_ENV:"production",WALL360_CAPABILITY:cap,RITMO_MAIL_WEBHOOK_URL:"https://script.google.com/macros/s/solo-qa/exec"};
const common={URL,Response,AbortSignal,TextDecoder,fetch:fakeFetch,process:{env}};
async function moduleFrom(file,deps) {
  const src=ts.transpileModule(await read(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  return runInNewContext(src+"\nexports",{...common,exports:{},require:name=>deps[name]});
}
const mail=await moduleFrom("../src/lib/wall360-mail.ts",{"node:crypto":{createHmac},"@vercel/functions":{waitUntil:job=>pending.push(job)}});
const api=await moduleFrom("../app/api/pared360/aviso/route.ts",{"../../../../src/lib/wall360-mail":mail});
const shared=await moduleFrom("../src/lib/wall360-server.ts",{"node:crypto":{createHmac},"node:net":{isIP:()=>1}});
const entry=await moduleFrom("../app/api/pared360/route.ts",{"../../../src/lib/wall360-mail":mail,"../../../src/lib/wall360-server":shared,
  "node:crypto":{createHmac},"node:net":{isIP:()=>1},"../../../src/lib/panel-access":{sameOrigin:()=>true,DEVICE_COOKIE:"central"},
  "@vercel/functions":{waitUntil:job=>pending.push(job)}});
const run=async body=>{const data=JSON.stringify(body);const response=await api.POST(new Request(job.url,{method:"POST",body:data,headers:{"content-length":String(data.length)}}));await Promise.all(pending.splice(0));return response;};
assert.equal((await run({...job.body,receipt:"0".repeat(64)})).status,202);
assert.equal(sent.length,0);
assert.equal((await run(job.body)).status,202);assert.equal((await run(job.body)).status,202);
assert.equal(sent.length,1);assert.equal(sent[0].to,"pablocieslik@gmail.com");
assert.equal(sent[0].subject,"Ø 360 · Hay un mensaje nuevo en la pared 364");
assert.equal(sent[0].body,"22/12/2026 18:00 ART\nhttps://www.undertangoclub.com/360?sala=364&lang=es");
assert.equal((await rows("select state from ut360_wall.mail_events"))[0].state,"sent");
const check=(await rows("insert into ut360_wall.mail_events default values returning id"))[0].id;
const probe=(await rows("select ut360_wall.lease_mail($1,true) as body",[check]))[0].body;
assert.equal((await run(probe)).status,202);assert.equal(sent.length,1);
const sample={event:"wall828.published",wall:"828",id:randomUUID(),when:new Date().toISOString(),token};
assert.equal(receiver({...sample,token:"0".repeat(64)}).ok,false);
mailQuota=0;assert.equal(receiver(sample).state,"retry");mailQuota=3;
uncertain=true;assert.equal(receiver(sample).state,"uncertain");assert.equal(receiver(sample).state,"uncertain");assert.equal(sent.length,2);
// Exercise the visitor-facing POST through the normal entry point, separating the HTTP response from delivery.
await db.exec("reset role; update ut360_wall.notes set withdrawn_at=now() where scope='live'");
uncertain=false;
const normal=new Request("https://www.undertangoclub.com/api/pared360",{method:"POST",headers:{"content-type":"application/json","x-vercel-forwarded-for":"127.0.0.1"},
  body:JSON.stringify({op:"write",wall:"828",ref:randomUUID(),alias:"",body:"Otra voz de staging",consent:true,test:false})});
const response=await entry.POST(normal);assert.equal(response.status,200);
const visible=await response.json();assert.deepEqual(Object.keys(visible).sort(),["note","staging"]);assert.equal(pending.length,1);
await Promise.all(pending);assert.equal(sent.length,3);
await db.exec("reset role");
const readRoom=(room,scope="staging")=>rows("select public.ut360_wall_v1($1,$2,'room') r",[scope,room]).then(r=>r[0].r.walls);
await session("stage");
const prev=(await readRoom("36"))["364"];
assert.ok(prev?.id);
assert.equal((await readRoom("82"))["821"],undefined);
assert.equal((await publish("staging",randomUUID(),"365"))[0].ut360_wall_v1.error,"wait");
await assert.rejects(rows("select ut360_wall.curate('staging','364',$1,'Edición del autor','Pablo')",[prev.id]),/permission/i);
await db.exec("reset role");
await rows("update public.test_catalog set works=works || $1::jsonb",[JSON.stringify([{slug:"shows",address:"364"}])]);
await session("stage");
assert.equal((await readRoom("36"))["364"],undefined);
assert.equal((await publish("staging",randomUUID()))[0].ut360_wall_v1.error,"closed");
await db.exec("reset role");
assert.equal((await rows("select id from ut360_wall.notes where id=$1 and withdrawn_at is null",[prev.id])).length,1);
await rows("update public.test_catalog set works=works-1");
await session("stage");assert.deepEqual((await readRoom("36"))["364"],prev);
await db.exec("reset role");
const beforeMail=(await rows("select count(*) n from ut360_wall.mail_events"))[0].n;
await assert.rejects(rows("select ut360_wall.curate('staging','364',null,'Edición del autor','Pablo')"),/changed/);
await rows("select ut360_wall.curate('staging','364',$1,'Edición del autor','Pablo')",[prev.id]);
await rows("select ut360_wall.curate('live','8148',null,'Edición del autor','Pablo')");
assert.equal((await rows("select count(*) n from ut360_wall.mail_events"))[0].n,beforeMail);
assert.equal((await rows("select verdict from ut360_wall.notes where wall='8148'"))[0].verdict,"internal");
// Compare every numbered surface with the actual renderer, including group overflow
// onto the 814 doorway. The fixture contains both direct assignments and groups.
const world=await read("../public/inmersion/sala3d.js"), walk=await read("../public/inmersion/recorrido.js");
const layout=runInNewContext(world.slice(world.indexOf("const expanded360"),world.indexOf("function createWorld"))+
  walk.slice(walk.indexOf("const films="),walk.indexOf("function describe"))+
  "\n({arrange,reserved,display360,expanded360})",{T:x=>x});
const editionSrc=await read("../app/mapa-de-proyectos/positions.ts");
const fixture=runInNewContext(editionSrc.slice(editionSrc.indexOf("= [")+2,editionSrc.indexOf("];")+1));
for(const rowsIn of [fixture,[...fixture,{slug:"new-work",address:"8148"},{slug:"other-work",address:"812"}],[]]){
  await rows("update public.test_catalog set works=$1::jsonb",[JSON.stringify(rowsIn)]);
  const slots=layout.arrange(rowsIn.filter(x=>x.slug));
  const rooms=["29","40",...layout.expanded360];
  for(let a=1;a<=8;a++)for(let b=1;b<=8;b++)rooms.push(""+a+b);
  for(const room of rooms){
    const expected=Array.from({length:8},(_,i)=>room+(i+1)).filter(w=>layout.display360(w)&&!layout.reserved(w)&&w!=="877"&&!slots[w]);
    const [dbRoom]=await rows("select ut360_wall.free_walls($1) as walls",[room]);
    assert.deepEqual(dbRoom.walls,expected,room);
  }
}
{
// Event data stays in the manager view. The same private channel receives only a receipt number.
const register=(scope,id,name="Ensayo local",consent=true,rate="b".repeat(64),wall="8146")=>rows(
  "select public.ut360_invitacion_v1($1,$6,$2,$3,$4,'Comentario de staging','Tema de staging',$5) as v",[scope,id,rate,name,consent,wall]).then(r=>r[0].v);
await db.exec("reset role");
await rows("update public.test_catalog set works='[]'");
await rows("select ut360_invitacion.set_active('staging','8146',true)");
await session("stage");assert.equal((await register("staging",randomUUID(),"",false)).error,"invalid");
const ref=randomUUID(),one=await register("staging",ref);
assert.equal(one.number,1);assert.equal(one._mail,null);
assert.deepEqual(await register("staging",ref),one);
assert.equal((await register("staging",ref,"Otra persona")).error,"changed");
assert.equal((await register("staging",randomUUID())).number,2);
assert.equal((await register("staging",randomUUID())).number,3);
assert.equal((await register("staging",randomUUID())).error,"wait");
await assert.rejects(register("live",randomUUID()),e=>e.code==="42501");
await assert.rejects(rows("select * from ut360_invitacion.asistentes"),/permission/i);
await assert.rejects(rows("select * from ut360_invitacion.entries"),/permission/i);
await assert.rejects(rows("select ut360_invitacion.set_active('staging','8146',false)"),/permission/i);
assert.equal((await publish("staging",randomUUID(),"8146"))[0].ut360_wall_v1.error,"closed");
await db.exec("reset role");
assert.equal((await rows("select count(*) n from ut360_invitacion.asistentes"))[0].n,0);
await rows("update public.test_catalog set works='[{\"slug\":\"otro\",\"address\":\"8146\"}]'");
await session("stage");assert.equal((await register("staging",randomUUID(),"Ensayo",true,"c".repeat(64))).error,"closed");
await db.exec("reset role");
await assert.rejects(rows("select ut360_invitacion.set_active('live','8146',true)"),/occupied/);
await rows("update public.test_catalog set works='[]'");
await rows("select ut360_wall.curate('live','8146',null,'Ensayo local','Autor')");
await assert.rejects(rows("select ut360_invitacion.set_active('live','8146',true)"),/occupied/);
await rows("update ut360_wall.notes set withdrawn_at=now() where scope='live' and wall='8146'");
await rows("select ut360_invitacion.set_active('live','8146',true)");
await session(cap);
const rid=randomUUID(),reg=await register("live",rid);
assert.ok(reg._mail?.receipt);assert.equal(reg.number,1);assert.equal((await register("live",rid))._mail,null);
await db.exec("reset role");const before=sent.length;
assert.equal((await run(reg._mail)).status,202);assert.equal((await run(reg._mail)).status,202);
assert.equal(sent.length,before+1);assert.equal(sent.at(-1).subject,"Milonga 27/12 · Inscripción Nº 1");
assert.equal(sent.at(-1).to,"pablocieslik@gmail.com");
assert.equal(sent.at(-1).body,"Nº 1\n22/12/2026 18:00 ART\nhttps://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/editor/40868?schema=ut360_invitacion");
const diag=(await rows("insert into ut360_wall.mail_events(event_type) values ('milonga') returning id"))[0].id;
const diagTicket=(await rows("select ut360_wall.lease_mail($1,true) as v",[diag]))[0].v;
await run(diagTicket);assert.equal(sent.length,before+1);
await rows("select ut360_invitacion.set_active('live','8146',false)");await session(cap);
assert.equal((await register("live",randomUUID())).error,"closed");
assert.ok(Object.hasOwn(await readRoom("814","live"),"8146"));
await db.exec("reset role");
assert.equal((await rows("select count(*) n from ut360_invitacion.asistentes"))[0].n,1);
await rows("select ut360_invitacion.set_active('live','833',true)");
await session(cap);
const gaiaReg=await register("live",randomUUID(),"Ensaio local",true,"b".repeat(64),"833");
assert.equal(gaiaReg.number,1);
await db.exec("reset role");const sentBeforeGaia=sent.length;await run(gaiaReg._mail);await run(gaiaReg._mail);
assert.equal(sent.length,sentBeforeGaia+1);assert.equal(sent.at(-1).subject,"Gaia 27/12 · Inscrição Nº 1");
assert.ok(sent.at(-1).body.endsWith("https://supabase.com/dashboard/project/lqsnrqnmmeyzcnurfpos/editor/40872?schema=ut360_invitacion"));
assert.deepEqual((await rows("select evento,numero from ut360_invitacion.asistentes order by evento")),[{evento:"gaia",numero:1},{evento:"milonga",numero:1}]);
await rows("select ut360_invitacion.set_active('live','833',false)");
console.log("Milonga: privacidad, numeración, RLS, reintento, límites, obra, voz previa, archivo y correo local OK.");
}
{
  // The entire production-scope fixture runs in memory, including mail delivery.
  await db.exec("reset role");
  await rows("select ut360_invitacion.set_active('live','8146',true)");
  const invite=await moduleFrom("../app/api/invitaciones360/route.ts",{
    "../../../src/lib/wall360-mail":mail,"../../../src/lib/wall360-server":shared,
    "../../../src/lib/panel-access":{sameOrigin:()=>true,DEVICE_COOKIE:"central"}
  });
  const attendee={wall:"8146",name:"Pablo · ensayo local",comment:"Mensaje de staging",song:"Estilo de staging",consent:true,publicVersion:1,showName:false,postMessage:false,ref:randomUUID(),intent:"attend"};
  const send=(data,fromPanel=true)=>invite.POST(new Request("https://www.undertangoclub.com/api/invitaciones360",{
    method:"POST",headers:{"content-type":"application/json","x-vercel-forwarded-for":"192.0.2.8",...(fromPanel?{cookie:"central=fixture"}:{})},
    body:JSON.stringify({...attendee,...data})
  }));
  assert.equal((await send({test:true})).status,403);
  assert.equal((await send({test:true},false)).status,403);
  assert.equal((await send({wall:"833"})).status,403);
  assert.equal((await send({intent:null})).status,403);
  assert.equal((await send({consent:false})).status,400);
  assert.equal((await send({name:""})).status,400);
  const sentBefore=sent.length;
  const accepted=await send({});assert.equal(accepted.status,200);
  const receipt=await accepted.json();assert.equal(receipt.number,2);
  assert.deepEqual(Object.keys(receipt).sort(),["number","staging"]);
  await Promise.all(pending.splice(0));
  assert.deepEqual(await (await send({})).json(),receipt);
  assert.equal((await send({comment:"Distinto"})).status,409);
  await Promise.all(pending.splice(0));
  assert.equal(sent.length,sentBefore+1);
  assert.deepEqual(await rows("select nombre,comentario,tema from ut360_invitacion.milonga where numero=$1",[receipt.number]),
    [{nombre:attendee.name,comentario:attendee.comment,tema:attendee.song}]);
  assert.equal((await rows("select count(*) n from ut360_wall.mail_events where event_type='milonga' and entrada=$1",[receipt.number]))[0].n,1);
  for(const value of [attendee.name,attendee.comment,attendee.song])assert.ok(!sent.at(-1).body.includes(value));
}

{
  await db.exec("reset role");
  await rows("select ut360_invitacion.set_lists('live',true)");
  await session(cap);
  const board=(wall,op,ref=null,name="",body="",song="",version=1,rate="e".repeat(64),offset=0,show=false,message=false)=>
    rows("select public.ut360_listas_v1('live',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) as v",[wall,op,ref,rate,name,body,song,version,offset,show,message]).then(x=>x[0].v);
  assert.equal((await board("8147","publish",randomUUID(),"Visitante","","Vals",null)).error,"invalid");
  const a=randomUUID(),b=randomUUID(),visitor="e".repeat(64);
  const ticket=await board("8146","publish",a,"Nombre compartido","Un abrazo para el domingo","Tema privado",1,visitor,0,true,true);
  assert.ok(ticket.number>0);
  assert.equal((await board("8141","publish",a,"Nombre compartido")).number,ticket.number);
  assert.equal((await board("8146","publish",a,"Nombre compartido","Distinto","Tema privado")).error,"changed");
  const second=await board("8141","publish",b,"Nombre compartido","","",1,visitor,0,true,false);
  assert.equal(second.number,ticket.number+1);
  assert.equal((await board("8146","publish",b,"Nombre compartido")).number,second.number);
  const people=await board("8141","read");
  assert.equal(people.rows.filter(x=>x.name==="Nombre compartido").length,2);
  assert.deepEqual(people.rows.map(x=>x.position),[1,2]);
  assert.ok(people.rows.every(x=>Object.keys(x).sort().join()==="name,position"));
  const privateOnly=await board("8146","publish",randomUUID(),"Nombre privado","Texto privado conservado","Pedido privado",1,"d0".repeat(32),0,false,false);
  const onlyMessage=await board("8146","publish",randomUUID(),"Nombre no compartido","Texto compartido sin firma","",1,"d1".repeat(32),0,false,true);
  const onlyName=await board("8146","publish",randomUUID(),"Solo nombre","Este texto queda privado","",1,"d2".repeat(32),0,true,false);
  for(const result of [privateOnly,onlyMessage,onlyName])assert.ok(Number.isSafeInteger(result.number),result.error);
  const publishedPeople=(await board("8141","read")).rows;
  assert.deepEqual(publishedPeople.map(x=>x.name).sort(),["Nombre compartido","Nombre compartido","Solo nombre"]);
  const publishedMessages=(await board("8144","read")).rows;
  assert.deepEqual([...publishedMessages].sort(),["Texto compartido sin firma","Un abrazo para el domingo"]);

  const muralId=randomUUID();
  assert.deepEqual(await board("8144","publish",muralId,"","Otro abrazo"),{saved:true});
  assert.deepEqual(await board("8144","publish",muralId,"","Otro abrazo"),{saved:true});
  const mural=await board("8144","read");
  assert.equal(mural.rows.filter(x=>x==="Un abrazo para el domingo").length,1);
  assert.equal(mural.rows.filter(x=>x==="Otro abrazo").length,1);
  assert.ok(mural.rows.every(x=>typeof x==="string" && !x.includes("Nombre compartido") && !x.includes("Tema privado")));
  const songId=randomUUID();
  assert.deepEqual(await board("8147","publish",songId,"Otro visitante","","Milonga campera"),{saved:true});
  assert.deepEqual(await board("8147","publish",songId,"Otro visitante","","Milonga campera"),{saved:true});
  assert.deepEqual((await board("8147","read")).rows,[{name:"Otro visitante",song:"Milonga campera"}]);
  assert.deepEqual((await board("8147","read",null,"","","",1,"e".repeat(64),50)).rows,[]);
  const limited="e2".repeat(32);
  assert.equal((await board("8147","publish",randomUUID(),"","", "Vals",1,limited)).error,"invalid");
  assert.equal((await board("8144","publish",randomUUID(),"","contacto@invalid.test","",1,limited)).error,"invalid");
  for(let i=0;i<3;i++)assert.deepEqual(await board("8147","publish",randomUUID(),"Visitante","","Vals",1,limited),{saved:true});
  assert.equal((await board("8147","publish",randomUUID(),"Visitante","","Vals",1,limited)).error,"wait");
  await assert.rejects(rows("select * from ut360_invitacion.board_posts"),/permission/i);
  await session("stage");await assert.rejects(board("8141","read"),{code:"42501"});
  await db.exec("reset role");
  assert.equal((await rows("select count(*) n from ut360_wall.mail_events where event_type='milonga' and entrada in ($1,$2)",[ticket.number,second.number]))[0].n,2);
  await rows("update ut360_invitacion.board_posts set withdrawn_at=now() where scope='live' and kind='message' and ref=$1",[muralId]);
  await session(cap);assert.ok(!(await board("8144","read")).rows.includes("Otro abrazo"));
  await db.exec("reset role");await rows("select ut360_invitacion.set_lists('live',false)");
  await session(cap);assert.equal((await board("8147","read")).error,"closed");
  await db.exec("reset role");
  await rows("select ut360_wall.curate('live','8147',null,'Texto del ensayo','Prueba local')");
  assert.equal((await rows("select count(*) n from ut360_wall.notes where scope='live' and wall='8147' and withdrawn_at is null"))[0].n,1);
  await assert.rejects(rows("select ut360_invitacion.set_lists('live',true)"),/occupied/i);
  console.log("Listas: fuente única, homónimos, consentimiento histórico, proyecciones separadas, mural moderado, reserva y aviso idempotente OK.");
}
await db.close();console.log("Staging, rollback, reintento de escritura, nonce, RLS, confirmación, cuota, deduplicación y diagnóstico sin correo: OK");
