"use strict";
const invitationWalls={
 '8146':{event:'milonga',cue:'¡Haceme clic!',title:'Que el fin del mundo nos agarre bailando',image:'/inmersion/milonga-27-diciembre.png?v=bailongo27'},
 '833':{event:'gaia',cue:'Clique em mim!',title:'Tango de Imersão · Espaço Gaia Apometria',image:'/inmersion/gaia-27-diciembre.png'}
};
// The text follows a point on the painted flyer. Pointer events go through to the wall.
function createInvitationCue(world){
 const label=document.createElement('span');
 label.className='invitationCue';label.hidden=true;label.setAttribute('aria-hidden','true');
 document.body.append(label);
 let focusedWall='',showAt=0;
 function clear(){
  if(!focusedWall)return;
  focusedWall='';label.hidden=true
 }
 function frame(ms,code){
  if(!code||document.hidden){clear();return}
  const p=world.invitationAnchor(code,innerWidth,innerHeight);
  if(!p||p.x<0||p.x>innerWidth||p.y<0||p.y>innerHeight){clear();return}
  if(focusedWall!==code){
   focusedWall=code;showAt=ms+2000;label.hidden=true;
   label.textContent=invitationWalls[code].cue;label.lang=code==='833'?'pt-BR':'es'
  }
  if(ms<showAt)return;
  label.style.left=Math.round(p.x)+'px';label.style.top=Math.round(p.y)+'px';label.hidden=false
 }
 document.addEventListener('visibilitychange',clear);
 return {clear,frame}
}
function createInvitation({world,cv,translate,stop,wall,anchorWall=wall,directForm=false}) {
 const config=invitationWalls[wall],gaia=wall==='833',room=anchorWall.slice(0,-1);
 const T=(es,en,pt)=>gaia?pt:translate(es,en);
 const card=document.createElement('section');
 card.id='invitacion-'+anchorWall;card.lang=gaia?'pt-BR':document.documentElement.lang;card.className='wallLetter milongaLetter';card.hidden=true;
 card.setAttribute('aria-label',T('Inscripción a la milonga','Milonga registration','Inscrição no Tango de Imersão'));
 document.body.append(card);
 const storeKey='ut360-invitacion-2026-12-27-'+wall;
 let state={},busy=false,staging=false,page=0;
 let draft={name:'',comment:'',song:'',consent:false,showName:false,postMessage:false};
 const pages=gaia?[
  {title:'Neste domingo, tem tango imersivo no Gaia Apometria'},
  {title:'Das 16h às 17h',paragraph:'Vamos redescobrir a alegria de movimentar o nosso corpo e aprender com ele, em um estado de relaxamento.',
   detail:'(domingo 27 de dezembro · Espaço Gaia Apometria · Rua Joaquim Firmino 1227 · Jardim Eldorado · Foz do Iguaçu. Contribuição de R$ 15 por aula.)'},
  {title:'Se você quiser e puder vir, confirme sua presença. Inscreva-se!',paragraph:'Vai ser um prazer nos encontrarmos, dançarmos e vivenciarmos esse momento juntos.'},
  {title:'Faça-nos saber que você existe. Conte para nós se vem!'}
 ]:[
  {title:translate('Este domingo sale bailongo','There’s a bailongo this Sunday')},
  {title:translate('de 20 a 21\nclase de tango para todo público\nde 21 a 23\nBailongo','8 to 9 pm\ntango class for everyone\n9 to 11 pm\nBailongo'),
   detail:translate('Domingo 27 de diciembre · Espacio La Estación · 1 de Mayo 815 · Puerto Iguazú, Argentina. Contribución voluntaria de ARS 5.000. Intervención visual y barra disponible.',
    'Sunday 27 December · Espacio La Estación · 1 de Mayo 815 · Puerto Iguazú, Argentina. Voluntary contribution of ARS 5,000. Visual performance and bar available.')},
  {song:true,title:translate('¿Qué tema o estilo querés que suene en la milonga?','What song or style would you like to hear at the milonga?')},
  {title:translate('¿Cómo te llamás?','What’s your name?')}
 ];
 const thanks=T('Gracias por acompañarnos y por disfrutar del tango. Tal vez esta sea una salida del laberinto y/o la entrada de otro. ¿Quién sabe? Averigüémoslo el domingo. Nos vemos.','Thanks for joining us and enjoying the tango. Perhaps this is a way out of one labyrinth and into another. Who knows? Let’s find out on Sunday. See you there.','Obrigado pela companhia e por curtir o tango. Talvez essa seja a saída de um labirinto ou a entrada de outro. Quem sabe? Vamos descobrir no domingo. Até lá!');
 function turn(delta){
  if(busy||state.number||page+delta<0||page+delta>=pages.length)return;
  page+=delta;render()
 }
 function navButton(parent,label,mark,delta){
  const b=add(parent,'button',mark);b.type='button';b.setAttribute('aria-label',label);b.title=label;
  b.onclick=()=>turn(delta);return b
 }
 try{state=JSON.parse(sessionStorage.getItem(storeKey))||{}}catch{}
 const save=()=>{if(!gaia){bailongoTicket.save(state);return}try{sessionStorage.setItem(storeKey,JSON.stringify(state))}catch{}};
 const disclaimer=T('Constancia de inscripción. No acredita pago ni garantiza ingreso.','Registration record. It does not certify payment or guarantee admission.','Comprovante de inscrição. Não comprova pagamento nem garante a entrada.');
 function add(parent,tag,text=''){
  const node=document.createElement(tag);node.textContent=text;parent.append(node);return node
 }
 function close(focus=true){
  if(card.hidden)return;
  card.hidden=true;card.replaceChildren();document.body.classList.remove('atMilonga');
  if(focus)cv.focus({preventScroll:true})
 }
 function position(){
  if(card.hidden)return;
  const angle=world.angle(+anchorWall.at(-1)),p=world.screenPoint(5.97*Math.sin(angle),2.18,5.97*Math.cos(angle),innerWidth,innerHeight);
  if(!p||world.where()!==room){close(false);return}
  const vv=window.visualViewport,top=vv?.offsetTop||0,left=vv?.offsetLeft||0;
  const w=vv?.width||innerWidth,h=vv?.height||innerHeight;
  card.style.maxHeight=Math.max(80,h-18)+'px';
  const x=card.offsetWidth/2+8,y=card.offsetHeight/2+8;
  card.style.left=Math.max(left+x,Math.min(left+w-x,p.x))+'px';
  card.style.top=Math.max(top+y,Math.min(top+h-y,p.y))+'px'
 }
 function ticketLines(c){
  if(gaia||!state.details)return [];
  const info=state.details;
  const fields=[[translate('Nombre','Name'),info.name],[translate('Mensajito','Message'),info.comment],[translate('Tema o estilo','Song or style'),info.song]];
  const lines=[];
  c.font='26px Georgia';
  for(const [label,value] of fields){
   let line='';
   for(const word of (label+' · '+(value||'—')).split(/\s+/u)){
    const next=line?line+' '+word:word;
    if(c.measureText(next).width<=816){line=next;continue}
    if(line)lines.push(line);
    line='';
    for(const letter of word){
     if(line&&c.measureText(line+letter).width>816){lines.push(line);line=''}
     line+=letter
    }
   }
   if(line)lines.push(line)
  }
  return lines
 }
 function ticketCanvas(number){
  const canvas=document.createElement('canvas');canvas.width=960;
  const lines=ticketLines(canvas.getContext('2d'));
  canvas.height=540+lines.length*36;
  const c=canvas.getContext('2d');c.fillStyle='#0c2922';c.fillRect(0,0,960,canvas.height);
  c.strokeStyle='#cba76b';c.lineWidth=3;c.strokeRect(24,24,912,canvas.height-48);
  c.textAlign='center';c.fillStyle='#f8e8c4';c.font='24px Georgia';
  c.fillText(staging?(gaia?'Ø UnderTango · TESTE':'Ø UnderTango · PRUEBA'):'Ø UnderTango',480,85);
  c.font='bold 72px Georgia';c.fillText((gaia?'Inscrição Nº ':'Entrada Nº ')+number,480,193,816);
  c.font='40px Georgia';c.fillText(gaia?'Tango de Imersão · 27/12 · 16h':'Milonga · Domingo 27/12 · 21 hs',480,277,822);
  c.font='32px Georgia';c.fillText(gaia?'Espaço Gaia Apometria · Foz do Iguaçu':'Espacio La Estación · Puerto Iguazú',480,340);
  c.font='24px sans-serif';c.fillText(gaia?'Rua Joaquim Firmino 1227 · Jardim Eldorado':'1 de Mayo 815',480,392);
  c.textAlign='left';c.font='26px Georgia';
  lines.forEach((line,i)=>c.fillText(line,72,445+i*36));
  c.textAlign='center';c.font='19px sans-serif';c.fillText(gaia?'Comprovante de inscrição. Não comprova pagamento nem garante a entrada.':'Constancia de inscripción. No acredita pago ni garantiza ingreso.',480,canvas.height-77,820);
  return canvas
 }
 function download(number){
  ticketCanvas(number).toBlob(blob=>{
   if(!blob)return;
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download=(staging?'teste-':'')+config.event+'-27-12-'+number+'.png';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
  },'image/png')
 }
 function addFlyerDownload(parent=card,compact=false){
  if(compact){
   const link=add(parent,'a',translate('Descargar flyer','Download flyer'));
   link.href=config.image;link.download=config.event+'-27-12-flyer.png';return
  }
  const share=add(parent,'p',T('¿Querés compartir esta invitación con alguien querido?','Would you like to share this invitation with someone dear to you?','Quer compartilhar este convite com alguém querido?'));
  share.className='invitationShare';share.append(' ');
  const flyer=add(share,'a',T('Descargá el flyer.','Download the flyer.','Baixe o flyer.'));
  flyer.href=config.image;flyer.download=config.event+'-27-12-flyer.png';
 }
 function renderBailongoReceipt(){
  if(state.details){
   const details=add(card,'dl');details.className='bailongoReceipt';
   for(const [label,value] of [[translate('Nombre','Name'),state.details.name],[translate('Mensajito','Message'),state.details.comment],[translate('Tema o estilo','Song or style'),state.details.song]]){
    add(details,'dt',label);add(details,'dd',value||'—')
   }
  }
  add(card,'p',disclaimer);
  const actions=add(card,'div');actions.className='bailongoActions';
  const ticket=add(actions,'a',translate('Descargar entrada','Download ticket'));ticket.className='gold';
  ticket.href=ticketCanvas(state.number).toDataURL('image/png');ticket.download=(staging?'prueba-':'')+'milonga-27-12-'+state.number+'.png';
  addFlyerDownload(actions,true);bailongoCopy(actions,bailongoUrl('8146'),translate('Copiar link de esta sala','Copy this room link'),translate);
  const other=add(actions,'button',translate('Anotar a otra persona','Register someone else'));other.type='button';
  other.onclick=()=>{bailongoTicket.clear();state={};draft={name:'',comment:'',song:'',consent:false};page=0;render()};
  add(card,'p','¡Cap@@@@, te esperamos! 🙌').className='farewell'
 }
 function render(){
  card.replaceChildren();card.scrollTop=0;card.classList.toggle('milongaStory',!state.number && page<pages.length-1&&!pages[page].song);
  const head=add(card,'div');head.className='wallHead';
  add(head,'small','Ø  /  '+anchorWall+(state.number||directForm?'':'  ·  '+(page+1)+' / '+pages.length)+(staging?T('  ·  Prueba','  ·  Staging','  ·  Teste'):''));
  const back=add(head,'button','×');back.type='button';back.onclick=()=>close();
  back.setAttribute('aria-label',T('Volver a la galería','Back to the gallery','Voltar à sala'));
  if(Number.isSafeInteger(state.number)&&state.number>0){
   const receipt=add(card,'h2',T('Entrada Nº ','Ticket No. ','Inscrição Nº ')+state.number);receipt.tabIndex=-1;
   add(card,'p',T('Milonga · Domingo 27/12 · 21 hs · La Estación','Milonga · Sunday 27 Dec · 9 pm · La Estación','Tango de Imersão · Domingo 27/12 · 16h · Espaço Gaia Apometria'));
   if(!gaia){renderBailongoReceipt();position();receipt.focus({preventScroll:true});return}
   add(card,'p',disclaimer);const farewell=add(card,'p',thanks);farewell.className='farewell';
   const button=add(card,'button',T('Descargar entrada PNG','Download ticket PNG','Baixar comprovante em PNG'));button.type='button';
   button.className='gold';button.onclick=()=>download(state.number);
   addFlyerDownload();
   position();receipt.focus({preventScroll:true});return
  }
  const {title:text,detail,paragraph}=pages[page];
  const title=add(card,'h2',directForm?'Tango no Gaia • Domingo, 27/12, das 16h às 17h — Confirme sua presença':text);title.tabIndex=-1;
  if(paragraph)add(card,'p',paragraph).className='invitationParagraph';
  if(detail)add(card,'p',detail);
  if(pages[page].song){
   navButton(head,translate('Tarjeta anterior','Previous card'),'←',-1);
   const form=add(card,'form');const song=add(form,'input');song.maxLength=100;song.value=draft.song;
   title.id='pregunta-tema-'+wall;song.setAttribute('aria-labelledby',title.id);song.autocomplete='off';
   song.placeholder=translate('Opcional · cualquier género','Optional · any genre');song.oninput=()=>{draft.song=song.value};
   const next=add(form,'button',translate('Mandar','Continue'));next.type='submit';next.className='gold';
   form.onsubmit=e=>{e.preventDefault();draft.song=song.value;turn(1)};
   position();song.focus({preventScroll:true});return
  }
  if(page<pages.length-1){
   const nav=add(card,'nav');nav.setAttribute('aria-label',T('Tarjetas de la invitación','Invitation cards','Cartões do convite'));
   if(page>0)navButton(nav,T('Tarjeta anterior','Previous card','Cartão anterior'),'←',-1);
   navButton(nav,T('Siguiente tarjeta','Next card','Próximo cartão'),page===pages.length-2?T('Anotarme →','Register →','Inscrever-me →'):'→',1);
   position();title.focus({preventScroll:true});return
  }
  if(!directForm)navButton(head,T('Tarjeta anterior','Previous card','Cartão anterior'),'←',-1);
  const form=add(card,'form');
  function field(id,label,tag,max){
   const caption=add(form,'label',label);caption.htmlFor='convite-'+wall+'-'+id;caption.className='fieldTitle';
   const input=add(form,tag);input.id=caption.htmlFor;input.maxLength=max;input.autocomplete='off';
   if(tag==='textarea')input.rows=2;return input
  }
  const name=field('nombre',T('Nombre','Name','Nome'),'input',70);name.required=true;name.autocomplete='given-name';
  const comment=field('comentario',T('Un mensajito (opcional)','A little message (optional)','Mensagem (opcional)'),'textarea',240);
  const contact=field('contacto',T('Contacto opcional (mail, IG o WhatsApp)','Optional contact (email, IG or WhatsApp)','Contato opcional (e-mail, IG ou WhatsApp)'),'input',160);
  contact.value=draft.contact||'';contact.placeholder=T('Solo para la organización','Only for the organizers','Só para a organização');
  contact.autocapitalize='none';contact.spellcheck=false;
  function choice(text,checked,required=false){
   const label=add(form,'label'),box=add(label,'input');box.type='checkbox';box.checked=checked===true;box.required=required;
   label.append(document.createTextNode(text));return box
  }
  name.value=draft.name;comment.value=draft.comment;
  let consent,showName,postMessage;
  if(gaia)consent=choice('Concordo que a organização guarde estes dados de forma privada para preparar esta aula.',draft.consent,true);
  else{
   add(form,'p',translate('Al confirmar, la organización guarda tu inscripción para preparar la milonga. Tu número de entrada y tu pedido musical quedan en privado. Podés inscribirte sin publicar nada.','Confirming registers your attendance. Your ticket number and music request stay private. Both sharing options are optional.'));
   showName=choice(translate('Mostrar mi nombre o alias en la lista pública','Show my name or alias on the public guest list'),draft.showName);
   postMessage=choice(translate('Publicar mi mensajito anónimamente','Publish my message anonymously'),draft.postMessage);
   add(form,'p',translate('El mural muestra solo el texto. Si elegís publicarlo, evitá datos que te identifiquen a vos o a otra persona.','The wall shows only the text. If you publish, leave out details that identify you or anyone else.'));
  }
  if(!gaia)add(form,'p',translate('Esta pestaña conserva tu entrada con tus datos hasta que la cierres.','This tab keeps your ticket and its details until you close it.'));
  const fieldsToLock=form.querySelectorAll('input,textarea');
  const submit=add(form,'button',T('Confirmar inscripción','Confirm registration','Enviar inscrição'));submit.type='submit';submit.className='gold';
  const status=add(form,'output');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const ready=()=>{submit.disabled=busy||!name.value.trim()||(gaia&&!consent.checked)};form.oninput=()=>{Object.assign(draft,{name:name.value,contact:contact.value.trim(),comment:comment.value,consent:consent?.checked||false,showName:showName?.checked||false,postMessage:postMessage?.checked||false});ready()};ready();
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!name.value.trim()||(gaia&&!consent.checked))return;
   if(!gaia){state=bailongoTicket.read();if(state.number){render();return}}
   state.ref||=crypto.randomUUID();save();
   busy=true;ready();status.textContent=T('Enviando…','Sending…','Enviando…');
   const fields={wall,name:name.value,contact:contact.value.trim(),comment:comment.value,...(gaia?{}:{song:draft.song,intent:'attend',publicVersion:1,showName:showName.checked,postMessage:postMessage.checked}),ref:state.ref,consent:true,test:new URLSearchParams(location.search).has('prueba')};
   for(const input of fieldsToLock)input.disabled=true;
   try{
    const response=await fetch('/api/invitaciones360',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(fields),signal:AbortSignal.timeout(18000)});
    const data=await response.json();
    if(response.ok&&Number.isSafeInteger(data.number)&&data.number>0){
     const clean=value=>value.normalize('NFC').trim().replace(/\r?\n/g,' ');
     state=gaia?{number:data.number}:{number:data.number,ref:fields.ref};
     if(!gaia)state.details={name:clean(fields.name),comment:clean(fields.comment),song:clean(fields.song)};
     draft={name:'',comment:'',song:'',consent:false};staging=data.staging;save();if(!card.hidden)render();return
    }
    const messages={
     consent:translate('Actualizá la invitación para leer dónde aparecerán tus datos.','Refresh the invitation to review where your details will appear.'),
     invalid:T('Usá solo el campo de contacto para tus datos de contacto.','Keep contact details in the contact field only.','Use apenas o campo de contato para seus dados de contato.'),
     wait:T('Hubo varias inscripciones seguidas. Probá más tarde.','Several registrations just arrived. Please try later.','Recebemos várias inscrições seguidas. Tente novamente mais tarde.'),
     closed:T('La inscripción ya cerró.','Registration is closed.','As inscrições estão encerradas.'),
     changed:T('Ya se recibió esta solicitud con otros datos.','This request was already recorded with different details.','Esse pedido já foi registrado com outros dados.'),
     attendance:translate('Volvé a abrir la invitación para confirmar tu asistencia.','Reopen the invitation to confirm attendance.'),
     internal:T('Las pruebas se realizan en staging.','Team testing takes place in staging.','Os testes da equipe são feitos no ambiente de testes.')
    };
    status.textContent=messages[data.error]||T('No se pudo confirmar. Volvé a enviar los mismos datos.','Could not confirm. Try sending the same details again.','Não foi possível confirmar. Tente enviar os mesmos dados de novo.')
   }catch{status.textContent=T('No se pudo confirmar. Volvé a enviar los mismos datos.','Could not confirm. Try sending the same details again.','Não foi possível confirmar. Tente enviar os mesmos dados de novo.')}
   finally{busy=false;for(const input of fieldsToLock)input.disabled=false;ready()}
  };
  addFlyerDownload();
  position();name.focus({preventScroll:true})
 }
 function open(testing){if(!gaia)state=bailongoTicket.read();else if(!busy)try{state=JSON.parse(sessionStorage.getItem(storeKey))||{}}catch{}if(directForm)page=pages.length-1;staging=testing;stop();world.settle();card.hidden=false;document.body.classList.add('atMilonga');render()}
 card.addEventListener('click',e=>{
  if(page<pages.length-1&&!pages[page].song&&!state.number&&!e.target.closest('button,a,label,input,textarea,form'))turn(1)
 });
 card.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(page===pages.length-1||pages[page].song||state.number||e.target.closest('input,textarea,select'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
  else if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button,a')){e.preventDefault();turn(1)}
 });
 window.visualViewport?.addEventListener('resize',position);
 return {open,close,active:()=>!card.hidden,frame:paused=>{if(paused)close(false);else position()}}
}
