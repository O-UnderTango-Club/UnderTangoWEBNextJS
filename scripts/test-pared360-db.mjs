// Run with PGLITE_MODULE pointing at a local @electric-sql/pglite installation.
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const {PGlite} = await import(process.env.PGLITE_MODULE || "@electric-sql/pglite");
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create role service_role;
create table public.test_catalog(data jsonb); insert into public.test_catalog values ('[{"slug":"obra-59","address":"82"}]');
create function public.ut_map_selection_v1() returns jsonb language sql as 'select data from public.test_catalog';`);
await db.exec(await readFile(new URL("../supabase/migrations/20261222201224_ut360_pared_participativa.sql",import.meta.url),"utf8"));
await db.exec(`insert into ut360_wall.keys values ('staging',sha256(convert_to('stage','UTF8'))),('live',sha256(convert_to('prod','UTF8')))`);
async function session(key,role="anon") {
  await db.exec("reset role");
  await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({"x-wall-capability":key})]);
  await db.exec("set role "+role);
}
async function rpc(op, opts={}) {
  const {scope="staging",wall="828",id=randomUUID(),rate="a".repeat(64),body="Un mensaje de ensayo",alias="Luz",consent=true}=opts;
  return (await db.query("select public.ut360_wall_v1($1,$2,$3,$4,$5,$6,$7,$8) as result",[scope,wall,op,id,rate,body,alias,consent])).rows[0].result;
}
await session("");
await assert.rejects(rpc("read"),/privilege|permission/i);
await session("stage");
await assert.rejects(rpc("read",{scope:"live"}),/privilege|permission/i);
await assert.rejects(db.query("select * from ut360_wall.notes"),/permission/i);
assert.deepEqual(await rpc("read"),{note:null});
assert.deepEqual(await rpc("write",{wall:"821"}),{error:"closed"});
assert.deepEqual(await rpc("write",{consent:false}),{error:"invalid"});
assert.deepEqual(await rpc("write",{body:"correo@example.org"}),{error:"invalid"});
const id=randomUUID();
const first=await rpc("write",{id});
assert.deepEqual(Object.keys(first.note).sort(),["alias","body","id"]);
assert.deepEqual(await rpc("write",{id}),first);
assert.deepEqual(await rpc("write",{id,body:"Otra frase"}),{error:"changed"});
assert.deepEqual(await rpc("write",{rate:"b".repeat(64)}),{error:"occupied"});
assert.deepEqual(await rpc("read"),first);
assert.deepEqual(await rpc("report",{id:first.note.id}),first);
assert.deepEqual(await rpc("report",{id:first.note.id}),first);
await assert.rejects(db.query("update ut360_wall.notes set withdrawn_at=now()"),/permission/i);
await session("stage","authenticated");
await assert.rejects(rpc("read"),/permission/i);
await session("prod");
assert.deepEqual(await rpc("read",{scope:"live"}),{note:null});
await db.exec("reset role");
assert.equal((await db.query("select count(*)::int n from ut360_wall.reports")).rows[0].n,1);
await db.exec("update ut360_wall.notes set withdrawn_at=now()");
await session("stage");
assert.deepEqual(await rpc("read"),{note:null});
assert.deepEqual(await rpc("write"),{error:"wait"});
await db.exec("reset role");
await db.exec(`update public.test_catalog set data = data || '[{"address":"828","slug":"new"}]'::jsonb`);
await session("stage");
assert.deepEqual(await rpc("read"),{error:"closed"});
assert.deepEqual(await rpc("write"),{error:"closed"});
await db.close();
console.log("Pared 828 · RLS, separación de entornos, consentimiento, ocupación, reintentos, reporte, retirada, límite y catálogo: OK");
