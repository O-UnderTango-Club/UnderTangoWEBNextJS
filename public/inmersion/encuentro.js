"use strict";
function createEncounter({world,cv,hint,T,reduced}){
 const key='ut360-lights-v1',endpoint='/api/encuentro360';
 let earned={},dummy=null,peers=[],last=0,busy=false,next=0,space=null,spots=[];
 try{earned=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 const labels=[
 T('Este dummy fue activado a través de 1111, ganaste una monedita.','This dummy was activated through 1111. You earned a little coin.'),
 T('Ustedes son las primeras personas que se encontraron en este universo, felicitaciones.','You are the first people to meet in this universe. Congratulations!'),
 T('Volvieron a encontrarse dos personas en este universo. ¡Desbloquearon el desarrollo del chat!','Two people met again in this universe. Chat development unlocked!')];
 function medal(n){
  const b=document.createElement('span'),d=n?54:26,c=['#cf8e30','#1164c8','#008653'][n];
  b.textContent='Ø';b.style.cssText='display:inline-grid;place-items:center;flex:none;width:'+d+'px;height:'+d+'px;border-radius:50%;border:2px ridge '+c+';font:bold '+d*.56+'px Georgia;color:#fff;text-shadow:0 1px 3px #001630;background:conic-gradient(from 25deg,'+c+',white,'+c+',#081d3c,'+c+',#defaff,'+c+');box-shadow:inset 0 0 0 3px '+c+',0 0 16px '+c;
  return b
 }
 function award(n){
  if(earned[n])return;
  earned[n]=Date.now();try{localStorage.setItem(key,JSON.stringify(earned))}catch{}
  hint(labels[n]);document.getElementById("hint").style.display="block";document.getElementById('hint').prepend(medal(n),document.createElement('br'))
 }
 function profile(box){
  for(const n of [0,1,2])if(earned[n]){
   const row=document.createElement('p');row.style.cssText='display:flex;align-items:center;gap:14px';
   row.append(medal(n),labels[n]);box.append(row)
  }
 }
 function spawn(){
  
  dummy??=[['82','31','75','86','14'][Math.floor(Math.random()*5)],0,1.65,3.2];
  hint(T('Seguí la lucecita.','Follow the light.'))
 }
 const layer=document.createElement('canvas'),g=layer.getContext('2d');
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;background:transparent';
 cv.after(layer);
 function focus(){return space?'0':world.where()}
 // One anonymous visit per visible page load. Retries reuse the same event IDs.
 const sid=globalThis.crypto?.randomUUID?.(),queue=[];
 let origin='',since=performance.now(),activeMs=0,visible=!document.hidden,seq=0,room=null,sending=false,flushAt=0;
 try{origin=new URL(document.referrer).hostname}catch{}
 function record(label){
  if(!sid||location.hostname!=='www.undertangoclub.com')return;
  if(queue.length<500)queue.push({n:++seq,ms:Math.round(performance.now()),label})
 }
 function report(final=false){
  if(!sid||location.hostname!=='www.undertangoclub.com'||(!final&&(!visible||sending)))return;
  const now=performance.now(),events=queue.slice(0,50);
  const body=JSON.stringify({sid,entry:new URLSearchParams(location.search).get('sala')?.slice(0,5),place:focus()||'Ø',events,lang:navigator.language,source:origin,seconds_active:Math.floor((activeMs+(visible?now-since:0))/1000)});
  flushAt=now+12000;
  if(final&&navigator.sendBeacon?.('/api/visitas360',new Blob([body],{type:'application/json'})))return;
  sending=true;
  fetch('/api/visitas360',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,signal:AbortSignal.timeout(8000)})
   .then(res=>{if(res.ok&&events.length&&queue[0]===events[0])queue.splice(0,events.length)})
   .catch(()=>{}).finally(()=>{sending=false})
 }
 document.addEventListener('visibilitychange',()=>{
  const now=performance.now();
  if(visible)activeMs+=now-since;
  visible=!document.hidden;since=now;
  record(visible?'Regreso':'Pausa');report(!visible)
 });
 function pulse(){
  if(document.hidden||busy||location.hostname!=='www.undertangoclub.com')return;
  busy=true;
  const {x,y,z}=space?{x:0,y:Math.min(8,space.d),z:0}:world.pos;
  fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({r:focus(),px:x,py:y,pz:z}),signal:AbortSignal.timeout(6500)})
  .then(res=>res.ok?res.json():Promise.reject()).then(data=>{
   if(data.ready){next=performance.now()+1200;return}
   last=performance.now();peers=data.lights||[];(data.awards||[]).forEach(award);
  }).catch(()=>{next=performance.now()+10000}).finally(()=>{busy=false})
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){space?.audio.pause();if(last)navigator.sendBeacon(endpoint,new Blob(['{"r":null}'],{type:'application/json'}))}
  else{next=0;space?.audio.play().catch(()=>{})}
 });
 const stars=Array.from({length:460},()=>[Math.random()*6.283,Math.random()**1.8,Math.random()]);
 function plunge(){
  if(space)return;
  const audio=new Audio('/multiversos/viaje-a-la-luna.m4a');
  audio.loop=true;audio.volume=0;
  const shot=document.createElement('canvas');
  const prior={...world.pos};world.go('',Math.PI/2);world.draw(false);
  shot.width=cv.width;shot.height=cv.height;shot.getContext('2d').drawImage(cv,0,0);
  Object.assign(world.pos,prior);world.invalidate();world.draw(false);
  space={audio,shot,time:0,d:0,back:0};
  audio.play().catch(()=>hint(T('Tocá para escuchar Viaje a la luna.','Tap to hear Viaje a la luna.')))
 }
 function leave(){
  if(!space)return;
  layer.hidden=true;space.audio.pause();space=null;next=0
 }
 function back(){if(space&&!space.back){space.back=performance.now();space.from=space.d}}
 layer.hidden=true;
 let lastTap=0;
 function tap(x,y){
  if(space){
   if(space.audio.paused)space.audio.play().catch(()=>{});
   const now=performance.now();if(lastTap&&now-lastTap<420)back();lastTap=now;return true
  }
  const dot=spots.find(s=>Math.hypot(s.x-x,s.y-y)<23);
  if(!dot)return false;
  if(dot.edge&&dot.here){world.glide({yaw:world.angle(dot.facing),pitch:0});return true}
  if(dot.here&&dot.test){dummy=null;spots=[];if(earned[0])hint(labels[0]);else award(0)}
  else if(dot.here)hint(T('Acercate a la luz.','Move closer to the light.'))
  else if(dot.edge){world.glide(dot.i?{yaw:world.angle(dot.i)}:{pitch:-Math.PI/2})}
  else return false;
  return true
 }
 function frame(now,dt,paused){
  if(visible&&room!==focus()){room=focus();record('Sala '+(room||'Ø'))}
  if(visible&&now>=flushAt)report();
  if(now>=next&&!busy){next=now+(peers.length?2100:6500);pulse()}
  if(now-last>15000)peers=[];
  spots=[];
  layer.hidden=paused||(!space&&!dummy&&!peers.length);
  if(layer.hidden)return;
  const w=innerWidth,h=innerHeight;
  if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
  g.clearRect(0,0,w,h);
  if(space){
   const s=space;s.time+=dt;
   const u=s.back?Math.min(1,(now-s.back)/(reduced()?350:4600)):0;
   if(u>=1){leave();layer.hidden=true;return}
   s.d=s.back?s.from*(1-u*u*(3-2*u)):s.d+dt*.24;
   s.audio.volume=.65*Math.min(1,s.time/38)**2*(1-u);
   const radius=Math.max(1,Math.min(w,h)*.37/(1+s.d)),cx=w/2,cy=h/2;
   g.save();g.translate(cx,cy);
   g.globalAlpha=Math.min(1,s.time*1.4)*(1-u**5);
   g.fillStyle='#010209';g.fillRect(-cx,-cy,w,h);
   for(const [a,b,l] of stars){
    const r=radius*(1.03+6*b)+b*40;
    g.fillStyle='rgba(181,212,255,'+(.08+l*.4)+')';
    g.fillRect(Math.cos(a)*r,Math.sin(a)*r,1+l,1+l)
   }
   g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;g.lineTo(radius*Math.cos(a),radius*Math.sin(a))}
   g.closePath();g.strokeStyle='#8ebce8';g.shadowColor='#7cbcff';g.shadowBlur=18;g.stroke();g.clip();
   g.drawImage(s.shot,-radius,-radius,2*radius,2*radius);g.restore()
  }
  const path=focus(),pos=world.pos;
  for(const [idx,target] of [...peers,...(dummy?[dummy]:[])].entries()){
   let [room,x,y,z]=target;
   const here=room===path,i=!here&&room.startsWith(path)?Number(room[path.length]):0;
   if(!here){const a=world.angle(i);x=i?5.6*Math.sin(a):0;y=i?2:.03;z=i?5.6*Math.cos(a):0}
   let p=world.screenPoint(x,y,z,w,h);
   if(space)p={x:w/2,y:h/2};
   if(here&&Math.hypot(x-pos.x,y-pos.y,z-pos.z)<.35)p={x:w/2,y:h/2};
   const edge=!p||p.x<18||p.x>w-18||p.y<66||p.y>h-88;
   if(!p){
    const right=(x-pos.x)*Math.cos(pos.yaw)-(z-pos.z)*Math.sin(pos.yaw);
    p=!here&&!i?{x:w/2,y:h-96}:{x:right>=0?w-21:21,y:h/2}
   }
   const X=Math.max(20,Math.min(w-20,p.x)),Y=Math.max(68,Math.min(h-92,p.y));
   const shift=spots.filter(q=>Math.abs(q.x-X)<16&&Math.abs(q.y-Y)<48).length;
   const sy=Y+(Y<h/2?1:-1)*shift*15;
   spots.push({x:X,y:sy,here,i,edge,facing:[8,2,3,4,1,7,6,5][(Math.round(Math.atan2(x,z)*4/Math.PI)+8)%8],test:target===dummy});
   const r=(here?26:16)*(reduced()?1:1+.11*Math.sin(now*.002+idx));
   const glow=g.createRadialGradient(X,sy,0,X,sy,r);
   glow.addColorStop(0,'white');glow.addColorStop(.13,'#ebffff');glow.addColorStop(.31,'#80e6ffaa');glow.addColorStop(1,'#419bff00');
   g.fillStyle=glow;g.fillRect(X-r,sy-r,2*r,2*r)
  }
 }
 return {record,plunge,leave,back,spawn,tap,frame,profile,active:()=>!!space,move:f=>{if(space&&!space.back)space.d=Math.max(0,space.d+f)}}
}