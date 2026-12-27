(() => {
"use strict";
if(!window.crypto?.randomUUID)return;
const place="piano-sin-piano",sid=crypto.randomUUID();
const begin=performance.now(),sent=new Set();
let visibleSince=document.visibilityState==="visible"?begin:null,visibleMs=0,pending=[],seq=0,busy=false,debounce=0,lastTime=-1,closed=false;
const qa=new URLSearchParams(location.search).get("ut_qa")==="piano";
let source=qa?"qa-piano":"Directo";
if(!qa)try{const host=new URL(document.referrer).hostname;if(host&&host!==location.hostname)source=host}catch{}
function seconds(){return Math.max(0,Math.floor((visibleMs+(visibleSince===null?0:performance.now()-visibleSince))/1000))}
function enqueue(label){
 if(sent.has(label))return;sent.add(label);pending.push({n:++seq,ms:Math.min(2147483647,Math.round(performance.now()-begin)),label});
 clearTimeout(debounce);debounce=setTimeout(()=>flush(false),350);
}
function flush(final){
 if((busy&&!final)||(!pending.length&&seconds()===lastTime))return;
 const batch=pending.slice(0,50),active=seconds(),body=JSON.stringify({sid,place,entry:place,events:batch,seconds_active:active,lang:navigator.language,source});
 if(final){
  // Best effort on hide/close; duplicate deliveries are idempotent server-side.
  fetch("/api/visitas360",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true}).catch(()=>{});
  return;
 }
 busy=true;
 fetch("/api/visitas360",{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true})
 .then(r=>{if(r.ok){const done=new Set(batch.map(x=>x.n));pending=pending.filter(x=>!done.has(x.n));lastTime=active}})
 .catch(()=>{}).finally(()=>{busy=false});
}
function change(){
 const now=performance.now();
 if(document.visibilityState==="visible"){if(visibleSince===null)visibleSince=now;closed=false;flush(false)}
 else{if(visibleSince!==null){visibleMs+=now-visibleSince;visibleSince=null}flush(true)}
}
document.addEventListener("visibilitychange",change);
window.addEventListener("pagehide",()=>{if(closed)return;closed=true;if(visibleSince!==null){visibleMs+=performance.now()-visibleSince;visibleSince=null}flush(true)});
window.addEventListener("pageshow",()=>{if(document.visibilityState==="visible"&&visibleSince===null){visibleSince=performance.now();closed=false}});
setInterval(()=>{if(document.visibilityState==="visible")flush(false)},20000);
window.pianoActivity=enqueue;
enqueue("Piano entrada");
flush(false);
})();