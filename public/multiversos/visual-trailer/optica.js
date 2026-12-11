import { material as m } from './materiales.js';
import { preamble,hojasVert,finalFrag } from './hojas.js';
import { smooth } from './geometria.js';

const mult=(a,b)=>{const out=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)out[c*4+r]+=a[k*4+r]*b[c*4+k];return out;};
function modelOf(pitch,yaw,roll){
  const a=Math.cos(pitch),b=Math.cos(yaw),c=Math.cos(roll),d=Math.sin(pitch),e=Math.sin(yaw),f=Math.sin(roll);
  return new Float32Array([c*b,f*b,-e,0,c*e*d-f*a,f*e*d+c*a,b*d,0,c*e*a+f*d,f*e*a-c*d,b*a,0,0,0,0,1]);
}
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);};
function view(eye){
  const z=norm(eye),x=norm(cross([0,1,0],z)),y=cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
}
const ortho=new Float32Array([1/3.75,0,0,0,0,1/3.75,0,0,0,0,-2/17,0,0,0,-19/17,1]);
const lvp=mult(ortho,view([-4.4,7.2,5.6]));
const shots=[[0,.10,-.27,-.10,6.65,-.025,.01],[.14,.24,-.57,-.17,6.5,-.03,.03],[.29,-.28,.60,-.25,10.25,.01,.03],
 [.36,.015,-.04,.15,3.70,-.025,.016],[.395,-.006,.054,.51,2.86,.025,-.03],[.51,.41,.57,-.34,6.52,-.01,.015],
 [.65,.28,-.22,-.28,6.48,.02,.02],[.73,.40,-.27,.04,6.27,-.025,.04],[.815,.85,-.38,.47,4.08,-.05,-.08],
 [.885,.30,-.23,-.15,6.28,.04,.05],[1,.16,-.31,-.12,7.16,.035,.025]];
function camera(p){
 let i=0;while(i<shots.length-2 && shots[i+1][0]<p)i++;
 const a=shots[i],b=shots[i+1],t=smooth(a[0],b[0],p);
 return a.slice(1).map((v,k)=>k===3?Math.exp((1-t)*Math.log(v)+t*Math.log(b[k+1])):v*(1-t)+b[k+1]*t);
}
export async function cargarRecursos(base=new URL('./recursos/',import.meta.url)){
 const responses=await Promise.all([fetch(new URL('optica.json',base)),fetch(new URL('optica.bin',base))]);
 if(responses.some(r=>!r.ok))throw new Error('No se pudieron leer los datos de la escultura');
 const [meta,binary]=await Promise.all([responses[0].json(),responses[1].arrayBuffer()]);
 const types={'<f4':Float32Array,'<u2':Uint16Array,'u1':Uint8Array};const data={};
 for(const [key,v] of Object.entries(meta)){const T=types[v.type];if(!T)throw new Error('Tipo de recurso desconocido');data[key]=new T(binary,v.offset,v.count);}
 return data;
}
const slots={in_pos:0,in_nor:1,in_petal:0,power:1,temp:2,rad:1};
export class Optica860 {
 constructor(gl,data,{shadowSize=1024,variante}={}){
  this.gl=gl;this.data=data;this.fixed=[];this.targets=[];this.programs={};this.shadowSize=shadowSize;
  this.hdr=!!gl.getExtension('EXT_color_buffer_float');
  this.keep=(type,obj,group=this.fixed)=>{group.push([type,obj]);return obj;};
  try{this.create(!variante);}catch(err){this.dispose();throw err;}
 }
 shader(type,source){
  const g=this.gl,s=g.createShader(type);g.shaderSource(s,source);g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS)){const message=g.getShaderInfoLog(s);g.deleteShader(s);throw new Error(message);}return s;
 }
 program(name,v,f,samplers={}){
  const g=this.gl,vs=this.shader(g.VERTEX_SHADER,v);let fs=null;
  try{
    fs=this.shader(g.FRAGMENT_SHADER,f);const p=this.keep('Program',g.createProgram());
    g.attachShader(p,vs);g.attachShader(p,fs);for(const [field,i] of Object.entries(slots))g.bindAttribLocation(p,i,field);
    g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(name+' '+g.getProgramInfoLog(p));
    const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
      const field=g.getActiveUniform(p,i).name;u[field.replace(/\[0\]$/,'')]=g.getUniformLocation(p,field);
    }
    g.useProgram(p);for(const [k,n] of Object.entries(samplers))if(u[k]!=null)g.uniform1i(u[k],n);
    return this.programs[name]={p,u};
  }finally{g.deleteShader(vs);if(fs)g.deleteShader(fs);}
 }
 buffer(target,value,usage=this.gl.STATIC_DRAW){
  const g=this.gl,b=this.keep('Buffer',g.createBuffer());g.bindBuffer(target,b);g.bufferData(target,value,usage);return b;
 }
 mesh(values,fields,stride,indices=null,usage=this.gl.STATIC_DRAW){
  const g=this.gl,vao=this.keep('VertexArray',g.createVertexArray());g.bindVertexArray(vao);
  const buffer=this.buffer(g.ARRAY_BUFFER,values,usage);
  for(const [loc,width,offset] of fields){g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,width,g.FLOAT,false,stride*4,offset*4);}
  if(indices)this.buffer(g.ELEMENT_ARRAY_BUFFER,indices);
  g.bindVertexArray(null);return {vao,buffer,count:indices?.length??0};
 }
 tex(w,h,internal,format,type,data=null,{filter=this.gl.LINEAR,repeat=false,mipmap=false,group=this.fixed}={}){
  const g=this.gl,t=this.keep('Texture',g.createTexture(),group);g.bindTexture(g.TEXTURE_2D,t);
  g.texImage2D(g.TEXTURE_2D,0,internal,w,h,0,format,type,data);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mipmap?g.LINEAR_MIPMAP_LINEAR:filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,repeat?g.REPEAT:g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,repeat?g.REPEAT:g.CLAMP_TO_EDGE);
  if(mipmap)g.generateMipmap(g.TEXTURE_2D);return t;
 }
 create(withPetals){
  const g=this.gl,d=this.data;g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.disable(g.CULL_FACE);
  const lit={studio:1,shadowMap:2};
  this.program('bg',m.quad,m.bgfrag,{field:3});
  this.program('box',preamble+m.block_core,m.block_frag,{corners:0,...lit});
  this.program('boxD',preamble+'#define DEPTH\n'+m.block_core,m.depth_frag,{corners:0});
  this.program('line',m.line_v,m.line_f);this.program('dust',m.dust_v,m.dust_f);
  this.program('ext',m.quad,m.extract,{inputTex:0});this.program('blur',m.quad,m.blur,{inputTex:0});
  this.program('post',m.quad,finalFrag,{inputTex:0,bloomTex:1,grainTex:5});
  this.empty=this.keep('VertexArray',g.createVertexArray());
  this.box=this.mesh(d.box,[[0,3,0],[1,3,3]],6,d.boxIndex);
  if(withPetals){
    this.program('pet',preamble+hojasVert,m.pet_frag,lit);
    this.program('petD',preamble+'#define DEPTH\n'+hojasVert,m.depth_frag);
    let pv=[],ix=[];
    for(let p=0;p<20;p++)for(let u=0;u<42;u++)for(let v=0;v<32;v++){
      pv.push(.001+.998*u/41,-1+2*v/31,p);
      if(u<41&&v<31){const a=p*42*32+u*32+v;ix.push(a,a+32,a+33,a,a+33,a+1);}
    }
    this.pet=this.mesh(new Float32Array(pv),[[0,3,0]],3,new Uint16Array(ix));
  }
  this.lines=this.mesh(70000*4,[[0,3,0],[1,1,3],[2,1,4]],5,null,g.DYNAMIC_DRAW);
  this.dust=this.mesh(d.dust,[[0,3,0],[1,1,3],[2,1,4]],5);
  this.corners=this.tex(9,860,g.RGBA32F,g.RGBA,g.FLOAT,null,{filter:g.NEAREST});
  this.field=this.tex(384,384,g.RGB8,g.RGB,g.UNSIGNED_BYTE,d.field,{repeat:true,mipmap:true});
  this.grain=this.tex(128,128,g.R8,g.RED,g.UNSIGNED_BYTE,d.grain,{repeat:true});
  this.studio=this.keep('Texture',g.createTexture());g.bindTexture(g.TEXTURE_CUBE_MAP,this.studio);
  for(let i=0;i<6;i++)g.texImage2D(g.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,g.RGBA16F,256,256,0,g.RGBA,g.HALF_FLOAT,d['map'+i]);
  g.generateMipmap(g.TEXTURE_CUBE_MAP);g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_CUBE_MAP,g.TEXTURE_MAG_FILTER,g.LINEAR);
  for(const s of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T,g.TEXTURE_WRAP_R])g.texParameteri(g.TEXTURE_CUBE_MAP,s,g.CLAMP_TO_EDGE);
  this.shadow=this.tex(this.shadowSize,this.shadowSize,g.DEPTH_COMPONENT24,g.DEPTH_COMPONENT,g.UNSIGNED_INT);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_COMPARE_FUNC,g.LEQUAL);
  this.shadowF=this.keep('Framebuffer',g.createFramebuffer());g.bindFramebuffer(g.FRAMEBUFFER,this.shadowF);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.shadow,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  this.complete();g.bindFramebuffer(g.FRAMEBUFFER,null);
 }
 complete(){const g=this.gl;if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw new Error('Framebuffer WebGL2 incompleto');}
 drop(group){const g=this.gl;for(const [type,obj] of group.reverse())g['delete'+type](obj);group.length=0;}
 resize(w,h){
  if(w===this.w&&h===this.h)return;
  const g=this.gl;this.drop(this.targets);this.w=w;this.h=h;this.gw=Math.max(1,w>>2);this.gh=Math.max(1,h>>2);
  const target=(width,height,depth)=>{
    const group=this.targets,tex=this.tex(width,height,this.hdr?g.RGBA16F:g.RGBA8,g.RGBA,this.hdr?g.HALF_FLOAT:g.UNSIGNED_BYTE,null,{group});
    const f=this.keep('Framebuffer',g.createFramebuffer(),group);g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
    if(depth){const r=this.keep('Renderbuffer',g.createRenderbuffer(),group);g.bindRenderbuffer(g.RENDERBUFFER,r);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,width,height);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,r);}
    this.complete();return {f,tex,width,height};
  };
  this.scene=target(w,h,true);this.glow=[target(this.gw,this.gh,false),target(this.gw,this.gh,false)];g.bindFramebuffer(g.FRAMEBUFFER,null);
 }
 use(name,dict={}){
  const g=this.gl,{p,u}=this.programs[name];g.useProgram(p);
  for(const [key,v] of Object.entries(dict)){
    const loc=u[key];if(loc==null)continue;
    if(typeof v==='number')g.uniform1f(loc,v);
    else if(v.length===16)g.uniformMatrix4fv(loc,false,v);
    else if(v.length===20)g.uniform1fv(loc,v);
    else if(v.length===2)g.uniform2fv(loc,v);
    else if(v.length===3)g.uniform3fv(loc,v);
  }
 }
 bind(unit,tex,target=this.gl.TEXTURE_2D){const g=this.gl;g.activeTexture(g.TEXTURE0+unit);g.bindTexture(target,tex);}
 full(name,uniforms={}){const g=this.gl;this.use(name,uniforms);g.bindVertexArray(this.empty);g.drawArrays(g.TRIANGLES,0,3);}
 shape(mesh,instances=1){const g=this.gl;g.bindVertexArray(mesh.vao);g.drawElementsInstanced(g.TRIANGLES,mesh.count,g.UNSIGNED_SHORT,0,instances);}
 frame(geo,p,t,w,h){
  const g=this.gl;this.resize(w,h);
  const cellCount=geo.count??860;
  const pose=geo.pose??camera(p),dist=pose[3]*Math.max(1,.8/(w/h)),eye=[0,0,dist],center=pose.slice(4);
  const model=modelOf(...pose.slice(0,3)),f=1/Math.tan(39*Math.PI/360),near=.09,far=55;
  const proj=new Float32Array([f/(w/h),0,0,0,0,f,0,0,-center[0],-center[1],(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]);
  const vp=mult(proj,view(eye)),base={model,lightVP:lvp,clock:t,grid:geo.grid,floral:geo.flower,folio:geo.folio,word:0,eye,treatmentTint:geo.tint??[1,1,1]};
  const pet={petWidth:geo.petals,petArtic:geo.art,petPhi:this.data.phi,petSeed:this.data.seed};
  this.bind(0,this.corners);if(geo.drawCells)g.texSubImage2D(g.TEXTURE_2D,0,0,0,9,cellCount,g.RGBA,g.FLOAT,geo.pack);
  g.bindFramebuffer(g.FRAMEBUFFER,this.shadowF);g.viewport(0,0,this.shadowSize,this.shadowSize);
  g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.clearDepth(1);g.clear(g.DEPTH_BUFFER_BIT);
  if(geo.drawCells){this.use('boxD',{vp:lvp,model});this.shape(this.box,cellCount);}
  if(geo.petals>.002){this.use('petD',{...pet,model,vp:lvp,clock:t});this.shape(this.pet);}
  g.bindFramebuffer(g.FRAMEBUFFER,this.scene.f);g.viewport(0,0,w,h);g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.disable(g.DEPTH_TEST);this.bind(3,this.field);this.full('bg',{clock:t,center,floral:geo.flower,ending:0});
  g.enable(g.DEPTH_TEST);this.bind(0,this.corners);this.bind(1,this.studio,g.TEXTURE_CUBE_MAP);this.bind(2,this.shadow);
  if(geo.drawCells){this.use('box',{...base,vp});this.shape(this.box,cellCount);}
  if(geo.petals>.002){this.use('pet',{...base,...pet,vp});this.shape(this.pet);}
  g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);
  if(geo.lineCount){this.use('line',{vp,model});g.bindVertexArray(this.lines.vao);g.bindBuffer(g.ARRAY_BUFFER,this.lines.buffer);g.bufferSubData(g.ARRAY_BUFFER,0,geo.lines,0,geo.lineCount*5);g.drawArrays(g.LINES,0,geo.lineCount);}
  g.depthMask(false);this.use('dust',{vp,eye,clock:t,screenScale:w/864});g.bindVertexArray(this.dust.vao);g.drawArrays(g.POINTS,0,360);g.depthMask(true);
  g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.viewport(0,0,this.gw,this.gh);
  g.bindFramebuffer(g.FRAMEBUFFER,this.glow[0].f);this.bind(0,this.scene.tex);this.full('ext',{stepUV:[1.7/w,1.7/h]});
  g.bindFramebuffer(g.FRAMEBUFFER,this.glow[1].f);this.bind(0,this.glow[0].tex);this.full('blur',{stepUV:[2.3/this.gw,0]});
  g.bindFramebuffer(g.FRAMEBUFFER,this.glow[0].f);this.bind(0,this.glow[1].tex);this.full('blur',{stepUV:[0,2.3/this.gh]});
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);this.bind(0,this.scene.tex);this.bind(1,this.glow[0].tex);this.bind(5,this.grain);this.full('post',{clock:t});
  g.bindVertexArray(null);
 }
 dispose(){this.drop(this.targets);this.drop(this.fixed);}
}
