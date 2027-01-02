"use strict";
// An exhibit becomes a room only by explicit invitation. Its eight walls
// remain exhibits unless individually expanded in turn.
const expanded360=['121','222','2221','777','814','111','112','113','114','115','148','427','836','238'];
function room360(code){
 return typeof code==='string'&&(/^[1-8]{0,2}$/.test(code)||code==='40'||code==='29'||code==='19'||code==='759'||code==='89'||code==='9'||code==='92'||expanded360.includes(code))
}
function display360(code){
 return typeof code==='string'&&/^[1-8]$/.test(code.slice(-1))&&!room360(code)&&room360(code.slice(0,-1))
}
// Reuse a single octagon. The path is a string of doors, never a numeric ID.
function createWorld(cv,describe,en,forceCPU=false){
 const gl=!forceCPU&&cv.getContext('webgl',{alpha:false,antialias:true});
 
 const {cos,sin,PI,sqrt,abs,max,min}=Math, A=PI/4,H=5.4,R=6,W=R*Math.tan(A/2);
 const order=[8,2,3,4,1,7,6,5];
 const palette=['','#e8bd88','#64dbff','#e3bcff','#ffaf6c','#fe8691','#69ffe7','#bfc9ff','#ffd387','#b4e5ff'];
 const pos={x:0,y:1.7,z:0,yaw:0,pitch:0,bank:0}, tex={}, facets=[], tags=[];
 let dirty=true, panorama, source, path='', tilt=0;
 const clamp=(x,a,b)=>max(a,min(b,x));
 const E=1.7, half=PI/2, ease=u=>u*u*(3-2*u);
 const radius=2.03;
 const archWidth=1.64, spring=2.06;
 const angle=i=>order.indexOf(i)*A;
 // The top of each preview is the direction of its own digit.
 const above={'':'9','5':'40','2':'29','1':'19','75':'759','8':'89'},under={'9':'','40':'5','29':'2','19':'1','759':'75','89':'8'},keys={'':9,'5':4,'2':1,'29':2};
 const isUpper=code=>Object.hasOwn(under,code);
 const entryYaw=code=>isUpper(code)?angle(1):code?PI+angle(+code.slice(-1)):0;
 function project(x,z,a){return [x*cos(a)-z*sin(a),z*cos(a)+x*sin(a)]}
 function room(x,z){let n=Math.round(Math.atan2(x,z)/A),[u,v]=project(x,z,n*A);return {i:order[(n+8)%8],a:n*A,u,v}}
 // In local door coordinates (right, up, forward), crossing turns the
 // forward axis into height. Reverse the same rotation on the way out.
 const hole=1.43;
 let retrace=false,reverseStart=null;
 function go(next='',pitch=0){
  if(!room360(next))return false;
  if(path!==next){
   if(above[path]&&next!==above[path]&&(progress>0||unlocked)){progress=0;unlocked=false;dome(current,'dome',path)}
   if(path==='29'){portraitOn=false;photoLevel=0;dome(current,'dome','29')}
   path=next;selectRoom()
  }
  Object.assign(pos,{x:0,y:E,z:0,yaw:entryYaw(path)-(path&&pitch===-half?PI:0),pitch,bank:0});
  if(path==='777'&&!pitch)Object.assign(pos,{x:3.7,z:0,yaw:angle(6)-.28});
  settle();dirty=true;return true
 }
 function face(i){go(path);if(path==='777')Object.assign(pos,{x:0,z:0});pos.yaw=angle(i)}
 function enter(i,instant=false){
  if(!order.includes(i))return;
  if(!room360(path+i))return path+i;
  go(path+i,instant?0:half);
  retrace=true;
  if(!instant)tilt=.58
 }
 function back(through=false){
  if(isUpper(path)){travel(0);return}
  if(!path)return;
  const i=+path.slice(-1);
  if(through&&pos.pitch<-.35&&aim()===0){
   // A click through the hole exits right at the arch, with the same gaze.
   const distance=pos.y/-sin(pos.pitch),b=entryYaw(path);
   const [u,h]=project(pos.x+distance*sin(pos.yaw)*cos(pos.pitch),pos.z+distance*cos(pos.yaw)*cos(pos.pitch),b);
   cross(i,u,h,-.12,true);
  }else{
   go(path.slice(0,-1));pos.yaw=angle(i)
  }
 }
 // Near the zenith, levelling an oblique approach can spin the dial by
 // half a turn. Hold its orientation until the gaze leaves the pole.
 function levelWeight(){
  const distance=min(pos.y,R-room(pos.x,pos.z).v);
  return ease(clamp((distance-.25)/1.1,0,1))*ease(clamp((1.25-abs(pos.pitch))/.65,0,1))
 }
 let motion=null;
 function glide(target,duration=.54,done){
  settle();
  const start={...pos},delta={};
  for(const k in target){
   const d=target[k]-start[k];
   delta[k]=k==='yaw'||k==='bank'?Math.atan2(sin(d),cos(d)):d
  }
  motion={start,delta,duration,time:0,done}
 }
 // The ceiling key belongs to this visit to room 5, never to its wall door.
 let unlocked=false,progress=0,portraitOn=false,photoLevel=0,portrait=null,painted=-1;
 const portal=radius*163/384;
 const opening=()=>above[path]?ease(progress):0;
 const openAbove=()=>above[path]&&progress===1&&unlocked;
 const floorRadius=()=>isUpper(path)?portal:path?hole:0;
 function loadPortrait(){
  if(portrait)return;
  portrait=new Image();
  portrait.onload=()=>{dirty=true};
  portrait.onerror=()=>{portrait=null;portraitOn=false;dirty=true};
  portrait.src='/inmersion/pablo/299.jpg'
 }
 function unlock(){
  if(path==='29'){loadPortrait();return portraitOn=!portraitOn}
  if(!above[path])return false;
  unlocked=!unlocked;
  if(unlocked)prepare(above[path]);
  return unlocked
 }
 function animateDome(dt){
  if(!keys[path]&&!above[path])return;
  const photo=path==='29',start=photo?photoLevel:progress;
  const on=photo?portraitOn:unlocked;
  if(on&&photo&&!portrait?.naturalWidth)return;
  const next=clamp(start+(on?1:-1)*min(dt,.06)/1.85,0,1);
  if(next===start)return;
  if(photo)photoLevel=next;else progress=next;
  dirty=true;
  const frame=Math.round(next*48);
  if(frame!==painted||next===1||next===0){painted=frame;dome(current,'dome',path)}
 }
 // Both sides share the same horizontal coordinates and camera basis.
 function crossCeiling(up,x,y,z){
  const {yaw,pitch,bank}=pos;
  const rootReturn=!up&&path==='9';
  go(up?above[path]:under[path]);
  if(rootReturn){unlocked=true;progress=1;dome(current,'dome',path)}
  Object.assign(pos,{x,y:up?max(.001,y-H):min(H-.001,y+H),z,yaw,pitch,bank})
 }
 function passOpening(up,done){
  const pitch=up?half:-half;
  glide({x:0,z:0,pitch,bank:0},.54,()=>{
   glide({y:up?H-.001:.001},up?.92:.53,()=>{
    crossCeiling(up,0,up?H:0,0);
    glide({y:E},up?.53:.92,()=>glide({pitch:0,yaw:up?angle(1):entryYaw(path)},.76,done))
   })
  })
 }
 function travel(i,done){
  if(isUpper(path)&&i===0)return passOpening(false,done);
  if(isUpper(i))return String(i)===above[path]&&openAbove()?passOpening(true,done):undefined;
  const leaving=i===0,digit=leaving?+path.slice(-1):i;
  if(leaving?!path:!room360(path+i))return;
  const a=angle(digit),b=PI+a;
  const edge=leaving?{x:0,y:0,z:0,yaw:b,pitch:-half}:{x:R*sin(a),y:E,z:R*cos(a),yaw:a,pitch:0};
  glide({...edge,bank:0},.78,()=>{
   cross(digit,0,0,leaving?-.01:.01,leaving);
   glide(path==='777'?{x:3.7,z:0,y:E,yaw:angle(6)-.28,pitch:0,bank:0}:{x:0,y:E,z:0,pitch:0},.68,done)
  })
 }
 function advance(dt){
  animateDome(dt);
  if(motion){
   const m=motion,t=ease(min(1,(m.time+=min(dt,.06))/m.duration));
   for(const k in m.delta)pos[k]=m.start[k]+m.delta[k]*t;

   dirty=true;
   if(m.time>=m.duration){motion=null;m.done?.()}
   return
  }
  if(pos.bank){
   // Roll back to level as we leave the threshold, not during the crossing.
   const weight=levelWeight();
   if(!weight)return;
   // Cap the roll rate, leaving yaw and pitch entirely in the user's hands.
   pos.bank-=clamp(pos.bank*2.6,-1.45,1.45)*min(dt,.14)*weight;
   if(abs(pos.bank)<.001)pos.bank=0;
   dirty=true
  }
  if(!tilt)return;
  tilt=max(0,tilt-dt);pos.pitch=half*ease(tilt/.58);dirty=true
 }
 function settle(){motion=null;tilt=0;retrace=false;reverseStart=null}
 // Rotate in screen space at the poles and on a banked horizon. Changing
 // only yaw at the zenith would spin the view instead of panning it.
 function turn(dx,dy){
  settle();dirty=true;
  const {pitch:p,bank:b}=pos;
  const local=max(ease(clamp((abs(p)-.7)/.6,0,1)),ease(clamp(abs(b)/.6,0,1)));
  pos.yaw+=dx*(1-local);
  if(!local&&abs(p+dy)<half){pos.pitch+=dy;return}
  const a=pos.yaw,c=cos(dx*local),s=sin(dx*local);
  const cosP=cos(p),sinP=sin(p),cb=cos(b),sb=sin(b);
  // Horizontal turn around screen up, then pitch about the new right.
  const side=s*cb*cos(dy)-sb*sin(dy),up=s*sb*cos(dy)+cb*sin(dy),f=c*cos(dy);
  const [x,y,z]=point(a,side,f*sinP+up*cosP,f*cosP-up*sinP);
  const [rx,ry,rz]=point(a,c*cb,c*sb*cosP-s*sinP,-s*cosP-c*sb*sinP);
  const span=Math.hypot(x,z);
  pos.pitch=Math.atan2(y,span);
  pos.yaw=span<1e-7?a:Math.atan2(x,z);
  const [flat,front]=project(rx,rz,pos.yaw);
  pos.bank=Math.atan2(ry*cos(pos.pitch)-front*sin(pos.pitch),flat);
  if(abs(pos.bank)<1e-6)pos.bank=0
 }
 function point(a,u,h,d){
  return [u*cos(a)+d*sin(a),h,d*cos(a)-u*sin(a)]
 }
 function cross(i,u,h,d,leaving){
  const a=angle(i),b=PI+a;
  const [side,along]=project(sin(pos.yaw)*cos(pos.pitch),cos(pos.yaw)*cos(pos.pitch),leaving?b:a);
  const up=sin(pos.pitch);
  const [x,y,z]=leaving?point(a,u,E-h,R+d):point(b,u,d,-h);
  const [vx,vy,vz]=leaving?point(a,side,-along,up):point(b,side,along,-up);
  const horizontal=Math.hypot(vx,vz);
  // Carry the camera's right vector as well as its gaze. Yaw alone is
  // indeterminate at the zenith and could turn a slanted view upside down.
  const yaw=horizontal<1e-6?b:Math.atan2(vx,vz),pitch=Math.atan2(vy,horizontal);
  const c=cos(pos.bank),s=sin(pos.bank),p=pos.pitch,q=pos.yaw;
  const [right,depth]=project(c*cos(q)-s*sin(q)*sin(p),-c*sin(q)-s*cos(q)*sin(p),leaving?b:a);
  const [rx,ry,rz]=leaving?point(a,right,-depth,s*cos(p)):point(b,right,depth,-s*cos(p));
  const [flat,front]=project(rx,rz,yaw);
  const bank=Math.atan2(ry*cos(pitch)-front*sin(pitch),flat);
  go(leaving?path.slice(0,-1):path+i);
  Object.assign(pos,{x,y,z,yaw,pitch,bank:abs(bank)<1e-6?0:bank})
 }
 // Slide parallel to the facing wall without changing depth or crossing an arch.
 function pan(dx,dy){
  settle();
  let low=-Infinity,high=Infinity;
  const vx=cos(pos.yaw),vz=-sin(pos.yaw);
  for(let j=0;j<8;j++){
   const normal=sin(j*A)*vx+cos(j*A)*vz;
   const margin=max(0,R-.1-project(pos.x,pos.z,j*A)[1]);
   if(normal>1e-6)high=min(high,margin/normal);
   if(normal< -1e-6)low=max(low,margin/normal)
  }
  const step=clamp(dx,low,high);
  pos.x+=vx*step;pos.z+=vz*step;
  pos.y=clamp(pos.y+dy,.16,H-.33);dirty=true
 }
 function walk(f,s,r,t,dt,speed=1){
  if(motion&&(f||s||r||t))settle();
  // Immediately reversing a click retraces its approach, including the
  // automatic tilt. A manual look or a new course cancels this shortcut.
  const reversing=retrace&&f<0&&!s&&!r&&!t;
  if(r||t)turn(r*dt*1.65,t*dt*1.35);
  if(!reversing){retrace=false;reverseStart=null}
  dirty=true;
  if(!f&&!s)return;
  const m=3.55*dt*speed/max(1,Math.hypot(f,s)),a=pos.yaw;
  if(reversing){
   tilt=0;
   if(reverseStart===null)reverseStart=pos.pitch;
   pos.pitch=reverseStart+(half-reverseStart)*ease(clamp(1-(pos.y+m*f)/E,0,1))
  }
  const forward=reversing?0:f*cos(pos.pitch)-s*sin(pos.bank)*sin(pos.pitch);
  const side=s*cos(pos.bank);
  const x=pos.x+m*(forward*sin(a)+side*cos(a)),z=pos.z+m*(forward*cos(a)-side*sin(a));
  const y=pos.y+m*(reversing?f:f*sin(pos.pitch)+s*sin(pos.bank)*cos(pos.pitch));
  const radial=Math.hypot(x,z);
  if(openAbove()&&radial<portal&&y>=H){crossCeiling(true,x,y,z);return}
  if(isUpper(path)&&radial<portal&&y<=0){crossCeiling(false,x,y,z);return}
  if(path&&radial<floorRadius()){
   if(y<=0){
    const [u,h]=project(x,z,entryYaw(path));
    cross(+path.slice(-1),u,h,min(-.002,y),true);
    return
   }
   pos.y=min(y,openAbove()&&radial<portal?H:H-.33)
  }else pos.y=clamp(y,.16,openAbove()&&radial<portal?H:H-.33);
  const {i,u,v}=room(x,z);
  const h=pos.y-E;
  const inArch=Math.hypot(u,max(0,pos.y-spring))<archWidth-.035;
  if(!room360(path+i)){
   if(v>=R-.31){
    if(inArch&&forward>.01&&cos(a-angle(i))>.4)return path+i;
    return
   }
  }else if(v>=R){
   if(inArch){
    // The corners of the rectangular side converge on the circular rim.
    const scale=min(1,(hole-.01)/max(.001,Math.hypot(u,h)));
    cross(i,u*scale,h*scale,max(.002,v-R),false)
   }
   return
  }else if(v>R-.12&&!inArch)return;
  pos.x=x;pos.z=z
 }
 function program(v,f){
  let p=gl.createProgram();
  for(let [k,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,'precision highp float;\n'+f]]){
   let sh=gl.createShader(k);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
  gl.bindAttribLocation(p,0,'point');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p
 }
 const sky=gl&&program('attribute vec2 point; varying vec2 ray;uniform vec2 field,bank; void main(){vec2 p=point*field;ray=mat2(bank.x,bank.y,-bank.y,bank.x)*p;gl_Position=vec4(point,.99,1.);}',
 'varying vec2 ray;uniform vec4 gaze;uniform sampler2D img;void main(){float y=ray.y*gaze.w+gaze.z;float z=gaze.w-ray.y*gaze.z;vec2 uv=vec2(fract(.25+gaze.x+atan(ray.x,z)*.15915494),.5-atan(y,length(vec2(ray.x,z)))*.31831);uv.y=clamp(uv.y,0.,.5);gl_FragColor=vec4(texture2D(img,uv).rgb*.96,1.);}');
 const scene=gl&&program('attribute vec3 point;attribute vec2 uv;varying vec2 st;varying vec3 rel;uniform vec3 eye;uniform vec4 spin;uniform vec2 field,bank;uniform float flip;void main(){vec3 p=point*vec3(1.,flip<0.?-1.:1.,1.)-eye;if(flip< -1.5)p.y+=10.8;rel=p;float x=p.x*spin.y-p.z*spin.x;float z=p.z*spin.y+p.x*spin.x;float y=p.y*spin.w-z*spin.z;float d=z*spin.w+p.y*spin.z;gl_Position=vec4((x*bank.x+y*bank.y)/field.x,(y*bank.x-x*bank.y)/field.y,d*1.00004-.0016,d);st=uv;}',
 `varying vec2 st;
 varying vec3 rel;
 uniform sampler2D img,cosmos,dial,opening;
 uniform vec4 aperture;
 uniform float ground,flip,rimRadius,mirrorSize;
 uniform vec3 eye;
 uniform vec4 gate;
 uniform float gateLight;
 void main(){
  // Only the rays which pass through the actual alpha cutout can see
  // the neighbouring shell. Use the same wall UVs as the near room.
  if(aperture.z>0.){
   float d=dot(rel.xz,aperture.xy);
   if(d<=0.)discard;
   vec3 p=eye+rel*(aperture.z/d);
   vec2 uv=vec2(.5+dot(p.xz,vec2(aperture.y,-aperture.x))/${2*W},1.-p.y/${H});
   if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.||texture2D(opening,uv).a>=.04)discard;
  }
  if(abs(flip)>1.5){
   if(rel.y<=0.)discard;
   vec2 at=eye.xz+rel.xz*((5.4-eye.y)/rel.y);
   if(dot(at,at)>.752 || (flip>0.)==(dot(at,at)<mirrorSize))discard;
  }
  vec4 c=texture2D(img,st);
  // Reflections belong to the solid annulus only. Leave the centre's
  // depth untouched for the geometry on the other side.
  if(rimRadius>0. && (flip<0. || ground>0.) && rel.y<0.){
   vec2 q=eye.xz-rel.xz*(eye.y/rel.y);
   if(dot(q,q)<rimRadius*rimRadius)discard;
  }
  if(c.a<.04){
   if(gate.z<=0.)discard;
   // Reproject the ray into the next room. Sample its ceiling at its
   // physical distance, and the stars at infinity.
   vec2 xy=vec2((st.x-.5)*${2*W},(1.-st.y)*${H}-${E});
   vec2 slope=(xy-gate.xy)/gate.z;
   vec2 tc=vec2(.5)+vec2(1.,-1.)*(xy+${H}*slope)/${2*radius};
   if(all(greaterThanEqual(tc,vec2(0.)))&&all(lessThanEqual(tc,vec2(1.)))){
    vec4 mapColor=texture2D(dial,tc);
    if(mapColor.a>.04){gl_FragColor=vec4(mapColor.rgb*mix(.5,1.,gateLight),1.);return;}
   }
   vec2 uv=vec2(fract(gate.w+atan(slope.x,-slope.y)*.15915494),atan(length(slope))*.31830989);
   gl_FragColor=vec4(texture2D(cosmos,uv).rgb*(.96*gateLight),1.);
   return;
  }
  float fade=smoothstep(6.,28.,length(rel));
  vec3 rgb=mix(c.rgb,vec3(.027,.061,.112),fade*.66);
  if(aperture.z>0.)rgb*=mix(.68,1.,aperture.w);
  if(flip< -1.5)rgb*=vec3(.82,.9,.98);
  else if(flip<0.)rgb*=.62;
  if(ground>0.)c.a=mix(.95,.55,pow(1.-abs(normalize(rel).y),1.3));
  gl_FragColor=vec4(rgb,c.a);
 }`);
 function pack(values){if(!gl)return values;let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);return b}
 const screen=pack([-1,-1,1,-1,-1,1,1,1]);
 const loc=(p,n)=>gl.getUniformLocation(p,n),uv=gl&&gl.getAttribLocation(scene,'uv');
 function upload(k,c,tex){
  if(!gl){tex[k]={w:c.width,h:c.height,data:new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)};return}
  if(!tex[k])tex[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex[k]);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  if(!(c.width&(c.width-1))&&!(c.height&(c.height-1))){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 }
 function art(k,w,h,fn,target=tex){
  const c=document.createElement('canvas');
  // The floor spans 16 units. Keep full resolution at the origin and
  // downsample the copies inside the smaller rooms to bound upload time.
  const f=k.startsWith('show')&&exhibits[target.code+k.at(-1)]?.page&&gl?2:k==='floor'&&target.code ? .5 :
   (!gl&&h===1024) ? .625 : k[0]==='b'&&target.code ? .625 : 1;
  c.width=w*f;c.height=h*f;
  const g=c.getContext('2d');g.scale(f,f);g.textAlign='center';fn(g,w,h);
  upload(k,c,target);c.width=c.height=1;
  if((above[path]===target.code&&!!target.code)||target===tex||target===current||target===parentRoom||views.some(v=>v.code===target.code))dirty=true
 }
 function quad(k,a,l,r,b,t,z,z2=z,hit=null){
  const world=(x,y,d,u,v)=>[x*cos(a)+d*sin(a),y,d*cos(a)-x*sin(a),u,v];
  const q=[world(l,b,z,0,1),world(r,b,z2,1,1),world(l,t,z,0,0),world(r,t,z2,1,0)];
  mesh(k,q.flat());if(hit)tags.push({a,l,r,b,t,z,z2,hit})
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
 function graffiti(g){
  g.save();g.translate(188,-563);g.rotate(.34);g.scale(.53,.59);g.globalAlpha=.79;g.translate(-139,-83);
  g.lineCap='round';g.lineJoin='round';
  // Alter Espacio
  const lines=[
   [40,80,58,48,83,11,104,9,92,28,87,65,94,78],
   [44,58,68,48,92,44,112,43],
   [109,62,121,45,148,1,134,10,123,16,101,74,119,68,132,63,141,49,145,41],
   [164,14,151,31,122,85,157,62],
   [131,37,144,35,169,32,182,29],
   [154,57,172,55,187,34,173,37,156,41,146,78,177,61,190,54,196,40,197,37],
   [198,37,197,45,193,52,190,61,203,40,210,30,223,38],
   [81,82,48,75,10,117,55,106,22,115,-2,161,68,131],
   [69,131,90,120,57,117,88,103,103,97,63,91,68,104,71,111,107,118,73,136],
   [110,95,101,111,93,136,84,159],
   [101,113,131,67,151,110,102,127],
   [169,97,163,78,122,126,144,123,153,121,163,101,169,95],
   [169,95,148,138,177,119,184,111],
   [204,94,202,79,173,111,183,119,190,124,205,111,212,104],
   [221,87,202,124,220,119,231,103],
   [229,71,228,72,227,73,226,75],
   [249,87,230,84,217,128,244,111,268,89,243,76,242,92,242,105,268,98,276,85],
   [43,155,101,136,195,122,274,121,249,124,239,127,215,136]
  ];
  let seed=877;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let i=0;i<210;i++){
   g.fillStyle=i%3?'#51ebef88':'#ffecb29c';
   const x=rand()*270,y=rand()*160;
   g.fillRect(x,y,rand()*2.6,rand()*2.6)
  }
  for(const [width,off,ink] of [[13,3,'#00111f'],[8,2,'#10b0bf'],[5,0,'#ffefbf']]){
   g.save();g.translate(off,off);g.strokeStyle=ink;
   for(const [x,y,...p] of lines){
    g.beginPath();g.moveTo(x,y);
    for(let j=0;j<p.length;j+=6)g.bezierCurveTo(...p.slice(j,j+6));
    g.lineWidth=width+rand();g.stroke()
   }
   g.restore()
  }
  g.fillStyle='#59eaf2';
  for(const [x,y,h] of [[93,77,11],[144,126,25],[183,130,14],[242,123,28],[57,152,10]]){
   g.fillRect(x,y,1.7,h);g.beginPath();g.arc(x+.8,y+h,1.7,0,2*PI);g.fill()
  }
  g.restore()
 }
 const floor24Dur=[2000,160,160,160,160,100,200,200,100,100,200,200,3000];
 // Walk each frame forward then backward without duplicating the endpoints.
 const floor24Order=[...floor24Dur.keys(),...Array.from({length:floor24Dur.length-2},(_,i)=>floor24Dur.length-2-i)];
 const floor24Total=floor24Order.reduce((sum,frame)=>sum+floor24Dur[frame],0);
 const floor24Fade=4000,floor24Rest=20000;
 const floor24Cycle=floor24Fade+floor24Total+floor24Fade+floor24Rest;
 // The first and last image is a quiet resting pose. Fade into it, play
 // the original timing, then fade back to the unmarked floor and rest.
 function floor24State(elapsed){
  const time=elapsed%floor24Cycle;
  const smooth=t=>t*t*(3-2*t);
  if(time<floor24Fade)return [0,smooth(time/floor24Fade)];
  if(time<floor24Fade+floor24Total){
   let t=time-floor24Fade,index=0;
   while(index<floor24Order.length-1&&t>=floor24Dur[floor24Order[index]]){t-=floor24Dur[floor24Order[index]];index++}
   return [floor24Order[index],1]
  }
  if(time<floor24Fade+floor24Total+floor24Fade)return [0,1-smooth((time-floor24Fade-floor24Total)/floor24Fade)];
  return [0,0]
 }
 let floor24Atlas=null,floor24Frame=-1,floor24Opacity=0,floor24Start=0;
 function loadFloor24(){if(floor24Atlas)return;floor24Atlas=new Image();
  floor24Atlas.onload=()=>{floor24Frame=-1;dirty=true};
  floor24Atlas.src='/inmersion/galerias/24-atlas.webp'}
 function updateFloor24(){
  if(path!=='24'||document.hidden||!floor24Atlas?.naturalWidth)return;
  const [frame,alpha]=floor24State(Math.max(0,performance.now()-floor24Start));
  // Quantize the slow opacity ramp to 40 steps, avoiding needless texture
  // uploads during the long fully invisible pause or unchanged frames.
  const opacity=Math.round(alpha*40)/40;
  if(frame===floor24Frame&&opacity===floor24Opacity)return;
  floor24Frame=frame;floor24Opacity=opacity;floorArt(current)
 }
 function floorArt(target){
  const path=target.code;
  art('floor',2048,2048,(g,w)=>{
  g.fillStyle='#061321';g.fillRect(0,0,w,w);g.translate(1024,1024);
  for(let j=0;j<8;j++){
   let i=order[j];g.save();g.rotate(-j*A);
   for(let x of [-109,-102,102,109]){g.fillStyle='#cda764';g.fillRect(x,270,1,500)}
   for(let h=300;h<770;h+=35){g.fillStyle='#38526b';g.fillRect(-107,h,214,1)}
   glow(g,0,370,150,hue(i)+'58');glow(g,0,690,104,hue(i)+'75');
   g.scale(1,-1);title(g,''+i,0,-231,34,46);g.restore()
  }
  for(let r of [217,260,265,269,520,685])circle(g,0,0,r,r===265?'#5de3ff':'#c08d4f',r===265?3:1.6);
  if(path==='24'){
   loadFloor24();
   if(floor24Atlas?.naturalWidth&&floor24Opacity>0){
    const n=Math.max(0,floor24Frame);
    g.save();g.globalAlpha=floor24Opacity;g.rotate(-entryYaw(path));g.translate(0,561.5);g.rotate(PI);g.drawImage(floor24Atlas,(n%4)*696,Math.floor(n/4)*400,696,400,-455,-261.5,910,523);g.restore()
   }
  }
  const color=hue(+path.slice(-1));
  glow(g,0,0,213,color+'40');rim(g,0,0,183,color);
  g.fillStyle='#030e1d';g.beginPath();g.arc(0,0,180,0,PI*2);g.fill();
  // The floor UVs run along +Z. Looking down reverses the vertical axis.
  g.rotate(-entryYaw(path));g.scale(1,-1);
  if(path){
   for(let j=0;j<4;j++){
    g.rotate(half);g.fillStyle='#03101f';g.fillRect(-35,-220,70,24);title(g,path+'0',0,-201,22,66,color)
   }
   if(isUpper(path))circle(g,0,0,portal*128,'#ffdf99',4);
   if(path===String.fromCharCode(51,54))graffiti(g)
  }else title(g,'Ø',0,31,119,140,'#ffdfa1')
 },target)}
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
 let finance779=null;
 function loadFinance779(){if(finance779)return;finance779=new Image();
  finance779.onload=()=>{const target=rooms.get('77');if(target)dome(target,'dome','77');dirty=true};
  finance779.src='/inmersion/galerias/779.webp'}
 function dome(target,key,prefix){art(key,768,768,(g,w,h)=>{
  const color=hue(+prefix.slice(-1));
  g.translate(384,384);
  if(key==='dome'&&prefix&&!isUpper(prefix))g.rotate(-angle(+prefix.slice(-1)));
  function orbit(level){
   const r=340;
   g.fillStyle='#051328';g.beginPath();g.arc(0,0,r,0,2*PI);g.fill();
   glow(g,0,0,r,color+'39');rim(g,0,0,r,color);
   for(const radius of [164,174,206,312])circle(g,0,0,radius,'#eec48788',2);
   for(let j=0;j<8;j++){
    const offset=isUpper(prefix)?0:prefix?order.indexOf(+prefix.slice(-1)):0;
    const i=order[(j+offset)%8],x=-sin(j*A)*256,y=-cos(j*A)*256;
    circle(g,x,y,55,hue(i),2);glow(g,x,y,54,hue(i)+'49');
    title(g,level?i:short(prefix+i),x,y+14,43,94,hue(i))
   }
   if(key==='dome'){
    g.save();g.globalCompositeOperation='destination-out';g.fillStyle='#000';
    g.beginPath();g.arc(0,0,163,0,PI*2);g.fill();g.restore()
    const amount=above[prefix]&&prefix===path?opening():prefix==='29'?ease(photoLevel):0;
    if(amount>0){
     circle(g,0,0,165,prefix==='29'?'#64dbff':'#ffdf99',4);
     if(prefix==='29'&&portrait?.naturalWidth){
      g.save();g.beginPath();g.arc(0,0,163*amount,0,2*PI);g.clip();
      g.drawImage(portrait,portrait.naturalWidth*.258,portrait.naturalHeight*.142,portrait.naturalWidth*.419,portrait.naturalHeight*.579,-164,-164,328,328);g.restore()
     }
     if(amount===1)return;
     g.scale(1-amount,1-amount)
    }
   }
   if(key==='dome'&&prefix==='77'){
    loadFinance779();
    if(finance779?.naturalWidth){
     g.save();g.beginPath();g.arc(0,0,162,0,2*PI);g.clip();
     g.fillStyle='#061321';g.fillRect(-162,-162,324,324);
     const size=Math.min(300/finance779.naturalWidth,205/finance779.naturalHeight),w=finance779.naturalWidth*size,h=finance779.naturalHeight*size;
     g.drawImage(finance779,-w/2,-h/2-13,w,h);
     title(g,'779',0,105,32,128,'#ffe8b7');g.restore();return
    }
   }
   g.save();g.shadowColor='#000';g.shadowBlur=10;
   title(g,short(prefix+'9'),0,28,80,244,color);g.restore()
  }
  orbit(0)
 },target)}
 function plaque(target,i){
  const path=target.code;
  art('label'+i,768,300,(g,w,h)=>{
  const address=path+i,color=address==='1481'?'#f5ce78':hue(i);
  g.fillStyle='#020b19e8';g.fillRect(0,0,w,h);
  for(let y of [5,h-6]){g.fillStyle=color;g.fillRect(0,y,w,2)}

  if(address==='1481'){
   title(g,address,384,95,92,460,color);
   title(g,'Justicia de frente',384,164,57,600,'#fff0c6');
   title(g,en?'SHORT FILM · OFFICIAL SELECTION':'CORTOMETRAJE · SELECCIÓN OFICIAL',384,219,26,650,color,'system-ui');
   title(g,'FESTIVAL MULTIVERSOS 2026',384,269,32,650,color);return
  }
  if(address==='148'||address==='427'){
   title(g,address,384,118,120,670,color);
   title(g,'Øid Mortales',384,202,66,710,'#fff0d4');
   title(g,address==='427'?(en?'Animation':'Animación'):'La gauchesca futurista',384,263,40,680,'#fff0d4');return
  }
  title(g,short(address),384,126,132,685,color);
  title(g,(exhibits[address]?.invitation||exhibits[address]?.board)?exhibits[address].title:describe(address),384,207,55,724,'#fff0d4');
  title(g,address==='121'?'1n1 · HISTORIETAS':address==='1156'||address==='156'?(en?'MUSICAL THEATRE':'TEATRO MUSICAL'):address==='116'?(en?'OPERA AND BALLET':'ÓPERA Y BALLET'):address==='866'?'YOUTUBE ↗':address==='1121'?(en?'POEM':'POEMA'):address==='123'?(en?'ILLUSTRATED BOOK':'LIBRO ILUSTRADO'):address==='1131'?(en?'ESSAY':'ENSAYO'):address==='111'||address==='17'?'':!room360(address)?(en?'EXHIBIT':'MUESTRA'):(en?'FLOOR  ':'PISO  ')+address+'0',384,268,32,650,'#b9dae2','system-ui')
 },target)}
 let exhibits={};
 const covers=new Map(), paintedInvitations=new WeakMap();
 // Poster pixels and the playing iframe occupy exactly the same wall quad.
 const filmArea=portrait=>portrait?[222,175,324,576]:[54,235,660,371];
 // Distance to the centre of this particular screen, independent of yaw.
 function filmGain(i,portrait){
  const [,t,,h]=filmArea(portrait);
  const [x,y,z]=point(angle(i),0,3.92*(1-(t+h/2)/896),R+.11);
  const d=Math.hypot(x-pos.x,y-pos.y,z-pos.z);
  return 1-ease(clamp((d-1.6)/7.7,0,1))
 }
 function filmPlane(i,portrait,w,h){
  if(!order.includes(i)||room360(path+i))return null;
  const a=angle(i),[l,t,width,height]=filmArea(portrait);
  const [fx,fy]=fields(w/h);
  // Keep homogeneous depth. CSS clips the plane at the eye, even when
  // only one corner is still on screen as the visitor turns away.
  function vertex(u,v){
   const [x,y,z]=point(a,3.38*(u/768-.5),3.92*(1-v/896),R+.11);
   const [side,front]=project(x-pos.x,z-pos.z,pos.yaw);
   const [up,d]=project(y-pos.y,front,pos.pitch);
   const [dx,dy]=project(side,up,-pos.bank);
   return [w*.5*(d+dx/fx),h*.5*(d-dy/fy),0,d]
  }
  const o=vertex(l,t),right=vertex(l+width,t),down=vertex(l,t+height);
  const corners=[o,right,down,vertex(l+width,t+height)];
  if(corners.every(p=>p[3]<.025)||corners.every(p=>p[0]<0)||corners.every(p=>p[1]<0)||
     corners.every(p=>p[0]>w*p[3])||corners.every(p=>p[1]>h*p[3]))return null;
  const edge=(v,n)=>v.map((x,j)=>(x-o[j])/n);
  return [...edge(right,portrait?360:640),...edge(down,portrait?640:360),0,0,1,0,...o]
 }
 // undefined means that the catalogue or server has not confirmed this wall.
 const wallMessages=new Map();
 function setWallMessage(code,message){
  if(message===undefined)wallMessages.delete(code);else wallMessages.set(code,message);
  const target=rooms.get(code.slice(0,-1));
  if(target)refresh(target,+code.at(-1))
 }
 function letter(g,code,note,ink){
  g.strokeStyle=ink+'99';g.lineWidth=2;g.strokeRect(47,88,674,720);
  const mural=code==='8366';
  if(mural){
   title(g,'Mural de mensagens',384,173,50,620,'#fff1d4');
   title(g,'Um espaço para compartilhar',384,230,32,620,ink);
   const essence=['A essência da nossa disciplina','é simples: compreender o templo','do corpo através do movimento','e construir um diálogo corporal','saudável e enriquecedor com o outro.'];
   essence.forEach((line,n)=>title(g,line,384,305+n*42,35,610,'#fff5dc'));
   g.strokeStyle=ink+'55';g.lineWidth=1.5;g.beginPath();g.moveTo(194,512);g.lineTo(574,512);g.stroke();
   if(!note){
    title(g,'✎',384,586,66,260,ink);
    title(g,'Deixe sua mensagem',384,653,43,600,'#fff1d4');
    title(g,'TOQUE NO MURAL',384,747,26,560,ink,'system-ui');return
   }
  }else{
   title(g,code,384,191,74,470,ink);
   if(!note){
    title(g,'✎',384,416,112,260,ink);
    title(g,en?'Leave a message':'Dejá un mensaje',384,549,53,600,'#fff1d4');
    title(g,en?'TOUCH THE WALL':'TOCÁ LA PARED',384,730,26,560,ink,'system-ui');return
   }
  }
  const lines=[''];g.font=(mural?'34':'44')+'px Georgia';
  for(const word of note.body.split(/\s+/u)){
   const line=[lines.at(-1),word].filter(Boolean).join(' ');
   if(lines.at(-1)&&g.measureText(line).width>586)lines.push(word);
   else lines[lines.length-1]=line
  }
  const size=Math.min(mural?34:44,Math.floor((mural?146:260)/lines.length));
  lines.forEach((line,n)=>title(g,line,384,(mural?615:453)+(n-(lines.length-1)/2)*(size+8),size,586,'#fff5dc'));
  title(g,'— '+(note.alias||(mural?'Anônimo':en?'Anonymous':'Anónimo')),384,mural?755:690,mural?27:31,575,ink);
 }
 function poster(target,i){
  const code=target.code+i,work=exhibits[code],ink=code==='1481'?'#f3ca73':hue(i);
  if(paintedInvitations.get(target)===code)paintedInvitations.delete(target);
  const coverKey=work?.plates?work.plate:code;
  for(const src of work?.plates||(work?.plate?[work.plate]:[])){
   const key=work.plates?src:code;
   if(covers.has(key))continue;
   const pic=new Image();covers.set(key,null);
   pic.onload=()=>{
    covers.set(key,pic);const targetRoom=rooms.get(target.code);
    if(targetRoom===current&&exhibits[code]?.invitation)poster(targetRoom,i);
    else if(targetRoom)refresh(targetRoom,i)
   };
   pic.onerror=()=>covers.delete(key);pic.src=src
  }
  const film=work?.film;
  if(film&&!covers.has(film)){
   const image=new Image();covers.set(film,null);
   image.crossOrigin='anonymous';
   image.onload=()=>{
    if(image.naturalWidth<200)return;
    covers.set(film,image);
    for(const room of rooms.values())if(room.code.length>=2){
     for(const n of order)if(exhibits[room.code+n]?.film===film)refresh(room,n)
    }
   };
   image.src=code==='1481'?'/images/multiversos/justicia-de-frente.png':'https://i.ytimg.com/vi/'+film+'/hqdefault.jpg'
  }
  art('show'+i,768,896,(g,w,h)=>{
   g.fillStyle='#050e1d';g.fillRect(0,0,w,h);
   glow(g,384,170,470,ink+'44');
   if(work?.lines){
    const lines=work.lines[work.index].split('\n');
    g.save();g.fillStyle='#fff1d4';g.textBaseline='middle';
    g.font=(lines.length===1?64:32)+'px Georgia,serif';
    lines.forEach((line,n)=>{
     const pair=lines.length===2;
     g.textAlign=pair?(n?'right':'left'):'center';
     g.fillText(line,pair?(n?713:55):384,448+(n-(lines.length-1)/2)*96,pair?580:654);
    });
    g.restore();return
   }
   if(work?.board){
    g.strokeStyle='#cfaf78';g.lineWidth=3;g.strokeRect(56,100,656,668);
    title(g,code,384,287,102,580,'#ffe8b7');
    const lines=code==='8147'?['Escribí qué canciones','querés que suenen el domingo']:[work.title];
    lines.forEach((line,n)=>title(g,line,384,436+n*61,48,606,'#fff1d4'));
    title(g,code==='8144'?'✎  Dejá tu mensaje':(en?'Open wall':'Abrir pared'),384,651,31,540,ink,'system-ui');return
   }
   if(work?.gaiaSignup){
    g.strokeStyle='#d7b476';g.lineWidth=3;g.strokeRect(56,99,656,698);
    title(g,'Tango no Gaia Apometria',384,235,40,610,'#f7dfb3');
    title(g,'Quer avisar que vem',384,387,49,610,'#fff1d4');
    title(g,'no domingo?',384,453,49,610,'#fff1d4');
    title(g,'Inscreva-se :)',384,582,58,610,ink);
    title(g,'TOQUE AQUI',384,741,28,610,ink,'system-ui');return
   }
   if(!work&&(code==='8366'||wallMessages.has(code))){letter(g,code,wallMessages.get(code),ink);return}
   if(isUpper(target.code)||work?.invitation||work?.plate){
    const pic=covers.get(coverKey);
    if(pic){
     const gaia=target.code==='836',hasSubtitle=gaia&&work?.subtitle,credit=work?.credit;
     if(work?.stack){
      const textPic=covers.get(work.plates[1]);
      const logoScale=Math.min(480/pic.naturalWidth,490/pic.naturalHeight),lw=pic.naturalWidth*logoScale,lh=pic.naturalHeight*logoScale;
      g.fillStyle='#050505';g.fillRect(42,110,684,660);g.strokeStyle='#d7b476';g.lineWidth=3;g.strokeRect(42,110,684,660);
      g.drawImage(pic,(w-lw)/2,160+(490-lh)/2,lw,lh);
      if(textPic){const ts=Math.min(620/textPic.naturalWidth,130/textPic.naturalHeight),tw=textPic.naturalWidth*ts,th=textPic.naturalHeight*ts;g.drawImage(textPic,(w-tw)/2,650+(95-th)/2,tw,th)}
      return
     }
     const scale=min((target.code==='29'||target.code==='19'||target.code==='759'||work?.invitation||code==='922'||code==='927'||['225','231','2388','892'].includes(code)||gaia?706:474)/pic.naturalWidth,(hasSubtitle||credit?575:708)/pic.naturalHeight);
     const pw=scale*pic.naturalWidth,ph=scale*pic.naturalHeight,x=(w-pw)/2,y=(hasSubtitle||credit?405:472)-ph/2;
     if(work?.matte){g.fillStyle=work.matte;g.fillRect(x,y,pw,ph)}
     g.strokeStyle='#d7b476';g.lineWidth=3;g.strokeRect(x-7,y-7,pw+14,ph+14);
     g.drawImage(pic,x,y,pw,ph);
     if(hasSubtitle){
      title(g,'Esta imagem foi compartilhada por',384,755,29,675,'#fff1d4');
      title(g,'nossa mestra diretora, Ruth Sanchez',384,795,29,675,'#fff1d4')
     }
     if(credit)title(g,credit,384,790,34,675,'#fff1d4');
     if(work?.invitation)paintedInvitations.set(target,code)
    }else title(g,work?.plate?'…':'Ø',384,490,100,385,'#c3a272');
    return
   }
   if(code==='7777'||code==='7772'){
    const pix=code==='7772';
    if(pix){
     title(g,'Pix  ·  Brasil',384,122,56,645,'#93eed8');
     title(g,'Valor livre  ·  Toque para copiar',384,817,29,680,'#fff1d4','system-ui')
    }
    const rows=pix?window.ut777.pix.rows:window.ut777.rows,step=Math.floor(604/(rows.length+8)),side=step*(rows.length+8);
    g.fillStyle='#fff';g.fillRect(384-side/2,468-side/2,side,side);
    g.fillStyle='#000';
    rows.forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='1')g.fillRect(384-side/2+(4+x)*step,468-side/2+(4+y)*step,step,step)});
    return
   }
   if(code==='732'){
    const gold='#ffd693',blue='#93e7ef';
    g.strokeStyle='#8bd9eb77';g.lineWidth=2;g.strokeRect(72,75,624,742);
    title(g,'Ø  360',384,193,82,530,gold);
    title(g,en?'PENDING TASKS':'PENDIENTES',384,274,47,550,blue,'system-ui');
    for(let n=0;n<3;n++){
     const y=390+n*98;
     g.strokeStyle=n===0?gold:blue;g.lineWidth=4;g.strokeRect(184,y-26,38,38);
     g.beginPath();g.moveTo(260,y-7);g.lineTo(585-n*47,y-7);g.stroke();
     if(n===0){g.beginPath();g.moveTo(188,y-13);g.lineTo(201,y);g.lineTo(232,y-38);g.stroke()}
    }
    title(g,en?'OPEN PANEL':'ABRIR PANEL',384,748,34,530,gold,'system-ui');return
   }
   if(code==='117')return;
   if(work?.intro&&!work.open){
    const warning=work.warning;
    const tint=warning?'#f0a983':ink;
    g.strokeStyle=tint;g.lineWidth=2;g.strokeRect(83,123,602,639);
    g.strokeStyle=tint+'66';g.strokeRect(91,131,586,623);
    title(g,warning?'!':'Ø',384,229,72,190,tint);
    title(g,work.title,384,307,44,530,'#fff2d9');
    if(work.byline&&!warning)title(g,work.byline,384,353,23,520,'#f5d6a4','system-ui');
    const lines=[''];
    for(const word of (warning?work.notice:work.intro).split(' ')){
     if((lines.at(-1)+' '+word).length>30)lines.push('');
     lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
    }
    const introCenter=work.byline&&!warning?503:485;
    lines.forEach((line,n)=>title(g,line,384,introCenter+(n-(lines.length-1)/2)*44,34,528,'#e7e3d9'));
    title(g,work.link?'YOUTUBE ↗':work.url?(warning?(en?'CONTINUE':'CONTINUAR'):(en?'READ':'LEER')):(en?'IN PROGRESS':'EN CONSTRUCCIÓN'),384,703,25,490,tint,'system-ui');
    return
   }
   if(work?.book){
    if(target===current)work.cover();const page=work.page;
    if(page){
     const scale=Math.min(564/page.width,698/page.height),w=page.width*scale,h=page.height*scale;
     g.fillStyle='#fff';g.fillRect(384-w/2,460-h/2,w,h);
     g.drawImage(page,384-w/2,460-h/2,w,h)
    }else{
     g.strokeStyle=ink;g.strokeRect(96,90,576,658);
     title(g,'Ø',384,320,90,180,ink);
     title(g,work.title,384,462,44,530,'#fff1ce')
    }
    if(page){
     for(const side of [-1,1]){
      const enabled=side<0?work.number>1:work.number<work.total;
      title(g,side<0?'‹':'›',384+side*324,489,105,90,enabled?ink:'#49505a')
     }
     title(g,work.number+' / '+work.total,384,859,28,600,ink,'system-ui')
    }else title(g,work.url?'…':code==='1132'?(en?'NOT WRITTEN YET':'POR ESCRIBIR'):(en?'SCRIPT PENDING':'GUION PENDIENTE'),384,844,26,650,ink,'system-ui');
    return
   }
   const portrait=!!work?.portrait;
   const frame=filmArea(portrait);
   title(g,code,384,portrait?137:178,portrait?68:89,420,ink);
   const cover=covers.get(film);
   if(cover&&code==='1481'){
    g.fillStyle='#090d19';g.fillRect(...frame);
    const h=frame[2]*cover.height/cover.width;
    g.drawImage(cover,frame[0],frame[1]+(frame[3]-h)/2,frame[2],h)
   }else if(cover){
    const cropH=cover.height*.75;
    const cropW=portrait?cropH*9/16:cover.width;
    g.drawImage(cover,(cover.width-cropW)/2,(cover.height-cropH)/2,cropW,cropH,...frame)
   }else if(work){
    crop(g,i,...frame);g.fillStyle='#05112898';g.fillRect(...frame);
    title(g,work.title,384,440,53,frame[2]-20,ink)
   }else{
    title(g,'Ø',384,470,149,244,ink)
   }
   g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(...frame);
   if(code==='1481'){
    for(const side of [-1,1]){
     g.save();g.translate(384,0);g.scale(side,1);
     g.strokeStyle='#daa44c';g.lineWidth=3;
     g.beginPath();g.moveTo(177,719);g.bezierCurveTo(325,560,325,365,193,222);g.stroke();
     for(let n=1;n<15;n++){
      const t=n/15,x=177+16*t+420*t*(1-t),y=719-497*t;
      for(const sign of [-1,1]){
       g.save();g.translate(x,y);g.rotate(Math.atan((436-840*t)/497)+sign*.68);
       g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-16,-20,0,-43);g.quadraticCurveTo(13,-23,0,0);
       g.fillStyle=sign===1?'#ffda83':'#ce9645';g.fill();g.restore()
      }
     }
     g.restore()
    }
    title(g,'Justicia de frente',384,805,47,630,ink);
    title(g,en?'OFFICIAL SELECTION · MULTIVERSOS 2026':'SELECCIÓN OFICIAL · MULTIVERSOS 2026',384,851,26,660,ink,'system-ui');return
   }
   const caption=work?.title||describe(code);
   const lines=[''];
   for(const word of caption.split(' ')){
    if((lines.at(-1)+' '+word).length>28&&lines.at(-1))lines.push('');
    lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
   }
   if(portrait)title(g,caption,384,799,35,650,'#fff1ce');
   else lines.slice(0,3).forEach((line,n)=>title(g,line,384,676+n*46,41,660,'#fff1ce'));
   title(g,film?'▶  VIDEO':work?(en?'VIEW WORK':'VER OBRA'):(en?'DISPLAY':'MUESTRA'),384,842,27,600,ink,'system-ui')
  },target)
 }
 function refresh(target,i){
  const key='show'+i;
  target.jobs.set(key,()=>poster(target,i))
 }
 function setExhibits(items){
  exhibits=items;
  for(const target of rooms.values())if(target.code.length>=2)for(const i of order){
   if(room360(target.code+i)&&target.code+i!=='121')continue;
   target.jobs.set('label'+i,()=>plaque(target,i));refresh(target,i)
  }
 }
 const connections={},interiors={};
 let below=[];
 const upper={code:'40',faces:[]},lower=[];
 function stackRooms(){
  for(const [k,,points] of facets){
   upper.faces.push([k,pack(points.map((v,i)=>i%5===1?v+H:v))]);
   if(k!=='dome')lower.push([k,pack(points.map((v,i)=>i%5===1?v-H:v))])
  }
  const base=[];
  for(const z of [-8,8])for(const x of [-8,8])base.push(x,-H,z,x/16+.5,z/16+.5);
  lower.push(['floor',pack(base)])
 }
 function mesh(key,values){facets.push([key,pack(values),values])}
 // A second, rotated view of the parent room sits underneath the aperture.
 // Reuse the same walls, labels and sky. Omit only the plane we came through.
 function connectParent(digit){
  const below=connections[digit]=[],a=angle(digit),b=PI+a;
  function beneath(key,values){
   const out=[];
   for(let j=0;j<20;j+=5){
    const [u,v]=project(values[j],values[j+2],a);
    out.push(...point(b,u,v-R,E-values[j+1]),values[j+3],values[j+4])
   }
   below.push([key,pack(out)])
  }
  for(const [k,,values] of facets){
   const i=+k.slice(-1);
   if(i===digit)continue;
   beneath(k,values)
  }
  // Cut the ceiling and floor at the octagon boundary.
  for(const i of order){
   const edge=(u,y)=>{
    const [x,,z]=point(angle(i),u,y,R);
    return [x,y,z,y ? .5+x/13:.5+x/16,y ? .18+z/37:.5+z/16]
   };
   for(const y of [0,H+.03]){
    const mid=[0,y,0,.5,y ? .18:.5];
    beneath(y?'sky':'floor',[...mid,...mid,...edge(-W,y),...edge(W,y)])
   }
  }
 }
 // Inverse of cross(): a point above the child's floor is beyond the
 // parent's door. The same polygon and texture are used after crossing.
 function connectChild(digit){
  const a=angle(digit),b=a+PI,shell=interiors[digit]=[];
  for(const [k,,vertices] of facets){
   if(k==='dome')continue; // already projected at its true depth in gateFor
   const out=[],plane=[];
   for(let n=0;n<20;n+=5){
    const [u,h]=project(vertices[n],vertices[n+2],b);
    const y=E-h,d=vertices[n+1];
    plane.push(u,y,d);
    out.push(...point(a,u,y,R+d),vertices[n+3],vertices[n+4])
   }
   shell.push([k,pack(out),plane])
  }
 }
 // Reject whole wall sections before submitting triangles. Projecting
 // their corners to the arch plane also works for a very oblique gaze.
 function windows(){
  const result=[],[fx,fy]=fields(innerWidth/innerHeight);
  const cp=cos(pos.pitch),sp=sin(pos.pitch),cr=cos(pos.bank),sr=sin(pos.bank);
  for(const digit of order){
   if(path+digit==='121'||!room360(path+digit))continue;
   const a=angle(digit),[u,v]=project(pos.x,pos.z,a),gap=max(.00001,R-v);
   // At large distances the entire view ends on the sky.
   const reach=1+H/gap;
   const dx=archWidth*reach+abs(u)*H/gap;
   const dy=max(E,spring+archWidth-E)*reach+abs(pos.y-E)*H/gap;
   if(max(dx,dy,(dx+dy)*Math.SQRT1_2)<R)continue;
   // Test the four corners against the view frustum before drawing a
   // second room. Only reject when all corners lie beyond the same plane.
   const c=cos(a-pos.yaw),s=sin(a-pos.yaw);
   let outside=31;
   for(const offset of [-archWidth,archWidth]){
    const side=(offset-u)*c+gap*s,front=gap*c-(offset-u)*s;
    for(const height of [0,spring+archWidth]){
     const up=(height-pos.y)*cp-front*sp,depth=front*cp+(height-pos.y)*sp;
     const sx=side*cr+up*sr,sy=up*cr-side*sr;
     outside&=(depth<=0?1:0)|(sx<-fx*depth?2:0)|(sx>fx*depth?4:0)|
       (sy<-fy*depth?8:0)|(sy>fy*depth?16:0)
    }
   }
   if(outside)continue;
   const faces=[];
   for(const [key,buf,plane] of interiors[digit]){
    if(key.startsWith('show')&&room360(path+digit+key.at(-1)))continue;
    let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
    for(let j=0;j<12;j+=3){
     const f=gap/(gap+plane[j+2]);
     const x=u+(plane[j]-u)*f,y=pos.y+(plane[j+1]-pos.y)*f;
     left=min(left,x);right=max(right,x);bottom=min(bottom,y);top=max(top,y)
    }
    if(top<=0||bottom>=spring+archWidth||left>=archWidth||right<=-archWidth)continue;
    faces.push([key,buf])
   }
   if(!faces.length)continue;
   const [x,y,z]=point(PI+a,u,-gap,E-pos.y);
   result.push({digit,a,gap,faces,x,y,z,code:path+digit,
    light:brightness(u,v),distance:Math.hypot(gap,u)})
  }
  return result
 }
 function brightness(u,d){
  return .27+.73*ease(clamp(d/R,0,1))*(1-ease(clamp((abs(u)-archWidth)/2.7,0,1)))
 }
 // Eye coordinates and sky longitude in each arch's own frame.
 function gateFor(k,other,flip){
  if(k[0]!=='a'||flip<0||viewCode(other)+k[1]==='121'||!room360(viewCode(other)+k[1]))return null;
  const a=angle(+k[1]);
  let {x,y,z}=pos;
  if(other&&other!==true)({x,y,z}=other);
  if(other===true&&isUpper(path))y+=H;
  else if(other===true){
   const b=entryYaw(path),[u,h]=project(x,z,b);
   [x,y,z]=point(b-PI,u,E-h,R+y)
  }
  const [u,d]=project(x,z,a);
  // Aperture brightness follows position, even while strafing or backing
  // away. The whole traversable width reaches full light at the threshold.
  const light=brightness(u,d);
  return [u,y-E,max(.00001,R-d),.25+(PI+a)/(2*PI),texture('b'+k[1],other),light]
 }

 // Each room owns only its inscriptions, floor, dial and eight views.
 // Walls, panorama and connection meshes are shared in both directions.
 const rooms=new Map();
 let current,parentRoom,predicted,peek,views=[],pending=false,skipped=0;
 function prepare(code){
  if(rooms.has(code))return rooms.get(code);
  const target={code,jobs:new Map()},jobs=target.jobs;
  rooms.set(code,target);
  jobs.set('dome',()=>dome(target,'dome',code));
  jobs.set('floor',()=>floorArt(target));
  const start=max(0,order.indexOf(+code.slice(-1)));
  for(const offset of [4,3,5,2,6,1,7,0]){
   const i=order[(start+offset+8)%8];
   jobs.set('label'+i,()=>plaque(target,i));
   if(!room360(code+i)||code+i==='121')refresh(target,i);
   else jobs.set('b'+i,()=>dome(target,'b'+i,code+i))
  }
  return target
 }
 function selectRoom(){
  parentRoom=prepare(isUpper(path)?under[path]:path.slice(0,-1));current=prepare(path);
  upper.code=above[path]||'40';
  if(path==='29')loadPortrait();
  if(path==='24'){floor24Start=performance.now();floor24Frame=-1;floor24Opacity=0;loadFloor24()}
  for(const i of order)if(exhibits[path+i]?.book)refresh(current,i);
  below=isUpper(path)?lower:connections[path.slice(-1)]||[];
  predicted=peek=null;views=[]
 }
 function texture(k,other=false){
  const target=other===true?parentRoom:other?rooms.get(other.code):current;
  if(!target)return tex[k]||(k.startsWith('show')?tex.panel:tex.clear);
  // A direct jump or sudden change of course never waits for generation.
  // Blank labels are preferable to showing the wrong room's numbers.
  return tex[k]||target[k]||(k==='floor'?rooms.get('').floor:
   k==='dome'?rooms.get(target.code.slice(0,-1))?.['b'+target.code.slice(-1)]:
   k.startsWith('show')?tex.panel:null)||tex.clear
 }
 function nextRoom(){
  if(above[path]&&(unlocked||progress>0))return prepare(above[path]);
  const {i,v}=room(pos.x,pos.z);
  const digit=v>.85?i:order[(Math.round(pos.yaw/A)%8+8)%8];
  return room360(path+digit)?prepare(path+digit):null
 }
 function runOne(target){
  const [key,paint]=target.jobs.entries().next().value;
  target.jobs.delete(key);paint()
 }
 // One upload per frame at most. Resolve the destination again when the
 // browser actually grants idle time so a turn cancels stale work.
 function schedule(){
  predicted=nextRoom();
  const side=views.find(view=>view.code!==predicted?.code);
  peek=side?prepare(side.code):null;
  if(pending)return;
  if(!current.jobs.size&&!parentRoom.jobs.size&&!predicted?.jobs.size&&!peek?.jobs.size&&rooms.size<=4&&
     (!details.length||inMotion))return;
  pending=true;
  const step=deadline=>{
   pending=false;
   if(deadline&&!deadline.didTimeout&&deadline.timeRemaining()<3&&skipped++<2)return;
   skipped=0;
   if(rooms.size>4){
    for(const [code,target] of rooms){
     if(!code||target===current||target===parentRoom||target===predicted||target===peek)continue;
     rooms.delete(code);
     if(gl)for(const [key,value] of Object.entries(target))
      if(key!=='jobs'&&key!=='code')gl.deleteTexture(value);
     break
    }
   }
   const target=[current,parentRoom,predicted,peek].find(t=>t?.jobs.size);
   if(target)runOne(target);
   else if(details.length&&!inMotion)details.shift()()
  };
  if(typeof requestIdleCallback==='function')requestIdleCallback(step,{timeout:48});
  else setTimeout(()=>step(null),0)
 }
 const details=[];
 function construct(){
  art('sky',64,32,g=>{g.fillStyle='#061323';g.fillRect(0,0,64,32)});
  for(let j=0;j<8;j++){
   let a=j*A,i=order[j];arch(i);
   quad('a'+i,a,-W,W,0,H,R,R,i);
   quad('label'+i,a,-1.62,1.62,3.89,5.13,R-.025);
   quad('show'+i,a,-1.69,1.69,0,3.92,R+.11)
  }
  const r=radius;
  mesh('dome',[r,H,-r,0,1,-r,H,-r,1,1,r,H,r,0,0,-r,H,r,1,0]);
  art('clear',2,2,()=>{});
  art('panel',2,2,g=>{g.fillStyle='#050e1d';g.fillRect(0,0,2,2)});
  for(const digit of order){connectParent(digit);connectChild(digit)}
  stackRooms();
  selectRoom();
  while(current.jobs.size)runOne(current)
 }
 function viewCode(other){return other===true?parentRoom.code:other?other.code:path}
 function visible(k,other){
  if(k==='label7'&&viewCode(other)==='777')return false;
  return !k.startsWith('show')||viewCode(other)+k.at(-1)==='121'||!room360(viewCode(other)+k.at(-1))}
 function fields(ratio=cv.width/cv.height){
  const base=clamp(.96/ratio,.645,1.04);
  // Fit the whole disc on portrait screens, easing out only near the poles.
  const span=pos.pitch<0?1.02:.66;
  const distance=path?ease(clamp(pos.y/E,0,1)):1;
  const y=base+distance*max(0,span/min(1,ratio)-base)*ease(clamp((abs(pos.pitch)-.82)/.75,0,1));
  return [ratio*y,y]
 }
 // Project a world-space point through the very same lens as the room.
 function screenPoint(x,y,z,w,h){
  const [fx,fy]=fields(w/h),[side,fwd]=project(x-pos.x,z-pos.z,pos.yaw);
  const [up,depth]=project(y-pos.y,fwd,pos.pitch);
  const [dx,dy]=project(side,up,-pos.bank);
  if(depth<.04)return null;
  return {x:w*.5*(1+dx/(fx*depth)),y:h*.5*(1-dy/(fy*depth)),depth,scale:h/(2*fy*depth)}
 }
 // Project the same traveller through a neighbouring opening. Use the
 // inverse door transform, testing line of sight at the threshold.
 function petFrame(code,x,y,z,w,h){
  // Rotate the animal's up vector progressively across the bend.
  const radius=Math.hypot(x,z);
  const turn=PI/4*(radius>5.25?(radius-5.25)/.75:radius<1.5?(radius-1.5)/.38:0);
  const dr=sin(turn)/max(.01,radius),dy=cos(turn);
  let foot=[x,y,z],up=[x+x*dr,y+dy,z+z*dr],visibility=1;
  if(path!==code){
   if(code.length===path.length+1&&code.startsWith(path)){
    const a=angle(+code.at(-1)),[u,r]=project(x,z,PI+a);
    const [side,v]=project(pos.x,pos.z,a),gap=max(0,R-v),t=gap/(gap+y||1);
    const l=side+(u-side)*t,k=pos.y+(E-r-pos.y)*t;
    visibility=clamp(min(archWidth-Math.hypot(l,max(0,k-spring)),k)/.24,0,1);
    foot=point(a,u,E-r,R+y);up=point(a,u*(1+dr),E-r*(1+dr),R+y+dy)
   }else if(path.length===code.length+1&&path.startsWith(code)){
    const a=angle(+path.at(-1)),[u,v]=project(x,z,a),gap=max(0,R-v);
    const [side,front]=project(pos.x,pos.z,PI+a),t=pos.y/(pos.y+gap||1);
    const l=side+(u-side)*t,k=front+(E-y-front)*t;
    visibility=clamp((hole-Math.hypot(l,k))/.26,0,1);
    foot=point(PI+a,u,-gap,E-y);up=point(PI+a,u*(1+dr),-gap+v*dr,E-y-dy)
   }else return null
  }
  if(!visibility)return null;
  const p=screenPoint(...foot,w,h),q=screenPoint(...up,w,h);
  return p&&q?{p,q,visibility}:null
 }
 function invitationAnchor(code,w,h){
  const digit=Number(code.at(-1));
  if(paintedInvitations.get(current)!==code||aim()!==digit)return null;
  const a=angle(digit);
  return screenPoint((R+.11)*sin(a),1.52,(R+.11)*cos(a),w,h)
 }
 function repaintBook(code,invitation=false){
  const target=rooms.get(code.slice(0,-1));
  if(!target)return;
  const i=code.at(-1);
  if(invitation&&target===current){plaque(target,i);poster(target,i)}
  else refresh(target,i);
  dirty=true
 }
 function focusBook(i){
  face(i);
  const [fx,fy]=fields(),gap=Math.max(1.8/fx,2.16/fy);
  const distance=Math.max(0,R+.11-gap);
  pos.x=distance*sin(pos.yaw);pos.z=distance*cos(pos.yaw);pos.y=1.92;
  dirty=true
 }
 // Only the number on the 1111 plaque. The title, cover and page arrows stay independent.
 function dummyNumber(x,y){
  return path==='111' && aim(x,y)===1 && aim(x,y,'digits')===true
 }
 function pageArrow(i,x,y){return aim(x,y,i)}
 function aim(x=.5,y=.5,arrow=0){
  const [fx,fy]=fields(),{yaw,pitch}=pos;
  const sx=(x*2-1)*fx,sy=(1-y*2)*fy,cr=cos(pos.bank),sr=sin(pos.bank);
  const side=sx*cr-sy*sr,up=sy*cr+sx*sr,vy=up*cos(pitch)+sin(pitch), forward=cos(pitch)-up*sin(pitch);
  const vx=side*cos(yaw)+forward*sin(yaw),vz=forward*cos(yaw)-side*sin(yaw);
  const altitude=pos.y;
  let result=vy>0?'sky':0,best=vy>0?(H-altitude)/vy:vy<0?-altitude/vy:Infinity;
  for(const {a,l,r,z,hit} of tags){
   const [u,d]=project(pos.x,pos.z,a),[du,dd]=project(vx,vz,a);
   if(dd<=0)continue;
   const t=(z-d)/dd;
   if(t<0||t>=best||u+du*t<l-.001||u+du*t>r+.001)continue;
   if(arrow){
    if(arrow==='digits'){
     const q=(R-.025-d)/dd,height=altitude+vy*q;
     return hit===1&&q>0&&abs(u+du*q)<=.58&&height>=4.55&&height<=5.04
    }
    if(hit!==arrow)continue;
    const q=(R+.11-d)/dd,offset=u+q*du,height=altitude+vy*q;
    return height>1.35&&height<2.5&&abs(offset)>1.23&&abs(offset)<1.7?Math.sign(offset):0
   }
   result=hit;best=t;
   if(path==='11'&&hit===1){
    const q=(R-.025-d)/dd,height=altitude+vy*q;
    if(q>0&&Math.abs(u+du*q)<=1.62&&height>=3.89&&height<=5.13)result='profile'
   }
  }
  if(arrow)return 0;
  // Match the UVs and rotation of the dome, even off centre or banked.
  if(result==='sky'&&(keys[path]||above[path]||path==='9'||path==='77')){
   const a=isUpper(path)?0:angle(+path.slice(-1));
   const [u,v]=project(-(pos.x+best*vx)*384/radius,-(pos.z+best*vz)*384/radius,a);
   if(path===''){
    if(Math.hypot(u,v)<=163)return openAbove()?'opening9':'key9';
    if(unlocked&&Math.hypot(u,v)>163&&Math.hypot(u,v)<=184)return 'key9';
    return 'sky'
   }
   if(path==='9')return Math.hypot(u,v)<=163?'google99':'sky';
   if(path==='77')return Math.hypot(u,v)<=163?'ceiling779':'sky';
   // The centres of 19, 29 and 759 open directly; the older 21 key still works.
   if((path==='1'||path==='2'||path==='75'||path==='8')&&Math.hypot(u,v)<=163)return openAbove()?'opening'+path+'9':'key'+path+'9';
   if(keys[path]){
    const j=order.indexOf(keys[path])-(isUpper(path)?0:order.indexOf(+path.slice(-1)));
    if(Math.hypot(u+sin(j*A)*256,v+cos(j*A)*256)<=55)return 'key'+path+keys[path]
   }
   if(openAbove()&&Math.hypot(u,v)<=163)return 'opening'+path+'9'
  }
  if(result===0&&Math.hypot(pos.x+best*vx,pos.z+best*vz)>(path?floorRadius():1.69))return null;
  return result
 }
 
 // Software path: project the same meshes, clip at the near plane, interpolate UV
 // in perspective, and depth-test the fragments. Works without GPU acceleration.
 const cpu=gl?null:cv.getContext('2d',{alpha:false});
 let pixels,depth,openings;
 function raster(moving){
  const scale=min(1,Math.sqrt((moving?205000:1120000)/(innerWidth*innerHeight))),width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(!pixels||width!==cv.width||height!==cv.height){
   cv.width=width;cv.height=height;pixels=cpu.createImageData(width,height);depth=new Float32Array(width*height);openings=new Uint8Array(width*height)
  }
  const pix=new Uint32Array(pixels.data.buffer),{x,z,yaw,pitch}=pos,[fx,fy]=fields(),cp=cos(pitch),sp=sin(pitch),cy=cos(yaw),sy=sin(yaw);
  const mx=width/2,my=height/2,sc=mx/fx,altitude=pos.y,sky=tex.sky,cr=cos(pos.bank),sr=sin(pos.bank);
  depth.fill(0);openings.fill(0);pix.fill(0xff180904);
  if(sky){
   const sw=sky.w,sh=sky.h;
   for(let y=0;y<height;y++){
    const row=(my-y-.5)/sc;
    if(!sr&&sp+row*cp<.115)break;
    for(let x=0;x<width;x++){
     const col=(x-mx+.5)/sc,v=row*cr+col*sr,vy=sp+v*cp,vz=cp-v*sp;
     if(vy<.115)continue;
     let side=col*cr-row*sr,tx=(.25+(yaw+Math.atan2(side,vz))/(2*PI)),ty=(.5-Math.atan2(vy,sqrt(side*side+vz*vz))/PI);
     pix[y*width+x]=sky.data[(min(.499,ty)*sh|0)*sw+((tx-Math.floor(tx))*sw|0)]
    }
   }
  }
  // Same ray projection as the fragment shader, including parallax of the dial.
  function shade(col,light){
   const scale=Math.round(light*256);
   return (0xff000000|((((col&0xff00ff)*scale)>>>8)&0xff00ff)|((((col&0xff00)*scale)>>>8)&0xff00))
  }
  function portalPixel(gate,s,t){
   const x=(s-.5)*2*W,y=(1-t)*H-E;
   const dx=(x-gate[0])/gate[2],dy=(y-gate[1])/gate[2];
   const tx=.5+(x+dx*H)/(2*radius),ty=.5-(y+dy*H)/(2*radius),map=gate[4];
   if(tx>=0&&tx<1&&ty>=0&&ty<1){
    const col=map.data[(ty*map.h|0)*map.w+(tx*map.w|0)];
    if((col>>>24)>=110)return shade(col,.5+.5*gate[5])
   }
   const lon=gate[3]+Math.atan2(dx,-dy)/(2*PI);
   return shade(sky.data[(Math.atan(sqrt(dx*dx+dy*dy))/PI*sky.h|0)*sky.w+((lon-Math.floor(lon))*sky.w|0)],gate[5])
  }
  const mirrorSize=.752*(1-opening())**2;
  function triangle(a,b,c,texture,flip,gate,door,view){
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
     if(view&&openings[p]!==view.digit)continue;
     let d=ad*u+bd*v+cd*w;if(d<=depth[p])continue;
     let s=clamp(((au*u+bu*v+cu*w)*tw/d)|0,0,tw-1),t=clamp(((av*u+bv*v+cv*w)*th/d)|0,0,th-1);
     if(abs(flip)===2){
      const dx=(k+.5-mx)/sc,dy=(my-j-.5)/sc,v=dy*cr+dx*sr,ray=sp+v*cp;
      if(ray<=0)continue;
      const distance=(H-altitude)/ray,side=distance*(dx*cr-dy*sr),fwd=distance*(cp-v*sp);
      const dist2=(x+side*cy+fwd*sy)**2+(z-side*sy+fwd*cy)**2;
      if(dist2>.752||(flip>0)===(dist2<mirrorSize))continue
     }
     let col=src[t*tw+s];
     if((col>>>24)<110){
      if(!gate)continue;
      if(!view&&door)openings[p]=door;
      col=portalPixel(gate,(s+.5)/tw,(t+.5)/th)
     }else if(view)col=shade(col,.68+.32*view.light);
     else openings[p]=0;
     pix[p]=flip<0?(((col>>>1)&0x7f7f7f)|0xff000000):col;depth[p]=d;
    }
   }
  }
  function surfacesCPU(flip,other=false){
   const view=other&&other!==true&&other!==upper?other:null;
   for(const [k,vertices] of flip===-2?[...facets,['floor',pavement]]:other===upper?upper.faces:view?view.faces:other?below:facets){
    if(flip===-2&&k==='dome')continue;
    if(!visible(k,other))continue;
    const gate=gateFor(k,other,flip);
    let poly=[];
    for(let idx of [0,5,15,10]){
     let dx=vertices[idx]-x,dy=(flip===-2?2*H-vertices[idx+1]:vertices[idx+1]*(flip===2?1:flip))-altitude,dz=vertices[idx+2]-z,fwd=dz*cy+dx*sy;
     const px=dx*cy-dz*sy,py=dy*cp-fwd*sp;
     poly.push([px*cr+py*sr,py*cr-px*sr,dy*sp+fwd*cp,vertices[idx+3],vertices[idx+4]])
    }
    let cut=[];
    for(let j=0;j<4;j++){
     let a=poly[j],b=poly[(j+1)%4],front=a[2]>.0008;
     if(front)cut.push(a);
     if(front!==(b[2]>.0008)){let f=(.0008-a[2])/(b[2]-a[2]);cut.push(a.map((n,i)=>n+(b[i]-n)*f))}
    }
    if(cut.length<3)continue;
    let p=cut.map(([u,v,d,s,t])=>[mx+sc*u/d,my-sc*v/d,1/d,s/d,t/d]);
    for(let j=2;j<p.length;j++)triangle(p[0],p[j-1],p[j],texture(k,other),flip,gate,!other&&gate?+k[1]:0,view)
   }
  }
  if(pitch<.9&&!moving)surfacesCPU(-1);
  if(opening()>0)surfacesCPU(2,upper);
  if(opening()<1&&pitch>-.55)surfacesCPU(-2);
  const fl=texture('floor');
  for(let j=0;j<height;j++){
   const row=(my-j-.5)/sc;
   if(!sr&&sp+row*cp>=0)continue;
   for(let i=0;i<width;i++){
    const colX=(i-mx+.5)/sc,v=row*cr+colX*sr,vy=sp+v*cp;if(vy>=0)continue;
    const d=-altitude/vy,fwd=d*(cp-v*sp);
    const side=d*(colX*cr-row*sr),tx=((x+side*cy+fwd*sy)/16+.5)*fl.w,ty=((z-side*sy+fwd*cy)/16+.5)*fl.h;
    if(tx<0||ty<0||tx>=fl.w||ty>=fl.h)continue;
    let p=j*width+i,col=fl.data[(ty|0)*fl.w+(tx|0)],ref=pix[p];
    if(path&&(tx-fl.w/2)**2+(ty-fl.h/2)**2<(floorRadius()*fl.w/16)**2){depth[p]=0;continue}
    pix[p]=0xff000000|((((col>>>2)&0x3f3f3f)*3)+((ref>>>2)&0x3f3f3f));depth[p]=1/d
   }
  }
  surfacesCPU(1);if(floorRadius()>0&&pitch<.95)surfacesCPU(1,true);
  if(views.length){
   depth.fill(0);
   for(const view of views)surfacesCPU(1,view)
  }
  cpu.putImageData(pixels,0,0)
 }

 let inMotion=false;
 function draw(moving=false){
  updateFloor24();
  if(dirty||moving!==inMotion)views=windows().sort((a,b)=>a.distance-b.distance);
  schedule();
  if(!dirty&&moving===inMotion)return;inMotion=moving;dirty=false;if(!gl){raster(moving);return}
  let scale=min(devicePixelRatio||1,1.65,1700/innerWidth,1550/innerHeight);
  let width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale);
  if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height}
  const {x,z,yaw,pitch}=pos,[fx,fy]=fields(),cp=cos(pitch),sp=sin(pitch);
  gl.viewport(0,0,width,height);gl.clearColor(.015,.04,.085,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enableVertexAttribArray(0);
  if(tex.sky){
   gl.disable(gl.DEPTH_TEST);gl.useProgram(sky);gl.uniform2f(loc(sky,'bank'),cos(pos.bank),sin(pos.bank));gl.uniform2f(loc(sky,'field'),fx,fy);
   gl.uniform4f(loc(sky,'gaze'),yaw/(2*PI),0,sp,cp);gl.bindTexture(gl.TEXTURE_2D,tex.sky);gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  gl.enable(gl.DEPTH_TEST);gl.useProgram(scene);gl.uniform2f(loc(scene,'bank'),cos(pos.bank),sin(pos.bank));gl.enableVertexAttribArray(uv);gl.uniform3f(loc(scene,'eye'),x,pos.y,z);
  gl.uniform4f(loc(scene,'spin'),sin(yaw),cos(yaw),sp,cp);gl.uniform2f(loc(scene,'field'),fx,fy);
  const mirror=loc(scene,'flip'),base=loc(scene,'ground');
  const gateUniform=loc(scene,'gate'),lightUniform=loc(scene,'gateLight');
  const aperture=loc(scene,'aperture');
  gl.uniform4f(aperture,0,0,0,0);
  gl.uniform1i(loc(scene,'opening'),3);
  gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex.clear);
  gl.uniform1f(loc(scene,'rimRadius'),floorRadius());
  gl.uniform1f(loc(scene,'mirrorSize'),.752*(1-opening())**2);
  gl.uniform1i(loc(scene,'cosmos'),1);gl.uniform1i(loc(scene,'dial'),2);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex.sky);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,texture('dome'));
  gl.activeTexture(gl.TEXTURE0);
  function face(k,v,other=false,flip=1){
   if(!visible(k,other))return;
   const gate=gateFor(k,other,flip);
   if(gate){
    gl.uniform1f(lightUniform,gate[5]);
    gl.uniform4f(gateUniform,gate[0],gate[1],gate[2],gate[3]);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gate[4]);gl.activeTexture(gl.TEXTURE0)
   }else gl.uniform4f(gateUniform,0,0,0,0);
   gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
   gl.bindTexture(gl.TEXTURE_2D,texture(k,other));gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
  }
  gl.uniform1f(base,0);gl.uniform1f(mirror,-1);if(pitch<.88)for(const [k,v] of facets)face(k,v,false,-1);
  if(opening()>0){
   gl.uniform1f(mirror,2);
   for(const [k,v] of upper.faces)face(k,v,upper,2)
  }
  if(opening()<1&&pitch>-.55){
   gl.uniform1f(mirror,-2);
   for(const [k,v] of facets)if(k!=='dome')face(k,v,false,-2);
   face('floor',pavement,false,-2)
  }
  gl.uniform1f(mirror,1);gl.uniform1f(base,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);face('floor',pavement);
  gl.disable(gl.BLEND);gl.uniform1f(base,0);
  for(const [k,v] of facets)face(k,v);
  if(floorRadius()>0&&pitch<.95)for(const [k,v] of below)face(k,v,true);
  if(views.length){
   // Adjacent rooms share a depth pass. Clipping against the arch in
   // the fragment shader keeps all other pixels of the first pass intact.
   gl.clear(gl.DEPTH_BUFFER_BIT);
   for(const view of views){
    gl.uniform4f(aperture,sin(view.a),cos(view.a),view.gap,view.light);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,tex['a'+view.digit]);
    gl.activeTexture(gl.TEXTURE0);
    for(const [k,v] of view.faces)face(k,v,view)
   }
  }
  gl.disableVertexAttribArray(uv)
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
  });dirty=true}
 construct();panorama=new Image();panorama.onload=()=>{
  picture(panorama);for(const i of order)arch(i);
  const big=new Image();
  big.onload=()=>{
   details.push(()=>picture(big));
   for(const i of order)details.push(()=>arch(i))
  };
  big.src='/inmersion/sala.webp'
 };panorama.src='/inmersion/inicio.webp';
 return {pos,glide,unlock,opening,activeKey:()=>path==='29'?portraitOn:unlocked,floorRadius,travel,pan,repaintBook,focusBook,dummyNumber,pageArrow,screenPoint,invitationAnchor,filmPlane,filmGain,petFrame,angle,go,face,enter,back,advance,settle,turn,aim,walk,draw,setExhibits,invalidate:()=>dirty=true,
  setWallMessage,where:()=>path,moving:()=>!!motion||tilt>0||!!pos.bank&&levelWeight()>0,direction:()=>order[(Math.round(pos.yaw/A)%8+8)%8]}
}
