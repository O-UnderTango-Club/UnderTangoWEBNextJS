// Con Node 24, ejecutar node --test scripts/piloto-860/probar-camara.mjs
import {test} from "node:test";
import assert from "node:assert/strict";
import {mountCamera} from "../../app/860-multiversos/camera-source.ts";
globalThis.window = globalThis;
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const target = (name)=>{const track={readyState:"live",stop(){this.readyState="ended";}};
return {getVideoTracks:()=>[track],getTracks:()=>[track],track,name}};
const a=new File(["one"],"uno.mp4"), b=new File(["two"],"dos.mp4");
function rig(get) {
  Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:get}});
  const v={srcObject:null,src:"",muted:false,plays:0,paused:true,
    removeAttribute(){this.src=""},load(){},pause(){this.paused=true;},
    async play(){this.paused=false;this.plays++;this.onplaying?.();}};
  const state={mode:'auto',files:[a,b],next:0,pause:false},log=[],names=[];
  const c=mountCamera(v,s=>log.push(s),s=>names.push(s));
  const update=(props={})=>c.update({...Object.assign(state,props)});
  return {c,v,log,names,update};
}
test("Prioridad webcam > celular > video, una sola apertura y sin audio",async()=>{
 let n=0;const cam=target("webcam"),phone=target("phone");
 const {v,c,log,update,names}=rig(async opts=>{n++;assert.equal(opts.audio,false);return cam});
 update({phone});await tick();assert.equal(v.srcObject,cam);assert.equal(v.muted,true);
 for(let i=0;i<150;i++)update();
 assert.equal(n,1);assert.equal(v.plays,1);cam.track.onended();assert.equal(cam.track.readyState,'ended');
 assert.equal(v.srcObject,phone);update({phone:undefined});
 assert.ok(v.src.startsWith('blob:'));assert.match(names.at(-1),/uno/);assert.equal(log.at(-1),'live');
 v.onended();assert.match(names.at(-1),/dos/);v.onended();assert.match(names.at(-1),/uno/);
 update({pause:true});assert.equal(v.paused,true);update({pause:false});assert.equal(v.paused,false);
 update({next:1});assert.match(names.at(-1),/dos/);update({phone});assert.equal(v.srcObject,phone);assert.equal(n,1);
 c.close();assert.equal(v.srcObject,null);assert.equal(v.src,"");assert.equal(phone.track.readyState,'live');
});
test("Permiso denegado, recambio en caliente y vuelta a webcam",async()=>{
 let n=0; const cam=target("usb"),phone=target("phone");
 const {v,c,log,names,update}=rig(async()=>{if(++n===1)throw new DOMException("","NotAllowedError");return cam});
 update();await tick();assert.match(names.at(-1),/uno/);assert.equal(log.at(-1),"live");
 update({phone});assert.equal(v.srcObject,phone);
 update({mode:"files"});assert.equal(v.srcObject,null);assert.match(names.at(-1),/uno/);
 update({mode:"webcam"});await tick();assert.equal(v.srcObject,cam);c.close();
 assert.equal(cam.track.readyState,"ended");assert.equal(n,2);
});
test("Videos solos, no pide permisos, salta dañados y detiene al agotar archivos",()=>{
 let n=0;const {v,c,log,names,update}=rig(()=>{n++;throw Error()});update({mode:"files",pause:true});
 assert.equal(v.plays,0);update({pause:false});assert.equal(v.plays,1);
 v.play=async()=>{};v.onerror();assert.match(names.at(-1),/dos/);v.onerror();assert.equal(log.at(-1),"unavailable");
 assert.equal(n,0);assert.equal(v.src,"");c.close();
});
test("La cámara que tarda en abrir no desplaza una elección manual",async()=>{
 let go;const cam=target("more");const {c,update,v}=rig(()=>new Promise(r=>go=r));
 update();update({mode:"files"});go(cam);await tick();assert.ok(v.src.startsWith("blob:"));assert.equal(cam.track.readyState,"ended");c.close();
});
test("Sin respaldo y permiso denegado, conserva el aviso",async()=>{
 const {c,log,update}=rig(async()=>{throw new DOMException("","NotAllowedError")});
 update({files:[]});await tick();assert.equal(log.at(-1),"permission");c.close();
});
test("Permiso sin responder libera el paso a los videos tras 4s",async()=>{
 const {c,log,update,names}=rig(()=>new Promise(()=>{}));update();assert.equal(log.at(-1),"opening");
 await new Promise(r=>setTimeout(r,4100));assert.match(names.at(-1),/uno/);assert.equal(log.at(-1),"live");c.close();
});
