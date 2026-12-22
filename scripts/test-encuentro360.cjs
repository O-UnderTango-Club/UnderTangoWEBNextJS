const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('public/inmersion/encuentro.js','utf8');
let room='111',tip='',now=1000,track,point,save;
const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
const host={performance:{now:()=>now},innerWidth:800,innerHeight:600,location:{hostname:'test'},localStorage:{getItem(){},setItem(k,v){save=v}},
 document:{createElement:()=>({style:{},getContext:()=>ctx}),getElementById:()=>({style:{},prepend(){}}),addEventListener(){}},
 Audio:class{constructor(src){track=this;this.src=src}play(){return Promise.resolve()}pause(){this.paused=true}}};
const create=vm.runInNewContext(src+'\ncreateEncounter',host);
const world={where:()=>room,pos:{x:0,y:1,z:0},angle:i=>i,screenPoint:(...args)=>{point=args;return{x:400,y:300}},go(){},draw(){},invalidate(){}};
const ui=create({world,cv:{after(){}},hint:s=>tip=s,T:a=>a,reduced:()=>false});
ui.spawn();ui.frame(now,.1,false);assert.equal(point[1],.03);
room='';ui.frame(now,.1,false);assert.equal(point[1],2);
for(room of ['82','31','75','86','14']){ui.frame(now,.1,false);if(ui.tap(400,300))break}
assert(tip.includes('1111'));assert.deepEqual(Object.keys(JSON.parse(save)),['0']);
ui.plunge();assert.equal(track.volume,0);assert(track.src.endsWith('viaje-a-la-luna.m4a'));
ui.frame(now,1,false);assert(track.volume<.001);
ui.frame(now,37,false);assert.equal(track.volume,.65);
ui.tap(400,300);now+=200;ui.tap(400,300);now+=5000;ui.frame(now,.1,false);assert(track.paused&&!ui.active());
console.log('OK 1111, light routing, dummy award, sound and return');
