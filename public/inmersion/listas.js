"use strict";

const bailongoBoardTitles={
 '8141':'Lista de asistentes',
 '8144':'Mensajitos anónimos',
 '8147':'Escribí qué canciones querés que suenen el domingo'
};
const bailongoTicket=(()=>{
 const key='ut360-invitacion-2026-12-27-8146';
 let fallback={};
 return {
  read(){try{return JSON.parse(sessionStorage.getItem(key))||fallback}catch{return fallback}},
  save(value){fallback=value;try{sessionStorage.setItem(key,JSON.stringify(value))}catch{}},
  clear(){this.save({})}
 }
})();
function bailongoUrl(wall){
 const url=new URL('/360',document.querySelector('link[rel=canonical]').href);
 url.searchParams.set('sala',wall);url.searchParams.set('lang',document.documentElement.lang==='en'?'en':'es');
 if(wall==='8146'){url.searchParams.set('evento','milonga');url.searchParams.set('v','27dic')}
 return url.href
}
function bailongoCopy(parent,url,label,T){
 const button=document.createElement('button');button.type='button';button.textContent=label;
 const field=document.createElement('input');field.type='url';field.hidden=true;field.readOnly=true;field.setAttribute('aria-label',T('Enlace directo','Direct link'));
 const status=document.createElement('output');status.setAttribute('role','status');parent.append(button,status,field);
 button.onclick=async()=>{
  try{await navigator.clipboard.writeText(url)}
  catch{
   field.hidden=false;field.value=url;field.focus({preventScroll:true});field.select();
   let copied=false;try{copied=document.execCommand('copy')}catch{}
   if(!copied){status.textContent=T('Seleccioná y copiá el enlace.','Select and copy the link.');return}
   field.hidden=true;button.focus({preventScroll:true})
  }
  status.textContent=T('Enlace copiado','Link copied')
 }
}

function createBailongoBoard({world,cv,stop,T}){
 const card=document.createElement('section');card.className='wallLetter milongaLetter bailongoBoard';card.hidden=true;
 card.setAttribute('aria-labelledby','bailongo-board-title');document.body.append(card);
 const drafts=new Map(),api='/api/invitaciones360';
 let wall='',formStatus,tbody,more,refreshStatus,rows=[],generation=0,readId=0,busy=false,reading=false,staging=false;
 function add(parent,tag,text=''){const el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
 function button(parent,text,act){const b=add(parent,'button',text);b.type='button';b.onclick=act;return b}
 function draft(){if(!drafts.has(wall))drafts.set(wall,{name:'',song:'',comment:'',consent:false,ref:'',editing:false});return drafts.get(wall)}
 function position(){
  if(!wall)return;
  const a=world.angle(+wall.at(-1)),p=world.screenPoint(5.97*Math.sin(a),2.18,5.97*Math.cos(a),innerWidth,innerHeight);
  if(!p||world.where()!=='814'){close(false);return}
  const vv=window.visualViewport,w=vv?.width||innerWidth,h=vv?.height||innerHeight,x=vv?.offsetLeft||0,y=vv?.offsetTop||0;
  card.style.maxHeight=Math.max(90,h-18)+'px';
  const dx=card.offsetWidth/2+7,dy=card.offsetHeight/2+7;
  card.style.left=Math.max(x+dx,Math.min(x+w-dx,p.x))+'px';card.style.top=Math.max(y+dy,Math.min(y+h-dy,p.y))+'px'
 }
 function close(focus=true){
  if(!wall)return;
  wall='';generation++;readId++;reading=busy=false;card.hidden=true;card.replaceChildren();document.body.classList.remove('atMilonga');
  if(focus)cv.focus({preventScroll:true})
 }
 function drawRows(){
  tbody.replaceChildren();
  for(const row of rows){
   if(wall==='8144'){add(tbody,'li',row);continue}
   const tr=add(tbody,'tr');
   add(tr,'td',wall==='8141'?String(row.position):row.name);
   add(tr,'td',wall==='8141'?row.name:row.song)
  }
  position()
 }
 async function refresh(append=false){
  if(!wall||document.hidden||reading||(!append&&rows.length>50))return;
  const active=wall,request=++readId;
  reading=true;
  try{
   const response=await fetch(api+'?wall='+wall+'&offset='+(append?rows.length:0),{cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(request!==readId||active!==wall)return;
   if(!Array.isArray(data.rows))throw Error();
   rows=append?rows.concat(data.rows):data.rows;
   drawRows();more.hidden=!data.more;
   refreshStatus.textContent=rows.length?'':(active==='8141'?T('Todavía no hay nombres publicados.','No names have been shared yet.'):active==='8147'?T('Todavía no hay canciones.','No songs yet.'):T('Todavía no hay mensajitos.','No messages yet.'))
  }catch{if(request===readId)refreshStatus.textContent=T('No se pudo leer la lista.','The list could not be loaded.')}
  finally{if(request===readId)reading=false}
 }
 function field(form,key,title,max,multiline=false){
  const caption=add(form,'label',title),el=add(form,multiline?'textarea':'input');
  el.id='bailongo-'+wall+'-'+key;caption.htmlFor=el.id;caption.className='fieldTitle';
  el.maxLength=max;el.required=true;el.autocomplete='off';if(multiline)el.rows=2;
  const d=draft();el.value=d[key];el.oninput=()=>{d[key]=el.value};return el
 }
 function formBlock(parent){
  const d=draft(),saved=bailongoTicket.read();
  if(wall==='8141'&&saved.number){
   add(parent,'p',T('En esta pestaña ya se confirmó la entrada Nº ','This tab has already confirmed ticket No. ')+saved.number);
   button(parent,T('Anotar a otra persona','Register someone else'),()=>{bailongoTicket.clear();drafts.delete(wall);render();refresh()});
   return
  }
  if(wall==='8144'&&!d.editing){
   button(parent,T('✎ Dejá tu mensaje','✎ Leave a message'),()=>{d.editing=true;render();card.querySelector('textarea').focus({preventScroll:true});refresh()});
   return
  }
  const form=add(parent,'form'),isSong=wall==='8147',isMural=wall==='8144';
  if(!isMural)field(form,'name',T('Nombre','Name'),70);
  if(wall==='8141'){
   d.contact??='';
   const contact=field(form,'contact',T('Contacto opcional (mail, IG o WhatsApp)','Optional contact (email, IG or WhatsApp)'),160);
   contact.required=false;contact.autocapitalize='none';contact.spellcheck=false;
   contact.placeholder=T('Solo para la organización','Only for the organizers');
  }
  if(isSong)field(form,'song',T('Tema, canción o estilo','Song or style'),100);
  if(isMural)field(form,'comment',T('Dejá tu mensaje','Leave your message'),240,true);
  const label=add(form,'label'),check=add(label,'input');check.type='checkbox';check.required=wall!=='8141';check.checked=d.consent;
  const notice=isSong?T('Tu nombre y tema se mostrarán en esta lista pública.','Your name and song will appear on this public list.'):
   isMural?T('Tu mensaje se publicará sin nombre. No incluyas datos personales.','Your message will be posted without a name. Leave out personal details.'):
   T('Mostrar mi nombre o alias en la lista pública','Show my name or alias on the public guest list');
  label.append(document.createTextNode(notice));
  if(wall==='8141')add(form,'p',T('Podés confirmar sin publicar tu nombre. Si lo compartís, aparecerá con un número de fila. Tu número de entrada queda en privado.','You can register privately. If you share your name, it appears beside a list position. Your ticket number stays private.'));
  const send=add(form,'button',wall==='8141'?T('Confirmar asistencia','Confirm attendance'):T('Enviar','Send'));send.type='submit';send.className='gold';
  const ready=()=>{d.consent=check.checked;send.disabled=busy||(wall!=='8141'&&!check.checked)||(!isMural&&!d.name.trim())||(isSong&&!d.song.trim())||(isMural&&!d.comment.trim())};
  form.addEventListener('input',ready);ready();
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||send.disabled)return;
   const active=wall,view=generation,isAttendee=active==='8141';
   const session=bailongoTicket.read();
   if(isAttendee&&session.number){render();refresh();return}
   d.ref||=(isAttendee?session.ref:null)||crypto.randomUUID();
   if(isAttendee)bailongoTicket.save({ref:d.ref});
   const payload={wall:active,ref:d.ref,name:d.name.trim(),comment:d.comment.trim(),song:d.song.trim(),publicVersion:1,consent:true,test:new URLSearchParams(location.search).has('prueba')};
   if(isAttendee)Object.assign(payload,{contact:d.contact.trim(),intent:'attend',showName:check.checked,postMessage:false});
   busy=true;for(const el of form.elements)el.disabled=true;formStatus.textContent=T('Enviando…','Sending…');
   try{
    const res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store',signal:AbortSignal.timeout(18000)});
    const out=await res.json();
    if(!res.ok){
     const messages={wait:T('Hubo varios envíos. Probá más tarde.','Several submissions arrived. Try again later.'),closed:T('Esta pared ya cerró.','This wall is closed.'),changed:T('Este envío ya se recibió con otros datos.','This request was already received with different details.'),invalid:isAttendee?T('Revisá el nombre y el contacto.','Check your name and contact details.'):T('Revisá los campos. Evitá enlaces, teléfonos y correos.','Check the fields and leave out contact details.')};
     throw Error(messages[out.error]||T('No se pudo confirmar. Reintentá con los mismos datos.','Could not confirm. Retry with the same details.'))
    }
    if(isAttendee){
     if(!Number.isSafeInteger(out.number)||out.number<1)throw Error(T('No se pudo confirmar.','Could not confirm.'));
     bailongoTicket.save({ref:d.ref,number:out.number,details:{name:payload.name,comment:'',song:''}})
    }else if(out.saved!==true)throw Error(T('No se pudo confirmar.','Could not confirm.'));
    drafts.delete(active);
    if(view!==generation)return;
    busy=false;rows=[];render();formStatus.textContent=isAttendee?T('Asistencia confirmada.','Attendance confirmed.'):T('Publicado.','Published.');refresh()
   }catch(err){if(view===generation)formStatus.textContent=err.message}
   finally{if(view===generation){busy=false;for(const el of form.elements)el.disabled=false;ready()}}
  }
 }
 function render(){
  card.replaceChildren();
  const head=add(card,'div');head.className='wallHead';add(head,'small','Ø  /  '+wall+(staging?' · Prueba':''));
  const back=button(head,'×',()=>close());back.setAttribute('aria-label',T('Volver a la sala','Back to room'));
  if(wall==='8147'){
   const a=add(card,'a',T('← Inscribite así sabemos que venís','← Register so we know you’re coming'));
   const target=new URL(bailongoUrl('8141'));
   if(new URLSearchParams(location.search).has('prueba'))target.searchParams.set('prueba','1');
   a.href=target.pathname+target.search;a.className='boardNav'
  }
  const title=add(card,'h2',bailongoBoardTitles[wall]);title.id='bailongo-board-title';
  const share=add(card,'div');share.className='bailongoActions';bailongoCopy(share,bailongoUrl(wall),T('Compartí este link','Copy this link'),T);
  formBlock(card);formStatus=add(card,'output');formStatus.setAttribute('role','status');
  if(wall==='8144'){tbody=add(card,'ul');tbody.className='bailongoMural'}
  else{
   const table=add(card,'table'),tr=add(add(table,'thead'),'tr');
   add(tr,'th',wall==='8141'?T('Fila','Row'):T('Nombre','Name')).scope='col';
   add(tr,'th',wall==='8141'?T('Nombre','Name'):T('Tema','Song')).scope='col';
   tbody=add(table,'tbody')
  }
  refreshStatus=add(card,'output');refreshStatus.setAttribute('role','status');
  more=button(card,T('Ver más','Show more'),()=>refresh(true));more.hidden=true;
  const reload=button(card,T('Actualizar lista','Refresh list'),()=>{rows=[];readId++;reading=false;refresh()});reload.className='boardReload';
  drawRows()
 }
 function open(code,testing){
  if(!Object.hasOwn(bailongoBoardTitles,code))return;
  if(wall===code)return;
  close(false);wall=code;staging=testing;stop();world.settle();rows=[];generation++;
  card.hidden=false;card.id='lista-'+code;document.body.classList.add('atMilonga');render();refresh()
 }
 card.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
 window.visualViewport?.addEventListener('resize',position);
 return {open,close,refresh,active:()=>wall,frame(paused){if(paused)close(false);else position()}}
}
