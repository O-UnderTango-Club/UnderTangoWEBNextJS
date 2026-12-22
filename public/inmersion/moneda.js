"use strict";
function createCoins({encounter,world,panel,content,open,close,btn,add,T,en,pet}){
 const pending='ut360-award';
 let taps=[],offering=false;
 const catKey='ut360-mota-offer';
 let catTicket='';
 try{catTicket=sessionStorage.getItem(catKey)||''}catch{}
 function rememberCat(value){
  catTicket=value;
  try{if(value)sessionStorage.setItem(catKey,value);else sessionStorage.removeItem(catKey)}catch{}
 }
 function currentCat(){
  if(catTicket&&catTicket!=='saved'&&!(Number(catTicket.split('.')[2])>Date.now()))rememberCat('');
  return catTicket
 }
 async function send(op,ticket){
  const res=await fetch('/api/moneda360',{method:'POST',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({op,ticket,code:op==='visit'?'777':undefined}),
   signal:AbortSignal.timeout(12500)});
  if(!res.ok)throw Error();
  return res.json()
 }
 // Keep the network off the animation path. Every tap depends on its predecessor.
 function tap(n){
  if(offering||currentCat())return;
  if(n===1)taps=[];
  const previous=taps.at(-1);
  const task=Promise.resolve(previous).then(async prior=>{
   if(previous&&!prior)return null;
   for(let retry=0;retry<2;retry++){
    try{return (await send('tap',prior)).ticket}catch{}
   }
   return null
  });
  taps.push(task);
  if(n===17){
   offering=true;
   task.then(ticket=>{if(ticket)rememberCat(ticket);offering=false});
   offer('mota',task)
  }
 }
 function coin(click){
  const button=btn('',click,content,'utcoin');
  button.setAttribute('aria-label',T('Recoger Under Tango Coin','Collect Under Tango Coin'));
  const disc=add('span','',button,'coinMotion');
  disc.setAttribute('aria-hidden','true');
  for(let i=1;i<=7;i++)add('i','',disc,'edge').style.transform='translateZ(-'+i+'px)';
  for(const side of ['heads','tails']){
   const face=add('span','',disc,'mint '+side);
   add('i','Ø',face,'mark');
   add('span','UNDER TANGO',face,'legend');
   add('span','✦  360  ✦',face,'year')
  }
  return button
 }
 function offer(source,proof,returning=false){
  const fromCat=source==='mota';
  const name=fromCat?'Sófocles Discépolo':T('Muestra 777','Exhibit 777');
  open(name+'   /   Under Tango Coin',fromCat?T('«Está bien, ya que sos tan insistente te voy a dar una moneda.»','“All right, since you’re so persistent, I’ll give you a coin.”'):T('¡Felicitaciones! Ganaste una moneda de este universo.','Congratulations! You won a coin from this universe.'));
  panel.classList.add('award');
  const disc=coin(()=>claim(false)),area=add('div','',content,'coinActions');
  area.setAttribute('aria-live','polite');
  const label=add('p','',area);
  let button;
  function action(message,title,fn){
   label.textContent=message;
   button?.remove();button=btn(title,fn,area,'gold');
   disc.onclick=fn;disc.disabled=false
  }
  let busy=false;
  async function claim(auto){
   if(busy||!area.isConnected)return;
   busy=true;disc.disabled=true;if(button)button.disabled=true;
   label.textContent=T('Un instante…','One moment…');
   try{
    const ticket=await proof;
    if(!ticket)throw Error();
    if(fromCat)rememberCat(ticket);
    const data=await send(auto?'claim':'status',ticket);
    if(!area.isConnected)return;
    if(data.login){
     action(T('Inevitablemente, para reclamar la moneda vas a tener que iniciar sesión.','Inevitably, to claim your coin you’ll have to sign in.'),
      T('Continuar con Google','Continue with Google'),async()=>{
       if(busy)return;
       busy=true;button.disabled=disc.disabled=true;
       try{
        const {url}=await send('login',ticket);
        if(!area.isConnected)return;
        if(new URL(url).origin!=='https://lqsnrqnmmeyzcnurfpos.supabase.co')throw Error();
        sessionStorage.setItem(pending,JSON.stringify({ticket,source,room:world.where(),en,pos:world.pos,cat:pet().save()}));
        location.assign(url)
       }catch{busy=false;button.disabled=disc.disabled=false;label.textContent=T('No pudimos abrir Google. Volvé a intentar.','Could not open Google. Try again.')}
      });
    }else if(data.saved){
     if(fromCat)rememberCat('saved');
     try{sessionStorage.removeItem(pending)}catch{}
     button?.remove();disc.disabled=true;disc.classList.add('collected');
     label.textContent=data.already?T('Esta moneda ya está en tu colección.','This coin is already in your collection.'):T('Tu Under Tango Coin quedó guardada en tu cuenta.','Your Under Tango Coin was saved to your account.');
     btn(T('Seguir explorando','Keep exploring'),close,area,'gold');
    }else action(T('Esta moneda es un recuerdo de tu visita.','This coin is a souvenir of your visit.'),T('Guardar en mi cuenta','Save to my account'),()=>claim(true));
   }catch{
    action(T('No pudimos confirmar el premio. Podés volver a intentarlo.','We couldn’t confirm your prize. Try again.'),T('Reintentar','Retry'),()=>{
     if(!fromCat)proof=send('visit').then(r=>r.ticket).catch(()=>null);
     else if(!returning){
      // Retry only the unacknowledged suffix of this actual run.
      const saved=taps.slice();
      proof=(async()=>{let ticket;for(const result of saved)ticket=await result||(await send('tap',ticket)).ticket;return ticket})()
     }
     claim(auto)
    })
   }finally{busy=false}
  }
  if(returning)claim(returning==='return');
  else if(!fromCat)claim(false);
  else label.textContent=T('Tocá la moneda para recogerla.','Tap the coin to collect it.')
 }
 async function profile(){
  open('111',T('Tus logros','Your achievements'));
  const box=add('div','',content,'profile360');
  encounter?.profile(box);
  const message=add('p',T('Buscando tus monedas…','Looking for your coins…'),box);
  const pendingCat=currentCat();
  if(pendingCat&&pendingCat!=='saved')btn(T('Recoger la moneda del gato','Collect the cat’s coin'),()=>offer('mota',Promise.resolve(pendingCat)),box,'gold');
  const explore=()=>btn(T('Seguir explorando','Keep exploring'),close,box,'gold');
  try{
   const data=await send('profile');
   if(!box.isConnected||!panel.open)return;
   if(data.login){
    message.textContent=T('Entrá con Google para ver tus monedas y recordar dónde las encontraste.','Sign in with Google to see your coins and remember where you found them.');
    const login=btn(T('Continuar con Google','Continue with Google'),async()=>{
     login.disabled=true;
     try{
      const {url}=await send('profileLogin');
      if(!box.isConnected||!panel.open)return;
      if(new URL(url).origin!=='https://lqsnrqnmmeyzcnurfpos.supabase.co')throw Error();
      sessionStorage.setItem(pending,JSON.stringify({source:'111',room:'11',en,pos:world.pos,cat:pet().save()}));
      location.assign(url)
     }catch{
      login.disabled=false;
      message.textContent=T('No se pudo abrir Google. Volvé a intentar.','Could not open Google. Try again.')
     }
    },box,'gold');
    btn(T('Seguir explorando','Keep exploring'),close,box);
    return
   }
   const count=data.coins.length;
   content.querySelector('h1').textContent=T('Tus logros','Your achievements');
   message.textContent=data.name||'';
   message.className='achievementLabel';
   add('strong',count+' Under Tango Coin'+(count===1?'':'s'),box,'coinTotal');
   if(!count&&!box.querySelector("p span"))add('p',T('Tu colección está vacía. Cuando reclames tu primera moneda, vas a encontrarla acá.','Your collection is empty. Your first coin will appear here once you claim it.'),box);
   const list=add('ul','',box,'coinList');
   for(const coin of data.coins){
    const row=add('li','',list);
    add('span','Ø',row,'miniCoin').setAttribute('aria-hidden','true');
    const copy=add('div','',row);
    const cat=coin.source==='mota';
    add('strong',cat?'Sófocles Discépolo':T('Muestra 777','Exhibit 777'),copy);
    add('span',cat?T('Le hiciste 17 caricias al gato que cuida la biblioteca.','You petted the cat who guards the library 17 times.'):T('Descubriste la moneda en la sala 77.','You found the coin in room 77.'),copy);
    const date=new Date(coin.earnedAt);
    if(Number.isFinite(+date))add('time',date.toLocaleDateString(en?'en':'es-AR',{day:'numeric',month:'short',year:'numeric'}),copy).dateTime=date.toISOString()
   }
   explore()
  }catch{
   if(!box.isConnected)return;
   message.textContent=T('No pudimos consultar tu colección.','We couldn’t load your collection.');
   btn(T('Reintentar','Retry'),profile,box);explore()
  }
 }
 function resume(result){
  if(!result)return false;
  history.replaceState(null,'',location.pathname+(en?'?lang=en':''));
  try{
   const data=JSON.parse(sessionStorage.getItem(pending));
   if(data?.source==='111'){
    sessionStorage.removeItem(pending);
    world.go('11');world.face(1);pet().restore(data.cat);
    profile();return true
   }
   if(!data?.ticket||!['mota','777'].includes(data.source)||!room360(data.room))return false;
   world.go(data.room);pet().restore(data.cat);
   for(const k of ['x','y','z','yaw','pitch','bank'])if(Number.isFinite(data.pos?.[k]))world.pos[k]=data.pos[k];
   offer(data.source,Promise.resolve(data.ticket),result);
   return true
  }catch{return false}
 }
 return {tap,resume,profile,visit:()=>offer('777',send('visit').then(r=>r.ticket).catch(()=>null))}
}
