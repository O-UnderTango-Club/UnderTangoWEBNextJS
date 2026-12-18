"use strict";
// Mota is drawn on a small transparent canvas so a footstep never forces
// a redraw of the room. Position, scale and roll come from the 3D camera.
function createMota(view,world,en,reduced){
 const canvas=document.createElement('canvas');
 canvas.id='mota';canvas.width=640;canvas.height=820;canvas.hidden=true;
 canvas.tabIndex=0;canvas.setAttribute('role','button');
 canvas.setAttribute('aria-label',en?'Play with Mota':'Jugar con Mota');
 view.after(canvas);
 const g=canvas.getContext('2d'),{sin,cos,PI,min,max}=Math;
 const rand=Math.random,clamp=x=>min(1,max(0,x)),rooms=new Map();
 let here,cat,box,audio,elapsed=0,last=-1,quiet=false;
 function encounter(path){
  const sign=rand()<.5?-1:1;
  // One friendly first encounter. Later rooms have independent hideouts.
  const bearing=path?rand()*2*PI:sign*min(.48,.32*innerWidth/innerHeight)*(.72+.28*rand());
  return {bearing,ring:4.25+.55*rand(),dir:path?(rand()<.5?1:-1):-sign,
   phase:0,wait:1.8+rand()*2,travel:0,age:0,delay:path?.6+rand()*3:1.1,
   blink:2+rand()*2,hop:0,visits:0}
 }
 function chirp(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
   audio??=new Audio();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const base=[392,440,523.25][Math.floor(rand()*3)];
   for(const [i,ratio] of [1,1.25,1.5].entries()){
    const t=audio.currentTime+i*.112,osc=audio.createOscillator(),amp=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(base*ratio*.85,t);
    osc.frequency.exponentialRampToValueAtTime(base*ratio*1.12,t+.035);
    osc.frequency.exponentialRampToValueAtTime(base*ratio*.94,t+.14);
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.062,t+.015);
    amp.gain.exponentialRampToValueAtTime(.0001,t+.18);
    osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+.19)
   }
  }catch{/* The jump and the sparks also work with audio disabled. */}
 }
 function play(){
  if(!box||here!==world.where()||cat.hop>.64)return;
  cat.hop=.84;cat.wait=1.15;cat.travel=0;last=-1;chirp()
 }
 canvas.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)play()}
 };
 canvas.onclick=play;
 function hit(x,y){
  if(!box||here!==world.where())return false;
  const dx=(x-box.x)/box.s,dy=(y-box.y)/box.s;
  const u=(dx*box.c+dy*box.b)*box.f,v=dy*box.c-dx*box.b+box.lift;
  const pad=max(0,22/box.s-34);
  return (u/(47+pad))**2+((v+62)/(72+pad))**2<=1||
    ((u+55)/(28+pad))**2+((v+38)/(38+pad))**2<=1
 }
 function oval(x,y,w,h,ink,angle=0){
  g.fillStyle=ink;g.beginPath();g.ellipse(x,y,w,h,angle,0,2*PI);g.fill()
 }
 function line(ink,width,...coords){
  g.beginPath();g.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=6)g.bezierCurveTo(...coords.slice(i,i+6));
  g.strokeStyle=ink;g.lineWidth=width;g.stroke()
 }
 function star(x,y,r,color){
  g.save();g.translate(x,y);g.fillStyle=color;g.beginPath();
  for(let n=0;n<8;n++){
   const rr=n%2?r*.26:r;g.lineTo(sin(n*PI/4)*rr,-cos(n*PI/4)*rr)
  }
  g.closePath();g.fill();g.restore()
 }
 function paint(lift,walk,facing){
  const t=cat.age,p=cat.phase,wave=sin(t*2.8),happy=cat.hop>0;
  const gold='#ffdb85',ice='#8cefff',fur='#0a1229';
  g.setTransform(2,0,0,2,320,700);g.clearRect(-160,-350,320,410);
  g.lineCap='round';g.lineJoin='round';g.scale(facing,1);
  oval(0,0,46-lift*.15,8,'#01071799');oval(0,0,32,3,'#6bdffa44');
  g.translate(0,-lift);
  const sway=quiet?0:wave*6;
  // The tail draws a question mark in the air.
  const curve=[-14,-21,-68,-1,-88,-48,-64+sway,-62,-48+sway,-72,-41,-51,-55,-48];
  line(ice,13,...curve);line('#20294e',10,...curve);
  g.shadowColor=gold;g.shadowBlur=16;star(-55,-48,10,gold);g.shadowBlur=0;
  for(const side of [-1,1]){
   const step=walk*side*sin(p),h=walk*max(0,side*cos(p));
   const x=side*(happy?21:13)+step*9,y=-5-h*9-(happy?5:0);
   line('#5383af',13,side*12,-25,side*15,-20,x,-8,x,y);
   line(fur,10,side*12,-25,side*15,-20,x,-8,x,y);
   oval(x+1,y,8,4,'#caeeff')
  }
  g.translate(0,quiet?0:-2*wave-3*walk*Math.abs(sin(p)));
  oval(0,-37,25,30,ice);oval(0,-37,23.3,29,'#111a39');
  oval(3,-33,16,19,'#233052');
  for(const side of [-1,1]){
   const x=side*(happy?41:21),y=happy?-59:-26+walk*side*6*sin(p);
   line('#89bce4',12,side*16,-48,side*23,-45,x,y+4,x,y);
   line(fur,9,side*16,-48,side*23,-45,x,y+4,x,y);
   oval(x,y,5,4,'#deefff')
  }
  g.save();g.translate(3,-32);g.scale(facing,1);g.rotate(.12);g.strokeStyle=gold;g.lineWidth=2.3;
  g.beginPath();g.arc(0,0,8,0,2*PI);g.stroke();line(gold,2.2,-7,10,-3,5,3,-6,7,-10);g.restore();
  g.translate(3,-79);g.rotate(quiet?0:happy?-.16:.04*sin(t*2)+.05*walk*sin(p));
  const sheen=g.createLinearGradient(-25,-40,12,34);
  sheen.addColorStop(0,'#425784');sheen.addColorStop(.5,'#101830');sheen.addColorStop(1,'#080d21');
  g.beginPath();g.moveTo(-37,-6);
  g.quadraticCurveTo(-44,-51,-35,-44);g.lineTo(-12,-28);
  g.quadraticCurveTo(0,-31,13,-28);g.lineTo(35,-44);
  g.quadraticCurveTo(41,-49,37,-6);
  g.bezierCurveTo(55,45,-55,45,-37,-6);
  g.closePath();g.fillStyle=sheen;g.fill();g.strokeStyle=ice;g.lineWidth=2;g.stroke();
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   g.beginPath();g.moveTo(20,-24);g.lineTo(34,-36);g.lineTo(33,-14);g.fillStyle='#c38899';g.fill();
   if(happy||cat.blink<.115)line(gold,4,8,3,12,-6,22,-6,26,3);
   else{
    g.shadowBlur=11;g.shadowColor='#ffaf49';oval(17,1,10,12,gold);g.shadowBlur=0;
    oval(17+side*2,1,5,10,'#090f22');oval(15, -4,2.6,3,'white')
   }
   oval(27,12,5,2,'#f0929f88');
   for(const d of [0,6])line('#c6e5ff',1.2,30,9+d,38,7+d,45,7+d,49,6+2*d);
   g.restore()
  }
  star(0,-18,5,gold);oval(0,9,3.8,2.4,'#ffbcaf');
  if(happy)oval(0,16,6,5,'#ff9789');
  else line('#f7dfc7',1.7,-7,14,-6,17,-1,16,0,12,2,17,5,17,7,14);
  if(happy){
   const u=1-cat.hop/.84;
   for(let i=0;i<9;i++){
    const a=i*PI/8,d=52+(quiet?0:u*57);
    star(d*cos(a),-d*sin(a),sin(u*PI)*(i%2?6:11),i%2?ice:gold)
   }
  }
 }
 function hide(){canvas.hidden=true;box=null}
 function step(dt){
  elapsed+=dt;
  if(here!==world.where()){
   here=world.where();hide();
   if(!rooms.has(here))rooms.set(here,encounter(here));
   cat=rooms.get(here);cat.hop=0;
   if(here&&cat.visits++)cat.delay=cat.age+.35;
   last=-1
  }
  cat.age+=dt;
  if(cat.age<cat.delay)return;
  if(last<0)quiet=reduced();
  cat.hop=max(0,cat.hop-dt);
  if(!quiet){
   cat.blink-=dt;if(cat.blink<0)cat.blink=2+rand()*4;
   if(cat.wait>0)cat.wait-=dt;
   else{
    if(cat.travel<=0){cat.travel=2.4+rand()*4.2;if(rand()<.25)cat.dir*=-1}
    cat.travel-=dt;cat.phase+=dt*9;
    cat.bearing+=cat.dir*dt*.63/cat.ring;
    if(cat.travel<=0)cat.wait=1.2+rand()*2.3
   }
  }
  const x=sin(cat.bearing)*cat.ring,z=cos(cat.bearing)*cat.ring;
  const p=world.screenPoint(x,0,z,innerWidth,innerHeight);
  if(!p||p.depth<.65)return hide();
  const q=world.screenPoint(x,1,z,innerWidth,innerHeight);
  if(!q)return hide();
  const s=p.scale/120,angle=Math.atan2(q.x-p.x,p.y-q.y);
  if(p.x < -140*s||p.x>innerWidth+140*s||p.y < -130*s||p.y>innerHeight+240*s)return hide();
  const opacity=clamp((cat.age-cat.delay)*2.5)*clamp((p.depth-.65)/1.25);
  if(opacity<=0)return hide();
  const f=cat.dir*cos(cat.bearing-world.pos.yaw)<0?-1:1;
  const lift=quiet?0:98*sin(PI*clamp((.84-cat.hop)/.69));
  const redraw=!box||last<0||box.f!==f||box.lift!==lift||elapsed-last>1/30;
  box={x:p.x,y:p.y,s,c:cos(angle),b:sin(angle),f,lift};
  canvas.hidden=false;
  canvas.style.opacity=opacity;
  canvas.style.transform='translate3d('+(p.x-160)+'px,'+(p.y-350)+'px,0) rotate('+angle+'rad) scale('+s+')';
  if(redraw){paint(lift,cat.wait<=0&&!quiet?1:0,f);last=elapsed}
 }
 return {step,hit,play}
}
