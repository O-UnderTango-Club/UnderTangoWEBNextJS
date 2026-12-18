// Node 22.13+. Exercise the real handlers without network or Google credentials.
const {stripTypeScriptTypes}=require('node:module');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const code=fs.readFileSync('app/api/moneda360/route.ts','utf8').replace(/^import.*$/gm,'').replaceAll('export ','');
const origin='https://www.undertangoclub.com',auth='https://example.test';
const operationsConfig=()=>({url:auth,key:'isolated-test'});
const jar=new Map(),db=new Set();
const response=(data,init)=>({data,...init,cookies:{set(k,v,options){
 assert(options.httpOnly&&options.secure&&options.path==='/api/moneda360');
 if(v)jar.set(k,v);else jar.delete(k)
}}});
let challenge;
async function stub(url,{headers,body}){
 if(url===auth+'/auth/v1/token?grant_type=pkce'){
  const {auth_code,code_verifier}=JSON.parse(body);
  assert.equal(auth_code,'test');
  assert.equal(createHash('sha256').update(code_verifier).digest('base64url'),challenge);
  return Response.json({access_token:'test-access',user:{app_metadata:{provider:'google'}}})
 }
 assert.equal(headers.Authorization||headers.apikey,url.includes('/auth/')?'Bearer test-access':'isolated-test');
 if(url===auth+'/auth/v1/user')return Response.json({id:'user-from-auth',app_metadata:{provider:'google'},user_metadata:{full_name:'Prueba Ø'},email:'secret@example.test',private:'hidden'});
 if(url.startsWith(auth+'/rest/v1/ut360_discoveries?user_id=')){
  const q=new URL(url).searchParams;
  assert.equal(q.get('user_id'),'eq.user-from-auth');
  assert.equal(q.get('select'),'discovery,earned_at');
  return Response.json(Array.from(db,discovery=>({discovery,earned_at:'2026-12-18T14:30:00Z'})))
 }
 assert(url.startsWith(auth+'/rest/v1/ut360_discoveries?on_conflict='));
 const {user_id,discovery}=JSON.parse(body);
 assert.equal(user_id,'user-from-auth');
 const dup=db.has(discovery);
 db.add(discovery);
 return Response.json(dup?[]:[{discovery}])
}
const {POST,GET}=new Function('operationsConfig','NextResponse','require','fetch',
 "const {createHash,createHmac,randomBytes,timingSafeEqual}=require('node:crypto');"+
 stripTypeScriptTypes(code)+";return {POST,GET}")(operationsConfig,{json:response,redirect:response},require,stub);
const req={cookies:{get:k=>({value:jar.get(k)})},nextUrl:{searchParams:new URLSearchParams('code=test')}};
const send=(op,ticket,site=origin)=>POST({...req,headers:new Headers({origin:site,'Content-Type':'application/json'}),
 json:async()=>({op,ticket,code:'777',user_id:'ignored'})});
(async()=>{
 assert.equal((await send('visit',null,'https://example.org')).status,403);
 assert.equal((await send('claim','forged')).status,403);
 assert.equal((await send('profile')).data.login,true);
 assert.equal((await send('profile',null,'https://example.org')).status,403);
 const login=new URL((await send('profileLogin')).data.url);
 challenge=login.searchParams.get('code_challenge');
 assert.equal((await GET(req)).data,origin+'/360?premio=return');
 assert.deepEqual((await send('profile')).data,{name:'Prueba Ø',coins:[]});
 assert.equal((await send('claim',null)).status,403);
 await send('logout');
 let ticket;
 for(let i=0;i<16;i++)ticket=(await send('tap',ticket)).data.ticket;
 assert.equal((await send('claim',ticket)).status,403);
 ticket=(await send('tap',ticket)).data.ticket;
 assert.equal((await send('claim',ticket)).data.login,true);
 assert.equal(db.size,0);
 const url=new URL((await send('login',ticket)).data.url);
 challenge=url.searchParams.get('code_challenge');
 assert.equal(url.searchParams.get('redirect_to'),origin+'/api/moneda360');
 assert.equal((await GET(req)).data,origin+'/360?premio=return');
 assert.equal((await send('claim',ticket)).data.already,false);
 assert.equal((await send('claim',ticket)).data.already,true);
 const visit=(await send('visit')).data.ticket;
 assert.equal((await send('claim',visit)).data.saved,true);
 assert.equal(db.size,2);
 const profile=await send('profile');
 assert.deepEqual(profile.data,{name:'Prueba Ø',coins:['mota','777'].map(source=>({source,earnedAt:'2026-12-18T14:30:00Z'}))});
 assert.equal(profile.headers['Cache-Control'],'private, no-store');
 assert.equal(db.size,2);
 await send('logout');
 assert.equal((await send('status',visit)).data.login,true);
 assert.equal((await send('profile')).data.login,true);
 console.log('OK: private profile, Google PKCE simulation, origin, authenticated identity, both awards, sign-out and duplicates')
})().catch(e=>{console.error(e);process.exitCode=1})
