"use strict";
// A spun brass hat, modelled as rings in the room's own camera coordinates.
function createHat777(view,world,reduced){
 const layer=document.createElement('canvas'),g=layer.getContext('2d');
 layer.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 layer.setAttribute('aria-hidden','true');layer.hidden=true;view.after(layer);
 let center=null,count=0,next=0,offering=null;
 const tau=Math.PI*2;
 function stars(){
  if(Date.now()<next)return;
  next=Date.now()+60000;
  fetch('/api/estrellas').then(r=>r.json()).then(data=>{
   if(Number.isSafeInteger(data.count))count=data.count
  }).catch(()=>{next=Date.now()+15000})
 }
 function draw(ms,off){
  if(offering&&world.where()!==offering.room)offering=null;
  if(off||(!offering&&world.where()!=='777')){
   if(!layer.hidden)layer.hidden=true;
   center=null;return
  }
  if(!offering)stars();layer.hidden=false;
  const w=innerWidth,h=innerHeight,d=Math.min(2,devicePixelRatio||1);
  if(layer.width!==Math.round(w*d)||layer.height!==Math.round(h*d)){
   layer.width=Math.round(w*d);layer.height=Math.round(h*d)
  }
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
  const project=(x,y,z)=>{
   if(!offering)return world.screenPoint(x,y,z,w,h);
   const {cx,cy,cz,size}=offering;
   const p=world.screenPoint(cx+x*size,cy+(y-1.34)*size,cz+z*size,w,h);
   if(p)p.scale*=size;
   return p
  },t=reduced()?0:ms*.001;
  for(let i=0;!offering&&i<count;i++){
   const a=i*2.39996+Math.PI*1.5,b=project(4.8*Math.sin(a),2.72+2.3*((i*.61803)%1),4.8*Math.cos(a));
   if(!b||b.x<0||b.x>w||b.y<0||b.y>h)continue;
   const size=6+2*Math.sin(t+i);
   g.save();g.translate(b.x,b.y);g.shadowBlur=15;g.shadowColor='#ffb649';g.fillStyle='#fff0b3';
   g.beginPath();for(let j=0;j<8;j++){const r=j%2?size*.24:size;g.lineTo(r*Math.cos(j*tau/8),r*Math.sin(j*tau/8))}g.fill();g.restore()
  }
  const y=1.34+.035*Math.sin(1.3*t),c=project(0,y,0);
  if(!c||c.depth<1.14*(offering?.size||1)){center=null;return}
  center=c;
  const faces=[],rings=[[.02,-.42],[.49,-.42],[.54,-.39],[.49,-.32],[.46,.01],[.46,.16],[.93,.23],[.96,.26],[.94,.29],[.46,.22],[.41,.2],[.36,-.31],[.01,-.31]];
  const point=([r,v],a)=>project(r*Math.sin(a),y+v+(r>.8?.065*Math.cos(a*2):0),r*Math.cos(a));
  const colors=['#3d271a','#bb7842','#ffe7a5','#263850','#913932','#1a263b','#d88b4a','#fff0aa','#3c5266','#ffc477','#111829','#070b15'];
  for(let j=0;j<48;j++){
   const a=tau*j/48,b=tau*(j+1)/48;
   for(let k=0;k<rings.length-1;k++){
    const pts=[point(rings[k],a),point(rings[k],b),point(rings[k+1],b),point(rings[k+1],a)];
    if(pts.some(p=>!p))continue;
    const shine=.52+.34*Math.cos(a-.7)+.65*Math.pow(Math.abs(Math.sin(a+.4)),20);
    const rgb=colors[k].slice(1).match(/../g).map(v=>Math.min(255,Math.round(parseInt(v,16)*shine)));
    faces.push({pts,z:pts.reduce((n,p)=>n+p.depth,0)/4,color:'rgb('+rgb.join(',')+')'})
   }
  }
  for(const {pts,color} of faces.sort((a,b)=>b.z-a.z)){
   g.fillStyle=g.strokeStyle=color;g.lineWidth=.7;g.beginPath();for(const p of pts)g.lineTo(p.x,p.y);g.closePath();g.fill();g.stroke()
  }
  for(let i=0;i<5;i++){
   const a=t*.55+i*tau/5,p=project(.66*Math.sin(a),y+.64+.16*Math.cos(a*3),.66*Math.cos(a));
   if(!p)continue;
   const r=p.scale*.105;
   g.save();g.translate(p.x,p.y);g.rotate(.18*Math.sin(a));g.scale(.15+.85*Math.abs(Math.cos(a*2)),1);
   const metal=g.createLinearGradient(-r,-r,r,r);metal.addColorStop(0,'#915123');metal.addColorStop(.45,'#fff5ae');metal.addColorStop(1,'#bc7532');
   g.fillStyle=metal;g.strokeStyle='#ffe6a1';g.lineWidth=1.3;g.beginPath();g.arc(0,0,r,0,tau);g.fill();g.stroke();
   g.fillStyle='#613313';g.font='bold '+r*1.4+'px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('Ø',0,0);g.restore()
  }
 }
 function offer(digit){
  const a=world.angle(digit),{x,y,z}=world.pos,dx=5.98*Math.sin(a)-x,dz=5.98*Math.cos(a)-z,d=Math.max(.01,Math.hypot(dx,dz));
  const reach=Math.min(2.2,d*.60),size=Math.min(.43,reach*.34);
  const side=Math.min(size*1.4,reach*.23*innerWidth/innerHeight);
  offering={room:world.where(),cx:x+reach*dx/d+side*dz/d,cz:z+reach*dz/d-side*dx/d,
   cy:Math.max(size*.64,Math.min(5.4-size,y+Math.min(.30,Math.max(-.30,(2-y)*.4))-size*.48)),size}
 }
 return {draw,offer,offered:()=>!!offering,clearOffer:()=>{offering=null;center=null},
  hit:(x,y)=>center&&(world.where()==='777'||offering?.room===world.where())&&Math.hypot(x-center.x,y-center.y+.16*center.scale)<center.scale*.98}
}
