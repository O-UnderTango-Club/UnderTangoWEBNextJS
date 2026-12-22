// Runs entirely offline. pg_net and Google mail are replaced by local capture queues.
import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {createHash,createHmac,randomUUID} from "node:crypto";
import {runInNewContext} from "node:vm";
import ts from "typescript";
const {PGlite}=await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const db=new PGlite();
const read=(p)=>readFile(new URL(p,import.meta.url),"utf8");
const rows=async (sql,params=[]) => (await db.query(sql,params)).rows;
await db.exec(`create role anon; create role authenticated; create role service_role;
create function public.ut_map_selection_v1() returns jsonb language sql as 'select ''[{"slug":"obra-59","address":"82"}]''::jsonb';
create schema extensions; create schema net;
create function extensions.gen_random_bytes(integer) returns bytea language sql as 'select sha256(convert_to(gen_random_uuid()::text,''UTF8''))';
create table net.http_request_queue(id bigserial primary key, url text, body jsonb);
create table net._http_response(id bigint);
create function net.http_post(url text,body jsonb,headers jsonb,timeout_milliseconds integer) returns bigint language sql as
'insert into net.http_request_queue(url,body) values($1,$2) returning id';`);
await db.exec(await read("../supabase/migrations/20261222201224_ut360_pared_participativa.sql"));
await db.exec((await read("../supabase/migrations/20261222211043_ut360_pared_aviso.sql")).replace("create extension if not exists pg_net with schema extensions;",""));
await db.exec(await read("../supabase/migrations/20261222212025_ut360_pared_aviso_privado.sql"));
const cap="21".repeat(32);
await rows("insert into ut360_wall.keys values ('live',sha256(convert_to($1,'UTF8'))),('staging',sha256(convert_to('stage','UTF8')))",[cap]);
async function session(key) {
  await db.exec("reset role");
  await rows("select set_config('request.headers',$1,false)",[JSON.stringify({"x-wall-capability":key})]);
  await db.exec("set role anon");
}
const publish=(scope,ref)=>rows("select public.ut360_wall_v1($1,'828','write',$2,repeat('a',64),'Texto privado del ensayo','Firma del ensayo',true)",[scope,ref]);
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
  if(String(url).endsWith("/ut360_wall_v1")){
    const p=JSON.parse(opts.body);await session(opts.headers["x-wall-capability"]); const [r]=await rows("select public.ut360_wall_v1($1,$2,$3,$4,$5,$6,$7,$8) as result",[p.p_scope,p.p_wall,p.p_op,p.p_ref||null,p.p_rate||null,p.p_body||null,p.p_alias??null,p.p_consent||false]); await db.exec("reset role"); return Response.json(r.result);
  }
  if(String(url).includes(".supabase.co/")){
    const p=JSON.parse(opts.body);await session(opts.headers["x-wall-capability"]);
    const [r]=await rows("select public.ut360_wall_mail_v1($1,$2,$3) as result",[p.p_id,p.p_receipt,p.p_op]);await db.exec("reset role");return Response.json(r.result);
  }
  if(String(url).startsWith("https://script.google.com/")){
    const p=JSON.parse(opts.body);assert.deepEqual(Object.keys(p).sort(),["event","id","token","wall","when"]);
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
const entry=await moduleFrom("../app/api/pared360/route.ts",{"../../../src/lib/wall360-mail":mail,
  "node:crypto":{createHmac},"node:net":{isIP:()=>1},"../../../src/lib/panel-access":{sameOrigin:()=>true,DEVICE_COOKIE:"central"},
  "@vercel/functions":{waitUntil:job=>pending.push(job)}});
const run=async body=>{const data=JSON.stringify(body);const response=await api.POST(new Request(job.url,{method:"POST",body:data,headers:{"content-length":String(data.length)}}));await Promise.all(pending.splice(0));return response;};
assert.equal((await run({...job.body,receipt:"0".repeat(64)})).status,202);
assert.equal(sent.length,0);
assert.equal((await run(job.body)).status,202);assert.equal((await run(job.body)).status,202);
assert.equal(sent.length,1);assert.equal(sent[0].to,"pablocieslik@gmail.com");
assert.ok(!/Texto privado|Firma del ensayo/.test(sent[0].body));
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
await db.close();console.log("Staging, rollback, reintento de escritura, nonce, RLS, confirmación, cuota, deduplicación y diagnóstico sin correo: OK");
