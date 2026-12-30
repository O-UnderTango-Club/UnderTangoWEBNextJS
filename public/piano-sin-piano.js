(() => {
"use strict";
const keys="asdfghjkl";
const notes=["Do","Re","Mi","Fa","Sol","La","Si","Do","Re"];
const midi=[60,62,64,65,67,69,71,72,74];
// Original, short coordination exercises; no borrowed musical passages.
const initial=[
 ["Tus primeras notas","asdfdsa"],
 ["Cinco dedos","asdfgfdsa"],
 ["Saltos pequeños","adsfdgfdsa"],
 ["Hacia los agudos","fghjklkjhgf"],
 ["Todo el teclado","asdfghjkljkhfgdsa"]
];
const extra=[
 ["Entrelazá las notas","adgsfhdgjfhkgj"],
 ["De grave a agudo","asdfgdfhjklkhgfdsa"],
 ["Un desafío de agilidad","adsfdghfjgkhjlkjhfgdsa"]
];
let exercises=initial,mode="initial";
const byId=id=>document.getElementById(id);
const track=label=>window.pianoActivity?.(label);
const keyboard=byId("keyboard"),sequence=byId("sequence"),finish=byId("finish");
const buttons=[];let markers=Array.from(byId("steps").children);
let level=0,index=0,waiting=false,completed=false,timer=0,ctx=null,unlocked=false;
let total=exercises.reduce((n,e)=>n+e[1].length,0);
function sound(i){
 try{
  if(!ctx){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;ctx=new Audio();}
  if(ctx.state==="suspended")ctx.resume().catch(()=>{});
  const t=ctx.currentTime,f=440*Math.pow(2,(midi[i]-69)/12);
  const envelope=ctx.createGain();envelope.gain.setValueAtTime(.0001,t);
  envelope.gain.exponentialRampToValueAtTime(.19,t+.009);
  envelope.gain.exponentialRampToValueAtTime(.055,t+.13);
  envelope.gain.exponentialRampToValueAtTime(.0001,t+.58);
  envelope.connect(ctx.destination);
  [["triangle",1,.75],["sine",2,.16],["sine",3,.07]].forEach(([type,harmonic,volume])=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=type;osc.frequency.value=f*harmonic;gain.gain.value=volume;osc.connect(gain);gain.connect(envelope);osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(t);osc.stop(t+.60);
  });
  setTimeout(()=>envelope.disconnect(),750);
 }catch{/* The exercise remains playable if Web Audio is unavailable. */}
}
function flash(btn,wrong){
 const cls=wrong?"missed":"pressed";
 btn.classList.remove("pressed","missed");btn.classList.add(cls);
 clearTimeout(btn.flashTimer);
 btn.flashTimer=setTimeout(()=>btn.classList.remove(cls),160);
}
function render(){
 const pattern=exercises[level][1];
 byId("level").textContent=completed?(mode==="initial"?"5 ejercicios completados":"¡Niveles extra completados!"):(mode==="initial"?"Ejercicio ":"Nivel extra ")+(level+1)+" de "+exercises.length;
 byId("exercise-title").textContent=completed?"Tocá lo que quieras":exercises[level][0];
 byId("cue").textContent=completed?"Tu piano está listo.":waiting?"¡Muy bien!":"Tocá la tecla "+pattern[index]?.toUpperCase()+" que brilla.";
 markers.forEach((m,i)=>{m.classList.toggle("complete",completed||i<level||(waiting&&i===level));m.classList.toggle("current",!completed&&!waiting&&i===level)});
 sequence.replaceChildren();
 if(!completed)for(let i=0;i<pattern.length;i++){
  const span=document.createElement("span");span.textContent=pattern[i].toUpperCase();span.className=i<index?"past":i===index?"now":"";sequence.append(span);
 }
 buttons.forEach((b,i)=>{const target=!completed&&!waiting&&keys[i]===pattern[index];b.classList.toggle("target",target);b.setAttribute("aria-label",keys[i].toUpperCase()+", "+notes[i]+(target?", tocar ahora":""))});
 const percent=completed?100:Math.round(index/pattern.length*100);
 byId("progress-bar").style.width=percent+"%";byId("progress-bar").parentElement.setAttribute("aria-valuenow",percent);
 byId("count").textContent=completed?total+" notas practicadas":index+" / "+pattern.length+" notas";
}
function press(k){
 const i=keys.indexOf(k);if(i<0)return;
 const button=buttons[i],correct=!completed&&!waiting&&exercises[level][1][index]===k;
 track("Piano primera nota");sound(i);flash(button,!completed&&!waiting&&!correct);
 if(completed||waiting)return;
 if(!correct){byId("cue").textContent="Probá la "+exercises[level][1][index].toUpperCase()+".";return}
 index++;
 if(index===exercises[level][1].length){
  waiting=true;track(mode==="initial"?"Piano ejercicio "+(level+1):"Piano extra "+(level+1));render();
  timer=setTimeout(()=>{
   waiting=false;
   if(level===exercises.length-1){
    completed=true;render();finish.hidden=false;
    track(mode==="initial"?"Piano completado":"Piano extras completos");
    byId("finish-title").textContent=mode==="initial"?"¡Ya estás tocando el piano!":"¡Lo lograste! Seguí jugando y creando música.";
    if(unlocked)showUnlocked();
    byId("finish-title").focus({preventScroll:true});
    finish.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
   }else{level++;index=0;render()}
  },430);
 }else render();
}
for(let i=0;i<keys.length;i++){
 const b=document.createElement("button");b.type="button";b.className="key";
 b.innerHTML="<span>"+keys[i].toUpperCase()+"</span><small>"+notes[i]+"</small>";
 b.addEventListener("click",()=>press(keys[i]));
 keyboard.append(b);buttons.push(b);
}
document.addEventListener("keydown",e=>{
 if(document.body.classList.contains("apr-welcome-open"))return;
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
 const k=e.key.toLowerCase();if(k.length===1&&keys.includes(k)){e.preventDefault();press(k)}
});
function start(which){
 clearTimeout(timer);mode=which;exercises=which==="extra"?extra:initial;total=exercises.reduce((a,b)=>a+b[1].length,0);
 level=0;index=0;completed=false;waiting=false;finish.hidden=true;
 byId("steps").replaceChildren(...exercises.map(()=>document.createElement("span")));markers=Array.from(byId("steps").children);
 if(which==="extra"){track("Piano extras iniciados");byId("exercise-title").scrollIntoView({block:"center",behavior:"smooth"})}
 render();
}
byId("restart").addEventListener("click",()=>start(mode));
const form=byId("enrollment"),unlock=byId("unlock"),status=byId("enrollment-status");
const api=async(data)=>{
 const r=await fetch("/api/moneda360/aula",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),cache:"no-store"});
 const d=await r.json().catch(()=>({}));if(!r.ok||d.retry)throw Error(d.error||"No pudimos confirmar el acceso. Intentá nuevamente.");return d;
};
function showUnlocked(){unlocked=true;form.hidden=true;unlock.hidden=true;byId("unlocked").hidden=false}
let initPromise;
function session(){if(!initPromise)initPromise=api({op:"list"}).catch(e=>{initPromise=null;throw e});return initPromise}
unlock.addEventListener("click",async()=>{
 track("Piano formulario abierto");form.hidden=false;unlock.hidden=true;form.querySelector("input").focus();
 try{const d=await session();if(d.entries?.some(x=>x.key==="piano-sin-piano"&&x.requested))showUnlocked()}catch{}
});
form.addEventListener("submit",async e=>{
 e.preventDefault();const btn=form.querySelector("button");btn.disabled=true;status.textContent="Un momentito…";
 try{
  const data=Object.fromEntries(new FormData(form));await session();
  const r=await api({op:"enroll",key:"piano-sin-piano",...data,consent:true});
  if(!r.entry?.requested)throw Error("Todavía no se confirmó el acceso.");
  if(r.enrolled===true)track("Piano solicitud confirmada");
  showUnlocked();form.reset();
 }catch(err){status.textContent=err.message||"Revisá tu conexión y probá otra vez."}
 finally{btn.disabled=false}
});
byId("play-extra").addEventListener("click",()=>{if(unlocked)start("extra")});
byId("band-video").addEventListener("play",()=>track("Piano video reproducido"));
render();
})();