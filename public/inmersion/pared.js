"use strict";
// This card follows a point on the exhibit. The message itself is painted on the room mesh.
function createWallNotes({world,cv,hat,T,known,canRead,roomInfo,layoutChanged,stop,hint}) {
 const gaia=()=>world.where()==='836';
 const pt={"Pared participativa":"Mural de mensagens","Volver a la sala":"Voltar à sala","Podés dejar tu mensaje acá directamente":"Deixe sua mensagem aqui","Tu mensaje":"Sua mensagem","Alias (opcional)":"Nome ou apelido (opcional)","Quiero publicar mi mensaje y mi alias para que los lean otros visitantes.":"Quero publicar minha mensagem e meu apelido para que outros visitantes possam ler.","Hasta 140 caracteres. Cuidá la intimidad de todos. La moderación puede retirar mensajes.":"Até 140 caracteres. Respeite a privacidade de todos. A moderação pode retirar mensagens.","Publicar gratis":"Publicar gratuitamente","Escrito por ":"Escrito por ","Anónimo":"Anônimo","Escribir es gratis. Si ves maltrato o datos privados, podés avisar a moderación.":"Escrever é gratuito. Se notar ofensas ou dados privados, avise a moderação.","Reportar a moderación":"Avisar a moderação","Ver la gorra":"Ver o chapéu","¿Avisar a moderación sobre este mensaje?":"Avisar a moderação sobre esta mensagem?","Enviar reporte":"Enviar denúncia","Volver":"Voltar","Gracias por dejar tu voz":"Obrigado por compartilhar sua voz","Tu aporte ayuda a sostener este universo. Tu mensaje ya está publicado gratis.":"Sua contribuição ajuda a sustentar este universo. Sua mensagem já foi publicada gratuitamente.","Aporte libre o membresía ↗":"Contribuição livre ou assinatura ↗","Consultando la pared…":"Consultando o mural…","La pared no está disponible ahora.":"O mural não está disponível agora.","Volver a consultar":"Tentar novamente","Escribir":"Escrever","Revisá el texto y el alias. Evitá enlaces, teléfonos y correos.":"Revise a mensagem e o apelido. Evite links, telefones e e-mails.","Esperá antes de volver a publicar.":"Aguarde antes de publicar novamente.","Para las pruebas del equipo, usá la vista de staging.":"Para os testes da equipe, use o ambiente de teste.","Otra persona acaba de escribir en esta pared.":"Outra pessoa acabou de escrever neste mural.","La selección de esta sala cambió.":"A seleção desta sala mudou.","No se pudo confirmar. Volvé a consultar la pared.":"Não foi possível confirmar. Consulte o mural novamente.","Publicado. Tocá la gorra si querés acompañar la obra.":"Publicado. Toque no chapéu se quiser apoiar a obra.","Moderación recibió tu aviso.":"A moderação recebeu seu aviso.","  ·  Prueba":"  ·  Teste"};
 const tr=(es,en)=>gaia()?(pt[es]||es):T(es,en);
 const url='/api/pared360';
 const notes=new Map();
 const card=document.createElement('section');
 card.className='wallLetter';card.hidden=true;
 card.setAttribute('aria-label',T('Pared participativa','Visitor wall'));document.body.append(card);
 let room='',wall='',hatWall='',sequence=0,nextRead=0,reading=false,busy=false,mode='',staging=false;
 let draft='',signature='',consent=false,requestId='',feedback='';
 const test=new URLSearchParams(location.search).has('prueba');
 function element(tag,value,parent=card){
  const e=document.createElement(tag);e.textContent=value;parent.append(e);return e
 }
 function button(label,fn,parent=card){
  const b=element('button',label,parent);b.type='button';b.onclick=fn;return b
 }
 function put(code,value){
  const previous=notes.get(code);
  if(previous===value||(previous&&value&&previous.id===value.id))return;
  if(value===undefined)notes.delete(code);else notes.set(code,value);
  world.setWallMessage(code,value)
 }
 function resetDraft(){
  draft=signature=requestId=feedback='';consent=false
 }
 function syncRoom(){
  const next=world.where();
  if(next===room)return;
  sequence++;reading=busy=false;nextRead=0;
  for(const code of notes.keys())put(code,undefined);
  if(mode)close(false);
  if(hat.offered())hat.clearOffer();
  resetDraft();wall=hatWall='';room=next
 }
 function close(focus=true){
  mode='';card.hidden=true;card.replaceChildren();document.body.classList.remove('atWall');
  if(focus)cv.focus({preventScroll:true})
 }
 function position(){
  if(!mode)return;
  const w=innerWidth,h=innerHeight;
  const a=world.angle(+wall.at(-1));
  const p=world.screenPoint(5.97*Math.sin(a),2.18,5.97*Math.cos(a),w,h);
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
  const note=notes.get(wall);
  card.lang=gaia()?'pt-BR':document.documentElement.lang;card.setAttribute('aria-label',tr('Pared participativa','Visitor wall'));
  mode=next;card.replaceChildren();card.hidden=false;document.body.classList.add('atWall');
  const line=element('div','');line.className='wallHead';
  element('small','Ø  /  '+room+'  /  '+wall+(staging?tr('  ·  Prueba','  ·  Staging'):''),line);
  const back=button('×',()=>close(),line);back.setAttribute('aria-label',tr('Volver a la sala','Back to the room'));
  if(next==='write'){
   element('h2',tr('Podés dejar tu mensaje acá directamente','You can leave your message right here'));
   const form=element('form','');form.noValidate=true;
   const body=element('textarea','',form);body.maxLength=140;body.minLength=2;body.required=true;
   body.rows=2;body.value=draft;body.placeholder=tr('Tu mensaje','Your message');
   body.setAttribute('aria-label',body.placeholder);body.oninput=()=>{draft=body.value;requestId=''};
   const name=element('input','',form);name.maxLength=24;name.value=signature;name.autocomplete='off';
   name.placeholder=tr('Alias (opcional)','Alias (optional)');name.setAttribute('aria-label',name.placeholder);
   name.oninput=()=>{signature=name.value;requestId=''};
   const label=element('label','',form),check=element('input','',label);
   check.type='checkbox';check.required=true;check.checked=consent;check.onchange=()=>{consent=check.checked};
   label.append(document.createTextNode(tr('Quiero publicar mi mensaje y mi alias para que los lean otros visitantes.','I want other visitors to see my message and alias.')));
   element('p',tr('Hasta 140 caracteres. Cuidá la intimidad de todos. La moderación puede retirar mensajes.','Up to 140 characters. Respect everyone’s privacy. Moderators can withdraw messages.'),form);
   const send=element('button',tr('Publicar gratis','Publish for free'),form);send.type='submit';send.className='gold';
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
   element('p',tr('Escrito por ','Written by ')+(note.alias||tr('Anónimo','Anonymous')));
   element('p',tr('Escribir es gratis. Si ves maltrato o datos privados, podés avisar a moderación.','Writing is free. Report abuse or private details to the moderators.'));
   button(tr('Reportar a moderación','Report to moderators'),()=>show('report'));
   if(hat.offered()&&hatWall===wall)button(tr('Ver la gorra','See the hat'),()=>show('hat'))
  }else if(next==='report'&&note){
   element('p',tr('¿Avisar a moderación sobre este mensaje?','Send this message to the moderators for review?'));
   button(tr('Enviar reporte','Send report'),()=>submit('report',{ref:note.id}));
   button(tr('Volver','Back'),()=>show('read'))
  }else if(next==='hat'){
   element('h2',tr('Gracias por dejar tu voz','Thank you for leaving your voice'));
   element('p',tr('Tu aporte ayuda a sostener este universo. Tu mensaje ya está publicado gratis.','Your support helps sustain this universe. Your message is already published for free.'));
   const a=element('a',tr('Aporte libre o membresía ↗','Contribute or become a member ↗'));
   a.href='/contribuir?desde=pared-'+wall+'&lang='+T('es','en');a.target='_blank';a.rel='noopener noreferrer'
  }else{
   element('p',next==='loading'?tr('Consultando la pared…','Checking the wall…'):
    next==='ready'?tr('Podés dejar tu mensaje acá directamente','You can leave your message right here'):tr('La pared no está disponible ahora.','The wall is currently unavailable.'));
   if(next==='offline')button(tr('Volver a consultar','Check again'),()=>{show('loading');refresh()});
   if(next==='ready')button(tr('Escribir','Write'),()=>show('write',true))
  }
  const status=element('output',feedback);status.setAttribute('role','status');
  position()
 }
 const messages=()=>({
  invalid:tr('Revisá el texto y el alias. Evitá enlaces, teléfonos y correos.','Check the message and alias. Leave out links, phone numbers and emails.'),
  wait:tr('Esperá antes de volver a publicar.','Please wait before publishing again.'),
  internal:tr('Para las pruebas del equipo, usá la vista de staging.','Team testing belongs in staging.'),
  occupied:tr('Otra persona acaba de escribir en esta pared.','Someone just wrote on this wall.'),
  closed:tr('La selección de esta sala cambió.','The selection in this room changed.'),
  offline:tr('No se pudo confirmar. Volvé a consultar la pared.','Could not confirm. Check the wall again.')
 });
 async function refresh(){
  if(busy||!canRead(room))return;
  const version=++sequence;reading=true;nextRead=Date.now()+30000;
  try{
   const r=await fetch(url+'?room='+room,{cache:'no-store',signal:AbortSignal.timeout(16000)});
   if(!r.ok)throw Error();
   const data=await r.json();
   if(version!==sequence||room!==world.where())return;
   const walls=data.walls;
   if(!walls||typeof walls!=='object'||Array.isArray(walls))throw Error();
   roomInfo(room,data);
   const codes=Array.from({length:8},(_,i)=>room+(i+1));
   if(codes.some(code=>known(code)!==Object.hasOwn(walls,code)))await layoutChanged();
   if(version!==sequence||room!==world.where())return;
   staging=data.staging;const previous=notes.get(wall);
   for(const code of codes)put(code,known(code)&&Object.hasOwn(walls,code)?walls[code]:undefined);
   const note=notes.get(wall);
   if(mode&&note===undefined){close();hint(messages().closed)}
   else if(mode==='loading'||mode==='offline'||(mode&&mode!=='hat'&&previous?.id!==note?.id)){
    show(note?'read':'ready')
   }
  }catch{
   if(version===sequence){
    roomInfo(room,{});
    for(const code of notes.keys())put(code,undefined);
    if(mode)show('offline')
   }
  }finally{if(version===sequence)reading=false}
 }
 async function submit(op,fields){
  if(busy||!wall||!known(wall)||room!==world.where())return;
  const target=wall;
  busy=true;reading=false;const version=++sequence;
  for(const el of card.querySelectorAll('form input,textarea,button:not(.wallHead button)'))el.disabled=true;
  let update=false;
  try{
   const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({op,wall,...fields}),signal:AbortSignal.timeout(16000)});
   const data=await r.json();
   if(version!==sequence||room!==world.where()||target!==wall)return;
   if(!r.ok){
    feedback=messages()[data.error]||messages().offline;update=['occupied','changed','closed'].includes(data.error);
    if(mode)show(update?'loading':mode);return
   }
   put(target,data.note);nextRead=Date.now()+30000;
   if(op==='write'){
    draft=signature=requestId='';consent=false;feedback='';
    if(mode){close();hatWall=target;hat.offer(+target.at(-1));hint(tr('Publicado. Tocá la gorra si querés acompañar la obra.','Published. Touch the hat if you would like to support the work.'))}
   }else{
    feedback=tr('Moderación recibió tu aviso.','The moderators received your report.');
    if(mode)show('read')
   }
  }catch{
   if(version===sequence&&room===world.where()){feedback=messages().offline;if(mode)show('offline')}
  }finally{if(version===sequence){busy=false;if(update)refresh()}}
 }
 function open(code){
  syncRoom();
  if(busy||!known(code)||room!==code.slice(0,-1))return;
  if(wall!==code)resetDraft();
  wall=code;const note=notes.get(code);
  stop();world.settle();feedback='';
  show(note===undefined?'loading':note?'read':'write',note===null);
  if(!reading)refresh()
 }
 function frame(paused){
  syncRoom();
  if(!paused&&!document.hidden&&!reading&&!busy&&Date.now()>=nextRead&&canRead(room))refresh();
  if(mode){if(paused)close(false);else position()}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)nextRead=0});
 window.addEventListener('pageshow',()=>{nextRead=0});
 window.visualViewport?.addEventListener('resize',position);
 card.addEventListener('keydown',e=>{
  e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}
 });
 return {open,close,frame,active:()=>!!mode,available:code=>notes.has(code)&&known(code),
  hasMessage:code=>!!notes.get(code),openHat:()=>{if(!hatWall)return;wall=hatWall;stop();world.settle();feedback='';show('hat')}}
}
