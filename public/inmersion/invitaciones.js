"use strict";
const invitationWalls={
 '8146':{event:'milonga',cue:'¡Haceme clic!',title:'Bailamos tango hasta fin de año',image:'/inmersion/milonga-27-diciembre.webp'},
 '833':{event:'gaia',cue:'Clique em mim!',title:'Tango de Imersão · Espaço Gaia Apometria'}
};
function invitationPoster(code){
 const item=invitationWalls[code];
 if(item.image)return item.image;
 const canvas=document.createElement('canvas');canvas.width=760;canvas.height=940;
 const g=canvas.getContext('2d');
 g.fillStyle='#174333';g.fillRect(0,0,760,940);g.fillStyle='#f9efd9';g.fillRect(14,14,732,912);
 g.strokeStyle='#a98745';g.lineWidth=2;g.strokeRect(27,27,706,886);
 g.textAlign='center';
 function line(y,text,size,color='#153c2a',font='Georgia'){g.fillStyle=color;g.font=size+'px '+font;g.fillText(text,380,y,666)}
 for(const flip of [-1,1]){
  g.save();g.translate(380,183);g.scale(flip,1);g.strokeStyle='#466940';g.lineWidth=3;
  g.beginPath();g.moveTo(4,12);g.quadraticCurveTo(63,8,113,-32);g.stroke();
  for(let i=0;i<4;i++){g.fillStyle=i%2?'#749267':'#476b49';g.beginPath();g.ellipse(23+20*i,2-7*i,15,5,-.75,0,Math.PI*2);g.fill()}
  g.restore()
 }
 line(111,'DOMINGO 27 DE DEZEMBRO',27,'#683127','sans-serif');
 line(298,'Tango de',76);line(388,'Imersão',99);
 line(473,'Espaço Gaia Apometria',42);line(528,'Foz do Iguaçu',32);
 g.fillStyle='#582532';g.fillRect(56,590,648,101);line(656,'16h às 17h  ·  R$ 15 por aula',37,'#fff1cf');
 line(762,'Rua Joaquim Firmino 1227',30);line(811,'Jardim Eldorado',28);
 line(878,'Ø   UnderTango',23,'#544b36');
 item.image=canvas.toDataURL('image/png');return item.image
}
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
function createInvitation({world,cv,translate,stop,wall}) {
 const config=invitationWalls[wall],gaia=wall==='833',room=wall.slice(0,-1);
 const T=(es,en,pt)=>gaia?pt:translate(es,en);
 const card=document.createElement('section');
 card.id='invitacion-'+wall;card.lang=gaia?'pt-BR':document.documentElement.lang;card.className='wallLetter milongaLetter';card.hidden=true;
 card.setAttribute('aria-label',T('Inscripción a la milonga','Milonga registration','Inscrição no Tango de Imersão'));
 document.body.append(card);
 const storeKey='ut360-invitacion-2026-12-27-'+wall;
 let state={},busy=false,staging=false,page=0;
 let draft={name:'',comment:'',song:'',consent:false};
 const pages=[
  {title:T('Este domingo sale milonga','There’s a milonga this Sunday','Neste domingo tem Tango de Imersão')},
  {
   title:T('de 20 a 21\nclase de tango\nde 21 a 23\nmilonga','8 to 9 pm\ntango class\n9 to 11 pm\nmilonga','das 16h às 17h\nTango de Imersão'),
   detail:T('(domingo 27 de diciembre, dir. 1 de mayo 815 - La Estación Cultural - Puerto Iguazú. Contribución voluntaria de 5.000 ARS)',
    '(Sunday 27 December, 1 de Mayo 815 - La Estación Cultural - Puerto Iguazú. Voluntary contribution of ARS 5,000.)',
    '(domingo 27 de dezembro · Espaço Gaia Apometria · Rua Joaquim Firmino 1227 · Jardim Eldorado · Foz do Iguaçu · contribuição de R$ 15)')
  },
  ...(gaia?[]:[{title:translate('Presuntamente habrá barra, y es muy probable que haya una intervención visual acompañando este punto de encuentro y de diversión compartida.',
   'We expect there’ll be a bar, and a visual performance will very likely accompany this gathering.')}]),
  {
   title:T('Si querés y podés venir, te estamos esperando.','If you’d like to come and can make it, we’ll be waiting for you.','Se você quiser e puder vir, estaremos esperando por você.'),
   paragraph:T('Va a ser un gusto encontrarnos ahí para bailar un rato y divertirnos.','It’ll be lovely to meet there, dance a while and have fun.','Vai ser um prazer nos encontrarmos para dançar um pouco e nos divertir.')
  },
  {title:T('Hacenos saber que existís. Hacenos saber que venís.','Let us know you’re out there. Let us know you’re coming.','Faça-nos saber que você existe. Conte para nós se vem!')}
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
 const save=()=>{try{sessionStorage.setItem(storeKey,JSON.stringify(state))}catch{}};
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
  const angle=world.angle(+wall.at(-1)),p=world.screenPoint(5.97*Math.sin(angle),2.18,5.97*Math.cos(angle),innerWidth,innerHeight);
  if(!p||world.where()!==room){close(false);return}
  const vv=window.visualViewport,top=vv?.offsetTop||0,left=vv?.offsetLeft||0;
  const w=vv?.width||innerWidth,h=vv?.height||innerHeight;
  card.style.maxHeight=Math.max(80,h-18)+'px';
  const x=card.offsetWidth/2+8,y=card.offsetHeight/2+8;
  card.style.left=Math.max(left+x,Math.min(left+w-x,p.x))+'px';
  card.style.top=Math.max(top+y,Math.min(top+h-y,p.y))+'px'
 }
 function download(number){
  const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
  const c=canvas.getContext('2d');c.fillStyle='#0c2922';c.fillRect(0,0,960,540);
  c.strokeStyle='#cba76b';c.lineWidth=3;c.strokeRect(24,24,912,492);
  c.textAlign='center';c.fillStyle='#f8e8c4';c.font='24px Georgia';
  c.fillText(staging?(gaia?'Ø UnderTango · TESTE':'Ø UnderTango · PRUEBA'):'Ø UnderTango',480,85);
  c.font='bold 72px Georgia';c.fillText((gaia?'Inscrição Nº ':'Entrada Nº ')+number,480,193,816);
  c.font='40px Georgia';c.fillText(gaia?'Tango de Imersão · 27/12 · 16h':'Milonga · Domingo 27/12 · 21 hs',480,277,822);
  c.font='32px Georgia';c.fillText(gaia?'Espaço Gaia Apometria · Foz do Iguaçu':'La Estación · Puerto Iguazú',480,340);
  c.font='24px sans-serif';c.fillText(gaia?'Rua Joaquim Firmino 1227 · Jardim Eldorado':'1 de Mayo 815',480,392);
  c.font='19px sans-serif';c.fillText(gaia?'Comprovante de inscrição. Não comprova pagamento nem garante a entrada.':'Constancia de inscripción. No acredita pago ni garantiza ingreso.',480,463,820);
  canvas.toBlob(blob=>{
   if(!blob)return;
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download=(staging?'teste-':'')+config.event+'-27-12-'+number+'.png';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
  },'image/png')
 }
 function render(){
  card.replaceChildren();card.classList.toggle('milongaStory',!state.number && page<pages.length-1);
  const head=add(card,'div');head.className='wallHead';
  add(head,'small','Ø  /  '+wall+(state.number?'':'  ·  '+(page+1)+' / '+pages.length)+(staging?T('  ·  Prueba','  ·  Staging','  ·  Teste'):''));
  const back=add(head,'button','×');back.type='button';back.onclick=()=>close();
  back.setAttribute('aria-label',T('Volver a la galería','Back to the gallery','Voltar à sala'));
  if(Number.isSafeInteger(state.number)&&state.number>0){
   const receipt=add(card,'h2',T('Entrada Nº ','Ticket No. ','Inscrição Nº ')+state.number);receipt.tabIndex=-1;
   add(card,'p',T('Milonga · Domingo 27/12 · 21 hs · La Estación','Milonga · Sunday 27 Dec · 9 pm · La Estación','Tango de Imersão · Domingo 27/12 · 16h · Espaço Gaia Apometria'));
   add(card,'p',disclaimer);const farewell=add(card,'p',thanks);farewell.className='farewell';
   const button=add(card,'button',T('Descargar entrada PNG','Download ticket PNG','Baixar comprovante em PNG'));button.type='button';
   button.className='gold';button.onclick=()=>download(state.number);position();receipt.focus({preventScroll:true});return
  }
  const {title:text,detail,paragraph}=pages[page];
  const title=add(card,'h2',text);title.tabIndex=-1;
  if(detail)add(card,'p',detail);
  if(paragraph)add(card,'p',paragraph).className='invitationParagraph';
  if(page<pages.length-1){
   const nav=add(card,'nav');nav.setAttribute('aria-label',T('Tarjetas de la invitación','Invitation cards','Cartões do convite'));
   if(page>0)navButton(nav,T('Tarjeta anterior','Previous card','Cartão anterior'),'←',-1);
   navButton(nav,T('Siguiente tarjeta','Next card','Próximo cartão'),page===pages.length-2?T('Anotarme →','Register →','Inscrever-me →'):'→',1);
   position();title.focus({preventScroll:true});return
  }
  navButton(head,T('Tarjeta anterior','Previous card','Cartão anterior'),'←',-1);
  const form=add(card,'form');
  function field(id,label,tag,max){
   const caption=add(form,'label',label);caption.htmlFor='convite-'+wall+'-'+id;caption.className='fieldTitle';
   const input=add(form,tag);input.id=caption.htmlFor;input.maxLength=max;input.autocomplete='off';
   if(tag==='textarea')input.rows=2;return input
  }
  const name=field('nombre',T('Nombre','Name','Nome'),'input',70);name.required=true;name.autocomplete='given-name';
  const comment=field('comentario',T('Un mensajito (opcional)','A little message (optional)','Mensagem (opcional)'),'textarea',240);
  const song=field('tema',T('¿Qué tema querés que suene sí o sí en la milonga? (Cualquier género)','What song simply has to play at the milonga? (Any genre)','Que música você gostaria de ouvir? (Qualquer gênero)'),'input',100);
  const label=add(form,'label'),consent=add(label,'input');consent.type='checkbox';consent.required=true;
  label.append(document.createTextNode(T('Acepto que la organización guarde estos datos en privado para preparar esta milonga.','I agree that the organisers may keep these details privately to prepare this milonga.','Concordo que a organização guarde estes dados de forma privada para preparar esta aula.')));
  name.value=draft.name;comment.value=draft.comment;song.value=draft.song;consent.checked=draft.consent;
  song.placeholder=T('Opcional','Optional','Opcional');
  const submit=add(form,'button',T('Enviar inscripción','Register','Enviar inscrição'));submit.type='submit';submit.className='gold';
  const status=add(form,'output');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const ready=()=>{submit.disabled=busy||!name.value.trim()||!consent.checked};form.oninput=()=>{draft={name:name.value,comment:comment.value,song:song.value,consent:consent.checked};ready()};ready();
  form.onsubmit=async e=>{
   e.preventDefault();if(busy||!name.value.trim()||!consent.checked)return;
   state.ref||=crypto.randomUUID();save();
   busy=true;ready();status.textContent=T('Enviando…','Sending…','Enviando…');
   const fields={wall,name:name.value,comment:comment.value,song:song.value,ref:state.ref,consent:true,test:new URLSearchParams(location.search).has('prueba')};
   for(const input of [name,comment,song,consent])input.disabled=true;
   try{
    const response=await fetch('/api/invitaciones360',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(fields),signal:AbortSignal.timeout(18000)});
    const data=await response.json();
    if(response.ok&&Number.isSafeInteger(data.number)&&data.number>0){state={number:data.number};draft={name:'',comment:'',song:'',consent:false};staging=data.staging;save();if(!card.hidden)render();return}
    const messages={
     invalid:T('Revisá los campos y omití enlaces, correos y teléfonos.','Check the fields and leave out links, email addresses and phone numbers.','Revise os campos e evite links, e-mails e telefones.'),
     wait:T('Hubo varias inscripciones seguidas. Probá más tarde.','Several registrations just arrived. Please try later.','Recebemos várias inscrições seguidas. Tente novamente mais tarde.'),
     closed:T('La inscripción ya cerró.','Registration is closed.','As inscrições estão encerradas.'),
     changed:T('Ya se recibió esta solicitud con otros datos.','This request was already recorded with different details.','Esse pedido já foi registrado com outros dados.'),
     internal:T('Las pruebas se realizan en staging.','Team testing takes place in staging.','Os testes da equipe são feitos no ambiente de testes.')
    };
    status.textContent=messages[data.error]||T('No se pudo confirmar. Volvé a enviar los mismos datos.','Could not confirm. Try sending the same details again.','Não foi possível confirmar. Tente enviar os mesmos dados de novo.')
   }catch{status.textContent=T('No se pudo confirmar. Volvé a enviar los mismos datos.','Could not confirm. Try sending the same details again.','Não foi possível confirmar. Tente enviar os mesmos dados de novo.')}
   finally{busy=false;for(const input of [name,comment,song,consent])input.disabled=false;ready()}
  };
  position();name.focus({preventScroll:true})
 }
 function open(testing){staging=testing;stop();world.settle();card.hidden=false;document.body.classList.add('atMilonga');render()}
 card.addEventListener('click',e=>{
  if(page<pages.length-1&&!state.number&&!e.target.closest('button,a,label,input,textarea,form'))turn(1)
 });
 card.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(page===pages.length-1||state.number||e.target.closest('input,textarea,select'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
  else if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button,a')){e.preventDefault();turn(1)}
 });
 window.visualViewport?.addEventListener('resize',position);
 return {open,close,active:()=>!card.hidden,frame:paused=>{if(paused)close(false);else position()}}
}
