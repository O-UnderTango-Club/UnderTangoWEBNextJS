"use strict";
(()=>{
let cv=document.getElementById('view');const $=s=>document.getElementById(s),panel=$('panel'),content=$('content'),out=$('outside'),params=new URLSearchParams(location.search);
const en=(params.get('lang')||navigator.language).startsWith('en'),T=(a,b)=>en?b:a;
document.documentElement.lang=en?'en':'es';
if(en){
 document.title='Ø 360 · The work of works — UnderTango Club';
 $('home').title='Centre';
 $('close').setAttribute('aria-label','Close');
 document.querySelector('meta[name="description"]').content='Explore the UnderTango archive in 8 and leave an idea for a new work in the other rooms.';
}
$('help').setAttribute('aria-label',T('Cómo recorrer','How to explore'));
const names=T(['Órganon','Literatura','Poesía','Ensayos','Visuales','Teatro','Música','Comunidad','UnderTango','El mapa'],['Organon','Literature','Poetry','Essays','Visuals','Theatre','Music','Community','UnderTango','The map']);
const dept=T(['Programación','Escena','Moda','Academia','Comunicación','Técnica','Música','Economía','Gobernanza','Equipo'],['Code','Stage','Fashion','Academy','Media','Stagecraft','Music','Economics','Governance','Team']);
const questions=T(['','¿Qué palabra abre el próximo capítulo?','¿Cómo se dobla un verso?','¿Qué regla aprendimos sin leerla?','¿Qué imagen falta en esta pared?','¿A quién le toca decidir?','¿Cómo suena lo que hacemos juntos?','¿Qué te gustaría intercambiar?','¿Cuántos bailan en un abrazo?','¿Dónde estás en el mapa?'],['','What word opens the next chapter?','How do you fold a verse?','Which rule did we learn without reading it?','What is missing from this wall?','Whose turn is it to decide?','What do we sound like together?','What would you exchange?','How many people dance in an embrace?','Where are you on this map?']);
const works=T([
 ['Diez dimensiones de la conciencia y la naturaleza de los números','El ensayo de Pablo Cieslik da origen al mapa. Primero, una página en blanco. Después, un punto. ¿Qué cambió para que apareciera un lugar? El texto de referencia se conserva aparte. Esta sala no modifica el documento.'],
 ['El libro que se escribe al leerlo','Imaginá que cada pausa en la lectura decide la extensión de la próxima frase. ¿Cómo leerían dos desconocidos el mismo libro?'],
 ['Ø · Poética de la autorreferencialidad','¿Y si cada lector pudiera disponer un verso en el espacio? Dejá una línea propia para el próximo visitante.'],
 ['El código no escrito','Los ensayos conviven acá con las leyes y los acuerdos. Un gesto, una pausa, dejar pasar a alguien. ¿Qué regla del encuentro intuís antes de que alguien la escriba?'],
 ['El ojo de la obra','En 860, el baile vuelve a la pantalla a través de quienes lo filman. ¿Cómo mostrarías algo que nadie llegó a registrar?'],
 ['AI Ex Machina','Una tragedia en proyecto. En las pantallas, los dioses son inteligencias artificiales. En escena, los héroes son humanos. El público es el coro y debe votar. Cada desenlace deja una consecuencia. ¿Qué decisión les darías?'],
 ['860 · Primera Voluntad','Teclado, síntesis, visuales y decisiones colectivas. En Multiversos, el público pudo intervenir en la música y aportar videos. La improvisación volvió a la pista y a la pantalla.'],
 ['Una red de intercambios','¿Y si una ficha de juego sirviera para ofrecer una hora de escucha a cambio de una coreografía? Imaginá un intercambio sin dinero ni promesas de rendimiento.'],
 ['El archivo vivo','Entrá al universo de UnderTango Club. Cada departamento guarda una parte de la historia. Explorá los paneles a ambos lados. En la pared del fondo podés dejar una estela.'],
 ['La obra de las obras','Recorré lo que hicimos en el 8. Salí de ahí y encontrá un espacio para lo que todavía no hicimos. Una obra nueva puede cambiar este mismo mapa.']
],[
 ['Ten Dimensions of Consciousness and the Nature of Numbers','Pablo Cieslik’s essay is the starting point of this map. First, a blank page. Then a dot. What changed for a place to appear? The original document is kept separately and cannot be edited here.'],
 ['A book written as you read','Imagine that every pause changes the length of the next sentence. How would two strangers read the same book?'],
 ['Ø · Poetics of self-reference','What if readers could position a line of poetry in space? Leave your own line for the next visitor.'],
 ['The unwritten code','Essays share this space with rules and agreements. A gesture, a pause, letting someone pass. Which rule do you sense before anyone writes it down?'],
 ['The eye of the work','In 860, dance returns to the screen through the people filming it. How would you show what nobody captured?'],
 ['AI Ex Machina','A proposed tragedy. AI gods on screens. Human heroes on stage. The audience becomes a Greek chorus and votes. Every ending carries consequences. What decision would you give them?'],
 ['860 · Primera Voluntad','Keys, synthesis, visuals and collective decisions. At Multiversos, the audience could influence music and contribute videos. Improvisation returned to the dance floor and screen.'],
 ['An exchange network','What if a game token let you offer an hour of listening in exchange for a choreography? Imagine exchanges without money or promised returns.'],
 ['The living archive','Walk into UnderTango Club. Each department holds part of its story. Explore both walls and leave a trace at the far end.'],
 ['The work of works','Visit 8 to see what we have made. Step outside to find space for what we have yet to make. Each new work can change this very map.']
]);
const log=T([
 'El 80 refleja al 0 en UnderTango. Acá las ideas se vuelven instrucciones. GitHub conserva versiones de la web, Supabase sostiene los datos y Vercel sirve el recorrido. Abrí la partitura pública del 360 para ver cómo una sala se convierte en ocho pasajes.',
 'El abrazo se vuelve espectáculo. En el archivo hay registros de tango en pareja y producciones colectivas.',
 'La ropa acompaña al cuerpo que gira. ¿Qué parte de un abrazo podría quedar dibujada en una prenda?',
 'Aprender escuchando y haciendo. El taller de composición permite probar una idea sin tener un instrumento.',
 'Cada registro vuelve a contar una función desde otra mirada. Explorá la selección audiovisual del Club.',
 'Escena, luces y pantallas. El desafío de 860 fue conectar una decisión del público con lo que ocurría en vivo.',
 '8 es UnderTango. 6 es música. 0 es tecnología. De ese encuentro nació 860. En diciembre de 2026 presentamos la obra en Multiversos. La cámara, los teléfonos y los instrumentos trajeron voces y gestos del público al escenario.',
 '¿Cómo sostener una producción y repartir sus frutos entre quienes la hacen posible? Una pregunta abierta para cada obra.',
 '¿Cómo acuerdan las reglas quienes van a convivir en una obra? Acá el Club piensa sus decisiones colectivas.',
 'Artistas, técnicos, docentes y público se encuentran en el mismo espacio. ¿Con quién harías tu próxima obra?'
],[
 '80 mirrors 0 within UnderTango. Ideas become instructions. GitHub keeps versions of the website, Supabase holds the data and Vercel serves the experience. Inspect the 360 code to see how a room becomes eight passages.',
 'An embrace becomes a show. Watch duets and collective productions in the archive.',
 'Clothes follow a turning body. How could an embrace leave its outline in a garment?',
 'Learning by listening and making. The composition workshop lets you try an idea without owning an instrument.',
 'Every recording tells the story of a performance from another perspective. Watch the Club’s selection.',
 'Stage, lights and screens. One challenge in 860 was connecting audience decisions to live events.',
 '8 is UnderTango. 6 is music. 0 is technology. Together they gave rise to 860. We performed it at Multiversos in December 2026. Cameras, phones and instruments brought audience voices and gestures into the show.',
 'How can a production sustain itself and reward the people who make it possible? An open question for every work.',
 'How do the people who share a work agree on its rules? Here the Club considers collective decisions.',
 'Artists, technicians, teachers and audiences gather here. Who would you make your next work with?'
]);
const colors=['#ffe1a4','#83eeff','#ffa7bd','#b9f9bc'];
let world,active=9,dir=8,hit=8,wallRoom=0,ink=0,timer,since=0,held=new Set(),drag=null,token='',seq=0;
try{world=createWorld(cv,names,dept,questions,en)}catch(e){console.warn(e);const fresh=cv.cloneNode();cv.replaceWith(fresh);cv=fresh;world=createWorld(cv,names,dept,questions,en,true)}
function hint(s){clearTimeout(timer);$('hint').style.opacity=1;$('hint').textContent=s;timer=setTimeout(()=>$('hint').style.opacity=0,5700)}
function add(tag,txt,box=content,cls=''){let e=document.createElement(tag);e.textContent=txt;e.className=cls;box.append(e);return e}
function btn(txt,fn,box=content,cls=''){let e=add('button',txt,box,cls);e.type='button';e.onclick=fn;return e}
function link(txt,url,cls=''){let a=add('a',txt+' ↗',content,cls);a.rel='noopener noreferrer';a.target='_blank';a.href=url}
function instrument860(){link(T('Abrir la interfaz de 860','Open the 860 interface'),'/860','gold')}
function stop(){held.clear();drag=null}
function open(k,title){stop();seq++;wallRoom=0;content.replaceChildren();if(!panel.open)panel.showModal();add('small',k);add('h1',title);panel.scrollTop=0}
function close(){if(panel.open)panel.close();stop();cv.focus()}
function center(){if(!world)return map();world.go();close();hint(T('Arrastrá para mirar · ↑ ↓ caminar · ← → girar','Drag to look · ↑ ↓ walk · ← → turn'))}
function jump(i){if(!world)return detail(i);world.go(i);close();if(i===8)hint(T('Tocá los paneles laterales o acercate al muro del fondo','Tap the side panels or approach the far wall'));else if(i===0)detail(0)}
function map(){
 open('Ø  /  360',T('La obra de las obras','The work of works'));
 add('p',world?T('Entrá por el 8. Los demás espacios esperan tu idea.','Start at 8. The other spaces await your idea.'):T('Este navegador no activó WebGL. Podés recorrer el archivo y los muros desde el mapa.','WebGL is unavailable. Visit the archive and walls from this map.'));
 let grid=add('div','',content,'tiles');
 for(let i of [2,3,4,8,9,1,5,6,7]){
  if(i===9){let c=add('div','',grid);btn('9',()=>detail(9),c);btn('0',()=>detail(0),c);continue}
  let b=btn('',()=>jump(i),grid);add('b',i,b);add('span',names[i],b)
 }
 if(world)btn(T('Centro','Centre'),center);btn(T('Archivo del 8','Archive of 8'),()=>detail(8));btn(T('Mirar el cielo','Look up'),sky);link('360 Proto','/360-proto')
}
function more(i){if(i!==0)btn(T('✎  Dejar una estela','✎  Leave a trace'),()=>notes(i),content,'gold');
 if(world&&i&&i!==9)btn(T('Caminar en ','Walk into ')+i,()=>jump(i));
 btn(T('Mapa','Map'),map)}
function archive(j){
 open('Ø / 8 / '+(80+j),j===6?'86  →  860':(80+j)+' · '+dept[j]);add('p',log[j]);
 if(j===0){link(T('Código del recorrido','Walkthrough code'),'/inmersion/sala3d.js');link('360 Proto','/360-proto');btn('0 · '+names[0],()=>detail(0))}
 if([1,4,9].includes(j))link(T('Ver registros','Watch recordings'),'/galeria');
 if(j===3)link(T('Taller','Workshop'),'/musica/componer-sin-instrumentos');
 if(j===2)btn('2 · '+names[2],()=>detail(2));
 if(j===5||j===6){instrument860();link(T('Registro de 860','860 footage'),'https://www.youtube.com/shorts/iaROQQy1MxU');link('Multiversos · 12/12/2026','https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/');btn('6 · '+names[6],()=>detail(6))}
 if(j===7||j===8)btn(j===7?names[7]:names[3],()=>detail(j===7?7:3));
 btn('8 · UnderTango',()=>detail(8));btn(T('Estelas','Traces'),()=>notes(8))
}
function detail(i){
 if(i>=80)return archive(i-80);
 const kind=i===8||i===6||i===4?T('Archivo','Archive'):i===0?T('Referencia','Reference'):i===9?'Ø':T('Por crear','In development');
 open(kind+' / '+i+' · '+names[i],works[i][0]);add('p',works[i][1]);
 if(i===8){let grid=add('div','',content,'dept');dept.forEach((s,j)=>{let b=btn('',()=>archive(j),grid);add('b',80+j,b);add('span',s,b)});link(T('Galería de video','Video gallery'),'/galeria')}
 if(i===6)instrument860();
 if(i===6||i===4)btn('8  →  86  →  860',()=>archive(6));
 if(i===0)btn('80 · '+dept[0],()=>archive(0));
 if(i===9)link('360 Proto','/360-proto');
 if(i===3){let el=add('blockquote','');let b=btn(T('Leer entre líneas','Read between the lines'),()=>{el.textContent=T('¿Qué acordamos cuando hacemos silencio para escuchar a otro?','What do we agree to when we fall silent to hear another person?');b.remove()})}
 more(i)
}
function help(){
 open('Ø  /  Pablo Cieslik  ·  UnderTango Club',T('Cómo recorrer','How to explore'));
 add('p',T('Flechas arriba y abajo para caminar, izquierda y derecha para girar. También podés usar WASD, arrastrar para mirar y tocar una puerta para entrar. Tocá el arco de regreso para volver al centro y elegir otra puerta.','Use up and down to walk, left and right to turn. You can also use WASD, drag to look and tap a door to enter. Tap the arch you entered through to return to the centre and choose another door.'));
 add('p',T('M abre el mapa. E abre lo que mirás. N abre las estelas. Mirá hacia abajo para encontrar el 0 y hacia arriba para salir. Volvé al centro con Ø o Inicio.','M opens the map, E explores, N opens traces. Look down to find 0 or up to leave. Use Ø or Home to return to the centre.'));
 btn(T('Entrar al 8','Visit 8'),()=>jump(8),content,'gold');btn(T('Mapa','Map'),map);link('360 Proto','/360-proto')
}
function sky(){if(!world)return outside();close();world.pos.pitch=1.43;world.invalidate()}
function outside(){
 stop();close();const box=$('real'),video=out.querySelector('video');box.replaceChildren();out.showModal();
 const title=add('h1',T('El cielo sigue del otro lado.','The sky continues beyond the screen.'),box);
 const info=add('p',T('Apartá la mirada de la pantalla. ¿Qué hay cerca tuyo?','Look away from the screen. What is close to you?'),box);
 if(navigator.mediaDevices?.getUserMedia){
  const camera=btn(T('Ver mi entorno · Cámara local','See my surroundings · Local camera'),async()=>{
   camera.disabled=true;
   try{let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if(!out.open||!camera.isConnected){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream;title.hidden=true;camera.hidden=true;info.textContent=T('Solo en este dispositivo. Sin grabar ni enviar.','On this device only. No recording or upload.')
   }catch{info.textContent=T('La cámara no se abrió. Podés cerrar esta pestaña para salir.','Camera unavailable. You can close this tab to leave.');camera.disabled=false}
  },box)}
 btn(T('Volver a Ø','Return to Ø'),()=>out.close(),box)
}
function cameraOff(){let v=out.querySelector('video');v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null}
out.onclose=()=>{cameraOff();if(world){world.pos.pitch=.09;world.invalidate()}};
window.addEventListener('pagehide',cameraOff);

try{token=localStorage.getItem('estelas-v1')||''}catch{}
if(!/^[a-f0-9]{48}$/.test(token)){token=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('estelas-v1',token)}catch{}}
const cache={},pending={};
async function request(sala,op='read',data={}){
 const k=pending[sala]=(pending[sala]||0)+1;
 const resp=await fetch('/api/estelas360',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,sala,token,...data})});
 const result=await resp.json();
 if(!resp.ok||!Array.isArray(result.notes)) throw Error(result.error||'offline');
 if(k===pending[sala]){cache[sala]=result.notes;world?.wall(sala,result.notes)}
 return cache[sala]||result.notes
}
function notes(i){
 if(!i)return detail(0);
 open('Ø / '+i+' · '+names[i],T('Estelas','Traces'));wallRoom=i;let ticket=seq;
 add('p',T('¿Qué te gustaría hacer realidad? Escribí en este muro público. Evitá compartir datos privados. Podés borrar tu estela desde este navegador si conservás sus datos.','What would you like to make real? This is a public wall. Avoid private details. You can erase your trace from this browser if you keep its data.'));
 const form=add('form',''),body=add('textarea','',form);body.maxLength=180;body.minLength=2;body.required=true;body.placeholder=questions[i];body.setAttribute('aria-label',T('Tu idea','Your idea'));
 let label=add('label',T('Firma o @usuario público (opcional)','Signature or public @handle (optional)'),form);
 const sig=add('input','',form);sig.id='firma';sig.maxLength=29;sig.autocomplete='off';label.htmlFor='firma';
 const picker=add('div','',form);picker.id='colors';colors.forEach((c,j)=>{const b=btn('',()=>{ink=j;[...picker.children].forEach((e,n)=>e.setAttribute('aria-pressed',String(n===j)))},picker);b.style.background=c;b.setAttribute('aria-label',T('Tinta ','Ink ')+(j+1));b.setAttribute('aria-pressed',String(ink===j))});
 const send=add('button',T('Publicar estela','Post trace'),form,'gold');send.type='submit';
 btn(T('Ver la pared','See wall'),()=>{if(world){world.go(i,i===8?11.7:10.1);if(i!==8)world.pos.yaw+=Math.PI/2;world.pos.pitch=i===8?-.11:.18}close()},form);
 let status=add('p','');status.setAttribute('role','status');let list=add('section','');
 async function sync(op='read',data={}){
  send.disabled=true;status.textContent='…';
  try{const rows=await request(i,op,data);if(ticket!==seq)return;
   if(op==='write')body.value='';
   status.textContent=op==='write'?T('Publicada en el muro.','Posted on the wall.'):op==='flag'?T('Reportada y oculta para vos.','Reported and hidden for you.'):op==='erase'?T('Estela borrada.','Trace erased.'):rows.length?T('Últimas estelas','Recent traces'):T('Todavía no hay estelas acá.','No traces here yet.');
   list.replaceChildren();
   for(let row of rows){let el=add('article','',list);const p=add('blockquote',row.body,el);p.style.color=colors[row.ink];add('small',(row.signature||'Ø')+' · '+new Date(row.created).toLocaleDateString(en?'en':'es-AR'),el);
    let control=btn(row.mine?T('Borrar','Erase'):T('Reportar','Report'),()=>{if(confirm(row.mine?T('¿Borrar tu estela?','Erase your trace?'):T('¿Reportar y ocultar?','Report and hide?'))){control.disabled=true;sync(row.mine?'erase':'flag',{id:row.id})}},el)}
  }catch(e){status.textContent=e.message==='wait'?T('Esperá un poco antes de volver a publicar.','Please wait before posting again.'):e.message==='invalid'?T('Revisá texto y firma. Sin enlaces, teléfonos ni correos.','Check your text and signature. No links, phone numbers or email addresses.'):T('No se pudo confirmar la conexión al muro. Actualizá para comprobar antes de reenviar.','Connection unconfirmed. Refresh to check before trying again.')}
  finally{send.disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();if(!send.disabled)sync('write',{body:body.value,signature:sig.value,ink})};
 btn(T('Actualizar','Refresh'),()=>sync());sync()
}
let last='';function hud(){
 let old=active;active=world.where();dir=world.direction();hit=world.aim();
 if(active!==old)request(active).catch(()=>{});
 let k=[active,dir,hit].join('/');if(k===last)return;last=k;
 const skyward=hit==='sky',returning=hit==='center',wall=typeof hit==='string'&&hit.startsWith('w')&&active!==8;
 $('over').textContent=skyward?T('Más allá de Ø','Beyond Ø'):active===9?T('La obra de las obras','The work of works'):active+'  /  '+names[active];
 $('enter').textContent=returning?T('Volver al centro','Return to centre'):skyward?T('Salir al mundo','Step outside'):hit===0?'0 · '+names[0]:wall?T('Leer las estelas','Read traces'):hit>=80?hit+' · '+dept[hit-80]:active===9?T('Entrar · ','Enter · ')+(hit||dir)+' '+names[hit||dir]:T('Explorar ','Explore ')+active;
 $('pen').hidden=skyward||hit===0||wall;
 $('pen').textContent='✎ '+T('Estela','Trace')+' · '+active
}
function action(h=hit){
 if(!world)return map();
 if(h==='center')return center();
 if(h==='sky')return outside();
 if(h==='w8'&&arguments.length===0)return detail(8);
 if(typeof h==='string')return notes(+h.slice(1));
 if(h===0||h>=80)return detail(h);
 if(active===9)return jump(h||dir);
 if(h&&h!==active)return center();
 detail(active)
}
$('home').onclick=center;$('map').onclick=map;$('help').onclick=help;$('sky').onclick=sky;$('enter').onclick=()=>action();$('pen').onclick=()=>notes(active);$('close').onclick=close;
$('map').textContent=T('Mapa','Map');$('sky').textContent=T('✧ Cielo','✧ Sky');$('lang').textContent=T('EN','ES');$('lang').onclick=()=>{let url=new URL(location.href);url.searchParams.set('lang',T('en','es'));if(active!==9)url.searchParams.set('sala',active);else url.searchParams.delete('sala');location.assign(url.href)};
panel.onclose=()=>{seq++;wallRoom=0};
panel.addEventListener('click',e=>{let r=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))close()});
window.onblur=stop;document.onvisibilitychange=()=>{if(document.hidden){stop();if(out.open)out.close();cameraOff()}};
if(!world){$('pad').hidden=true;$('enter').textContent=T('Recorrer archivo','Explore archive');$('pen').textContent=T('Estelas','Traces');map();return}
document.querySelectorAll('[data-key]').forEach(b=>{
 b.setAttribute('aria-label',b.dataset.key);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(b.dataset.key)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>held.delete(b.dataset.key);
 b.onclick=e=>{if(e.detail===0){held.add(b.dataset.key);setTimeout(()=>held.delete(b.dataset.key),175)}}
});
window.onkeydown=e=>{
 if(panel.open||out.open||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 if(['arrowup','arrowdown','arrowleft','arrowright','a','d','w','s','q','z','pageup','pagedown'].includes(k)){held.add(k);e.preventDefault();return}
 if(e.repeat)return;
 if(k==='m')map();else if(k==='n')notes(active);else if(k==='home')center();else if(k==='e')action();else if(/^[0-9]$/.test(k))jump(+k)
};
window.onkeyup=e=>held.delete(e.key.toLowerCase());
cv.onpointerdown=e=>{if(drag)return;cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0}};
cv.onpointermove=e=>{if(drag?.id!==e.pointerId)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);
 world.pos.yaw-=dx*2.3/Math.max(400,innerWidth);world.pos.pitch=Math.max(-1.565,Math.min(1.565,world.pos.pitch+dy*2.4/innerHeight));world.invalidate()};
cv.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const click=drag.m<7;drag=null;if(click)action(world.aim(e.clientX/innerWidth,e.clientY/innerHeight))};
cv.onpointercancel=()=>drag=null;
cv.onwheel=e=>{e.preventDefault();world.walk(-Math.sign(e.deltaY),0,0,0,.13)};
window.onresize=world.invalidate;
cv.onwebglcontextlost=e=>{e.preventDefault();map()};cv.onwebglcontextrestored=()=>location.reload();
const key=k=>held.has(k)?1:0;
function loop(ms){
 const dt=Math.min(.14,(ms-since)/1000);since=ms;
 if(!panel.open&&!out.open){
  if(held.size)for(let tick=0;tick<Math.ceil(dt/.055);tick++)world.walk(key('arrowup')+key('w')-key('arrowdown')-key('s'),key('d')-key('a'),key('arrowright')-key('arrowleft'),key('q')+key('pageup')-key('z')-key('pagedown'),dt/Math.ceil(dt/.055));
  world.draw(held.size>0||!!drag);hud()
 }
 requestAnimationFrame(loop)
}
center();const initial=params.get('sala');if(initial&&/^[0-9]$/.test(initial))jump(+initial);
request(9).catch(()=>{});setInterval(()=>{if(!document.hidden&&!panel.open&&!out.open)request(active).catch(()=>{})},30000);
requestAnimationFrame(loop);
})();
