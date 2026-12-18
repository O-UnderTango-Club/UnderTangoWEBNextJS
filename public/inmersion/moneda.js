"use strict";
function createCoins({world,panel,content,open,close,btn,add,T,en,pet}){
 const pending='ut360-award';
 let taps=[];
 async function send(op,ticket){
  const res=await fetch('/api/moneda360',{method:'POST',cache:'no-store',
   headers:{'Content-Type':'application/json'},body:JSON.stringify({op,ticket,code:op==='visit'?'777':undefined}),
   signal:AbortSignal.timeout(12500)});
  if(!res.ok)throw Error();
  return res.json()
 }
 // Keep the network off the animation path. Every tap depends on its predecessor.
 function tap(n){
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
  if(n===17)offer('mota',task)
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
  const name=fromCat?'Mota':T('Muestra 777','Exhibit 777');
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
     try{sessionStorage.removeItem(pending)}catch{}
     button?.remove();disc.disabled=true;disc.classList.add('collected');
     label.textContent=data.already?T('Esta moneda ya está en tu colección.','This coin is already in your collection.'):T('Tu Under Tango Coin quedó guardada en tu cuenta.','Your Under Tango Coin was saved to your account.');
     btn(T('Seguir explorando','Keep exploring'),close,area,'gold');
     btn(T('Salir de la cuenta de Ø 360','Sign out of Ø 360'),async e=>{
      e.currentTarget.disabled=true;
      try{await send('logout');if(area.isConnected)close()}catch{if(area.isConnected)label.textContent=T('No se pudo cerrar la sesión.','Could not sign out.')}
     },area);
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
 function resume(result){
  if(!result)return false;
  history.replaceState(null,'',location.pathname+(en?'?lang=en':''));
  try{
   const data=JSON.parse(sessionStorage.getItem(pending));
   if(!data?.ticket||!['mota','777'].includes(data.source)||!/^[1-8]{0,2}$/.test(data.room))return false;
   world.go(data.room);pet().restore(data.cat);
   for(const k of ['x','y','z','yaw','pitch','bank'])if(Number.isFinite(data.pos?.[k]))world.pos[k]=data.pos[k];
   offer(data.source,Promise.resolve(data.ticket),result);
   return true
  }catch{return false}
 }
 return {tap,resume,visit:()=>offer('777',send('visit').then(r=>r.ticket).catch(()=>null))}
}
