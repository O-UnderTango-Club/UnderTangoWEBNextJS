export const sala = String.raw`<!doctype html><html lang="es-AR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#040911">
<title>El mapa que te mira · Pablo Cieslik · Ø UnderTango Club</title>
<meta name="description" content="Entrá a la sala 360° de Pablo Cieslik. Ocho puertas, las Cataratas y diez dimensiones de la conciencia en Ø UnderTango Club.">
<link rel="canonical" href="https://www.undertangoclub.com/360">
<meta property="og:title" content="El mapa que te mira · Una sala en 360°">
<meta property="og:description" content="Tocá las puertas. Mirá debajo de tus pies. Una obra de Pablo Cieslik desde Iguazú.">
<meta property="og:image" content="https://www.undertangoclub.com/inmersion/portada.jpg">
<meta property="og:url" content="https://www.undertangoclub.com/360">
<meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/marca/undertango-busqueda-96.png">
<link rel="preload" as="image" href="/inmersion/inicio.webp">
<style>
*{box-sizing:border-box}html,body{margin:0;background:#040911;color:#fff3d6;overflow:hidden;overscroll-behavior:none;font-family:system-ui,sans-serif}canvas{display:block;width:100vw;height:100vh;height:100dvh;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
button{border:1px solid #dba66b88;background:#060e19ed;color:#fff0cc;min-height:44px;min-width:44px;padding:0 15px;font:500 14px system-ui;border-radius:24px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:7px;box-shadow:0 3px 22px #0004}button:focus-visible,button:hover{border-color:#ffe3a7}button[aria-pressed=true]{color:#8be1ff;border-color:#88ceff;background:#0b2236}svg{width:19px;height:19px;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.5;fill:none}
nav,header,#hint{position:fixed;z-index:2;left:50%;transform:translateX(-50%);display:flex;align-items:center;justify-content:center;gap:7px;transition:opacity .26s;white-space:nowrap}
header{top:max(10px,env(safe-area-inset-top));pointer-events:none;background:#020914cd;padding:7px 16px;border:1px solid #a37c483d;border-radius:24px;font:italic 17px Georgia,serif;color:#f6deac}
nav{bottom:max(13px,env(safe-area-inset-bottom))}#hint{font-size:13px;text-align:center;line-height:1.5;bottom:calc(max(13px,env(safe-area-inset-bottom)) + 57px);width:max-content;max-width:92vw;white-space:normal;background:#030912de;padding:9px 15px;border-radius:18px;color:#fbf3e5;pointer-events:none}
.quiet nav,.quiet header,.quiet #hint{opacity:0;pointer-events:none}
dialog{background:#071321f7;color:#f9f1df;padding:24px;border:1px solid #b4925b;border-radius:20px;width:min(430px,94vw);max-height:88dvh;box-shadow:0 12px 54px #000a;text-align:center}
dialog::backdrop{background:#01060988}#x{position:absolute;right:6px;top:6px;background:none;border:0;font-size:26px}
h1{font:400 29px Georgia,serif;color:#ffe0a7;margin:8px 0 10px}h2{font:italic 22px/1.25 Georgia,serif;color:#ffebc7;margin:12px 0}small{font:500 11px/1.5 system-ui;color:#93d4ed;letter-spacing:1.8px;text-transform:uppercase}p{font-size:15px;line-height:1.55;margin:9px 0 18px}#grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:14px auto;max-width:335px}#grid button{border-radius:13px;font:26px Georgia;display:flex;flex-direction:column;padding:8px 1px;gap:4px;min-height:71px;color:#f0cd92}#grid span{font:12px/1.2 system-ui;color:#fbf2df}#grid .active{border-color:#89deff;background:#10364a}#axis{display:flex;gap:12px;justify-content:center}#note{line-height:1.5}.signature{font-size:11px;letter-spacing:1.1px;color:#efd4a6;margin:20px 0 0}#source{color:#9edaf4;text-transform:none;letter-spacing:.2px;font-size:15px}#index{font-size:15px;padding:0 12px}
@media(max-width:450px){button{padding:0 11px;font-size:13px;gap:5px}nav{gap:5px}header{font-size:15px}dialog{padding:21px 16px}}@media(max-width:354px){nav svg{display:none}}@media(max-height:510px){header{display:none}nav{bottom:5px}#hint{bottom:49px}}
header{padding:4px 17px 4px 12px;gap:10px}
header a{pointer-events:auto;color:#f0bc74;font:24px Georgia;text-decoration:none}
body.inside nav,body.inside #hint,body.inside header{opacity:0}
dialog{max-height:90vh;max-height:90dvh;overflow:auto;overscroll-behavior:contain}
dialog.detail{margin:auto max(3vw,18px) auto auto;width:min(40vw,440px);padding:30px 25px 17px;border:1px solid #bd965bba;border-radius:19px;background:linear-gradient(145deg,#0d1d2af7,#050c15fa);box-shadow:0 12px 80px #000a}
.detail::backdrop{background:linear-gradient(90deg,transparent 10%,#0108123b 65%,#0108126b)}
.detail h1{font-size:clamp(23px,2.35vw,33px)}
.detail h2{font-size:22px;margin:15px 0}
.detail p{margin:10px 0}
#play{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:14px auto}
#play button{padding:0 12px;background:#132736;font-size:14px}
#play div:not(:empty){flex-basis:100%;font:italic 18px/1.35 Georgia;color:#ffdda1;margin-top:7px;white-space:pre-line}
#play .sheet{position:relative;width:92%;height:70px;background:#f2e8d0;color:#6b5746;font:italic 17px Georgia;border-radius:4px}
.sheet i{position:absolute;width:8px;height:8px;transform:translate(-50%,-50%);background:#071222;border-radius:50%;pointer-events:none}
#destination{display:block;background:#eed1a0;color:#131822;text-decoration:none;border-radius:22px;line-height:1.35;font-weight:600;font-size:14px;padding:13px 7px}
#destination:hover,#destination:focus-visible{background:#ffeaca}
.back{display:flex;justify-content:center;gap:3px;margin-top:7px}
.back button{background:transparent;border-color:transparent;box-shadow:none;color:#bce4fa}
#x{box-shadow:none}
#read{background:#efd2a0;color:#131822;font-weight:650}
@media(max-width:900px){
 dialog.detail{margin:auto auto max(8px,env(safe-area-inset-bottom));width:min(96vw,540px);max-height:65vh;max-height:65dvh;padding:18px 17px 9px}
 .detail::backdrop{background:linear-gradient(transparent 29%,#0005)}
 .detail small{font-size:10px;letter-spacing:1px}
 .detail p{font-size:14px;line-height:1.45;margin:7px 0}
 .detail h1{font-size:24px;margin:5px 0}
 .detail h2{font-size:19px;margin:6px 0}
 #source{font-size:14px}#play{margin:9px auto}
 #play button{padding:0 10px;font-size:13px}
}
@media(max-height:550px) and (orientation:landscape){
 dialog.detail{width:49vw;max-height:95dvh;margin:auto 10px auto auto}
}
@media(max-width:370px){nav button,#index{font-size:12px;padding:0 9px}nav svg{display:none}#reset svg{display:block}}
@media(prefers-reduced-motion:no-preference){dialog[open]{animation:arrive .32s ease-out}}
@keyframes arrive{from{opacity:0;translate:0 12px}to{opacity:1;translate:0 0}}
</style></head>
<body>
<canvas aria-label="Panorama de ocho puertas en una sala octogonal. Arrastrá para recorrerla y usá el mapa para elegir una dimensión." tabindex="0"></canvas>
<header><a href="/" target="_blank" rel="noopener" aria-label="UnderTango Club">Ø</a> El mapa que te mira</header>
<div id="hint" role="status">Abriendo la sala…</div>
<nav aria-label="Controles de la sala">
<button id="index" title="Mapa de dimensiones"><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18m6-18v18"/></svg>Mapa</button>
<button id="read" aria-label="Entrar en esta dimensión">3 · Entrar</button>
<button id="gyro" aria-pressed="false"><svg viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2" transform="rotate(25 12 12)"/><path d="M2 10q0-4 4-7m16 11q0 4-4 7"/></svg>Girar</button>
<button id="reset" title="Volver a las Cataratas" aria-label="Volver a las Cataratas"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/></svg></button>
</nav>
<dialog id="panel" aria-label="El mapa que te mira"><button id="x" aria-label="Cerrar">×</button>
<div id="atlas"><small>Ø UnderTango Club</small><h1>El mapa que te mira</h1><p>Elegí una dirección. El 9 y el 0 comparten el centro, justo donde estás vos.</p>
<div id="grid"></div><div id="axis"><button data-id="0">0 · Piso</button><button data-id="9">9 · Cúpula</button></div>
<p class="signature">PABLO CIESLIK &nbsp; / &nbsp; IGUAZÚ</p></div>
<div id="note" hidden><small>Diez dimensiones de la conciencia</small><h1 id="title"></h1><h2 id="question"></h2><p id="desc"></p><p id="source"></p><div id="play"></div><a target="_blank" rel="noopener" id="destination"></a>
<div class="back"><button id="see">Volver a la sala</button><button id="more">Mapa</button></div></div></dialog>
<script>
'use strict';
const data=[
 [
  "0",
  "El punto",
  "¿Dónde falta el punto?",
  "Cuaderno de prelógica",
  "Antes de la primera palabra, mirá el espacio en blanco. Poné un punto. ¿Ya había un lugar para él o acaba de nacer?"
 ],
 [
  "1",
  "La línea",
  "¿Adónde vuelve quien escribe?",
  "Volviendo a Casa",
  "La mano se aleja del margen. Al final del renglón, vuelve a casa. En este rincón del mapa guardo lo que escribo a solas."
 ],
 [
  "2",
  "El plano",
  "¿Cabe un vuelo en una hoja?",
  "Ø · Poética de la autorreferencialidad",
  "La hoja dice «estoy volando». Alguien la dobla en cuatro y la tira por la ventana. Por un instante, la hoja tiene razón."
 ],
 [
  "3",
  "La esfera",
  "¿De qué lado del agua estás?",
  "La leyenda de las cataratas",
  "De este lado del agua soy el que mira. Del otro lado, soy el que tiembla en el reflejo. En nueve momentos, un poema sinfónico recorre las Cataratas."
 ],
 [
  "4",
  "El tiempo",
  "¿Cuándo una nota se vuelve música?",
  "Tanguedia Nº 1",
  "Una tecla ya dejó de sonar. Tocás otra y la primera, en la memoria, acaba de convertirse en el principio de una frase."
 ],
 [
  "5",
  "Lo posible",
  "¿Qué hace el otro cuando elegís?",
  "Conversación en el subsuelo",
  "Dos sillas en un subsuelo. Si habla primero el que se iba, tal vez se quede. ¿Y si habla el que se quedaba?"
 ],
 [
  "6",
  "Las condiciones iniciales",
  "¿Cuánta selva cabe en una semilla?",
  "Iguazú · Selva paranaense",
  "Antes de tu primer paso ya estaban la tierra, el agua y el peso del cuerpo. Cambiá una sola de esas condiciones. ¿Qué danza podría nacer?"
 ],
 [
  "7",
  "La relación",
  "¿En qué orilla empieza un puente?",
  "Argentina · Brasil · Paraguay",
  "Dos ríos, tres países. Una cuerda tensa puede unir dos orillas y también dar una nota. ¿Qué se escucha al cruzar?"
 ],
 [
  "8",
  "Los mundos posibles",
  "¿Cuántos bailan en un abrazo?",
  "Ø UnderTango Club · 860 Multiversos",
  "En el 8 guardamos la obra colectiva. En 860, una decisión del público cambia lo que tocan los músicos y lo que ven los que acaban de decidir."
 ],
 [
  "9",
  "La totalidad",
  "¿Quién mira a quién?",
  "Diez dimensiones de la conciencia",
  "Abajo hay un mapa de la sala. El mapa también debería incluir ese mapa. Y en algún lugar de todos esos mapas tendrías que estar vos."
 ]
],$=id=>document.getElementById(id),cv=document.querySelector('canvas'),img=new Image(),rad=Math.PI/180,order=[3,4,1,7,6,5,8,2],angles=[0,90,-45,0,45,-135,180,135,-90,0];
let yaw=0,pitch=5,zoom=1,paint,ready=false,selected=3,frame=false,notice,ref=null,watch,enabled=false,action=0;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),wrap=a=>((a+180)%360+360)%360-180;
function offset(){return activeId===null?[0,0]:innerWidth>900?[Math.min(.44,480/innerWidth),0]:innerHeight<=550&&innerWidth>innerHeight?[.48,0]:[0,-.54]}
function gpu(gl,texture){
let p=gl.createProgram();
for(let [kind,src] of [[gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 q; void main(){q=pos;gl_Position=vec4(pos,0.,1.);}'],[gl.FRAGMENT_SHADER,'precision highp float; varying vec2 q; uniform vec4 cam; uniform vec2 shift; uniform sampler2D pano; void main(){vec2 a=(q+shift)*cam.xy; float c=cos(cam.w),s=sin(cam.w); float y=c-a.y*s,z=s+a.y*c; vec2 uv=vec2(fract(.5+(cam.z+atan(a.x,y))*.159154943092),.5-atan(z,length(vec2(a.x,y)))*.318309886184); gl_FragColor=texture2D(pano,uv);}']]){
let sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh)}
gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('shader');gl.useProgram(p)
let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);let a=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
let limit=gl.getParameter(gl.MAX_TEXTURE_SIZE)
if(texture.width>limit){let tmp=document.createElement('canvas');tmp.width=limit;tmp.height=limit/2;tmp.getContext('2d').drawImage(texture,0,0,limit,limit/2);texture=tmp}
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture)
if(gl.getError()!==gl.NO_ERROR)throw Error('texture')
let cam=gl.getUniformLocation(p,'cam'),shift=gl.getUniformLocation(p,'shift');return(x,y,l,b)=>{gl.viewport(0,0,cv.width,cv.height);gl.uniform4f(cam,x,y,l,b);gl.uniform2f(shift,...offset());gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
}
function cpu(plane,texture){
const g=plane.getContext('2d'),tmp=document.createElement('canvas'),size=4096;tmp.width=size;tmp.height=size/2;let tc=tmp.getContext('2d');tc.drawImage(texture,0,0,size,size/2);let source=new Uint32Array(tc.getImageData(0,0,size,size/2).data.buffer);tmp.width=tmp.height=1
return(h,v,l,b)=>{const [sx,sy]=offset();let W=plane.width,H=plane.height,out=g.createImageData(W,H),pix=new Uint32Array(out.data.buffer);let c=Math.cos(b),s=Math.sin(b),f=size/(2*Math.PI);
for(let i=0,k=0;i<H;i++){let dy=(1+sy-2*(i+.5)/H)*v,y=c-s*dy,z=s+c*dy;for(let j=0;j<W;j++,k++){let x=(2*(j+.5)/W-1+sx)*h,tx=Math.floor((Math.atan2(x,y)+l)*f+size*.5)&4095,ty=clamp(Math.floor(size*.25-Math.atan2(z,Math.sqrt(x*x+y*y))*f),0,2047);pix[k]=source[ty*size+tx]}}g.putImageData(out,0,0)}
}
let soft=false,plane=cv;
function sizing(){let w=cv.clientWidth,h=cv.clientHeight,a=w/h,scale=Math.min(2,window.devicePixelRatio||1,(soft?870:2400)/Math.max(h,w));plane.width=Math.round(w*scale);plane.height=Math.round(h*scale);redraw()}
function spans(){let a=cv.clientWidth/cv.clientHeight,v=(a<.85?Math.max(.96,Math.min(1.13,.53/a)):a<1.2?.91:Math.max(.71,1.21/a))/zoom;return [a*v,v]}
function redraw(){if(!ready||frame)return;frame=true;requestAnimationFrame(()=>{frame=false;paint(...spans(),yaw*rad,pitch*rad);selected=pitch>53?9:pitch< -48?0:order[(Math.round(yaw/45)%8+8)%8];$('read').textContent=selected+' · Entrar'})}
function info(t,ms=4200){clearTimeout(notice);$('hint').textContent=t;$('hint').style.display=t?'flex':'none';if(ms)notice=setTimeout(()=>{$('hint').style.display='none'},ms)}
function off(){clearTimeout(watch);enabled=false;ref=null;window.removeEventListener('deviceorientation',motion);$('gyro').setAttribute('aria-pressed','false')}
function motion(e){
if(e.alpha==null||e.beta==null||e.gamma==null||!enabled)return;
const a=e.alpha*rad,b=e.beta*rad,g=e.gamma*rad,X=-Math.cos(a)*Math.sin(g)-Math.sin(a)*Math.sin(b)*Math.cos(g),Y=-Math.sin(a)*Math.sin(g)+Math.cos(a)*Math.sin(b)*Math.cos(g),Z=-Math.cos(b)*Math.cos(g),lon=Math.atan2(X,Y)/rad,lat=Math.asin(clamp(Z,-1,1))/rad;
if(!ref){ref=[lon,yaw];clearTimeout(watch);info('Girá a tu alrededor. Mirá también el piso y la cúpula.')}
if($('panel').open||pts.size)return;
if(Math.abs(lat)<88)yaw=wrap(yaw+.42*wrap(lon-ref[0]+ref[1]-yaw));pitch+=.45*(lat-pitch);redraw()}
$('gyro').onclick=async()=>{if(enabled){off();info('Podés arrastrar para mirar alrededor.');return}
let fail=()=>{off();info('El sensor no está disponible. Arrastrá la imagen para recorrerla.',5700)};
try{if(!window.DeviceOrientationEvent)return fail();if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')return fail();
enabled=true;action++;$('gyro').setAttribute('aria-pressed','true');info('Sostené el celular vertical delante tuyo.');window.addEventListener('deviceorientation',motion);watch=setTimeout(fail,3400)}catch{fail()}}
function go(id,detail=false){if(!detail)off();if(!detail){$('panel').close();info('');}const seq=++action,old=yaw,delta=wrap(angles[id]-yaw),p=pitch,v=id===0?-90:id===9?90:detail?10:5,t0=performance.now(),z=zoom,finalZ=detail?(id===0||id===9?1.12:1.24):(id===0||id===9?.88:1),d=matchMedia('(prefers-reduced-motion: reduce)').matches?1:400+Math.abs(delta)*3;
function step(t){if(seq!==action)return;let f=clamp((t-t0)/d,0,1),u=.5-.5*Math.cos(Math.PI*f);yaw=wrap(old+delta*u);pitch=p+(v-p)*u;zoom=z+(finalZ-z)*u;redraw();if(f<1)requestAnimationFrame(step)}requestAnimationFrame(step)}
const pts=new Map();let start,dist=0;
cv.onpointerdown=e=>{action++;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1){start=[e.clientX,e.clientY,performance.now()];dist=0}else{start=null;dist=gap()}info('')}
function gap(){let [a,b]=[...pts.values()];return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
cv.onpointermove=e=>{let p=pts.get(e.pointerId);if(!p)return;if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>7)start=null;let dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);if(Math.abs(dx)+Math.abs(dy)>1&&enabled)off()
if(pts.size===2){let sep=gap();zoom=clamp(zoom*sep/dist,.72,3.2);dist=sep}else{let [h,v]=spans();yaw=wrap(yaw-Math.atan(2*h*dx/cv.clientWidth)/rad);pitch=clamp(pitch+Math.atan(2*v*dy/cv.clientHeight)/rad,-90,90)}redraw()}
cv.onpointerup=e=>{pts.delete(e.pointerId);if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<6&&performance.now()-start[2]<450)enterAt(e.clientX,e.clientY);start=null}
cv.onpointercancel=e=>{pts.delete(e.pointerId);start=null};
cv.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.72,3.2);redraw()}
window.onkeydown=e=>{if($('panel').open)return;if(/^[0-9]$/.test(e.key))return read(+e.key);if(e.key==='Enter'&&e.target===cv)return read(selected);if(e.key==='Escape')document.body.classList.remove('quiet');if(!e.key.startsWith('Arrow'))return;e.preventDefault();off();action++;yaw=wrap(yaw+5*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));pitch=clamp(pitch+5*((e.key==='ArrowUp')-(e.key==='ArrowDown')),-90,90);redraw()}
function openPanel(map){$('atlas').hidden=!map;$('note').hidden=map;if(!$('panel').open)$('panel').showModal()}
function map(){restore();$('panel').classList.remove('detail');for(let b of $('grid').children)b.classList.toggle('active',+b.dataset.id===selected);openPanel(true)}
const places=[
 [
  "punto",
  "Dibujar el punto",
  "/847/primera-voluntad/experiencia.html?v=toma14#sin-camara",
  "Entrar en Primera voluntad"
 ],
 [
  "linea",
  "Seguir la línea",
  "/pablocieslik#obra",
  "Conocer Volviendo a casa"
 ],
 [
  "plano",
  "Desplegar la hoja",
  "/pablocieslik#pc2-writing",
  "Leer a Pablo"
 ],
 [
  "esfera",
  "Oír el agua",
  "/galeria",
  "Ver al Club en escena"
 ],
 [
  "tiempo",
  "Tocar una frase",
  "/musica/componer-sin-instrumentos",
  "Componer sin instrumentos"
 ],
 [
  "posible",
  "Elegir una voz",
  "/subundertango/pages/obradeteatro.html",
  "Conocer la obra de teatro"
 ],
 [
  "origen",
  "Sembrar",
  "/clasesGrupales#horarios",
  "Dar el primer paso"
 ],
 [
  "relacion",
  "Tender el puente",
  "/mapa",
  "Recorrer la Triple Frontera"
 ],
 [
  "mundos",
  "Cruzar los mundos",
  "/860-multiversos",
  "Entrar en 860 Multiversos"
 ],
 [
  "totalidad",
  "Mirar desde el centro",
  "/pablo-cieslik",
  "Conocer al autor"
 ]
];
// Invert the camera projection at the actual tap, even near a corner or after a pinch.
function enterAt(px,py){
  if(!ready)return;
  const box=cv.getBoundingClientRect(),[h,v]=spans(),X=h*(2*(px-box.left)/box.width-1),Y=v*(1-2*(py-box.top)/box.height)
  const b=pitch*rad,forward=Math.cos(b)-Y*Math.sin(b),up=Math.sin(b)+Y*Math.cos(b)
  const lon=wrap(yaw+Math.atan2(X,forward)/rad),slope=up/Math.hypot(X,forward)
  const k=Math.round(lon/45),wall=Math.cos((lon-45*k)*rad)
  if(slope>.87*wall)return read(9)
  if(slope<-.516*wall){
    const distance=-.516/slope
    // The floor dial has the same bearings as the eight murals.
    if(distance>.079&&distance<.199)return read(order[(k+8)%8])
    return read(0)
  }
  read(order[(k+8)%8])
}
let activeId=null,origin=null,audio=null,source=null
const panel=$('panel')
function stopSound(){
  if(source){source.stop();source.disconnect();source=null}
}
function restore(){
  stopSound()
  if(origin){[yaw,pitch,zoom]=origin;origin=null;action++;redraw()}
  activeId=null;redraw()
  panel.classList.remove('detail');document.body.classList.remove('inside')
  if(location.hash)history.replaceState(null,'',location.pathname+location.search)
}
function leave(){restore();panel.close();cv.focus({preventScroll:true})}
panel.addEventListener('cancel',e=>{e.preventDefault();leave()})
panel.addEventListener('click',e=>{
  const r=panel.getBoundingClientRect()
  if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))leave()
})
function tone(seq){
  const Ctx=window.AudioContext||window.webkitAudioContext
  if(!Ctx)return false
  audio=audio||new Ctx();audio.resume()
  seq.forEach((freq,j)=>{
    const t=audio.currentTime+.3*j,o=audio.createOscillator(),g=audio.createGain()
    o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(.11,t+.024);g.gain.exponentialRampToValueAtTime(.0001,t+1.36)
    o.connect(g).connect(audio.destination);o.start(t);o.stop(t+1.42)
  })
  return true
}
function river(button){
  if(source){stopSound();button.textContent='Oír el agua';return}
  const Ctx=window.AudioContext||window.webkitAudioContext
  if(!Ctx){button.textContent='Audio no disponible';return}
  audio=audio||new Ctx();audio.resume()
  const length=audio.sampleRate*4,buffer=audio.createBuffer(2,length,audio.sampleRate)
  for(let c=0;c<2;c++){
    const samples=buffer.getChannelData(c);let p=0
    for(let j=0;j<length;j++){p=p*.965+.035*(Math.random()*2-1);samples[j]=p+.014*(Math.random()*2-1)}
  }
  const gain=audio.createGain();gain.gain.value=0
  gain.gain.linearRampToValueAtTime(.55,audio.currentTime+.6)
  source=audio.createBufferSource();source.buffer=buffer;source.loop=true
  source.connect(gain).connect(audio.destination);source.start()
  button.textContent='Silenciar el agua'
}
function experiment(n){
  const box=$('play');box.replaceChildren()
  const say=document.createElement('div');say.setAttribute('aria-live','polite')
  function add(text,fn){
    const b=document.createElement('button');b.textContent=text;b.onclick=()=>fn(b)
    box.append(b);return b
  }
  if(n===0){
    const sheet=add('Tocá el papel',()=>{})
    sheet.className='sheet';sheet.setAttribute('aria-label','Colocar un punto en el papel')
    sheet.onclick=e=>{
      const dot=document.createElement('i')
      dot.style.left=(e.detail?clamp(e.offsetX,5,sheet.clientWidth-5):sheet.clientWidth/2)+'px'
      dot.style.top=(e.detail?clamp(e.offsetY,5,sheet.clientHeight-5):sheet.clientHeight/2)+'px'
      sheet.replaceChildren(dot);say.textContent='¿Y el espacio que lo rodea?'
    }
  }else if(n===3)add(places[n][1],river)
  else if(n===4){
    const melody=[]
    ;[['Re',293.66],['Fa',349.23],['La',440],['Mi',329.63]].forEach(([key,hz])=>add(key,()=>{
      tone([hz]);melody.push([key,hz]);if(melody.length>8)melody.shift()
      say.textContent=melody.map(v=>v[0]).join(' · ')
    }))
    add('▶ Oír',()=>{if(!melody.length){say.textContent='Tocá dos notas primero.';return}tone(melody.map(v=>v[1]))})
  }else if(n===5){
    add('Me voy',()=>say.textContent='—Me voy.\n—Esperá. Te dejaste la sombra en mi silla.')
    add('Me quedo',()=>say.textContent='—Me quedo.\n—Entonces devolveme la llave de afuera.')
  }else if(n===6){
    add('Tierra',()=>say.textContent='Apoyá el talón. Antes de avanzar, sentí cuánto pesa un paso.')
    add('Agua',()=>say.textContent='Imaginá el agua a la cintura. Volvé a dar ese mismo paso.')
  }else if(n===7){
    ;[['Iguazú',293.66],['Foz',369.99],['Ciudad del Este',440]].forEach(([city,hz])=>add(city,()=>{
      tone([hz]);say.textContent='Tocá dos orillas seguidas para que suenen juntas.'
    }))
  }else if(n===8){
    add('Empieza la danza',()=>say.textContent='Un pie se detiene. El piano alarga la pausa para darle lugar.')
    add('Empieza la música',()=>say.textContent='El piano se queda en una nota. Dos cuerpos inventan cuánto dura.')
  }else if(n===9){
    add('Mirar el piso',()=>{leave();go(0);info('Tocá un número del círculo para viajar a esa puerta.')})
  }else{
    const phrases=n===1?['Salí de casa para escribir una línea.','La línea dobló en la esquina.','Al otro lado del papel estaba mi casa.']:['Esta página contiene un pájaro.','El pájaro lleva una hoja en el pico.','Esta página.']
    let line=0
    add(places[n][1],b=>{say.textContent=phrases[line];line=(line+1)%phrases.length;b.textContent=line?'Seguir leyendo':'Volver al principio'})
  }
  box.append(say)
}
function read(n){
  if(!ready)return
  stopSound();info('')
  if(!origin)origin=[yaw,pitch,zoom]
  activeId=n
  const [id,title,q,src,body]=data[n], [slug,,url,link]=places[n]
  history.replaceState(null,'','#'+slug)
  panel.classList.add('detail');document.body.classList.add('inside')
  $('title').textContent=id+' · '+title;$('question').textContent=q;$('source').textContent=src;$('desc').textContent=body
  $('destination').href=url;$('destination').textContent=link+' ↗'
  $('see').onclick=leave
  experiment(n);openPanel(false);panel.scrollTop=0
  go(n,true)
}
function deepLink(){
  const n=places.findIndex(p=>'#'+p[0]===location.hash)
  if(n>=0)read(n);else if(panel.open)leave()
}
addEventListener('hashchange',deepLink)

for(let n of [2,3,4,8,'centro',1,5,6,7]){
let b=document.createElement('button');b.dataset.id=n;b.innerHTML=n==='centro'?'9 / 0<span>El mapa</span>':n+'<span>'+['','Línea','Plano','Esfera','Tiempo','Posibilidad','Condiciones','Relación','Mundos'][n]+'</span>';b.onclick=()=>read(n==='centro'?0:n);$('grid').append(b)}
$('axis').querySelectorAll('button').forEach(b=>b.onclick=()=>read(+b.dataset.id));$('reset').onclick=()=>go(3);$('read').onclick=()=>read(selected);$('index').onclick=$('more').onclick=map;$('x').onclick=leave
window.addEventListener('resize',sizing);
function renderPhoto(texture){
  try{
    const gl=cv.getContext('webgl',{alpha:false,antialias:false})
    if(!gl)throw Error('sin WebGL')
    paint=gpu(gl,texture)
  }catch{
    soft=true
    if(plane===cv){
      plane=document.createElement('canvas')
      plane.style.cssText='position:fixed;inset:0;pointer-events:none'
      plane.setAttribute('aria-hidden','true');cv.after(plane)
    }
    paint=cpu(plane,texture)
  }
  const first=!ready
  ready=true;sizing()
  if(first){
    info('Arrastrá o activá Girar. Tocá una puerta para entrar.',6400)
    deepLink()
  }
}
function detailImage(){
  const full=new Image()
  full.onload=()=>renderPhoto(full)
  full.onerror=()=>{if(!ready)info('No se pudo cargar la sala. Volvé a abrir la página.',0)}
  full.src='/inmersion/sala.webp'
}
img.onload=()=>{renderPhoto(img);detailImage()}
img.onerror=detailImage
img.src='/inmersion/inicio.webp'

</script></body></html>`;
