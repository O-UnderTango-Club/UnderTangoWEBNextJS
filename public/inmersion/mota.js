"use strict";
// Mota is drawn on a small transparent canvas so a footstep never forces
// a redraw of the room. Position, scale and roll come from the 3D camera.
// A single walker with its own clock. Each leg ends at the same
// physical point where the following leg starts, in either direction.
function createWalk(angle,rand=Math.random){
 const {PI,sin,cos,abs}=Math;
 const digit=()=>1+Math.floor(rand()*8);
 const level=rand();
 let room=level>.994?expanded360[Math.floor(rand()*expanded360.length)]:level<.22?'':level<.6?String(digit()):String(digit())+digit();
 let a=rand()*2*PI,r=3.5+rand(),y=0,wait=1+rand()*3,legs=[],direction=1;
 function leg(toA,toR,toY,duration,then){
  legs.push({a:toA,r:toR,y:toY,duration,then,time:0})
 }
 function plan(){
  const doors=[1,2,3,4,5,6,7,8].filter(i=>room360(room+i));
  const back=room!==''&&(!doors.length||rand()<.47);
  const n=back?+room.at(-1):doors[Math.floor(rand()*doors.length)];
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
  if(!data||!room360(data.room)||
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
 canvas.id='mota';canvas.style.filter='brightness(.73)';canvas.width=640;canvas.height=820;canvas.hidden=true;
 canvas.tabIndex=0;canvas.setAttribute('role','button');
 canvas.setAttribute('aria-label',en?'Play with Sófocles Discépolo':'Jugar con Sófocles Discépolo');
 view.after(canvas);
 const g=canvas.getContext('2d'),{sin,cos,PI,min,max}=Math;
 const rand=Math.random,clamp=x=>min(1,max(0,x));
 const cat={phase:0,age:0,hop:0,blink:3,giggle:0,delight:0,nextLaugh:0,thinkIn:0,look:0,tilt:0,reflect:0,lids:.72,stride:0};
 let here,box,audio,elapsed=0,last=-1,quiet=false,taps=0,rest=0,bubble=0;
 function chirp(laugh=false){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
   audio??=new Audio();
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   const base=[392,440,523.25][Math.floor(rand()*3)];
   const notes=laugh?[1.25,1.55,1.28,1.65,1.42]:[1,1.25,1.5];
   for(const [i,ratio] of notes.entries()){
    const t=audio.currentTime+i*(laugh ? .082 : .112),osc=audio.createOscillator(),amp=audio.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(base*ratio*.85,t);
    osc.frequency.exponentialRampToValueAtTime(base*ratio*1.12,t+.035);
    osc.frequency.exponentialRampToValueAtTime(base*ratio*.94,t+.14);
    amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(.062,t+.015);
    amp.gain.exponentialRampToValueAtTime(.0001,t+.18);
    osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+.19)
   }
  }catch{/* The jump and the sparks also work with audio disabled. */}
 }
 let touches=0,lastSaying=-1;
 const bag=[];
 const sayings=en?[
  'Who’s reading whom?','I purr in seven beats.','This sentence has a cat in it.',
  'Every door is a floor somewhere.','You came back. Was it the same you?',
  'A pause is music, too.','I left a paw print on the next page.',
  'A mirror never sees itself.','Who turns the page when you dream?',
  'Once I caught my shadow. Now it follows me.','I have nine lives. Which one did we meet in?'
 ]:[
  '¿Quién está leyendo a quién?','Yo ronroneo en siete tiempos.','Hay un gato en esta frase.',
  'Toda puerta es el piso de otra sala.','Volviste. ¿Sos el mismo?',
  'El silencio también se toca.','Dejé una huella en la página que sigue.',
  'Un espejo nunca se ve a sí mismo.','¿Quién da vuelta la página cuando soñás?',
  'Una vez cacé mi sombra. Desde entonces me sigue.','Tengo siete vidas. ¿En cuál nos conocimos?'
 ];
 function play(){
  if(!box||here!==world.where())return;
  rest=5;last=-1;taps++;
  if(cat.hop<.65){cat.hop=.84;cat.giggle=0;chirp()}
  touches++;
  if(touches===1||touches===4||touches%7===0){
   if(!bag.length){
    for(let i=0;i<sayings.length;i++)bag.push(i);
    for(let i=bag.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [bag[i],bag[j]]=[bag[j],bag[i]]
    }
    if(bag.at(-1)===lastSaying)bag.reverse()
   }
   lastSaying=bag.pop();speech.textContent=sayings[lastSaying];bubble=4.2
  }
  reward(taps);
  if(taps===17)taps=0;
 }
 canvas.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)play()}
 };
 canvas.onclick=play;
 function local(x,y){
  if(!box||here!==world.where())return null;
  const dx=(x-box.x)/box.s,dy=(y-box.y)/box.s;
  return {u:dx*box.c+dy*box.b,v:dy*box.c-dx*box.b}
 }
 function hit(x,y){
  const point=local(x,y);
  if(!point)return false;
  const {u,v}=point,pad=max(0,22/box.s-32);
  const onCat=h=>((u-cat.look*6)/(45+pad))**2+((h+102)/(43+pad))**2<=1||
    (u/(37+pad))**2+((h+43)/(47+pad))**2<=1||
    ((u+53)/(17+pad))**2+((h+44)/(25+pad))**2<=1;
  return onCat(v+box.lift)||((cat.hop>0||cat.giggle>0)&&onCat(v))
 }
 function belly(x,y,margin=0){
  const point=local(x,y);
  if(!point)return false;
  const {u,v}=point,pad=margin+min(12,max(0,14/box.s-21));
  const inside=h=>(u/(26+pad))**2+((h+42)/(25+pad))**2<=1;
  return inside(v+box.lift)||inside(v)
 }
 // A stroke is its own gesture. It never multiplies into reward taps.
 function scratch(x,y){
  if(!belly(x,y,13))return;
  rest=4;cat.giggle=1.24;cat.hop=0;
  if(elapsed>=cat.nextLaugh){
   cat.nextLaugh=elapsed+.53;
   chirp(true)
  }
 }
 function attention(dt,moving,direction){
  cat.thinkIn-=dt;
  const playing=cat.giggle>0||cat.hop>0;
  if(cat.thinkIn<=0||cat.moving!==moving){
   cat.moving=moving;
   const r=rand();
   cat.mood=moving?(r<.27?'watch':'seek'):(r<.62?'ponder':r<.82?'watch':'seek');
   cat.thinkIn=1.65+rand()*2.1;
   cat.scan=rand()<.5?-1:1;
   cat.sky=rand()*.8+.2
  }
  const watch=playing||rest>0||cat.mood==='watch';
  const ponder=!watch&&cat.mood==='ponder';
  const aim=watch?0:ponder?-.28:moving?direction*.87:cat.scan;
  const ease=1-Math.exp(-dt*5);
  cat.look+=(aim-cat.look)*ease;
  cat.tilt+=((watch ? .12 : ponder ? -.82 : cat.sky)-cat.tilt)*ease;
  cat.reflect+=((ponder?1:0)-cat.reflect)*ease;
  cat.lids+=((ponder ? .02 : watch ? 1 : .72)-cat.lids)*(1-Math.exp(-dt*8));
  cat.stride+=((moving?1:0)-cat.stride)*ease;
  cat.delight+=((cat.giggle>.23?1:0)-cat.delight)*(1-Math.exp(-dt*13))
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
 function gradient(y1,y2,...colors){
  const fill=g.createLinearGradient(-9,y1,12,y2);
  colors.forEach((c,i)=>fill.addColorStop(i/(colors.length-1),c));
  return fill
 }
 function shape(fill,stroke,width,x,y,...coords){
  g.beginPath();g.moveTo(x,y);
  for(let i=0;i<coords.length;i+=6)g.bezierCurveTo(...coords.slice(i,i+6));
  g.closePath();g.fillStyle=fill;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 const pearl='#fff8e8',ink='#171831',gold='#ffda84',rim='#accef1';
 function toes(x,y,rotation,pads){
  g.save();g.translate(x,y);g.rotate(rotation);
  oval(0,0,10,6.6,'#677094');oval(0,-1,9.6,6.1,pearl);
  if(pads){
   oval(0,1,4.3,2.5,'#ce7586');
   for(const i of [-1,0,1])oval(i*5,-3+Math.abs(i),1.5,1.4,'#e5989d')
  }else for(const i of [-1,1])line('#b2a6ae',1.2,3*i,4,3*i,3,3*i,1,2*i,0);
  g.restore()
 }
 function paint(lift,walk){
  const t=cat.age,p=cat.phase,laugh=cat.giggle>0,joy=quiet?0:cat.delight;
  const happy=cat.hop>0||laugh;
  const wave=quiet?0:sin(t*2.4),kick=quiet?0:sin(t*16)*joy;
  const up=quiet?0:cat.hop>0?sin(PI*(1-cat.hop/.84)):0;
  const gaze=quiet?0:cat.look,chin=quiet?0:cat.tilt,think=quiet?0:cat.reflect;
  const pawUp=max(joy,up);
  g.setTransform(2,0,0,2,320,700);g.clearRect(-160,-350,320,410);
  g.lineCap='round';g.lineJoin='round';
  oval(0,0,34-lift*.25,6,'#01071799');oval(0,0,25,2.5,'#6bdffa44');
  g.translate(0,-lift);
  // A loose curl follows the hips, with a little star riding its tip.
  const sway=quiet?0:wave*5+walk*sin(p)*3+kick*10;
  const tail=[-18,-31,-52,-11,-70+sway,-42,-57+sway,-56,-48+sway,-67,-37+sway,-60,-42+sway,-52];
  line(rim,11,...tail);line('#24294c',8.2,...tail);
  g.shadowColor=gold;g.shadowBlur=11;star(-42+sway,-52,7,gold);g.shadowBlur=0;
  // The foot on the ground bears the weight while the opposite knee rises.
  for(const side of [-1,1]){
   const phase=p+(side===1?0:PI),swing=sin(phase)*walk;
   const x=side*(15+6*pawUp)+swing*(2+gaze*7)+kick*4;
   const y=-6-9*max(0,cos(phase))*walk-5*pawUp-side*kick*4;
   const leg=[side*13,-29,side*15,-19,x,-16,x,y];
   line('#a5aecb',14,...leg);line('#272e52',11,...leg);
   toes(x,y,side*(.12+.45*pawUp)+swing*.24,pawUp>.4)
  }
  g.translate(2*walk*cos(p),-1.5*wave+2*walk*cos(2*p)+kick*2);
  g.rotate(.03*walk*sin(p)+kick*.1);
  const coat=gradient(-77,-11,'#58668d','#30365e','#161b38');
  const ivory=gradient(-58,-13,'#fff6dc','#fffcee','#c3c9de');
  shape(coat,rim,1.6,0,-82,28,-83,35,-50,33,-34,31,-4,-31,-4,-33,-34,-35,-51,-28,-83,0,-82);
  // The soft bib leaves the round belly exposed.
  oval(gaze*2,-39,25+joy,24+wave,ivory);
  g.save();g.translate(gaze*2,0);
  shape('#176771','#83cdcd',1.2,-26,-76,-16,-67,14,-69,27,-76,25,-52,-20,-49,-26,-76);
  line('#e5b963',1.4,-23,-66,-10,-53,9,-54,23,-66);
  oval(0,-57,7.7,7.7,'#af6e30');oval(0,-58,7.4,7.4,gold);
  oval(0,-58,5.7,5.7,'#1d344b');
  g.strokeStyle=gold;g.lineWidth=1.35;g.beginPath();g.arc(0,-58,3.7,0,2*PI);g.stroke();
  line(gold,1.4,-4,-54,-2,-56,2,-60,4,-62);g.restore();
  // Face turns before the shoulders. Eyelids ease shut in contemplation.
  g.save();g.translate(gaze*5,-96-3*chin-joy*3);
  g.rotate(-gaze*.093+think*.13+kick*.08+wave*.022);
  const head=gradient(-44,32,'#6d799d','#343b68','#181c3d','#13182e');
  shape(head,rim,1.65,-39,-7,
   -41,-22,-39,-43,-35,-47,-29,-47,-20,-36,-14,-30,
   -5,-33,5,-33,14,-30,20,-36,29,-47,35,-47,39,-43,41,-22,39,-7,
   43,4,40,12,36,17,41,16,44,15,45,13,39,26,21,31,0,31,
   -21,31,-39,26,-45,13,-44,15,-41,16,-36,17,-40,12,-43,4,-39,-7);
  for(const side of [-1,1]){
   g.save();g.scale(side,1);
   g.rotate((!quiet&&cat.blink<.28&&side===1?.07:0)+joy*.06);
   shape('#e09caf',null,0,19,-26,23,-32,30,-39,34,-40,36,-35,36,-21,35,-14,31,-20,25,-24,19,-26);
   line('#fdd5cf',1.5,25,-24,27,-24,32,-22,34,-19);
   g.restore()
  }
  g.translate(gaze*8,chin*5*-1);
  g.shadowColor=gold;g.shadowBlur=8;star(0,-19,5.4,gold);g.shadowBlur=0;
  oval(0,-11,1.1,1.1,pearl);
  for(const side of [-1,1]){
   g.save();g.scale(side,1);g.translate(-side*gaze*1.7,0);
   // Arched pearl brows and whiskers.
   shape('#fff2d9',null,0,7,-8,10,-16,17,-16,28,-13,18,-14,13,-8,7,-8);
   const lid=happy?0:cat.lids*clamp((cat.blink-.05)*11);
   if(lid<.2)line(gold,3.1,8,4,11,happy?-5:8,22,happy?-6:8,26,3);
   else{
    g.save();g.translate(17,2);g.scale(1,lid);
    oval(0,0,9.4,10.5,'#e79c45');oval(0,1,8.7,9.3,gold);
    oval(side*gaze*3,-chin*2,4.6,8.5,'#13152a');
    oval(side*gaze*3-2*side,-chin*2-4,2,2.4,'#fff');g.restore()
   }
   oval(24,11,5,2.1,'#ee91a582');
   for(let i=0;i<3;i++)line('#ede8db',1,23,14+3*i,32,12+4*i,40,10+6*i,50,8+9*i);
   g.restore()
  }
  shape(ivory,null,0,0,6,11,7,13,17,25,16,21,23,12,26,7,26,6,28,2,31,0,32,-2,31,-6,28,-7,26,-12,26,-21,23,-25,16,-13,17,-11,7,0,6);
  if(happy){
   oval(0,19,7,7,ink);oval(0,22,5,3,'#ff94a2')
  }
  for(const side of [-1,1]){
   oval(6*side,14,8,5.8,pearl);
   line(ink,1.4,0,12,0,19,side*9,19,side*10,14)
  }
  shape('#e0808e','#5b3449',.85,-4,9,-4,6,4,6,4,9,4,10,1,13,0,13,-1,13,-4,10,-4,9);
  g.restore();
  // One paw reaches the chin, the other tucks behind the back.
  for(const side of [-1,1]){
   const raised=side===1?think:0;
   const x=side*(29+13*pawUp-14*raised)+walk*4*sin(p)*gaze*side;
   const y=-42+side*walk*sin(p)*5-pawUp*24-raised*24+kick*side*6;
   const arm=[side*24,-61,side*36,-54,side*(37+6*pawUp),-39-raised*18,x,y];
   line('#9baad3',14,...arm);line('#30375f',11,...arm);
   toes(x,y,-side*(.45+raised*.46),pawUp>.4)
  }
  if(happy&&!quiet){
   const u=laugh?1-cat.giggle/1.24:1-cat.hop/.84;
   for(let i=0;i<9;i++){
    const a=i*PI/8,d=52+u*47;
    star(d*cos(a),-87-d*sin(a),sin(u*PI)*(i%2?5:8),i%2?'#a8fff3':gold)
   }
  }
 }
 function hide(){canvas.hidden=speech.hidden=true;box=null}
 function step(dt){
  elapsed+=dt;cat.age+=dt;
  if(last<0)quiet=reduced();
  rest=max(0,rest-dt);bubble=max(0,bubble-dt);
  cat.giggle=max(0,cat.giggle-dt);
  cat.hop=max(0,cat.hop-dt);
  cat.blink-=dt;if(cat.blink<0)cat.blink=2+rand()*4;
  const state=walk(rest?0:dt),moving=state.moving&&!rest;
  if(moving)cat.phase+=dt*7.6;
  if(here!==world.where()){here=world.where();taps=0;bubble=0;hide()}
  const frame=world.petFrame(state.room,state.x,state.y,state.z,innerWidth,innerHeight);
  if(!frame||frame.p.depth<.38)return hide();
  const {p,q,visibility}=frame;
  const s=p.scale/218,angle=Math.atan2(q.x-p.x,p.y-q.y);
  if(p.x < -132*s||p.x>innerWidth+132*s||p.y < -110*s||p.y>innerHeight+225*s)return hide();
  const opacity=visibility*clamp((p.depth-.38)/.6);
  if(opacity<=0)return hide();
  const f=state.direction*Math.sign(cos(state.bearing-world.pos.yaw)||1);
  attention(dt,moving,f);
  const lift=quiet?0:cat.delight*(6+6*sin(cat.age*15))+(taps>10?20:39)*sin(PI*clamp((.84-cat.hop)/.69));
  const redraw=!box||last<0||elapsed-last>1/30;
  box={x:p.x,y:p.y,s,c:cos(angle),b:sin(angle),lift};
  canvas.hidden=false;
  canvas.style.opacity=opacity;
  canvas.style.transform='translate3d('+(p.x-160)+'px,'+(p.y-350)+'px,0) rotate('+angle+'rad) scale('+s+')';
  speech.hidden=bubble<=0;
  if(bubble>0){
   speech.style.left=max(66,min(innerWidth-66,p.x))+'px';
   speech.style.top=max(54,min(innerHeight-54,p.y-(149+lift)*s-12))+'px'
  }
  if(redraw){paint(lift,quiet?0:cat.stride);last=elapsed}
 }
 function interrupt(){taps=0;bubble=0;speech.hidden=true}
 return {step,hit,belly,scratch,play,interrupt,save:walk.save,restore:walk.restore}
}
