"use strict";
// Reuse a single octagon. The path is a string of doors, never a numeric ID.
function createWorld(cv,describe,en,forceCPU=false){
 const gl=!forceCPU&&cv.getContext('webgl',{alpha:false,antialias:true});
 
 const {cos,sin,PI,sqrt,abs,max,min}=Math, A=PI/4,H=5.4,R=6,W=R*Math.tan(A/2);
 const order=[8,2,3,4,1,7,6,5];
 const palette=['','#e8bd88','#64dbff','#e3bcff','#ffaf6c','#fe8691','#69ffe7','#bfc9ff','#ffd387','#b4e5ff'];
 const pos={x:0,y:1.7,z:0,yaw:0,pitch:.06}, tex={}, facets=[], tags=[];
 let dirty=true, panorama, source, path='', tilt=0;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const E=1.7, half=PI/2, ease=u=>u*u*(3-2*u);
 const archWidth=1.64, spring=2.06;
 const angle=i=>order.indexOf(i)*A;
 // The top of each preview is the direction of its own digit.
 const entryYaw=code=>code?PI+angle(+code.slice(-1)):0;
 function project(x,z,a){return [x*cos(a)-z*sin(a),z*cos(a)+x*sin(a)]}
 function room(x,z){let n=Math.round(Math.atan2(x,z)/A),[u,v]=project(x,z,n*A);return {i:order[(n+8)%8],a:n*A,u,v}}
 function go(next='',pitch=.06){
  if(typeof next!=='string'||!/^[1-8]{0,2}$/.test(next))return false;
  if(path!==next){path=next;surfaces()}
  Object.assign(pos,{x:0,y:E,z:0,yaw:entryYaw(path),pitch});
  tilt=0;dirty=true;return true
 }
 function face(i){
  go(path);pos.yaw=angle(i)
 }
 // The third digit identifies a display in this room, never another octagon.
 function enter(i,instant=false){
  if(!order.includes(i))return;
  if(path.length===2)return path+i;
  go(path+i,instant?0:half);
  if(!instant)tilt=.58
 }
 function back(){
  if(!path)return;
  const i=+path.slice(-1);
  go(path.slice(0,-1));pos.yaw=angle(i)
 }
 // A click gives a brief view of the zenith. All controls take over immediately.
 function advance(dt){
  if(!tilt)return;
  tilt=max(0,tilt-dt);pos.pitch=half*ease(tilt/.58);dirty=true
 }
 function settle(){tilt=0}
 function walk(f,s,r,t,dt){
  settle();
  pos.yaw+=r*dt*1.65;pos.pitch=clamp(pos.pitch+t*dt*1.35,-half,half);
  dirty=true;
  if(!f&&!s)return;
  const m=3.55*dt/max(1,Math.hypot(f,s)),a=pos.yaw;
  const forward=f*cos(pos.pitch);
  const x=pos.x+m*(forward*sin(a)+s*cos(a)),z=pos.z+m*(forward*cos(a)-s*sin(a));
  const y=pos.y+m*f*sin(pos.pitch);
  if(y<.26&&f>0&&path&&Math.hypot(x,z)<1.48){back();return}
  pos.y=clamp(y,.26,H-.33);
  const {i,u,v}=room(x,z);
  if(v<R-.31){pos.x=x;pos.z=z;return}
  // Only fly through the open part of the arch, never through its masonry.
  const inArch=Math.hypot(u,max(0,pos.y-spring))<archWidth-.08;
  if(inArch&&forward>.01&&cos(a-angle(i))>.4){
   if(path.length===2)return path+i;
   go(path+i,half);pos.y=.38
  }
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
 function floor(){const v=[];for(let [x,z] of [[-8,-8],[8,-8],[-8,8],[8,8]])v.push(x,0,z,x/16+.5,z/16+.5);
 return pack(v)}
 const pavement=floor();
 function circle(g,x,y,r,color,w=2){g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.arc(x,y,r,0,2*PI);g.stroke()}
 function glow(g,x,y,r,color){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,color);grad.addColorStop(1,'transparent');g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2)}
 function title(g,txt,x,y,size,maxW,ink='#ffe2a1',font='Georgia'){g.fillStyle=ink;g.font=size+'px '+font;g.fillText(txt,x,y,maxW)}
 function crop(g,i,x,y,w,h){if(!source)return;const n=order.indexOf(i),s=source.width/8;
  for(let j of [-1,0,1]){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(source,x-(n+1.5+8*j)*w,y-h*.276/.317,8*w,h/.317);g.restore()}}
 function hue(i){return palette[i]||'#ffeebb'}
 // Inlaid compass on the floor and ceiling.
 function rim(g,x,y,r,color){
  g.save();g.translate(x,y);
  for(const [factor,ink,size] of [[1.08,'#d6ae70',2],[1.045,'#372c24',11],[1.037,'#ffdfa0',2],[1,color,5]]){
   g.shadowBlur=factor===1?16:0;g.shadowColor=color;circle(g,0,0,r*factor,ink,size)
  }
  g.shadowBlur=0;
  for(let j=0;j<64;j++){
   g.rotate(PI/32);g.fillStyle=j%8?'#e9cb9488':color;
   g.fillRect(-1.4,r*1.042,2.8,r*(j%8?.022:.063))
  }
  g.restore()
 }
 function floorArt(){art('floor',2048,2048,(g,w)=>{
  g.fillStyle='#061321';g.fillRect(0,0,w,w);g.translate(1024,1024);
  for(let j=0;j<8;j++){
   let i=order[j];g.save();g.rotate(-j*A);
   for(let x of [-109,-102,102,109]){g.fillStyle='#cda764';g.fillRect(x,270,1,500)}
   for(let h=300;h<770;h+=35){g.fillStyle='#38526b';g.fillRect(-107,h,214,1)}
   glow(g,0,370,150,hue(i)+'58');glow(g,0,690,104,hue(i)+'75');
   g.scale(1,-1);title(g,''+i,0,-231,34,46);g.restore()
  }
  for(let r of [217,260,265,269,520,685])circle(g,0,0,r,r===265?'#5de3ff':'#c08d4f',r===265?3:1.6);
  const color=hue(+path.slice(-1));
  glow(g,0,0,213,color+'40');rim(g,0,0,183,color);
  g.fillStyle='#030e1d';g.beginPath();g.arc(0,0,180,0,PI*2);g.fill();
  // The floor UVs run along +Z. Looking down reverses the vertical axis.
  g.rotate(-entryYaw(path));g.scale(1,-1);
  for(let j=0;j<4;j++){g.rotate(half);title(g,'0',0,-135,34,50,color)}
  title(g,path?'0':'Ø',0,31,119,140,'#ffdfa1');
  if(path)title(g,short(path+'0')+(path==='87'?' · '+describe('870'):''),0,87,32,251,color)
 })}
 const short=s=>s.length>6?'…'+s.slice(-5):s;
 function arch(i){art('a'+i,1024,1024,(g,w,h)=>{
  g.fillStyle='#111e30';g.fillRect(0,0,w,h);crop(g,i,0,0,w,h);
  g.fillStyle='#07112355';g.fillRect(0,0,w,h);
  for(let x of [24,41,983,1000]){g.fillStyle='#ebbd73';g.fillRect(x,0,3,h)}
  g.translate(w/2,h*(1-spring/H));g.scale(w/(2*W),h/H);
  for(const [gap,ink,line] of [[.14,'#f7cf89',.012],[.065,'#07101c',.12],[.06,'#b08b54',.015],[0,hue(i),.04]]){
   const r=archWidth+gap;
   g.beginPath();g.moveTo(-r,spring);g.arc(0,0,r,PI,2*PI);g.lineTo(r,spring);
   g.lineWidth=line;g.strokeStyle=ink;g.shadowColor=hue(i);g.shadowBlur=gap?0:18;g.stroke()
  }
  g.shadowBlur=0;g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill()
 })}
 // The zenith is a miniature of this room. Its centre contains the map again.
 function dome(key,prefix){art(key,768,768,(g,w,h)=>{
  const color=hue(+prefix.slice(-1));
  g.translate(384,384);
  if(key==='dome'&&prefix)g.rotate(-angle(+prefix.slice(-1)));
  function orbit(level){
   const r=340;
   g.fillStyle='#051328';g.beginPath();g.arc(0,0,r,0,2*PI);g.fill();
   glow(g,0,0,r,color+'39');rim(g,0,0,r,color);
   for(const radius of [164,174,206,312])circle(g,0,0,radius,'#eec48788',2);
   for(let j=0;j<8;j++){
    const offset=prefix?order.indexOf(+prefix.slice(-1)):0;
    const i=order[(j+offset)%8],x=-sin(j*A)*256,y=-cos(j*A)*256;
    circle(g,x,y,55,hue(i),2);glow(g,x,y,54,hue(i)+'49');
    title(g,level?i:short(prefix+i),x,y+14,43,94,hue(i))
   }
   if(level===0){
    title(g,short(prefix+'9'),0,-10,86,244,color);
    g.save();g.translate(0,78);g.scale(.17,.17);orbit(1);g.restore()
   }else title(g,'9/0',0,35,97,255,color)
  }
  orbit(0)
 })}
 function plaque(i){art('label'+i,768,300,(g,w,h)=>{
  const color=hue(i),address=path+i;
  g.fillStyle='#020b19e8';g.fillRect(0,0,w,h);
  for(let y of [5,h-6]){g.fillStyle=color;g.fillRect(0,y,w,2)}
  title(g,short(address),384,126,132,685,color);
  title(g,describe(address),384,207,55,724,'#fff0d4');
  title(g,path.length===2?(en?'EXHIBIT':'MUESTRA'):(en?'FLOOR  ':'PISO  ')+address+'0',384,268,32,650,'#b9dae2','system-ui')
 })}
 const radius=2.03;
 let exhibits={};
 const covers=new Map();
 function poster(i){
  const code=path+i,work=exhibits[code],ink=hue(i);
  const film=work?.film;
  if(film&&!covers.has(film)){
   const image=new Image();covers.set(film,null);
   image.crossOrigin='anonymous';
   image.onload=()=>{
    if(image.naturalWidth<200)return;
    covers.set(film,image);
    if(path+i===code)poster(i)
   };
   image.src='https://i.ytimg.com/vi/'+film+'/hqdefault.jpg'
  }
  art('show'+i,768,896,(g,w,h)=>{
   g.fillStyle='#050e1d';g.fillRect(0,0,w,h);
   glow(g,384,170,470,ink+'44');
   title(g,code,384,178,89,420,ink);
   const cover=covers.get(film);
   if(cover){
    const cropH=cover.height*.75;
    g.drawImage(cover,0,(cover.height-cropH)/2,cover.width,cropH,54,235,660,371)
   }else if(work){
    crop(g,i,54,235,660,371);g.fillStyle='#05112898';g.fillRect(54,235,660,371);
    title(g,work.title,384,440,53,606,ink)
   }else{
    title(g,'Ø',384,470,149,244,ink)
   }
   g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(54,235,660,371);
   const caption=work?.title||describe(code);
   const lines=[''];
   for(const word of caption.split(' ')){
    if((lines.at(-1)+' '+word).length>28&&lines.at(-1))lines.push('');
    lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
   }
   lines.slice(0,3).forEach((line,n)=>title(g,line,384,676+n*46,41,660,'#fff1ce'));
   title(g,film?(en?'▶  WATCH':'▶  VER VIDEO'):work?(en?'VIEW WORK':'VER OBRA'):(en?'DISPLAY':'MUESTRA'),384,842,27,600,ink,'system-ui')
  })
 }
 function setExhibits(items){
  exhibits=items;
  if(path.length===2)for(const i of order){plaque(i);poster(i)}
 }
 function surfaces(){
  floorArt();dome('dome',path);
  for(const i of order){
   plaque(i);
   if(path.length===2)poster(i);else dome('b'+i,path+i)
  }
 }
 function construct(){
  art('night',64,64,(g,w,h)=>{g.fillStyle='#030918';g.fillRect(0,0,w,h)});
  for(let j=0;j<8;j++){
   let a=j*A,i=order[j];arch(i);
   quad('a'+i,a,-W,W,0,H,R,R,i);
   quad('label'+i,a,-1.62,1.62,3.89,5.13,R-.025);
   quad('show'+i,a,-1.69,1.69,0,3.92,R+.11);
   quad('b'+i,a,-radius,radius,.02,.02+2*radius,R+H);
   quad('night',a,-W,W,0,H,R+H+.04);
   for(const x of [-W,W])quad('night',a,x,x,0,H,R,R+H+.05)
  }
  const r=radius;
  facets.push(['dome',pack([r,H,-r,0,1,-r,H,-r,1,1,r,H,r,0,0,-r,H,r,1,0])]);
  surfaces()
 }
 function visible(k){
  if(k.startsWith('show'))return path.length===2;
  if(k[0]==='b')return path.length<2;
  return true
 }
 function fields(){
  const ratio=cv.width/cv.height,base=clamp(.96/ratio,.645,1.04);
  // Fit the whole disc on portrait screens, easing out only near the poles.
  const span=pos.pitch<0?1.02:.66;
  const y=base+max(0,span/ratio-base)*ease(clamp((abs(pos.pitch)-.82)/.75,0,1));
  return [ratio*y,y]
 }
 function aim(x=.5,y=.5){
  const [fx,fy]=fields(),{yaw,pitch}=pos;
  const side=(x*2-1)*fx, up=(1-y*2)*fy,vy=up*cos(pitch)+sin(pitch), forward=cos(pitch)-up*sin(pitch);
  const vx=side*cos(yaw)+forward*sin(yaw),vz=forward*cos(yaw)-side*sin(yaw);
  const altitude=pos.y;
  let result=vy>0?'sky':0,best=vy>0?(H-altitude)/vy:vy<0?-altitude/vy:Infinity;
  for(const {a,l,r,z,hit} of tags){
   const [u,d]=project(pos.x,pos.z,a),[du,dd]=project(vx,vz,a);
   if(dd<=0)continue;
   const t=(z-d)/dd;
   if(t<0||t>=best||u+du*t<l-.001||u+du*t>r+.001)continue;
   result=hit;best=t
  }
  if(result===0&&Math.hypot(pos.x+best*vx,pos.z+best*vz)>1.69)return null;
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
  const mx=width/2,my=height/2,sc=mx/fx,altitude=pos.y,sky=tex.sky;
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
    if(!visible(k))continue;
    let poly=[];
    for(let idx of [0,5,15,10]){
     let dx=vertices[idx]-x,dy=vertices[idx+1]*flip-altitude,dz=vertices[idx+2]-z,fwd=dz*cy+dx*sy;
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
   const d=-altitude/vy,fwd=d*(cp-v*sp);
   for(let i=0;i<width;i++){
    const side=d*(i-mx+.5)/sc,tx=((x+side*cy+fwd*sy)/16+.5)*fl.w,ty=((z-side*sy+fwd*cy)/16+.5)*fl.h;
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
  gl.enable(gl.DEPTH_TEST);gl.useProgram(scene);gl.enableVertexAttribArray(uv);gl.uniform3f(loc(scene,'eye'),x,pos.y,z);
  gl.uniform4f(loc(scene,'spin'),sin(yaw),cos(yaw),sp,cp);gl.uniform2f(loc(scene,'field'),fx,fy);
  const mirror=loc(scene,'flip'),base=loc(scene,'ground');
  function face(k,v){if(!visible(k))return;gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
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
  });for(const i of order)arch(i);dirty=true}
 construct();panorama=new Image();panorama.onload=()=>{picture(panorama);const big=new Image();big.onload=()=>picture(big);big.src='/inmersion/sala.webp'};panorama.src='/inmersion/inicio.webp';
 return {pos,go,face,enter,back,advance,settle,aim,walk,draw,setExhibits,invalidate:()=>dirty=true,
  where:()=>path,moving:()=>tilt>0,direction:()=>order[(Math.round(pos.yaw/A)%8+8)%8]}
}
