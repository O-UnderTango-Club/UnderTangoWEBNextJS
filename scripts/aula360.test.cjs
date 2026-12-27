// Run with Node 24. The exercises are local, the API has no external side effects in this test.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const {stripTypeScriptTypes} = require("node:module");
const plan = require("../app/api/moneda360/aula/plan.json");
const catalog = fs.readFileSync("public/aula.js","utf8");
const {modules,routes} = vm.runInNewContext(catalog.slice(catalog.indexOf("const modules="),catalog.indexOf("const href="))+";({modules,routes})");
assert.deepEqual(Object.keys(modules).sort(),Object.keys(plan).sort());
assert.deepEqual([...new Set(Object.values(routes).flatMap(r=>r[3].split(" ")))].sort(),Object.keys(plan).sort());
for(const [k,days] of Object.entries(plan)){
 assert.equal(days.length,7);
 assert.equal(new Set(days).size,7);
 assert.ok(modules[k].length===6 || modules[k][3].startsWith('/'));
}
const code=fs.readFileSync("app/api/moneda360/aula/route.ts","utf8").replace(/^import .*$/gm,"").replaceAll("export ","");
const store=[];
const fakeFetch=async(url,opts)=>{
 const query=new URL(url).searchParams;
 const payload=opts.body&&JSON.parse(opts.body);
 if(url.endsWith("/auth/v1/user"))return Response.json({id:"account",app_metadata:{provider:"google"}});
 const found=store.filter(row=>[...query].every(([key,value])=>!value.startsWith("eq.")||String(row[key])===value.slice(3)));
 if(opts.method==="POST") {
  if(!store.some(row=>row.titular===payload.titular&&row.modulo===payload.modulo))
   store.push({...payload,dias:[],revision:0});
 }
 if(opts.method==="PATCH")found.forEach(row=>Object.assign(row,payload));
 return Response.json(found);
};
const POST=vm.runInNewContext(stripTypeScriptTypes(code)+";POST",{
 ...require("node:crypto"),plan,fetch:fakeFetch,URLSearchParams,AbortSignal,deviceActor:()=>false,
 operationsConfig:()=>({key:"test",url:"https://mock.invalid"}),
 NextResponse:{json:(data,{status})=>({data,status,cookies:{set:(k,v)=>{cookies[k]=v}}})}
});
let cookies={};
function call(params,origin="https://www.undertangoclub.com"){
 return POST({cookies:{get:k=>cookies[k]?{value:cookies[k]}:null},headers:new Headers({origin,"content-type":"application/json"}),text:async()=>JSON.stringify({key:"identidad",...params})});
}
(async()=>{
 assert.equal((await call({op:"list"},"https://example.org")).status,403);
 assert.equal((await call({op:"inbox"})).status,403);
 assert.equal((await call({op:"list"})).data.entries.length,0);
 assert.equal((await call({op:"review",review:"   "})).status,400);
 assert.equal((await call({op:"progress",day:1,version:0})).status,403);
 assert.equal((await call({op:"review",review:"No se entiende."})).data.entry.days.length,7);
 await call({op:"review",review:"Segundo envío"});
 assert.equal(store.length,1);
 assert.equal(store[0].devolucion,"No se entiende.");
 const enrollment={op:"request",version:0,email:"a@example.invalid",name:"QA",goal:"Repasar"};
 assert.equal((await call(enrollment)).status,400);
 assert.equal((await call({...enrollment,consent:true})).data.entry.requested,true);
 for(let i=1;i<=7;i++)assert.equal((await call({op:"progress",day:i,version:i})).data.entry.done.length,i);
 assert.equal((await call({op:"progress",day:7,version:0})).status,409);
 const personal=cookies;
 cookies={};assert.equal((await call({op:"list"})).data.entries.length,0);
 cookies=personal;cookies["__Secure-ut360"]="test";
 assert.equal((await call({op:"list"})).data.pending[0],"identidad");
 assert.equal((await call({op:"import"})).data.entry.done.length,7);
 assert.equal((await call({op:"list"})).data.entries.length,1);
 for(const key of ["escena","danza","piano-sin-piano"]){const opened=await call({key,op:"review",review:"QA local"});assert.equal(opened.data.entry.key,key);assert.equal(opened.data.entry.days.length,7);assert.equal((await call({key,...enrollment,consent:true})).data.entry.requested,true)}
 const direct={op:"enroll",key:"piano-sin-piano",name:"QA",email:"qa@example.invalid",goal:"Tocar con soltura",consent:true};
 cookies={};await call({op:"list"});
 assert.equal((await call({...direct,consent:false})).status,400);
 assert.equal((await call({...direct,key:"identidad"})).status,400);
 const opened=await call(direct);assert.equal(opened.status,200);assert.equal(opened.data.entry.requested,true);assert.equal(opened.data.enrolled,true);
 const saved=store.find(x=>x.modulo==="piano-sin-piano"&&x.devolucion===null);assert.ok(saved);assert.equal(saved.objetivo,direct.goal);
 const again=await call(direct);assert.equal(again.data.entry.requested,true);assert.equal(again.data.enrolled,false);assert.equal(store.filter(x=>x.modulo==="piano-sin-piano"&&x.devolucion===null).length,1);
 console.log("OK · "+Object.keys(plan).length+" módulos, "+Object.keys(plan).length*7+" prácticas, privacidad, consentimiento, avance, transferencia y duplicados");
})().catch(e=>{console.error(e);process.exitCode=1});
