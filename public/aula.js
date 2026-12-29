(() => {
"use strict";
const modules={
 identidad:["Identidad artística","Tu primera decisión","Elegí una canción, una escena o una obra tuya. Imaginá a alguien que acaba de verla y sale a la calle.","¿Qué te gustaría que hiciera distinto al salir?","¿Qué gesto, sonido o silencio tuyo podría provocar eso?","Probá una versión de 30 segundos con esa decisión y otra sin ella. ¿Cuál se parece más a vos?"],
 escena:["Pierde la vergüenza escénica","Prepararte para exponerte","Prepará un momento concreto en el que vas a exponerte: tu primera acción, tu intención y una forma de continuar con seguridad.","/taller360.html?t=escena"],
 presencia:["Presencia escénica","Antes de la primera palabra","Entrá en una habitación, detenete y mirá hacia donde estaría tu público. Volvé a entrar con una intención distinta.","¿Qué cambió en tu cuerpo?","¿Qué querés comunicar antes de hablar?","Repetí la entrada haciendo un solo cambio. Dejá que se vea antes de decir nada."],
 aprende:["Método Aprende","Memoria por asociación","Recordá conceptos y nombres a través de imágenes y relaciones.","/taller360.html?t=aprende"],
 disciplina:["Disciplina y mentalidad","El día que no tenés ganas","Pensá en una práctica que venís postergando. Hoy tenés solo cinco minutos.","¿Qué parte podés hacer en ese tiempo?","¿Qué señal concreta te dirá que terminaste?","Poné un temporizador y hacelo. Ajustá el mínimo según lo que efectivamente pudiste hacer."],
 escribir:["Escritura creativa","Tu primera escena","Dale un deseo a un personaje y poné algo en su camino.","/taller360.html?t=escribir"],
 crear:["Creatividad audiovisual","Del bloqueo al primer plano","Convertí un detalle de tu entorno en un guion de quince segundos.","/taller360.html?t=crear"],
 libro:["Escribir un libro","Tu primer capítulo","Dale forma a tu idea con una portada y unas primeras palabras.","/escribir-un-libro.html"],
 voz:["Hablar en público","Una frase para diez mil personas","Probá tu voz, tu intención y la primera frase de tu presentación.","/taller360.html?t=escena&practica=voz"],
 canto:["Canto e interpretación","Del sonido a la palabra","Explorá una frase desde el tarareo hasta la interpretación.","/taller360.html?t=escena&practica=canto"],
 danza:["Aprendé a bailar lo que sea","Disfrutar y compartir","Escuchá la música, encontrá tu propio movimiento y aprendé a compartir el espacio sin depender de un estilo.","/taller360.html?t=danza"],
 tango:["Tango","Caminar y escuchar","Poné un tango que te guste. A solas y con espacio, cambiá el peso de un pie al otro. Caminá cuatro pulsos, pará y escuchá cuándo te dan ganas de volver a caminar.","¿Qué escuchaste cuando decidiste parar?","¿Qué te dio la señal para seguir?","Repetí el recorrido haciendo la pausa en otro lugar. Elegí con qué versión te quedás."],
 piano:["Piano y lectura","El eco de cinco teclas","Escuchá, buscá las notas y repetí un fragmento en el teclado virtual o en tu instrumento.","/musica/aprender-piano#eco-piano"],
 "piano-sin-piano":["Aprendé a tocar el piano sin piano ya, ahora mismo","Cinco ejercicios de piano","Tocá nueve teclas y practicá cinco movimientos breves con sonido.","/piano-sin-piano.html"],
 componer:["Composición","Una idea musical","Explorá cómo suena tu primera idea sin necesidad de tener un instrumento.","/musica/componer-sin-instrumentos"],
 produccion:["Producción artística","De la idea a la señal","El público entra y la sala está en silencio. Diseñá los primeros diez segundos de tu obra.","¿Qué va a percibir el público?","¿Quién hace qué y con qué señal?","Leé solo la segunda respuesta a alguien. ¿Podría poner en marcha la escena con esa indicación?"],
 negocio:["El negocio del arte","¿Quién decide?","Elegí una obra y un lugar concreto donde te gustaría presentarla.","¿Quién iría a verla y por qué?","¿Quién podría contratarla y qué necesita resolver?","Escribí una línea para cada persona. Conservá las dos como punto de partida de tu propuesta."],
 negociacion:["Negociaciones","El caché y el viaje","Te invitan a presentar tu obra en otra ciudad. Te ofrecen un monto que incluye todo.","¿Qué gastos tendrías que conocer antes de aceptar?","¿Qué podés ajustar y qué necesitás cuidar?","Ensayá una contrapropuesta que distinga el trabajo artístico, el traslado y la técnica."],
 proyectos:["Gerencia de proyectos","Del estreno a hoy","Elegí un proyecto. Imaginate que hoy es el día de la entrega.","¿Qué tiene que existir y quién puede comprobarlo?","¿Qué decisión, si se demora, podría frenar todo?","Retrocedé desde esa entrega hasta encontrar la primera tarea que podés cerrar hoy. Poné responsable y fecha."],
 logistica:["Estrategia y logística","La prueba de sonido","La función es a las 20. El armado lleva 90 minutos y la prueba, 45. Querés media hora de margen.","¿A qué hora tiene que estar el equipo en la sala?","¿Qué harías si recién te abren a las 18?","El plan original empieza a las 17.15. Si te abren a las 18, revisá qué podés adelantar fuera de la sala sin sacrificar la prueba."],
 equipo:["Equipos técnicos","Cuando nadie da la señal","Pensá en un ensayo donde dos personas esperaban que la otra resolviera algo.","¿Qué tarea quedó en el aire?","¿Quién decide, quién ejecuta y cómo avisa que terminó?","Convertí tu respuesta en una instrucción que se pueda probar en el próximo ensayo. Después revisá qué rol falta o se superpone."],
 comunidad:["Construcción de comunidad","Que la próxima versión sea de todos","Elegí algo que estás creando y pensá en la primera persona a la que se lo mostrarías.","¿Qué te gustaría que se lleve de esa experiencia?","¿Qué podría decirte que te haría cambiar algo?","Probá pedir esa opinión sin explicar tu intención. Después contale qué decidiste hacer con lo que te dijo."]
};
const routes={
 artista:["Artista","Quiero vivir de lo que hago","Empezá por lo que querés expresar. Trabajá tu oficio y aprendé a sostener una carrera propia.","identidad escena presencia canto danza tango voz escribir crear libro piano piano-sin-piano componer aprende disciplina negocio comunidad"],
 productor:["Producción artística","Quiero hacer posible una obra","Uní la visión del artista con las decisiones de equipo, sala y presupuesto que le dan forma.","produccion equipo logistica negociacion negocio escena presencia danza comunidad proyectos"],
 gestor:["Gerencia de proyectos","Quiero llevar una idea a término","Partí de un resultado, organizá personas y recursos, y evaluá qué cambió después de la entrega.","proyectos logistica equipo negociacion disciplina aprende negocio comunidad"]
};
const href=k=>"/carrera.html?m="+k;
const el=(node,sel)=>node.querySelector(sel);
const known=k=>Object.hasOwn(modules,k);
const title=k=>known(k)?modules[k][0]:"";
const account='/api/moneda360';
const api=async(data,endpoint=account+'/aula')=>{
 const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
 const j=await r.json().catch(()=>({}));
 if(!r.ok||j.retry)throw Error(j.error||'No pudimos confirmar la operación. Volvé a intentar.');
 return j;
};
let state,loading;
function list(){
 if(!loading)loading=api({op:"list"}).then(d=>state=d).catch(err=>{loading=null;throw err});
 return loading;
}
const remembered=k=>state?.entries.find(x=>x.key===k);
function update(d){
 state.logged=d.logged;
 state.entries=state.entries.filter(x=>x.key!==d.entry.key).concat(d.entry);
 state.pending=state.pending.filter(m=>m!==d.entry.key);
 if(document.getElementById('campus'))header();
}
async function act(button,action){
 const area=button.closest('.ut-block')||button.parentElement;
 const status=el(area,'[role=status]');
 if(status)status.textContent='';
 button.disabled=true;
 try{await action()}catch(e){if(status)status.textContent=e.message==='Failed to fetch'?'No se pudo conectar. Conservamos lo que escribiste, intentá otra vez.':e.message}
 finally{button.disabled=false}
}
const info='<p role="status" aria-live="polite"></p>';
const link='<a class="ut-text" href="https://www.threads.com/@metodoaprende" target="_blank" rel="noopener noreferrer">Conversá con Método Aprende en Threads ↗</a>';
function focus(box){const h=el(box,'h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:"start"})}}
const practiceGoals=new Map();
function week(box,k,thanks=false){
 const entry=remembered(k),n=entry.done.length;
 box.innerHTML=`<div class="ut-block">
 <small>Ø 360　/　${title(k)}</small>
 <h2>${thanks?'Gracias por ser parte.':n===7?'Completaste el módulo.':'Tu módulo completo'}</h2>
 <p>${thanks?'Tu devolución ya llegó al equipo. ':''}Tenés el módulo entero con seguimiento de 7 días. Podés abrir todas las prácticas desde hoy y avanzar a tu ritmo.</p>
 ${entry.requested?'<p class="ut-ok">Recibimos tu pedido de acompañamiento. El equipo tiene tu objetivo y tu correo.</p>':`<details class="ut-support" ${thanks?'open':''}><summary>Quiero que Pablo y el equipo me acompañen</summary>
 <p>Dejanos tu objetivo y un correo para hacer el seguimiento personal durante 7 días. La primera respuesta es de una persona y puede demorar. También podés seguir por tu cuenta.</p>
 <form><label>Nombre<input required name="name" maxlength="90" autocomplete="given-name"></label>
 <label>Correo electrónico<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
 <label>¿Qué te gustaría lograr en ${title(k).toLowerCase()} esta semana?<textarea required name="goal" maxlength="600" rows="3"></textarea></label>
 <label class="ut-check"><input type="checkbox" name="permission" required> Acepto que UnderTango me contacte por correo para este seguimiento.</label>
 <button>Solicitar seguimiento personal</button></form></details>`}
 <p><b>${n} de 7 prácticas completadas</b></p><progress max="7" value="${n}"></progress>
 <div class="ut-days"></div>${info}
 <p class="ut-muted">Guardamos los días que marcás, sin guardar tus obras ni tus ensayos. ${state.logged?'Tu avance está vinculado a tu cuenta.':'El acceso queda en este navegador mientras conserves sus cookies. Para usar otro dispositivo, vinculá tu avance con Google desde la carrera.'}</p>
 ${document.getElementById('campus')?'<a class="ut-text" href="#account">Mi cuenta ↑</a>':'<a class="ut-text" href="'+href(k)+'">Ir a mi módulo y a mi cuenta →</a>'}
 <a class="ut-text" href="/carrera.html">Explorar la carrera completa →</a>${link}</div>`;
 const form=el(box,'form');
 if(form&&practiceGoals.has(k))el(form,'textarea[name=goal]').value=practiceGoals.get(k);
 if(form)form.onsubmit=e=>{e.preventDefault();const b=el(form,'button');act(b,async()=>{
  const data=Object.fromEntries(new FormData(form));const d=await api({op:"request",key:k,version:entry.version,...data,consent:data.permission==='on'});
  update(d);week(box,k);focus(box)
 })};
 const first=entry.days.findIndex((_,i)=>!entry.done.includes(i+1));
 entry.days.forEach((instruction,i)=>{
  const day=i+1,done=entry.done.includes(day),row=document.createElement('details');
  row.open=i===first;
  row.innerHTML=`<summary>${done?'✓ ':''}Día ${day} ${done?'· Completado':''}</summary><p></p>`;
  el(row,'p').textContent=instruction;
  if(k==='piano-sin-piano'&&day===1&&entry.requested){
   const a=document.createElement('a');a.href='/piano-dia-1.html';a.className='ut-text';a.textContent='Abrir la práctica del Día 1 →';row.append(a);
  }else if(!done){
   const btn=document.createElement('button');btn.type='button';btn.textContent='Marcar día '+day+' como hecho';
   btn.onclick=()=>act(btn,async()=>{
    const d=await api({op:'progress',key:k,day,version:entry.version});update(d);entry.version=d.entry.version;entry.done=d.entry.done;
    row.open=false;el(row,'summary').textContent='✓ Día '+day+' · Completado';btn.remove();
    el(box,'progress').value=entry.done.length;el(box,'b').textContent=entry.done.length+' de 7 prácticas completadas';
    const next=Array.from(box.querySelectorAll('.ut-days details')).find(r=>el(r,'button'));
    if(next){next.open=true;el(next,'summary').focus()}else{el(box,'h2').textContent='Completaste el módulo.';focus(box)}
   });
   row.append(btn);
  }
  el(box,'.ut-days').append(row);
 });
}
function review(box,k){
 box.classList.add('ut-aula');
 if(remembered(k)){week(box,k);return}
 box.innerHTML=`<div class="ut-block"><small>Ø 360　 /　${title(k).toUpperCase()}</small>
 <h2>¿Qué te pasó con el ejercicio?</h2>
 <p>Este espacio es nuevo y lo estamos armando con vos. Si algo te sorprendió, te divirtió o te dejó a mitad de camino, contanos. Con lo que nos digas vamos a mejorar la próxima práctica.</p>
 <p><strong>Si nos dejás una devolución, te regalamos el módulo entero con seguimiento de 7 días.</strong></p>
 <form><label>Contanos con tus palabras<textarea required rows="4" name="review" placeholder="Me pasó que…" maxlength="1200"></textarea></label>
 <input type="hidden" name="website" value="">
 <p class="ut-muted">La lee el equipo de UnderTango en privado. No hace falta que sea positiva. Podés participar sin dejar tu nombre ni tu correo.</p>
 <button>Enviar mi devolución y abrir el módulo</button>
 ${info}</form><p class="ut-muted">Promoción de lanzamiento · Sin tarjeta ni cobros. Valor previsto por módulo fuera de la promoción, USD 1.</p>
 ${link}</div>`;
 const form=el(box,'form'),button=el(form,'button');
 form.onsubmit=e=>{e.preventDefault();act(button,async()=>{
  const data=Object.fromEntries(new FormData(form));
  if(!data.review.trim())throw Error('Escribí una devolución antes de enviarla.');
  await list();
  if(remembered(k)){week(box,k);focus(box);return}
  const d=await api({op:'review',key:k,...data});update(d);week(box,k,true);focus(box)
 })};
 list().then(()=>{if(remembered(k)&&form.isConnected&&!el(form,'textarea').value)week(box,k)}).catch(()=>{el(box,'[role=status]').textContent='No pudimos consultar tu avance. Al enviar volveremos a intentar.'});
}
/* Devolución breve y anónima; ningún dato de contacto en este cierre. */
window.utQuickFeedback=(box,k)=>{
 if(!known(k))return;
 box.classList.add("ut-aula");
 const done=()=>{box.innerHTML='<div class="ut-block"><p role="status" class="ut-ok">¡Gracias por tu devolución!</p><a class="ut-text" href="'+href(k)+'">Continuar al módulo →</a></div>'};
 if(remembered(k)){done();return}
 box.innerHTML=`<div class="ut-block"><label for="ut-quick-review-${k}">Tu devolución nos ayuda a preparar la siguiente etapa.</label>
 <textarea id="ut-quick-review-${k}" rows="3" maxlength="1200" placeholder="Contanos cómo te fue…"></textarea>
 <button type="button">Enviar devolución</button>${info}</div>`;
 const value=el(box,"textarea"),button=el(box,"button");
 button.onclick=()=>act(button,async()=>{
  const feedback=value.value.trim();
  if(!feedback){value.focus();throw Error("Escribí tu devolución antes de enviarla.")}
  await list();
  if(!remembered(k)){const d=await api({op:"review",key:k,review:feedback});update(d)}
  done()
 });
 list().then(()=>{if(value.isConnected&&remembered(k)&&!value.value)done()}).catch(()=>{if(value.isConnected)el(box,"[role=status]").textContent="No pudimos consultar tu avance. Al enviar volveremos a intentar."});
};
window.utStageEnroll=(box,goal,back)=>{
 const k="escena";
 const confirmed=()=>{
  box.innerHTML=`<div class="ut-block"><h2>¡Felicitaciones por dar este paso!</h2><p>Recibimos tu solicitud. Una vez que la revisemos, te enviaremos por correo el comienzo de tu programa de 7 días.</p><p>¡Gracias por confiar en nosotros!</p></div>`;
  focus(box);
 };
 box.classList.add("ut-aula");
 box.innerHTML=`<div class="ut-block"><h2>Vamos juntos.</h2>
 <p>Dejanos tu nombre y tu correo para que podamos acompañarte de forma personalizada. El programa es gratuito durante el lanzamiento.</p>
 <form><label>Nombre<input name="name" required maxlength="90" autocomplete="given-name"></label>
 <label>Correo electrónico<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
 <label class="ut-check"><input type="checkbox" name="permission" required> Acepto que UnderTango me contacte por correo para este seguimiento.</label>
 <button type="submit">Enviar mi solicitud</button>${info}</form>
 <button type="button" class="ut-minor">Volver a mis respuestas</button></div>`;
 const form=el(box,"form"),button=el(form,"button");
 el(box,".ut-minor").onclick=back;
 form.onsubmit=e=>{e.preventDefault();act(button,async()=>{
  const data=Object.fromEntries(new FormData(form));
  await list();
  if(!remembered(k)?.requested){
   const d=await api({op:"enroll",key:k,name:data.name,email:data.email,goal,consent:data.permission==="on"});
   update(d);
  }
  confirmed();
 })};
 list().then(()=>{if(form.isConnected&&remembered(k)?.requested){confirmed()}}).catch(()=>{if(form.isConnected)el(form,"[role=status]").textContent="No pudimos consultar tu avance. Al confirmar volveremos a intentar."});
 focus(box);
};
window.utWritingEnroll=(box,draft={})=>{
 const k="escribir";
 box.classList.add("ut-aula");
 const confirmed=()=>{
  box.innerHTML='<div class="ut-block"><h2>¡Felicitaciones por dar este paso!</h2><p>Recibimos tu solicitud. Una vez que la revisemos, te enviaremos por correo el comienzo de tu programa de 7 días de escritura creativa.</p><p>¡Gracias por confiar en nosotros!</p></div>';
  focus(box);
 };
 box.innerHTML=`<div class="ut-block"><h2>Este es solo el comienzo.</h2>
 <p>Queremos acompañarte durante 7 días con prácticas breves de escritura creativa, a tu ritmo y según lo que quieras lograr. Este programa es gratuito.</p>
 <form><label>Nombre<input name="name" required maxlength="90" autocomplete="given-name"></label>
 <label>Correo electrónico<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
 <label>¿Qué te mueve a escribir?<textarea name="why" rows="3" required maxlength="260"></textarea></label>
 <label>¿Qué te gustaría lograr con la escritura durante estos 7 días?<textarea name="goal" rows="3" required maxlength="260"></textarea></label>
 <label class="ut-check"><input type="checkbox" name="permission" required> Acepto que UnderTango me contacte por correo para este seguimiento.</label>
 <button type="submit">Quiero comenzar mi programa gratuito</button>${info}</form>
 <p class="ut-muted">Tus respuestas y datos de contacto se guardan al confirmar. Tu escena queda en esta pestaña.</p></div>`;
 const form=el(box,"form"),button=el(form,"button");
 for(const field of form.elements){if(!field.name)continue;if(field.type==="checkbox")field.checked=draft[field.name]===true;else if(typeof draft[field.name]==="string")field.value=draft[field.name]}
 form.oninput=e=>{const field=e.target;if(field.name)draft[field.name]=field.type==="checkbox"?field.checked:field.value};
 form.onsubmit=e=>{e.preventDefault();act(button,async()=>{
  const data=Object.fromEntries(new FormData(form));
  const why=data.why.trim(),goal=data.goal.trim();if(!why||!goal)throw Error("Contanos un poquito sobre tu objetivo.");
  await list();
  if(!remembered(k)?.requested){
   const d=await api({op:"enroll",key:k,name:data.name,email:data.email,goal:"Motivación: "+why+" | Objetivo: "+goal,consent:data.permission==="on"});
   update(d);
  }
  confirmed();
 })};
 list().then(()=>{if(form.isConnected&&remembered(k)?.requested)confirmed()}).catch(()=>{if(form.isConnected)el(form,"[role=status]").textContent="No pudimos consultar tu avance. Al confirmar volveremos a intentar."});
};
window.utDanceFeedback=box=>window.utQuickFeedback(box,"danza");
window.utReview=(box,k,goal)=>{if(typeof goal==='string'&&goal.trim())practiceGoals.set(k,goal.trim().slice(0,600));review(box,k)};
document.querySelectorAll('[data-ut-review]').forEach(b=>review(b,b.dataset.utReview));
const campus=document.getElementById("campus");
if(!campus)return;
const params=new URLSearchParams(location.search);
let key=params.get('m');
if(params.has("sesion")){try{key=sessionStorage.getItem("ut-volver");sessionStorage.removeItem("ut-volver")}catch{}}
if(!known(key))key="";
const content=el(campus,'#content');
const acc=el(campus,'#account');
function header(){
 acc.innerHTML=`<div class="ut-block ut-account"><button type="button" class="ut-minor">${state.logged?'Cerrar sesión':'Ingresar con Google'}</button>${info}</div>`;
 const btn=el(acc,'button');
 btn.onclick=()=>act(btn,async()=>{
  if(state.logged){await api({op:"logout"},account);location.replace('/carrera.html');return}
  try{sessionStorage.setItem("ut-volver",key)}catch{}
  const r=await api({op:"profileLogin",aula:true},account);
  if(!r.url)throw Error("No pudimos abrir Google.");
  location.assign(r.url);
 });
 const resume=el(campus,'#resume');
 resume.innerHTML=state.entries.length?'<small>MI RECORRIDO</small><div class="ut-list">'+state.entries.filter(x=>known(x.key)).map(e=>'<a href="'+href(e.key)+'">'+title(e.key)+' · '+e.done.length+'/7</a>').join('')+'</div>':'';
 if(!state.logged&&state.entries.length)resume.insertAdjacentHTML('beforeend','<p class="ut-muted">Tus módulos están en este navegador. Ingresá con Google para vincularlos y poder volver desde otro dispositivo.</p>');
 for(const k of state.pending.filter(known)){
  const item=document.createElement('div');item.className='ut-block';item.innerHTML='<p>Hay un avance sin vincular en este dispositivo. Vinculalo solo si es tuyo.</p><button>Vincular '+title(k)+' a mi cuenta</button>'+info;
  const b=el(item,'button');b.onclick=()=>act(b,async()=>{await api({op:'import',key:k});location.replace(href(k))});resume.append(item);
 }
 if(!state.logged&&state.entries.length){
  const del=document.createElement('button');del.className='ut-minor';del.textContent='Quitar acceso de este navegador';
  del.onclick=()=>{if(confirm('Sin una cuenta vinculada perderás el acceso a los avances de este navegador. ¿Continuar?'))act(del,async()=>{await api({op:'forget'});location.reload()})};resume.append(del)
 }
}
function catalog(){
 content.innerHTML=`<div class="ut-hero"><small>Ø 360　 /　 FORMACIÓN ABIERTA</small><h1>Acompañamiento de carreras <em>artísticas</em></h1>
 <p>Una misma obra se mira desde tres lugares. El artista imagina qué quiere decir. Quien produce encuentra cómo llevarlo a escena. Quien gestiona organiza el trabajo para que suceda y pueda sostenerse.</p></div>
 <h2>¿Por dónde querés empezar?</h2><p>Elegí un recorrido. Podés cambiar de rol y combinar los ${Object.keys(modules).length} módulos. El avance de cada uno se guarda una sola vez.</p>
 <div id="paths"></div><div id="cards"></div>`;
 const select=id=>{
  const route=routes[id];
  for(const b of el(content,'#paths').children)b.setAttribute('aria-pressed',String(id===b.value));
  el(content,'#cards').innerHTML='<p>'+route[2]+'</p>'+route[3].split(' ').map((k,i)=>`<a class="ut-card" href="${href(k)}"><small>${String(i+1).padStart(2,'0')}</small><span><b>${title(k)}</b><br>${modules[k][1]}</span><small>${remembered(k)?remembered(k).done.length+'/7':'↗'}</small></a>`).join('');
 };
 for(const [id,r] of Object.entries(routes)){
  const b=document.createElement('button');b.value=id;b.innerHTML='<b>'+r[0]+'</b><br>'+r[1];b.onclick=()=>select(id);el(content,'#paths').append(b);
 }
 select(Object.hasOwn(routes,params.get('rol'))?params.get('rol'):'artista');
}
function literaryFooter(){
 const footer=el(campus,'footer');
 footer.classList.add('ut-lit-footer');
 footer.innerHTML=`<section class="ut-lit-author">
 <small>QUIEN TE ACOMPAÑA</small><h2>Pablo Cieslik</h2>
 <p>Estudié literatura y filosofía. Empecé a publicar relatos breves y a trabajar como corrector literario en la prensa. Escribí <a href="https://tintalibre.com.ar/book/45/Volviendo_a_casa" target="_blank" rel="noopener"><i>Volviendo a casa</i></a> (Tinta Libre, 2012), novela elegida para representar a Misiones en la Feria Internacional del Libro de Buenos Aires de 2013, y <a href="https://www.goodreads.com/book/show/193548078-1n1" target="_blank" rel="noopener"><i>1n1</i></a> (2023), un libro ilustrado. También escribo teatro.</p>
 <div class="ut-list"><a href="https://www.elterritorio.com.ar/noticias/2013/03/22/339410-misiones-ya-tiene-los-textos-que-la-representaran-en-la-feria-del-libro" target="_blank" rel="noopener">Selección Feria del Libro 2013 ↗</a><a href="https://bpm.parquedelconocimiento.com/Files/Otras/DiccionarioBPM2017.pdf#page=44" target="_blank" rel="noopener">Diccionario de Escritores Misioneros ↗</a></div>
 </section><section class="ut-lit-invitation"><h2>Sigamos creando.</h2><p>Si decidís hacer este camino con nosotros, te acompañamos desde tus primeras páginas con una revisión estilística, gramatical y literaria, respetando tu voz. Cuando termines tu libro, vas a contar también con una reseña de tu obra en nuestro canal <a href="https://www.youtube.com/@la-critica-literaria" target="_blank" rel="noopener"><i>La crítica literaria</i></a>, si querés compartirla con el mundo.</p><p>Lo hacemos por amor a la literatura y por las ganas de seguir explorando la creatividad juntos. Creemos que la prosperidad es ayudar a otros a cumplir sus sueños. El intento ya es parte del camino hacia hacerlos realidad.</p><p>Probá el ejercicio. Si nos dejás una devolución sincera, te regalamos el módulo entero con seguimiento de 7 días. Lo que nos cuentes nos va a ayudar a construirlo juntos.</p><p class="ut-muted">Durante el lanzamiento no hay cobros ni suscripciones.</p><a class="ut-text" href="https://www.threads.com/@metodoaprende" target="_blank" rel="noopener">Contanos cómo te fue ↗</a></section>`;
}
function lesson(k){
 const [name,label,prompt,a,b,test]=modules[k];
 document.title=name+' · Acompañamiento de carreras artísticas | Ø 360';
 if(k==='libro'){
  content.innerHTML=`<section class="ut-literary-intro">
 <div class="ut-lit-copy">
  <small class="ut-lit-reveal ut-lit-first">Ø 360 · ESCRITURA</small>
  <h1 class="ut-lit-reveal ut-lit-first">Escribir un libro</h1>
  <p class="ut-lit-lead ut-lit-reveal ut-lit-second">Escribir para el mundo, es escribir un mundo, el tuyo.</p>
  <p class="ut-lit-reveal ut-lit-third">Crear es un camino que no siempre es fácil, pero vale la pena transitarlo. Uno de sus primeros frutos es descubrir de qué sos capaz, hacerte más fuerte y aprender a valorar tu propia voz.</p>
 </div>
 <div class="ut-lit-visual" aria-hidden="true">
  <div class="ut-lit-book">
   <div class="ut-lit-page"><span>Primera página</span><i>Todo empieza<br>con una palabra.</i><b></b><b></b><b></b></div>
   <div class="ut-lit-cover"><span>Ø</span><i>Tu<br>libro</i><small>POR ESCRIBIR</small></div>
  </div>
 </div>
 <div class="ut-lit-practice ut-lit-reveal ut-lit-fourth"><h2>Imaginá cómo se vería tu libro.</h2><p>En este primer ejercicio vas a darle un título, una portada y unas primeras palabras. Al terminar lo vas a poder hojear y guardar.</p><div id="start"></div></div>
 </section><div id="end"></div>`;
  literaryFooter();
 }else{
 if(k==='escribir')literaryFooter();
 content.innerHTML=`<small>ACOMPAÑAMIENTO DE CARRERAS ARTÍSTICAS</small><h1>${name}</h1>
 ${k==='escribir'?'<p>La disciplina necesita la fluidez de la creatividad. La disciplina sola no alcanza, porque el bloqueo creativo es normal; la creatividad sola tampoco, porque escribir requiere insistencia. Las dos juntas nos ayudan a escribir mejor, disfrutar la escritura y concretar ese libro que siempre quisimos escribir. Estamos acá para acompañarte.</p>':''}
 <div class="ut-block"><small>PRÁCTICA ABIERTA　 /　 ${label.toUpperCase()}</small>
 <p>${prompt}</p><div id="start"></div></div><div id="end"></div>`;}
 const start=el(content,'#start'),end=el(content,'#end');
 if(!b){start.innerHTML='<a class="ut-button" href="'+a+'">'+(k==='libro'?'Crear mi primer libro →':'Ir al ejercicio →')+'</a>';
 if(k==='escribir')end.insertAdjacentHTML('beforebegin','<div class="ut-list"><a href="/carrera.html?m=libro">Quiero escribir mi libro →</a><a href="/taller360.html?t=aprende">Conocé el Método Aprende →</a></div>');
if(remembered(k))week(end,k);else if(params.get("opinar")==="1")review(end,k);return}
 start.innerHTML=`<form><label>${a}<textarea rows="2" required maxlength="650"></textarea></label>
 <label>${b}<textarea rows="2" required maxlength="650"></textarea></label>
 <p class="ut-muted">Esto queda en esta pestaña. Después elegís si querés compartir una devolución.</p>
 <button>Probar mi idea</button>${info}</form><div id="test" hidden><p></p><blockquote></blockquote><p>${test}</p><button>Ya lo probé</button></div>`;
 const panel=el(start,'#test'),form=el(start,'form');
 form.onsubmit=e=>{
  e.preventDefault();const inputs=[...form.querySelectorAll('textarea')];
  if(inputs.some(t=>!t.value.trim())){el(form,'[role=status]').textContent='Completá las dos ideas.';return}
  el(form,'[role=status]').textContent='';panel.hidden=false;
  el(panel,'p').textContent='Tu punto de partida';el(panel,'blockquote').textContent=inputs.map(t=>t.value.trim()).join('\n');
  panel.scrollIntoView({block:'start'});
 };
 el(panel,'button').onclick=()=>{review(end,k);focus(end)};
 if(remembered(k))week(end,k);
}
function render(){if(key)lesson(key);else catalog()}
render();
list().then(()=>{
 header();
 if(key&&remembered(key))week(el(content,"#end"),key);
 if(!key)for(const link of content.querySelectorAll(".ut-card")){const e=remembered(new URL(link.href).searchParams.get("m"));if(e)link.lastElementChild.textContent=e.done.length+"/7"}
 if(params.get('sesion')==='retry')el(acc,'[role=status]').textContent='No se completó el ingreso. Volvé a intentarlo.';
 if(params.has('sesion'))history.replaceState(null,'',key?href(key):'/carrera.html');
}).catch(()=>{acc.innerHTML='<a class="ut-text" href="">No pudimos recuperar tu avance. Volvé a intentar.</a>'});
})();
