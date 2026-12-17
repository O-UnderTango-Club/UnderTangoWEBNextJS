"use strict";
// A continuous octagonal plan. Coordinates are in metres, +Z is forward.
function createWorld(cv,labels,departments,questions,en,forceCPU=false){
 const gl=!forceCPU&&cv.getContext('webgl',{alpha:false,antialias:true});
 
 const {cos,sin,PI,sqrt,abs,max,min}=Math, A=PI/4,H=5.4,R=6,W=R*Math.tan(A/2),D=15;
 const order=[8,2,3,4,1,7,6,5], inks=['#ffe1a4','#83eeff','#ffa7bd','#b9f9bc'];
 const palette=['','#e8bd88','#64dbff','#e3bcff','#ffaf6c','#fe8691','#69ffe7','#bfc9ff','#ffd387','#b4e5ff'];
 const pos={x:0,z:-.8,yaw:0,pitch:.05}, tex={}, facets=[], tags=[];
 let step=0,dirty=true, panorama, source;
 const clamp=(x,a,b)=>max(a,min(b,x));
 function project(x,z,a){return [x*cos(a)-z*sin(a),z*cos(a)+x*sin(a)]}
 function room(x,z){let n=Math.round(Math.atan2(x,z)/A),[u,v]=project(x,z,n*A);return {i:order[(n+8)%8],a:n*A,u,v}}
 function inside(x,z){let {u,v}=room(x,z);return v<R-.21||v<=D-.45&&abs(u)<(v<R+.32?1.46:W-.26)}
 function go(i,depth=10){let a=order.indexOf(i)*A;
  if(i===9||i===0){Object.assign(pos,{x:0,z:-.1,pitch:i===9?PI*.49:-PI*.49,yaw:0})}
  else if(i)Object.assign(pos,{x:depth*sin(a),z:depth*cos(a),yaw:a,pitch:.03});
  else Object.assign(pos,{x:0,z:-.8,yaw:0,pitch:.05});dirty=true}
 function walk(f,s,r,t,dt){
  pos.yaw+=r*dt*1.65;pos.pitch=clamp(pos.pitch+t*dt*1.35,-1.567,1.567);
  if(f||s){const m=3.55*dt/max(1,Math.hypot(f,s)),a=pos.yaw,x=m*(f*sin(a)+s*cos(a)),z=m*(f*cos(a)-s*sin(a));
   if(inside(pos.x+x,pos.z))pos.x+=x;if(inside(pos.x,pos.z+z))pos.z+=z;
   step+=dt*9;if(abs(pos.pitch)>.65)pos.pitch*=Math.exp(-dt*4)}
  dirty=true;
 }
 function program(v,f){
  let p=gl.createProgram();
  for(let [k,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'precision highp float;\n'+f]]){
   let sh=gl.createShader(k);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
  gl.bindAttribLocation(p,0,'point');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
 }
 const sky=gl&&program('attribute vec2 point; varying vec2 ray;uniform vec2 field; void main(){ray=point*field;gl_Position=vec4(point,.99,1.);}',
 'varying vec2 ray;uniform vec4 gaze;uniform sampler2D img;void main(){float y=ray.y*gaze.w+gaze.z;float z=gaze.w-ray.y*gaze.z;vec2 uv=vec2(fract(.25+gaze.x+atan(ray.x,z)*.15915494),.5-atan(y,length(vec2(ray.x,z)))*.31831);uv.y=clamp(uv.y,0.,.5);gl_FragColor=vec4(texture2D(img,uv).rgb*.96,1.);}');
 const scene=gl&&program('attribute vec3 point;attribute vec2 uv;varying vec2 st;varying vec3 rel;uniform vec3 eye;uniform vec4 spin;uniform vec2 field;uniform float flip;void main(){vec3 p=point*vec3(1.,flip,1.)-eye;rel=p;float x=p.x*spin.y-p.z*spin.x;float z=p.z*spin.y+p.x*spin.x;float y=p.y*spin.w-z*spin.z;float d=z*spin.w+p.y*spin.z;gl_Position=vec4(x/field.x,y/field.y,d*1.002-.08,d);st=uv;}',
 'varying vec2 st;varying vec3 rel;uniform sampler2D img; uniform float ground;uniform float flip;void main(){vec4 c=texture2D(img,st);if(c.a<.04)discard; float fade=smoothstep(6.,28.,length(rel));vec3 rgb=mix(c.rgb,vec3(.027,.061,.112),fade*.66);if(flip<0.)rgb*=.62; if(ground>0.)c.a=mix(.95,.55,pow(1.-abs(normalize(rel).y),1.3));gl_FragColor=vec4(rgb,c.a);}');
 function pack(values){if(!gl)return values;let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);return b}
 const screen=pack([-1,-1,1,-1,-1,1,1,1]);
 const loc=(p,n)=>gl.getUniformLocation(p,n),uv=gl&&gl.getAttribLocation(scene,'uv');
 function upload(k,c){
  if(!gl){tex[k]={w:c.width,h:c.height,data:new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)};dirty=true;return}
  if(!tex[k])tex[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex[k]);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  if(!(c.width&(c.width-1))&&!(c.height&(c.height-1))){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
  dirty=true
 }
 function art(k,w,h,fn){let c=document.createElement('canvas');let f=(!gl&&h===1024) ? .625 : 1;c.width=w*f;c.height=h*f;let g=c.getContext('2d');g.scale(f,f);g.textAlign='center';fn(g,w,h);upload(k,c);c.width=c.height=1}
 function quad(k,a,l,r,b,t,z,z2=z,hit=null){
  const world=(x,y,d,u,v)=>[x*cos(a)+d*sin(a),y,d*cos(a)-x*sin(a),u,v];
  const q=[world(l,b,z,0,1),world(r,b,z2,1,1),world(l,t,z,0,0),world(r,t,z2,1,0)];
  facets.push([k,pack(q.flat())]);if(hit)tags.push({a,l,r,b,t,z,z2,hit})
 }
 function floor(){const v=[];for(let [x,z] of [[-22,-22],[22,-22],[-22,22],[22,22]])v.push(x,0,z,x/44+.5,z/44+.5);
 return pack(v)}
 const pavement=floor();
 function circle(g,x,y,r,color,w=2){g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.arc(x,y,r,0,2*PI);g.stroke()}
 function glow(g,x,y,r,color){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,'transparent');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)}
 function title(g,txt,x,y,size,maxW,ink='#ffe2a1',font='Georgia'){g.fillStyle=ink;g.font=size+'px '+font;g.fillText(txt,x,y,maxW)}
 function crop(g,i,x,y,w,h){if(!source)return;const n=order.indexOf(i),s=source.width/8;
  for(let j of [-1,0,1]){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(source,x-(n+1.5+8*j)*w,y-h*.276/.317,8*w,h/.317);g.restore()}}
 function hue(i){return palette[i]||'#feb'}
 function floorArt(){art('floor',2048,2048,(g,w)=>{
  g.fillStyle='#061321';g.fillRect(0,0,w,w);g.translate(1024,1024);
  for(let j=0;j<8;j++){
   let i=order[j];g.save();g.rotate(-j*A);
   for(let x of [-109,-102,102,109]){g.fillStyle='#cda764';g.fillRect(x,270,1,430)}
   for(let h=300;h<700;h+=35){g.fillStyle='#38526b';g.fillRect(-107,h,214,1)}
   glow(g,0,370,150,hue(i)+'68');glow(g,0,653,104,hue(i)+'75');
   g.rotate(PI);title(g,''+i,0,-232,32,46);g.restore()
  }
  for(let r of [70,75,83,117,188,203,211,260,265,269])circle(g,0,0,r,r===83||r===265?'#5de3ff':'#c08d4f',r===265?3:1.6);
  for(let i=0;i<128;i++){g.rotate(PI/64);g.fillStyle='#e3c583';g.fillRect(-.6,190,1.2,i%4?5:10)}
  for(let j=0;j<8;j++){g.rotate(A);circle(g,0,100,87,'#867750',1.2)}
  g.rotate(PI);g.fillStyle='#091823';g.beginPath();g.arc(0,0,69,0,2*PI);g.fill();title(g,'Ø',0,23,76,98,'#ffdfa1')
 })}
 function arch(i){art('a'+i,1024,1024,(g,w,h)=>{
  g.fillStyle='#111e30';g.fillRect(0,0,w,h);crop(g,i,0,0,w,h);
  g.fillStyle='#07112355';g.fillRect(0,0,w,h);
  g.beginPath();g.moveTo(165,h);g.arc(512,533,347,PI,2*PI);g.lineTo(859,h);
  g.lineWidth=32;g.strokeStyle='#081527';g.stroke();g.strokeStyle=hue(i);g.lineWidth=6;g.shadowColor=hue(i);g.shadowBlur=20;g.stroke();
  g.shadowBlur=0;g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill();g.globalCompositeOperation='source-over';
  for(let x of [24,41,148,876,983,1000]){g.fillStyle='#ebbd73';g.fillRect(x,366,3,658)}
  g.fillStyle='#040e1efe';g.beginPath();g.arc(512,100,96,0,PI*2);g.fill();
  circle(g,512,100,93,'#ffd887',5);circle(g,512,100,82,hue(i),2);title(g,i,512,143,130,139,hue(i));
 })}
 function back(i){art('b'+i,1024,1024,(g,w,h)=>{
  g.fillStyle='#051120';g.fillRect(0,0,w,h);crop(g,i,0,-125,w,h+125);g.fillStyle=i===8?'#040d1977':'#040d19c9';g.fillRect(0,0,w,h);
  for(let j=0;j<5;j++)circle(g,512,400,175+j*26,hue(i)+'66',2);
  glow(g,512,390,360,hue(i)+'55');title(g,i,512,i===8?385:467,212,400,hue(i));
  if(i===8){title(g,labels[8],512,486,70,900);return}
  g.fillStyle='#030b17df';g.fillRect(0,680,w,235);
  title(g,labels[i],512,782,76,940);title(g,questions[i],512,857,41,910,'#f8eedb');
  g.strokeStyle=hue(i);g.strokeRect(23,23,978,978)
 })}
 function lines(g,str,x,y,maxW,size,ink){
  g.font='italic '+size+'px Georgia';g.fillStyle=ink;let out=[''];
  for(let c of str){let l=out.length-1;if(g.measureText(out[l]+c).width>maxW)out.push(c);else out[l]+=c}
  out.forEach((l,j)=>g.fillText(l,x,y+(j-(out.length-1)/2)*size*1.25,maxW))
 }
 const cache={};
 function wall(i,notes=[]){
  const key=JSON.stringify(notes);if(cache[i]===key)return;cache[i]=key;
  art('w'+i,1024,1024,(g,w,h)=>{
   g.fillStyle='#091623';g.fillRect(0,0,w,h);glow(g,500,30,700,hue(i)+'50');
   for(let j=0;j<4;j++){let x=60+j*230;g.fillStyle='#ce9e5d55';g.fillRect(x,0,1,h)}
   for(let y of [15,35,173,850,980,994]){g.fillStyle='#c79a59';g.fillRect(0,y,w,2)}
   title(g,(en?'T R A C E S':'E S T E L A S')+'    /    '+i,512,127,53,905,hue(i));
   if(!notes.length){circle(g,512,455,142,hue(i)+'70');title(g,'+',512,495,125,160,hue(i));title(g,en?'I have an idea':'Tengo una idea',512,723,67,920)}
   for(let [j,n] of notes.slice(0,3).entries()){
    g.save();g.translate(512,296+j*220);g.rotate(j%2?.022:-.025);
    lines(g,n.body,0,-20,916,n.body.length>92?32:43,inks[n.ink]);title(g,n.signature,0,77,27,700,'#fff');g.restore()
   }
   title(g,en?'Write on this wall':'Escribí en esta pared',512,939,43,900,'#dcefff')
  })
 }
 function history(j){art('p'+j,512,1024,(g,w,h)=>{
  g.fillStyle='#061326';g.fillRect(0,0,w,h);
  crop(g,[3,8,2,7,4,5,1,6,8,3][j],16,205,480,540);g.fillStyle='#071326a0';g.fillRect(16,205,480,540);
  g.fillStyle='#031325da';g.fillRect(20,401,472,180);title(g,80+j,256,541,153,430);
  title(g,'U N D E R T A N G O',256,154,29,465,'#eac693');title(g,departments[j],256,836,52,462);
  title(g,j===6?'8 6 0   ↗':'＋',256,943,48,240,'#81d9fc');g.strokeStyle='#f1c17c';g.lineWidth=4;g.strokeRect(9,13,494,998)
 })}
 function surfaces(){for(let j=0;j<8;j++){arch(order[j]);back(order[j])}for(let j=0;j<10;j++)history(j)}
 function construct(){
  floorArt();art('side',512,512,(g,w,h)=>{
   g.fillStyle='#071321';g.fillRect(0,0,w,h);glow(g,260,0,460,'#315885');
   for(let j=0;j<6;j++){g.fillStyle='#3b4c59';g.fillRect(j*102,0,2,h)}
   for(let y of [4,12,44,466,498,505]){g.fillStyle='#ba9455';g.fillRect(0,y,w,2)}
   circle(g,256,240,146,'#95794a88');circle(g,256,240,141,'#95794a88');title(g,'Ø',256,287,147,275,'#576378')
  });
  for(let j=0;j<8;j++){
   let a=j*A,i=order[j];quad('a'+i,a,-W,W,0,H,R,R,i);quad('b'+i,a,-W,W,0,H,D,D,i);
   for(let side of [-1,1]){
    let x=side*W;quad('side',a,x,x,0,H,R,D);
    if(i!==8)quad('w'+i,a,x*.99,x*.99,.36,4.12,side===1?12.7:7.6,side===1?7.6:12.7,'w'+i);
    if(i===8){for(let k=0;k<5;k++){
      let t=6.12+k*1.75,b=side===1?.28:.52,h=side===1?2.82:4.55;
      let idx=k+(side===1?5:0);
      quad('p'+idx,a,x*.98,x*.98,b,h,side===1?t+1.61:t,side===1?t:t+1.61,80+idx)
    }}
   }
   if(i===8)quad('w8',a,-1.93,1.93,.18,2.55,14.93,14.93,'w8');
   wall(i)
  }
  surfaces()
 }

 function fields(){let ratio=cv.width/cv.height,y=clamp(.96/ratio,.645,1.04);return [ratio*y,y]}
 function aim(x=.5,y=.5){
  const [fx,fy]=fields(),{yaw,pitch}=pos;
  const side=(x*2-1)*fx, up=(1-y*2)*fy,vy=up*cos(pitch)+sin(pitch), forward=cos(pitch)-up*sin(pitch);
  const vx=side*cos(yaw)+forward*sin(yaw),vz=forward*cos(yaw)-side*sin(yaw);
  let result=vy>0?'sky':0,best=vy>0?(H-1.7)/vy:-1.7/vy;
  if(!isFinite(best)||best<0)best=100;
  // The arch is a two-sided navigation boundary. From inside a gallery
  // even a visible note or panel beyond the doorway belongs to the next click.
  const here=room(pos.x,pos.z);
  const current=here.v>R?here.i:9;
  for(let {a,l,r,b,t,z,z2,hit} of tags){
    if(current!==9&&order[Math.round(a/A)]!==current)continue;
    let [u,d]=project(pos.x,pos.z,a),[du,dd]=project(vx,vz,a),s=l===r?(l-u)/du:(z-d)/dd;
    if(!isFinite(s)||s<=0||s>best)continue;
    let horizontal=u+du*s,h=1.7+vy*s,depth=d+dd*s;
    if(h<b||h>t||horizontal<l-.001||horizontal>r+.001||depth<min(z,z2)-.001||depth>max(z,z2)+.001)continue;
    best=s;
    result=z===R&&current!==9?'center':hit
  }
  if(result===0&&Math.hypot(pos.x+best*vx,pos.z+best*vz)>3.1)return null;
  if(result==='sky'&&vy<.49)return null;
  return result
 }
 
 // Software path: project the same meshes, clip at the near plane, interpolate UV
 // in perspective, and depth-test the fragments. Works without GPU acceleration.
 const cpu=gl?null:cv.getContext('2d',{alpha:false});
 let pixels,depth;
 function raster(moving){
  const scale=min(1,Math.sqrt((moving?205000:1120000)/(innerWidth*innerHeight))),width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(!pixels||width!==cv.width||height!==cv.height){
   cv.width=width;cv.height=height;pixels=cpu.createImageData(width,height);depth=new Float32Array(width*height)
  }
  const pix=new Uint32Array(pixels.data.buffer),{x,z,yaw,pitch}=pos,[fx,fy]=fields(),cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw);
  const mx=width/2,my=height/2,sc=mx/fx,eye=1.7+.017*sin(step),sky=tex.sky;
  depth.fill(0);pix.fill(0xff180904);
  if(sky){
   const sw=sky.w,sh=sky.h;
   for(let y=0;y<height;y++){
    const v=(my-y-.5)/sc,vy=sp+v*cp,vz=cp-v*sp;
    if(vy<.115)break;
    for(let x=0;x<width;x++){
     let side=(x-mx+.5)/sc,tx=(.25+(yaw+Math.atan2(side,vz))/(2*PI)),ty=(.5-Math.atan2(vy,sqrt(side*side+vz*vz))/PI);
     pix[y*width+x]=sky.data[(min(.499,ty)*sh|0)*sw+((tx-Math.floor(tx))*sw|0)]
    }
   }
  }
  function triangle(a,b,c,texture,flip){
   let [ax,ay,ad,au,av]=a,[bx,by,bd,bu,bv]=b,[cx,cy,cd,cu,cv]=c;
   let xmin=max(0,Math.floor(min(ax,bx,cx))),xmax=min(width,Math.ceil(max(ax,bx,cx)));
   let ymin=max(0,Math.floor(min(ay,by,cy))),ymax=min(height,Math.ceil(max(ay,by,cy)));
   if(xmin>=xmax||ymin>=ymax)return;
   const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(abs(det)<.0001)return;
   const ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det;
   let tw=texture.w,th=texture.h,src=texture.data;
   for(let j=ymin;j<ymax;j++){
    let u=ux*(xmin+.5-cx)+uy*(j+.5-cy),v=vx*(xmin+.5-cx)+vy*(j+.5-cy),p=j*width+xmin;
    for(let k=xmin;k<xmax;k++,p++,u+=ux,v+=vx){
     let w=1-u-v;if(u<-.000001||v<-.000001||w<-.000001)continue;
     let d=ad*u+bd*v+cd*w;if(d<=depth[p])continue;
     let s=clamp(((au*u+bu*v+cu*w)*tw/d)|0,0,tw-1),t=clamp(((av*u+bv*v+cv*w)*th/d)|0,0,th-1);
     let col=src[t*tw+s];if((col>>>24)<110)continue;
     pix[p]=flip<0?(((col>>>1)&0x7f7f7f)|0xff000000):col;depth[p]=d;
    }
   }
  }
  function surfacesCPU(flip){
   for(const [k,vertices] of facets){
    let poly=[];
    for(let idx of [0,5,15,10]){
     let dx=vertices[idx]-x,dy=vertices[idx+1]*flip-eye,dz=vertices[idx+2]-z,fwd=dz*cy+dx*sy;
     poly.push([dx*cy-dz*sy,dy*cp-fwd*sp,dy*sp+fwd*cp,vertices[idx+3],vertices[idx+4]])
    }
    let cut=[];
    for(let j=0;j<4;j++){
     let a=poly[j],b=poly[(j+1)%4],front=a[2]>.055;
     if(front)cut.push(a);
     if(front!==(b[2]>.055)){let f=(.055-a[2])/(b[2]-a[2]);cut.push(a.map((n,i)=>n+(b[i]-n)*f))}
    }
    if(cut.length<3)continue;
    let p=cut.map(([u,v,d,s,t])=>[mx+sc*u/d,my-sc*v/d,1/d,s/d,t/d]);
    for(let j=2;j<p.length;j++)triangle(p[0],p[j-1],p[j],tex[k],flip)
   }
  }
  if(pitch<.9&&!moving)surfacesCPU(-1);
  const fl=tex.floor;
  for(let j=0;j<height;j++){
   const v=(my-j-.5)/sc,vy=sp+v*cp;if(vy>=0)continue;
   const d=-eye/vy,fwd=d*(cp-v*sp);
   for(let i=0;i<width;i++){
    const side=d*(i-mx+.5)/sc,tx=((x+side*cy+fwd*sy)/44+.5)*fl.w,ty=((z-side*sy+fwd*cy)/44+.5)*fl.h;
    if(tx<0||ty<0||tx>=fl.w||ty>=fl.h)continue;
    let p=j*width+i,col=fl.data[(ty|0)*fl.w+(tx|0)],ref=pix[p];
    pix[p]=0xff000000|((((col>>>2)&0x3f3f3f)*3)+((ref>>>2)&0x3f3f3f));depth[p]=1/d
   }
  }
  surfacesCPU(1);cpu.putImageData(pixels,0,0)
 }

 let inMotion=false;
 function draw(moving=false){
  if(!dirty&&moving===inMotion)return;inMotion=moving;dirty=false;if(!gl){raster(moving);return}
  let scale=min(devicePixelRatio||1,1.65,1700/innerWidth,1550/innerHeight);
  let width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height}
  const {x,z,yaw,pitch}=pos,[fx,fy]=fields(),cp=cos(pitch),sp=sin(pitch);
  gl.viewport(0,0,width,height);gl.clearColor(.015,.04,.085,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enableVertexAttribArray(0);
  if(tex.sky){
   gl.disable(gl.DEPTH_TEST);gl.useProgram(sky);gl.uniform2f(loc(sky,'field'),fx,fy);
   gl.uniform4f(loc(sky,'gaze'),yaw/(2*PI),0,sp,cp);gl.bindTexture(gl.TEXTURE_2D,tex.sky);gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  gl.enable(gl.DEPTH_TEST);gl.useProgram(scene);gl.enableVertexAttribArray(uv);gl.uniform3f(loc(scene,'eye'),x,1.7+.017*sin(step),z);
  gl.uniform4f(loc(scene,'spin'),sin(yaw),cos(yaw),sp,cp);gl.uniform2f(loc(scene,'field'),fx,fy);
  const mirror=loc(scene,'flip'),base=loc(scene,'ground');
  function face(k,v){gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
   gl.bindTexture(gl.TEXTURE_2D,tex[k]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.uniform1f(base,0);gl.uniform1f(mirror,-1);if(pitch<.88)for(let q of facets)face(...q);
  gl.uniform1f(mirror,1);gl.uniform1f(base,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);face('floor',pavement);
  gl.disable(gl.BLEND);gl.uniform1f(base,0);for(let q of facets)face(...q);gl.disableVertexAttribArray(uv)
 }
 function picture(img){source=img;let n=min(4096,gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):3072,img.width);
  art('sky',n,n/2,(g,w,h)=>{
   // Preserve the original zenith. A second, fainter arc meets the horizon.
   const strip=img.height*.124;
   g.drawImage(img,0,0,img.width,strip,0,0,w,h*.24+1);
   g.save();g.translate(0,h*.52);g.scale(1,-1);
   g.drawImage(img,0,0,img.width,strip,0,0,w,h*.28+1);g.restore();
   let shade=g.createLinearGradient(0,h*.22,0,h*.48);
   shade.addColorStop(0,'#00061400');shade.addColorStop(.58,'#02091b98');shade.addColorStop(1,'#010717f7');
   g.fillStyle=shade;g.fillRect(0,0,w,h);
   let seed=860;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   for(let j=0;j<5200;j++){let x=rand()*w,y=(.04+rand()*.46)*h,r=(.17+rand()**5*1.32)*w/3100;
    if(r>1.02)glow(g,x,y,6*r,'#82d4ff77');
    g.fillStyle=j%7?'#e0f2ffdf':'#ffdb93f5';g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
  });surfaces();dirty=true}
 construct();panorama=new Image();panorama.onload=()=>{picture(panorama);const big=new Image();big.onload=()=>picture(big);big.src='/inmersion/sala.webp'};panorama.src='/inmersion/inicio.webp';
 return {pos,go,aim,walk,draw,wall,invalidate:()=>dirty=true,where:()=>{let {i,v}=room(pos.x,pos.z);return v>R?i:9},direction:()=>order[(Math.round(pos.yaw/A)%8+8)%8]}
}
