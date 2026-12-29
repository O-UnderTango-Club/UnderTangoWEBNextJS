/* Dos prácticas abiertas, con recorridos independientes. Los datos de los ejercicios no salen del navegador. */
(function(){
"use strict";
window.utStartStageDance=function(kind){
 const by=id=>document.getElementById(id);
 const scene=kind==="escena", title=scene?"Pierde la vergüenza escénica":"Aprendé a bailar lo que sea";
 const stepCount=scene?4:3, data={};
 const art=by("art"), form=by("f"), lesson=by("lesson"), result=by("result"), intro=by("intro");
 document.body.classList.add("ut-stage");
 const oldLink=by("creative-link");if(oldLink)oldLink.style.display="none";
 document.title=title+" · Ø 360";
 by("title").textContent=title;
 art.setAttribute("class","stage-art");
 const colors=scene?["#e9fcb0","#92d7bd"]:["#e9fcb0","#8cd6d5"];
 art.innerHTML=scene
  ?'<path d="M35 104V60Q300 -42 565 60V104" fill="none" stroke="'+colors[1]+'" stroke-width="1.3"/><path d="M115 104L257 8H343L485 104" fill="'+colors[0]+'" opacity=".12"/><ellipse cx="300" cy="96" rx="125" ry="7" fill="'+colors[0]+'" opacity=".22"/><circle cx="300" cy="51" r="8" fill="'+colors[0]+'"/><path d="M300 62V85M284 72L300 65L316 72M291 96L300 85L309 96" stroke="'+colors[0]+'" stroke-width="3" fill="none" stroke-linecap="round"/>'
  :'<path d="M28 73Q126 10 224 73T420 73T572 45" stroke="'+colors[1]+'" stroke-width="2" fill="none"/><path d="M28 91Q126 28 224 91T420 91T572 63" stroke="'+colors[0]+'" stroke-width="1" opacity=".5" fill="none"/><g fill="'+colors[0]+'"><ellipse cx="183" cy="48" rx="9" ry="17" transform="rotate(-23 183 48)"/><ellipse cx="228" cy="29" rx="9" ry="17" transform="rotate(25 228 29)"/><ellipse cx="363" cy="54" rx="9" ry="17" transform="rotate(-20 363 54)"/><ellipse cx="408" cy="34" rx="9" ry="17" transform="rotate(25 408 34)"/></g>';
 if(scene){
  by("tag").textContent="ACOMPAÑAMIENTO PERSONALIZADO · 7 DÍAS";
  intro.textContent="";
  lesson.innerHTML=`<div class="stage-reveal">
   <p>¿Querés hablar ante una cámara y el miedo te lo impide? ¿Tenés que exponerte ante un público y la ansiedad te paraliza? ¿Querés sentirte libre al expresarte, bailar, cantar o actuar sobre un escenario?</p>
   <p class="stage-move">Este espacio es para vos.</p>
   <p>Puede que al principio no resulte tan evidente, pero la disciplina y la valentía están profundamente relacionadas. Cuanto más valientes somos, más dispuestos estamos a intentarlo día a día. Y cada vez que lo intentamos, fortalecemos nuestra valentía.</p>
   <p>La seguridad también se ejercita. Estamos acá para acompañarte en ese proceso.</p>
   <p>Queremos ofrecerte un plan de 7 días para avanzar a tu lado en tus objetivos. Si estás dispuesto a sumar combustible a tus sueños, entonces vamos.</p>
   <h2>Ayudanos a ayudarte.</h2></div>`;
  form.innerHTML=`<label for="scene-goal">¿Cuál es tu objetivo en el escenario o ante las cámaras?</label>
   <textarea id="scene-goal" name="goal" rows="3" required maxlength="260"></textarea>
   <label for="scene-worry">¿Cuál sentís que es el principal tema que querés resolver?</label>
   <textarea id="scene-worry" name="worry" rows="3" required maxlength="260"></textarea>
   <p>Haciendo clic a continuación vamos a iniciar un programa de 7 días de breves prácticas y conocimientos para que la disciplina sea tu amiga y la ansiedad un combustible para que produzcas eso que —vos sabés— merece salir al aire y ante el público.</p>
   <button type="submit">Empezar mi programa de 7 días</button><p style="text-align:center;color:#b2cec5;font-size:15px;margin:-8px 0 20px">Este programa es gratuito</p>`;
  by("privacy").textContent="Tus respuestas quedan en esta pestaña hasta que confirmes la solicitud de acompañamiento.";
  form.onsubmit=e=>{
   e.preventDefault();
   const goal=by("scene-goal").value.trim(),worry=by("scene-worry").value.trim();
   if(!goal||!worry){(!goal?by("scene-goal"):by("scene-worry")).focus();return}
   form.hidden=true;lesson.hidden=true;
   window.utStageEnroll(result,"Objetivo: "+goal+" | Principal tema a resolver: "+worry,()=>{
    result.replaceChildren();form.hidden=false;lesson.hidden=false;by("scene-goal").focus();
   });
   result.scrollIntoView({block:"start"});
  };
  return;
 }
 function render(n,heading,copy,body,fields,button,next){
  lesson.querySelector("audio")?.pause();
  by("tag").textContent="PRÁCTICA ABIERTA · "+n+" / "+stepCount;
  intro.textContent=copy;
  lesson.innerHTML='<div class="stage-progress" role="progressbar" aria-label="Avance de la práctica" aria-valuemin="0" aria-valuemax="'+stepCount+'" aria-valuenow="'+n+'">'+Array.from({length:stepCount},(_,i)=>'<span class="'+(i<n?'active':'')+'"></span>').join('')+'</div><h2 tabindex="-1"></h2>'+body;
  lesson.querySelector("h2").textContent=heading;
  result.replaceChildren();form.replaceChildren();form.onsubmit=null;
  fields.forEach(f=>{
   const l=document.createElement("label");l.htmlFor="stage-"+f.key;l.textContent=f.name;
   const x=document.createElement(f.area?"textarea":"input");x.id=l.htmlFor;x.name=f.key;x.required=!!f.required;x.maxLength=f.max||350;x.placeholder=f.placeholder||"";
   if(f.area)x.rows=3;
   if(data[f.key])x.value=data[f.key];
   l.append(x);form.append(l);
  });
  if(button){
   const b=document.createElement("button");b.type="submit";b.textContent=button;form.append(b);
   form.onsubmit=e=>{
    e.preventDefault();
    const inputs=[...form.querySelectorAll("input,textarea")];
    for(const x of inputs){const v=x.value.trim();if(x.required&&!v){x.setCustomValidity("Contanos un poquito para continuar.");x.reportValidity();return}data[x.name]=v}
    next();
   };
   form.oninput=e=>e.target.setCustomValidity?.("");
  }
  if(n>1&&(scene||n!==3)){const back=document.createElement("button");back.type="button";back.className="stage-back";back.textContent="Volver al paso anterior";back.onclick=()=>steps[n-2]();form.append(back)}
  if(n>1){lesson.querySelector("h2").focus({preventScroll:true});window.scrollTo({top:0,behavior:"auto"})}
 }
 const input=(key,name,placeholder,required=true,area=false)=>({key,name,placeholder,required,area});
 function danceFinish(){
  render(3,"Perfecto, entonces vamos con todo","","<p class='stage-move'>El que baila es más feliz.</p>",[],null,null);
  window.utDanceFeedback(result);
 }
 function danceListen(){
  render(2,"Ponele al play.","Acá se trata de espontaneidad: que el cuerpo no tarde tanto a la hora de moverse.",`<div class="stage-player">
   <span class="stage-track">Viaje a la Luna</span>
   <audio controls preload="metadata" aria-label="Escuchar un fragmento de Viaje a la Luna" src="/recursos-djs-vjs-media/viaje-a-la-luna-cortina.mp3"></audio>
   <div class="stage-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
   <p class="stage-audio-error" hidden>Si no se reproduce, poné una canción que te guste y seguí.</p>
  </div><div aria-live="polite"><p class="stage-move" hidden>¿Ves cómo movés la cabeza? Bueno, ¿qué te parece si ahora movemos todo el cuerpo?</p></div>`,[],"Ya encontré mi movimiento",danceFinish);
  const audio=lesson.querySelector("audio"),player=lesson.querySelector(".stage-player"),prompt=lesson.querySelector(".stage-move"),next=form.querySelector('button[type="submit"]');
  next.hidden=true;
  const reveal=()=>{if(prompt.hidden){prompt.hidden=false;next.hidden=false;prompt.classList.add("stage-reveal");next.classList.add("stage-reveal")}};
  const stop=()=>player.classList.remove("playing");
  audio.addEventListener("play",()=>player.classList.add("playing"));
  audio.addEventListener("timeupdate",()=>{if(audio.currentTime>=4)reveal()});
  audio.addEventListener("pause",stop);audio.addEventListener("ended",()=>{stop();reveal()});
  audio.addEventListener("error",()=>{stop();lesson.querySelector(".stage-audio-error").hidden=false;reveal()});
  if(audio.error){lesson.querySelector(".stage-audio-error").hidden=false;reveal()}
 }
 function finish(){
  render(4,scene?"No tenés que hacerlo solo.":"Bailá para disfrutar y compartir.","",scene?'<p>Ya preparaste una entrada y una manera de continuar si algo no sale como esperabas. Eso vale más que intentar hacerlo perfecto.</p><p>Soy Pablo Cieslik. Llevo más de veinte años trabajando con la música, el arte y los escenarios. Conozco lo que pasa antes de salir a escena, y cómo podemos trabajar la espontaneidad, la energía y la seguridad desde la práctica.</p><p>Queremos acompañarte durante siete días, con ejercicios adaptados a tu presentación, tus tiempos y lo que te preocupa. Si tu fecha está cerca, empezá por lo que podés hacer hoy: no tenés que esperar siete días para probarlo.</p>':'<p>Acabás de practicar tres herramientas que podés llevar a casi cualquier pista: escuchar, cambiar el peso y jugar con las pausas. Bailar no es ejecutar todo perfecto: es estar presente, disfrutar y compartir el espacio con los demás.</p><p>Soy Pablo Cieslik, músico, director y docente de danza en UnderTango Club. Queremos que encuentres tu propia manera de moverte y que las personas que bailan con vos también puedan disfrutar.</p><p>Te invitamos a un acompañamiento de siete días para que practiques según tu objetivo y el contexto donde quieras bailar.</p>',[],null,null);
  const panel=document.createElement("div");panel.className="stage-summary";
  const h=document.createElement("h3");h.textContent="Tu objetivo";const p=document.createElement("p");
  p.textContent=data.goal+(data.when?" · "+data.when:"");
  panel.append(h,p);
  if(data.anchor){const a=document.createElement("p");a.textContent=scene?"Mi primer paso: "+data.anchor:"Mi movimiento: "+data.anchor;panel.append(a)}
  lesson.append(panel);
  const box=document.createElement("div");result.append(box);
  const goal=(data.goal+(data.when?" | Fecha u ocasión: "+data.when:"")+(data.worry?" | Me preocupa: "+data.worry:"")+(data.anchor?" | Mi punto de partida: "+data.anchor:"")).slice(0,600);
  window.utReview(box,kind,goal);
 }
 const steps=scene?[
  ()=>render(1,"Hay algo que se acerca.","¿Tenés que bailar, cantar, actuar, hablar ante un público o exponerte de alguna otra manera? Si ese momento se acerca y querés sentirte más seguro, llegaste al lugar indicado.",'<p>Los nervios no dicen que no seas capaz. Vamos a preparar lo que tenés que hacer, de manera sencilla y concreta. No se trata de elegir un tipo de actuación, sino de encontrar tu propia seguridad al exponerte.</p>',[
   input("goal","¿Qué vas a hacer frente a otras personas?","Ej. presentar mi trabajo ante todo el curso"),
   input("when","¿Cuándo o en qué ocasión va a suceder?","Ej. este viernes, en una reunión"),
   input("worry","¿Qué es lo que más te preocupa?","Ej. quedarme en blanco",false,true)
  ],"Prepararme para ese momento",()=>steps[1]()),
  ()=>render(2,"Volvé a tu cuerpo.","Antes de pensar en lo que los demás puedan estar pensando, reconocé dónde estás.",'<ol class="stage-exercise"><li>Buscá una posición cómoda. Sentí el apoyo de tus pies o tu cuerpo en la silla.</li><li>Soltá los hombros y la mandíbula. Hacé tres respiraciones tranquilas, sin forzarlas.</li><li>Imaginá tu llegada al escenario. Mirá un punto adelante y dejá que tus manos estén cómodas.</li><li>Hacé una pequeña acción con intención: un gesto, un sonido, un movimiento o tu primera palabra. No hace falta hacerlo perfecto.</li></ol>',[
   input("anchor","¿Cuál es la primera acción que vas a hacer cuando te toque empezar?","Ej. mirar al público, saludar y hacer una pausa",true,true)
  ],"Ya tengo mi primer gesto",()=>steps[2]()),
  ()=>render(3,"Tu energía tiene un destino.","No tenés que demostrar quién sos. Pensá en lo que querés compartir con quienes están ahí.",'<ol class="stage-exercise"><li>Elegí una palabra que represente lo que querés transmitir: alegría, belleza, claridad, curiosidad, emoción…</li><li>Ensayá tus primeros diez segundos a solas. Usá la acción que elegiste antes. <strong>Repetilos dos veces</strong>, a tu ritmo.</li><li>Ahora ensayá una pausa. Si te perdés, detenete un instante, recuperá el próximo gesto o palabra y seguí.</li><li>Hacelo una última vez pensando en una persona que querés que disfrute lo que vas a compartir.</li></ol>',[
   input("intention","¿Qué querés transmitir al público?","Ej. entusiasmo"),
   input("change","¿Qué notaste al repetir el comienzo?","Escribilo si querés",false,true)
  ],"Terminar mi primera práctica",finish)
 ]:[
  ()=>render(1,"El primer paso es animarte.","Da igual la música que suene o el lugar donde estés, vos podés brillar. Sí, vos, así nomás.","",[
   input("worry","¿Qué sentís que te detiene en este momento para sentirte bien bailando?","Contanos…",true,true),
   input("goal","¿Qué sería para vos sentir que sabés bailar?","Imaginate bailando…",true,true)
  ],"Empezar a moverme",danceListen),
  danceListen

 ];
 steps[0]();
};
})();
