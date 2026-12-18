"use strict";
// Mota is drawn on a small transparent canvas so a footstep never forces
// a redraw of the room. Position, scale and roll come from the 3D camera.
// A single walker with its own clock. Each leg ends at the same
// physical point where the following leg starts, in either direction.
function createWalk(angle,rand=Math.random){
 const {PI,sin,cos,abs}=Math;
 const digit=()=>1+Math.floor(rand()*8);
 const level=rand();
 let room=level<.22?'':level<.6?String(digit()):String(digit())+digit();
 let a=rand()*2*PI,r=3.5+rand(),y=0,wait=1+rand()*3,legs=[],direction=1;
 function leg(toA,toR,toY,duration,then){
  legs.push({a:toA,r:toR,y:toY,duration,then,time:0})
 }
 function plan(){
  const back=room.length===2||(room.length===1&&rand()<.47);
  const n=back?+room.at(-1):digit();
  let end=angle(n)+(back?PI:0);
  let delta=Math.atan2(sin(end-a),cos(end-a));
  if(abs(delta)<.65)delta+=delta>0?-2*PI:2*PI;
  end=a+delta;
  direction=Math.sign(delta);
  const mid=a+delta*.5;
  leg(mid,4.1,0,Math.hypot(delta*r*.5,4.1-r)/.58,'pause');
  leg(end,4.1,0,abs(delta)*2.05/.58);
  // The little leap clears the lip where gravity turns by 90 degrees.
  if(back){
   leg(end,2.05,0,3.6);
   leg(end,1.5,.36,.69);
   leg(end,1.12,0,.51,'back');
   leg(end-PI,5.25,0,1.04);
   leg(end-PI,4.25,0,1.75,'pause')
  }else{
   leg(end,5.25,0,2);
   leg(end,6,.58,1.04,n);
   leg(end+PI,1.5,.36,.51);
   leg(end+PI,2.05,0,.69);
   leg(end+PI,3.9,0,3.2,'pause')
  }
 }
 function advance(dt){
  const moving=wait<=0;
  if(!moving)wait-=dt;
  else{
   if(!legs.length)plan();
   const l=legs[0],remain=l.duration-l.time,t=Math.min(1,dt/remain);
   a+=(l.a-a)*t;r+=(l.r-r)*t;y+=(l.y-y)*t;l.time+=dt;
   if(l.time>=l.duration){
    legs.shift();
    if(l.then==='pause')wait=1+rand()*3;
    else if(l.then==='back'){room=room.slice(0,-1);a-=PI;r=6;y=.58}
    else if(l.then){room+=l.then;a+=PI;r=1.12;y=0}
   }
  }
  return {room,x:r*sin(a),y,z:r*cos(a),bearing:a,direction,moving}
 }
 advance.save=()=>({room,a,r,y,wait,legs,direction});
 advance.restore=data=>{
  if(!data||typeof data.room!=='string'||!/^[1-8]{0,2}$/.test(data.room)||
    ![data.a,data.r,data.y,data.wait,data.direction].every(Number.isFinite)||
    !Array.isArray(data.legs)||data.legs.length>7||!data.legs.every(l=>l&&
     [l.a,l.r,l.y,l.duration,l.time].every(Number.isFinite)&&l.duration>l.time&&
     [undefined,'pause','back',1,2,3,4,5,6,7,8].includes(l.then)))return;
  ({room,a,r,y,wait,legs,direction}=data)
 };
 return advance
}
function createMota(view,world,en,reduced,reward=()=>{}){
 const walk=createWalk(world.angle);
 const speech=document.createElement('div');
 speech.id='motaSpeech';speech.setAttribute('role','status');speech.hidden=true;
 view.after(speech);
 const canvas=document.createElement('canvas');
 canvas.id='mota';canvas.width=640;canvas.height=820;canvas.hidden=true;
 canvas.tabIndex=0;canvas.setAttribute('role','button');
 canvas.setAttribute('aria-label',en?'Play with Mota':'Jugar con Mota');
 view.after(canvas);
 const g=canvas.getContext('2d'),{sin,cos,PI,min,max}=Math;
 const rand=Math.random,clamp=x=>min(1,max(0,x)),rooms=new Map();
 const cat={phase:0,age:0,hop:0,blink:3};
 let here,box,audio,elapsed=0,last=-1,quiet=false,taps=0,rest=0,bubble=0;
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
  if(!box||here!==world.where())return;
  rest=5;last=-1;taps++;
  if(cat.hop<.65){cat.hop=.84;chirp()}
  if(taps===11){
   speech.textContent=en?'Oh, come on.':'Bueno, che.';bubble=3.6
  }
  reward(taps);
  if(taps===17){taps=0;bubble=0;speech.hidden=true}
 }
 canvas.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)play()}
 };
 canvas.onclick=play;
 function hit(x,y){
  if(!box||here!==world.where())return false;
  const dx=(x-box.x)/box.s,dy=(y-box.y)/box.s;
  const u=(dx*box.c+dy*box.b)*box.f,v=dy*box.c-dx*box.b+box.lift;
  const pad=max(0,22/box.s-30);
  const onCat=h=>((u-37)/(34+pad))**2+((h+64)/(36+pad))**2<=1||
    ((u-2)/(65+pad))**2+((h+42)/(50+pad))**2<=1||
    ((u+70)/(30+pad))**2+((h+51)/(42+pad))**2<=1;
  // Keep the spot under the paws tappable throughout a jump.
  return onCat(v)||(cat.hop>0&&onCat(v-box.lift))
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
  const sway=quiet?0:wave*(taps>10?13:6);
  const tail=[-36,-34,-87,-17,-95,-49,-83+sway,-67,-77+sway,-78,-68,-74,-70,-65];
  line('#778ba9',10,...tail);line('#142039',8,...tail);
  g.shadowColor=gold;g.shadowBlur=9;star(-70,-65,5,gold);g.shadowBlur=0;
  const coat=g.createLinearGradient(0,-62,0,-10);
  coat.addColorStop(0,'#596987');coat.addColorStop(.28,'#212f4a');coat.addColorStop(1,'#090f20');
  // Four paws follow a walking gait. The near legs occlude the far pair.
  for(const far of [true,false]){
   for(const front of [false,true]){
    const x=front?27:-29,phase=p+(far?PI:0)+(front?PI*.78:0);
    const paw=x+walk*11*sin(phase)+(happy?(front?9:-6):0);
    const knee=x+(front?-4:9)+walk*4*sin(phase);
    const y=-4-8*walk*max(0,cos(phase))-(happy?7:0);
    line(far?'#101a33':'#384862',front?9:12,x,-36,knee,-24,knee,-17,paw,y);
    oval(paw+2,y,7,3.4,far?'#7891a4':'#d7e0e6')
   }
   if(far){
    g.translate(0,quiet?0:-1.3*wave-1.6*walk*Math.abs(sin(p)));
    oval(-4,-36,46,21,coat);oval(-31,-33,18,21,coat);oval(29,-45,18,23,coat,.42);
    oval(36,-40,8,15,'#acb8c9',.4)
   }
  }
  g.save();g.translate(34,-39);g.scale(facing,1);g.rotate(.12);
  oval(0,0,7,7,fur);g.strokeStyle=gold;g.lineWidth=1.55;
  g.beginPath();g.arc(0,0,5,0,2*PI);g.stroke();line(gold,1.7,-5,6,-3,3,3,-3,5,-6);g.restore();
  g.translate(37,-64);g.scale(.68,.72);g.rotate(quiet?0:happy?-.15:.055*sin(t*2)+.045*walk*sin(p));
  const sheen=g.createLinearGradient(-25,-40,12,34);
  sheen.addColorStop(0,'#425784');sheen.addColorStop(.5,'#101830');sheen.addColorStop(1,'#080d21');
  g.beginPath();g.moveTo(-37,-6);
  g.quadraticCurveTo(-44,-51,-35,-44);g.lineTo(-12,-28);
  g.quadraticCurveTo(0,-31,13,-28);g.lineTo(35,-44);
  g.quadraticCurveTo(41,-49,37,-6);
  g.bezierCurveTo(55,45,-55,45,-37,-6);
  g.closePath();g.fillStyle=sheen;g.fill();g.strokeStyle='#899fc8';g.lineWidth=1.4;g.stroke();
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   g.beginPath();g.moveTo(20,-24);g.lineTo(34,-36);g.lineTo(33,-14);g.fillStyle='#c38899';g.fill();
   if((happy&&taps<=11)||cat.blink<.115)line(gold,4,8,3,12,-6,22,-6,26,3);
   else{
    g.shadowBlur=5;g.shadowColor='#ffaf49';oval(17,1,9,taps>10?4:8,gold);g.shadowBlur=0;
    oval(17+side*2,1,3,taps>10?4:8,'#090f22');oval(15,-2,2.1,2,'white')
   }
   oval(6,13,7,6,'#64728c');
   for(const d of [0,6])line('#c6e5ff',1.2,30,9+d,38,7+d,45,7+d,49,6+2*d);
   g.restore()
  }
  star(0,-18,5,gold);oval(0,9,3.8,2.4,'#ffbcaf');
  if(happy&&taps<=11)oval(0,16,6,5,'#ff9789');
  else line('#f7dfc7',1.7,-7,14,-6,17,-1,16,0,12,2,17,5,17,7,14);
  if(happy){
   const u=1-cat.hop/.84;
   for(let i=0;i<9;i++){
    const a=i*PI/8,d=52+(quiet?0:u*57);
    star(d*cos(a),-d*sin(a),sin(u*PI)*(i%2?6:11),i%2?ice:gold)
   }
  }
 }
 function hide(){canvas.hidden=speech.hidden=true;box=null}
 function step(dt){
  elapsed+=dt;cat.age+=dt;
  if(last<0)quiet=reduced();
  rest=max(0,rest-dt);bubble=max(0,bubble-dt);
  cat.hop=max(0,cat.hop-dt);
  cat.blink-=dt;if(cat.blink<0)cat.blink=2+rand()*4;
  const state=walk(rest?0:dt),moving=state.moving&&!rest;
  if(moving)cat.phase+=dt*7.6;
  if(here!==world.where()){here=world.where();taps=0;bubble=0;hide()}
  const frame=world.petFrame(state.room,state.x,state.y,state.z,innerWidth,innerHeight);
  if(!frame||frame.p.depth<.38)return hide();
  const {p,q,visibility}=frame;
  const s=p.scale/171,angle=Math.atan2(q.x-p.x,p.y-q.y);
  if(p.x < -132*s||p.x>innerWidth+132*s||p.y < -110*s||p.y>innerHeight+225*s)return hide();
  const opacity=visibility*clamp((p.depth-.38)/.6);
  if(opacity<=0)return hide();
  let f=box?.f||1;
  if(box&&Math.abs(p.x-box.x)>.05&&moving)f=p.x>box.x?1:-1;
  const lift=quiet?0:(taps>10?22:51)*sin(PI*clamp((.84-cat.hop)/.69));
  const redraw=!box||last<0||box.f!==f||box.lift!==lift||elapsed-last>1/30;
  box={x:p.x,y:p.y,s,c:cos(angle),b:sin(angle),f,lift};
  canvas.hidden=false;
  canvas.style.opacity=opacity;
  canvas.style.transform='translate3d('+(p.x-160)+'px,'+(p.y-350)+'px,0) rotate('+angle+'rad) scale('+s+')';
  speech.hidden=bubble<=0;
  if(bubble>0){
   speech.style.left=max(66,min(innerWidth-66,p.x))+'px';
   speech.style.top=max(54,min(innerHeight-54,p.y-110*s-12))+'px'
  }
  if(redraw){paint(lift,moving&&!quiet?1:0,f);last=elapsed}
 }
 function interrupt(){taps=0;bubble=0;speech.hidden=true}
 return {step,hit,play,interrupt,save:walk.save,restore:walk.restore}
}
