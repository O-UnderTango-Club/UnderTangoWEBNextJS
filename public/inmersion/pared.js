"use strict";
// This card follows a point on the exhibit. The message itself is painted on the room mesh.
function createWall828({world,cv,hat,T,known,stop,hint}) {
 const wall='828',room='82',url='/api/pared360';
 const card=document.createElement('section');
 card.className='wallLetter';card.hidden=true;
 card.setAttribute('aria-label',T('Pared 828','Wall 828'));document.body.append(card);
 let here=false,sequence=0,nextRead=0,reading=false,busy=false,mode='',note,staging=false;
 let draft='',signature='',consent=false,requestId='',feedback='';
 const test=new URLSearchParams(location.search).has('prueba');
 function element(tag,value,parent=card){
  const e=document.createElement(tag);e.textContent=value;parent.append(e);return e
 }
 function button(label,fn,parent=card){
  const b=element('button',label,parent);b.type='button';b.onclick=fn;return b
 }
 function put(value){
  if(value===undefined&&note===undefined)return;
  if(value!==undefined&&note!==undefined&&value?.id===note?.id)return;
  note=value;world.setWallMessage(value)
 }
 function close(focus=true){
  mode='';card.hidden=true;card.replaceChildren();document.body.classList.remove('atWall');
  if(focus)cv.focus({preventScroll:true})
 }
 function position(){
  if(!mode)return;
  const w=innerWidth,h=innerHeight;
  const p=world.screenPoint(0,2.18,5.97,w,h);
  if(!p){close();return}
  // Keep native controls reachable when the on-screen keyboard reduces the viewport.
  const vv=window.visualViewport,left=vv?.offsetLeft||0,top=vv?.offsetTop||0;
  const width=vv?.width||w,height=vv?.height||h;
  card.style.maxHeight=Math.max(82,height-20)+'px';
  const x=card.offsetWidth/2+8,y=card.offsetHeight/2+8;
  card.style.left=Math.max(left+x,Math.min(left+width-x,p.x))+'px';
  card.style.top=Math.max(top+y,Math.min(top+height-y,p.y))+'px'
 }
 function show(next,focus=false){
  mode=next;card.replaceChildren();card.hidden=false;document.body.classList.add('atWall');
  const line=element('div','');line.className='wallHead';
  element('small','Ø  /  82  /  828'+(staging?T('  ·  Prueba','  ·  Staging'):''),line);
  const back=button('×',()=>close(),line);back.setAttribute('aria-label',T('Volver a la sala','Back to the room'));
  if(next==='write'){
   element('h2',T('Podés dejar tu mensaje acá directamente','You can leave your message right here'));
   const form=element('form','');form.noValidate=true;
   const body=element('textarea','',form);body.maxLength=140;body.minLength=2;body.required=true;
   body.rows=2;body.value=draft;body.placeholder=T('Tu mensaje','Your message');
   body.setAttribute('aria-label',body.placeholder);body.oninput=()=>{draft=body.value;requestId=''};
   const name=element('input','',form);name.maxLength=24;name.value=signature;name.autocomplete='off';
   name.placeholder=T('Alias (opcional)','Alias (optional)');name.setAttribute('aria-label',name.placeholder);
   name.oninput=()=>{signature=name.value;requestId=''};
   const label=element('label','',form),check=element('input','',label);
   check.type='checkbox';check.required=true;check.checked=consent;check.onchange=()=>{consent=check.checked};
   label.append(document.createTextNode(T('Quiero publicar mi mensaje y mi alias para que los lean otros visitantes.','I want other visitors to see my message and alias.')));
   element('p',T('Hasta 140 caracteres. Cuidá la intimidad de todos. La moderación puede retirar mensajes.','Up to 140 characters. Respect everyone’s privacy. Moderators can withdraw messages.'),form);
   const send=element('button',T('Publicar gratis','Publish for free'),form);send.type='submit';send.className='gold';
   const ready=()=>{send.disabled=busy||!check.checked||body.value.trim().length<2};
   form.addEventListener('input',ready);ready();
   form.onsubmit=e=>{
    e.preventDefault();if(busy||send.disabled||!check.checked)return;
    draft=body.value;signature=name.value;consent=check.checked;requestId||=crypto.randomUUID();
    submit('write',{ref:requestId,body:draft,alias:signature,consent,test})
   };
   if(focus){position();body.focus({preventScroll:true})}
  }else if(next==='read'&&note){
   element('blockquote',note.body);
   element('p',T('Escrito por ','Written by ')+(note.alias||T('Anónimo','Anonymous')));
   element('p',T('Escribir es gratis. Si ves maltrato o datos privados, podés avisar a moderación.','Writing is free. Report abuse or private details to the moderators.'));
   button(T('Reportar a moderación','Report to moderators'),()=>show('report'));
   if(hat.offered())button(T('Ver la gorra','See the hat'),()=>show('hat'))
  }else if(next==='report'&&note){
   element('p',T('¿Avisar a moderación sobre este mensaje?','Send this message to the moderators for review?'));
   button(T('Enviar reporte','Send report'),()=>submit('report',{ref:note.id}));
   button(T('Volver','Back'),()=>show('read'))
  }else if(next==='hat'){
   element('h2',T('Gracias por dejar tu voz','Thank you for leaving your voice'));
   element('p',T('Tu aporte ayuda a sostener este universo. Tu mensaje ya está publicado gratis.','Your support helps sustain this universe. Your message is already published for free.'));
   const a=element('a',T('Aporte libre o membresía ↗','Contribute or become a member ↗'));
   a.href='/contribuir?desde=pared-828&lang='+T('es','en');a.target='_blank';a.rel='noopener noreferrer'
  }else{
   element('p',next==='loading'?T('Consultando la pared…','Checking the wall…'):
    next==='ready'?T('Podés dejar tu mensaje acá directamente','You can leave your message right here'):T('La pared no está disponible ahora.','The wall is currently unavailable.'));
   if(next==='offline')button(T('Volver a consultar','Check again'),()=>{show('loading');refresh()});
   if(next==='ready')button(T('Escribir','Write'),()=>show('write',true))
  }
  const status=element('output',feedback);status.setAttribute('role','status');
  position()
 }
 const messages={
  invalid:T('Revisá el texto y el alias. Evitá enlaces, teléfonos y correos.','Check the message and alias. Leave out links, phone numbers and emails.'),
  wait:T('Esperá antes de volver a publicar.','Please wait before publishing again.'),
  internal:T('Para las pruebas del equipo, usá la vista de staging.','Team testing belongs in staging.'),
  occupied:T('Otra persona acaba de escribir en esta pared.','Someone just wrote on this wall.'),
  closed:T('La selección de esta sala cambió.','The selection in this room changed.'),
  offline:T('No se pudo confirmar. Volvé a consultar la pared.','Could not confirm. Check the wall again.')
 };
 async function refresh(){
  if(busy||!here)return;
  const version=++sequence;reading=true;nextRead=Date.now()+30000;
  try{
   const r=await fetch(url+'?wall='+wall,{cache:'no-store',signal:AbortSignal.timeout(16000)});
   if(version!==sequence||!here)return;
   if(!r.ok)throw Error();
   const data=await r.json();
   if(version!==sequence||!here)return;
   staging=data.staging;const previous=note;put(data.note);
   if(mode==='loading'||mode==='offline'||(mode&&previous?.id!==note?.id&&mode!=='hat')){
    show(note?'read':'ready')
   }
  }catch{
   if(version===sequence&&here){put(undefined);if(mode)show('offline')}
  }finally{if(version===sequence)reading=false}
 }
 async function submit(op,fields){
  if(busy||!here)return;
  busy=true;reading=false;const version=++sequence;
  for(const el of card.querySelectorAll('form input,textarea,button:not(.wallHead button)'))el.disabled=true;
  let update=false;
  try{
   const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({op,wall,...fields}),signal:AbortSignal.timeout(16000)});
   const data=await r.json();
   if(version!==sequence||!here)return;
   if(!r.ok){
    feedback=messages[data.error]||messages.offline;update=['occupied','changed','closed'].includes(data.error);
    if(mode)show(update?'loading':mode);return
   }
   put(data.note);nextRead=Date.now()+30000;
   if(op==='write'){
    draft=signature=requestId='';consent=false;feedback='';
    if(mode){close();hat.offer();hint(T('Publicado. Tocá la gorra si querés acompañar la obra.','Published. Touch the hat if you would like to support the work.'))}
   }else{
    feedback=T('Moderación recibió tu aviso.','The moderators received your report.');
    if(mode)show('read')
   }
  }catch{
   if(version===sequence&&here){feedback=messages.offline;if(mode)show('offline')}
  }finally{if(version===sequence){busy=false;if(update)refresh()}}
 }
 function open(){
  if(!known()||world.where()!==room)return;
  stop();world.settle();feedback='';
  show(note===undefined?'loading':note?'read':'write',note===null);
  if(!reading)refresh()
 }
 function frame(paused){
  const inRoom=world.where()===room&&known();
  if(inRoom!==here){
   sequence++;reading=busy=false;here=inRoom;nextRead=0;
   if(!here){put(undefined);if(mode)close(false);if(hat.offered())hat.clearOffer()}
  }
  if(here&&!paused&&!document.hidden&&!reading&&!busy&&Date.now()>=nextRead)refresh();
  if(mode){if(paused)close(false);else position()}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)nextRead=0});
 window.addEventListener('pageshow',()=>{nextRead=0});
 window.visualViewport?.addEventListener('resize',position);
 card.addEventListener('keydown',e=>{
  e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}
 });
 return {open,close,frame,active:()=>!!mode,available:()=>note!==undefined,
  hasMessage:()=>!!note,openHat:()=>{stop();world.settle();feedback='';show('hat')}}
}
