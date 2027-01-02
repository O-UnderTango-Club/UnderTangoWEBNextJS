"use strict";
(()=>{
let cv=document.getElementById('view');const $=s=>document.getElementById(s),panel=$('panel'),content=$('content'),out=$('outside'),params=new URLSearchParams(location.search);
let recoveredLang;
if(params.has('premio'))try{recoveredLang=JSON.parse(sessionStorage.getItem('ut360-award')).en?'en':'es'}catch{}
const en=(recoveredLang||params.get('lang')||navigator.language).startsWith('en'),T=(a,b)=>en?b:a;
document.documentElement.lang=en?'en':'es';
if(en){
 document.title='Ø 360 · The work of works — UnderTango Club';
 $('home').title='Centre';
 $('close').setAttribute('aria-label','Close');
 document.querySelector('meta[name="description"]').content='Explore the UnderTango archive in 8 and leave an idea for a new work in the other rooms.';
}
$('help').setAttribute('aria-label',T('Cómo recorrer','How to explore'));
const names=T(['Órganon','Letras','Figurativo','Leyes','Tiempo','Libre albedrío','Vibración','Sistemas','UnderTango','El mapa'],['Organon','Letters','Figurative','Laws','Time','Free will','Vibration','Systems','UnderTango','The map']);
const dept=T(['Piso','Shows','Moda','Academia','Audiovisual y marketing','Escenario y teatro','Música','Sistemas','Gobernanza','Extensión'],['Floor','Shows','Fashion','Academy','Media and marketing','Stage and theatre','Music','Systems','Governance','Outreach']);
const personal=T(['Diez dimensiones','Escritos','Libros ilustrados','Ensayos','Cine','Teatro','Música','','Cruces con otros'],['Ten dimensions','Writings','Illustrated books','Essays','Film','Theatre','Music','','Collaborations']);
const music='https://www.youtube.com/@undertangomusic';
const literaryChannel='https://www.youtube.com/@la-critica-literaria';
const literaryWalls=['411','1142'];
const plates40=['25.10.2026 · La raíz','25.01.2027 · La nave','25.02.2027 · La red','25.03.2027 · Los brotes','25.03.2027 · El ensayo','21.12.2027 · El séptimo portal'];
const gaiaArt={
 '8361':{title:'O abraço',subtitle:'Esta imagem foi compartilhada por nossa mestra diretora, Ruth Sanchez'},
 '8362':{title:'A conversa dos pés'},
 '8363':{title:'A escuta do outro'},
 '8364':{title:'A confiança'},
 '8367':{title:'O movimento'}
};
const gaiaSignup='Quer avisar que vem no domingo? Inscreva-se :)';
const photos29=['Multiversos · 860','Al piano','El abrazo','En escena','Ø UnderTango','Alfombra roja','En el río','Retrato'];
const gallery29={291:'Blancanieves',292:'Señal peatonal',293:'Laberinto',294:'Una gota',295:'Corazón',296:'La torre de conejos',297:'Piano y ajedrez',298:'Ciudad onírica'};
const baseRoom={'9':'','29':'2','19':'1','40':'5','759':'75','89':'8'};
const places={'89':T('Extensión','Outreach'),'892':T('Mapa mundial · Buenos Aires','World map · Buenos Aires'),'779':T('Primer balance financiero programado','First programmed financial balance'),'225':T('La energía que genera creaciones','The energy that generates creations'),'231':'Ø','238':'Ø UnderTango Club','2382':'Moda Ø UnderTango','2388':'Ø UnderTango','759':T('Ajedrez','Chess'),'7591':T('Posiciones de ajedrez','Chess positions'),'836':'Tango no Gaia Apometria','8365':gaiaSignup,'8366':'Mural de mensagens',...Object.fromEntries(Object.entries(gaiaArt).map(([code,{title}])=>[code,title])),'92':T('Humor','Humour'),'922':T('Recursión infinita · Haus of Decline','Infinite recursion · Haus of Decline'),'927':T('Una instrucción fuera de lugar','An instruction out of place'),'411':'La crítica literaria','1142':'La crítica literaria','777':T('La gorra','The hat'),'7772':'Pix · Brasil','7777':T('Contribución voluntaria','Voluntary contribution'),'7771':T('La moneda de 777','The 777 coin'),'7778':T('El cielo de todos','Our shared sky'),'29':'Imágenes y fotografías','19':'Galería 19','191':'TMP',...Object.fromEntries(photos29.map((title,i)=>[291+i,title])),...gallery29,'40':'Imaginario del Porvenir',...Object.fromEntries(plates40.map((title,i)=>[401+i,title])),'112':T('Poesía','Poetry'),'73':T('Paneles','Panels'),'732':T('Pendientes de Ø 360','Ø 360 tasks'),'427':T('Øid Mortales · Animación','Øid Mortales · Animation'),'148':'Øid Mortales · La gauchesca futurista','116':'La leyenda de las cataratas','866':T('Lanzamientos · UnderTango Music','Releases · UnderTango Music'),'113':T('Ensayos','Essays'),'114':T('Guiones de cine','Screenplays'),'111':T('Novelas','Novels'),'115':T('Guiones teatrales','Plays'),'814':T('Galería audiovisual','Audiovisual gallery'),'870':T('Programación','Programming'),'877':T('Finanzas','Finance'),'860':'Primera Voluntad'};
const books={
 '1111':'Volviendo a casa','123':'Revista sobre las escuelas de magia','1121':'Ø · Poética de la autorreferencialidad',
 '1116':'Satúp','1117':'Primero, el último paso','1118':'Øid Mortales',
 '1132':'Sobre la naturaleza de los números','1141':T('Guardaparques y furtivos · Telenovela','Park rangers and poachers · TV serial'),
 '1147':'Øid Mortales','1131':'Ensayo sobre las diez dimensiones de la consciencia',
 '1145':'Tanguedia Nº 2 · La película','1156':'Tanguedia Nº 1 · Me han robado el corazón','1151':'Conversación en el subsuelo'
};
const editions={"121":"1n1","122":"2Ø2 · Viaje a los continentes","123":"Revista sobre las escuelas de magia","124":"Destinador Destinatario","131":"La mecánica de las emociones","133":"Ensayo sobre las 10 dimensiones de la consciencia","141":"Telenovela Misionera","156":"Tanguedia n.º 1 · Comedia musical","157":"Conversación en el subsuelo","1111":"Volviendo a Casa"}, prints={"127":"El zorro y la nube","128":"La llama","162":"Póquer en el asteroide","1211":"Historieta 1","1212":"Historieta 2","1213":"Historieta 3","1214":"Historieta 4","1215":"Historieta 5","1216":"Historieta 6","1217":"Historieta 7","1218":"Historieta 8","22211":"2221ø1","22212":"2221ø2","22213":"2221ø3","22216":"2221ø6","22217":"2221ø7"};
Object.assign(books,editions);
delete books['1121'];
Object.assign(places,prints,{'1121':'Ejercicios preliminares de poesía autorreferencial','121':'Historietas','222':'Imágenes','2221':'Galería 2221'});
const exhibits=Object.create(null);
exhibits['1481']=[{slug:'obra-6',film:'/multiversos/justicia-de-frente.mp4',orientation:'portrait',caption:'Justicia de frente',title:T('Cortometraje · Selección oficial del Festival Multiversos 2026','Short film · Official selection at Festival Multiversos 2026')}];
exhibits['1484']=[{slug:'oid-capitulo-1',film:'c8xihWA_0L0',caption:T('Øid Mortales · Capítulo 1','Øid Mortales · Chapter 1'),title:'La gauchesca futurista'}];
exhibits['4271']=[{...exhibits['1484'][0]}];
exhibits['861']=[{slug:'olhos',orientation:'portrait',film:'jKjgHl4xL0A',caption:'Olhos Coloridos',title:T('En vivo con João Aruk','Live with João Aruk')}];
exhibits['8368']=[{slug:'gaia-tango',orientation:'portrait',film:'5XglweWc60w',caption:'Tango no Gaia',title:'Tango no Gaia Apometria'}];
const films={shows:'samrNxK2nNw',rave:'7yVf96vjurQ',stage:'iaROQQy1MxU',gallery:'ONRopDSKkro',multiversos:'iaROQQy1MxU','obra-64':'yJZnlJgrsGc'};
const filmNames={
 shows:T('Tango en pareja','Tango duet'),rave:'Ø Tango Rave',stage:'860 · Multiversos',
 gallery:T('UnderTango en escena','UnderTango on stage'),multiversos:'Multiversos','obra-64':T('Tango participativo','Participatory tango')
};
// Use published placements first. Curate a view of two-digit groups without
// writing these display choices back to the project map.
const reserved=c=>!!(editions[c]||prints[c]||['222','2221'].includes(c))||['9','92','922','927','892','779','225','231','238','2382','2388','7771','7772','7777','7778','836','8361','8362','8363','8364','8365','8367','8368'].includes(c)||/^(40|29|19|759)[1-8]$/.test(c)||['411','1142','732','148','1481','1484','427','4271','116','117','861','866','111','112','1121','123','113','114','115','1111','1116','1117','1118','1131','1132','1141','1145','1147','1151','1156'].includes(c);
function arrange(rows){
 // The poetry PDF now has its own wall at 1121, even with a legacy catalog.
 rows=rows.filter(x=>x.slug!=='poetry');
 const slots=Object.create(null);
 const attach=(code,x)=>{
  (slots[code]??=[]).push({...x,film:films[x.slug],caption:filmNames[x.slug]||x.title})
 };
 for(const x of rows){
  // Satúp now has its own reading wall, even with an older live catalog.
  if(x.slug==='obra-3')continue;
  const address=x.address;
  if(!reserved(address)&&display360(address))attach(address,x);
  else if(['225','231','238','2382','2388','892'].includes(address)){
   const parent=address.slice(0,-1),walls=[1,2,3,4,5,6,7,8].map(i=>parent+i).filter(c=>display360(c)&&!reserved(c));
   const free=walls.sort((a,b)=>(slots[a]?.length||0)-(slots[b]?.length||0))[0];
   if(free)attach(free,x)
  }
 }
 const preferred=['shows','rave','stage','gallery','multiversos','academy','obra-64'];
 const rank=x=>preferred.includes(x.slug)?preferred.indexOf(x.slug):preferred.length;
 const groups=rows.filter(x=>/^[1-8]{2}$/.test(x.address)).sort((a,b)=>rank(a)-rank(b));
 for(const x of groups){
  const available=[1,2,3,4,5,6,7,8].filter(i=>!reserved(x.address+i)&&!['777','877'].includes(x.address+i));
  const i=available.sort((a,b)=>(slots[x.address+a]?.length||0)-(slots[x.address+b]?.length||0))[0];
  attach(x.address+i,x)
 }
 // Keep the numbering of the other walls stable. An automatic placement
 // on a new doorway shares a wall in the original room, never the gallery.
 for(const door of expanded360){
  if(!slots[door])continue;
  const parent=door.slice(0,-1);
  const walls=[1,2,3,4,5,6,7,8].map(i=>parent+i).filter(c=>display360(c)&&!reserved(c)&&!['777','877'].includes(c));
  const free=walls.sort((a,b)=>(slots[a]?.length||0)-(slots[b]?.length||0))[0];
  if(free)(slots[free]??=[]).push(...slots[door]);
  delete slots[door]
 }
 return slots
}
function describe(code){
 if(code==='121')return '1n1 · Historietas';if(books[code])return books[code];
 if(exhibits[code])return exhibits[code][0].caption;
 if(display360(code)&&!places[code])return T('Muestra ','Exhibit ')+code;
 if(!code)return T('La obra de las obras','The work of works');
 if(places[code])return places[code];
 if(code.length===1)return names[+code];
 if(code.length===2&&code[0]==='8')return dept[+code[1]];
 if(code.length===2&&code[0]==='1'&&code[1]!=='9')return personal[+code[1]];
 return code.endsWith('9')?names[9]:code.endsWith('0')?T('Piso','Floor'):T('Sala ','Room ')+code
}
const questions=T(['','¿Qué palabra abre el próximo capítulo?','¿Cómo se dobla un verso?','¿Qué regla aprendimos sin leerla?','¿Qué imagen falta en esta pared?','¿A quién le toca decidir?','¿Cómo suena lo que hacemos juntos?','¿Qué te gustaría intercambiar?','¿Cuántos bailan en un abrazo?','¿Dónde estás en el mapa?'],['','What word opens the next chapter?','How do you fold a verse?','Which rule did we learn without reading it?','What is missing from this wall?','Whose turn is it to decide?','What do we sound like together?','What would you exchange?','How many people dance in an embrace?','Where are you on this map?']);
const works=T([
 ['Diez dimensiones de la conciencia y la naturaleza de los números','El ensayo de Pablo Cieslik da origen al mapa. Primero, una página en blanco. Después, un punto. ¿Qué cambió para que apareciera un lugar? El texto de referencia se conserva aparte. Esta sala no modifica el documento.'],
 ['El libro que se escribe al leerlo','Imaginá que cada pausa en la lectura decide la extensión de la próxima frase. ¿Cómo leerían dos desconocidos el mismo libro?'],
 ['Ø · Poética de la autorreferencialidad','¿Y si cada lector pudiera disponer un verso en el espacio? Dejá una línea propia para el próximo visitante.'],
 ['El código no escrito','Los ensayos conviven acá con las leyes y los acuerdos. Un gesto, una pausa, dejar pasar a alguien. ¿Qué regla del encuentro intuís antes de que alguien la escriba?'],
 ['El ojo de la obra','En 860, el baile vuelve a la pantalla a través de quienes lo filman. ¿Cómo mostrarías algo que nadie llegó a registrar?'],
 ['AI Ex Machina','Una tragedia en proyecto. En las pantallas, los dioses son inteligencias artificiales. En escena, los héroes son humanos. El público es el coro y debe votar. Cada desenlace deja una consecuencia. ¿Qué decisión les darías?'],
 ['860 · Primera Voluntad','Teclado, síntesis, visuales y decisiones colectivas. En Multiversos, el público pudo intervenir en la música y aportar videos. La improvisación volvió a la pista y a la pantalla.'],
 ['Una red de intercambios','¿Y si una ficha de juego sirviera para ofrecer una hora de escucha a cambio de una coreografía? Imaginá un intercambio sin dinero ni promesas de rendimiento.'],
 ['El archivo vivo','Entrá al universo de UnderTango Club. Cada departamento guarda una parte de la historia. El piso es 80. Del 81 al 88 hay ocho puertas. El 89 es Extensión.'],
 ['La obra de las obras','Recorré lo que hicimos en el 8. Salí de ahí y encontrá un espacio para lo que todavía no hicimos. Una obra nueva puede cambiar este mismo mapa.']
],[
 ['Ten Dimensions of Consciousness and the Nature of Numbers','Pablo Cieslik’s essay is the starting point of this map. First, a blank page. Then a dot. What changed for a place to appear? The original document is kept separately and cannot be edited here.'],
 ['A book written as you read','Imagine that every pause changes the length of the next sentence. How would two strangers read the same book?'],
 ['Ø · Poetics of self-reference','What if readers could position a line of poetry in space? Leave your own line for the next visitor.'],
 ['The unwritten code','Essays share this space with rules and agreements. A gesture, a pause, letting someone pass. Which rule do you sense before anyone writes it down?'],
 ['The eye of the work','In 860, dance returns to the screen through the people filming it. How would you show what nobody captured?'],
 ['AI Ex Machina','A proposed tragedy. AI gods on screens. Human heroes on stage. The audience becomes a Greek chorus and votes. Every ending carries consequences. What decision would you give them?'],
 ['860 · Primera Voluntad','Keys, synthesis, visuals and collective decisions. At Multiversos, the audience could influence music and contribute videos. Improvisation returned to the dance floor and screen.'],
 ['An exchange network','What if a game token let you offer an hour of listening in exchange for a choreography? Imagine exchanges without money or promised returns.'],
 ['The living archive','Walk into UnderTango Club. Each department holds part of its story. 80 is the floor. The eight doors run from 81 to 88. 89 is Outreach.'],
 ['The work of works','Visit 8 to see what we have made. Step outside to find space for what we have yet to make. Each new work can change this very map.']
]);
const log=T([
 '870 es el origen técnico de Sistemas. Acá las ideas se vuelven código, herramientas y automatizaciones. GitHub conserva versiones de la web, Supabase sostiene los datos y Vercel sirve el recorrido. Abrí la partitura pública del 360 para ver cómo una sala se convierte en ocho pasajes.',
 'El abrazo se vuelve espectáculo. En el archivo hay registros de tango en pareja y producciones colectivas.',
 'La ropa acompaña al cuerpo que gira. ¿Qué parte de un abrazo podría quedar dibujada en una prenda?',
 'Aprender escuchando y haciendo. El taller de composición permite probar una idea sin tener un instrumento.',
 'Cada registro vuelve a contar una función desde otra mirada. Explorá la selección audiovisual del Club.',
 'Escena, luces y pantallas. El desafío de 860 fue conectar una decisión del público con lo que ocurría en vivo.',
 '8 es UnderTango. 6 es música. 0 es tecnología. De ese encuentro nació 860. En diciembre de 2026 presentamos la obra en Multiversos. La cámara, los teléfonos y los instrumentos trajeron voces y gestos del público al escenario.',
 '¿Cómo sostener una producción y repartir sus frutos entre quienes la hacen posible? Una pregunta abierta para cada obra.',
 '¿Cómo acuerdan las reglas quienes van a convivir en una obra? Acá el Club piensa sus decisiones colectivas.',
 'El mapa de UnderTango se abre a otros proyectos. Acompañamos a artistas y organizaciones que quieren construir algo en común.'
],[
 '870 is the technical origin of Systems. Here ideas become code, tools and automation. GitHub keeps versions of the website, Supabase holds the data and Vercel serves the experience. Inspect the 360 code to see how a room becomes eight passages.',
 'An embrace becomes a show. Watch duets and collective productions in the archive.',
 'Clothes follow a turning body. How could an embrace leave its outline in a garment?',
 'Learning by listening and making. The composition workshop lets you try an idea without owning an instrument.',
 'Every recording tells the story of a performance from another perspective. Watch the Club’s selection.',
 'Stage, lights and screens. One challenge in 860 was connecting audience decisions to live events.',
 '8 is UnderTango. 6 is music. 0 is technology. Together they gave rise to 860. We performed it at Multiversos in December 2026. Cameras, phones and instruments brought audience voices and gestures into the show.',
 'How can a production sustain itself and reward the people who make it possible? An open question for every work.',
 'How do the people who share a work agree on its rules? Here the Club considers collective decisions.',
 'The map opens onto other projects. We work with artists and organizations to build something together.'
]);
const colors=['#ffe1a4','#83eeff','#ffa7bd','#b9f9bc'];
let world,active=9,dir=8,hit=8,wallRoom=0,ink=0,timer,since=0,held=new Set(),sprint=false,drag=null,token='',seq=0;
try{world=createWorld(cv,describe,en)}catch(e){console.warn(e);const fresh=cv.cloneNode();cv.replaceWith(fresh);cv=fresh;world=createWorld(cv,describe,en,true)}
function hint(s){clearTimeout(timer);$('hint').style.opacity=1;$('hint').textContent=s;timer=setTimeout(()=>$('hint').style.opacity=0,5700)}
function add(tag,txt,box=content,cls=''){let e=document.createElement(tag);e.textContent=txt;e.className=cls;box.append(e);return e}
function btn(txt,fn,box=content,cls=''){let e=add('button',txt,box,cls);e.type='button';e.onclick=fn;return e}
function link(txt,url,cls=''){let a=add('a',txt+' ↗',content,cls);a.rel='noopener noreferrer';a.target='_blank';a.href=url}
function instrument860(){link(T('Abrir la interfaz de 860','Open the 860 interface'),'/860','gold')}
function stop(){sprint=false;held.clear();drag=null}
const projections=new Map();
let wideFilm=null,loadingWorks=true,catalogReady=false,requested=null;
const verticalFilms=new Set([films.shows,films.rave,films.stage]);
const isPortrait=item=>verticalFilms.has(item.film)||item.orientation==='portrait';
const fixedWallFilm=code=>code==='8368';
const footer=$('enter').parentElement;
const endFilm=btn('×',()=>{stopFilm();cv.focus()},footer,'stopFilm');
endFilm.hidden=true;
endFilm.setAttribute('aria-label',T('Detener video','Stop video'));
const sheet=add('a',T('Ficha ↗','Details ↗'),footer,'wallLink');
footer.insertBefore(sheet,endFilm);
sheet.onclick=e=>handoff(sheet,aimedFilm(),e);
sheet.hidden=true;sheet.target='_blank';sheet.rel='noopener noreferrer';
const wallSound=btn('♪',()=>{const p=aimedFilm();if(!p?.wallOnly||!p.ready)return;const player=p.player;if(player.isMuted()){player.unMute();p.sent=undefined}else player.mute();last='';hud();cv.focus()},footer);
footer.insertBefore(wallSound,endFilm);wallSound.hidden=true;
function watchURL(p){
 const time=Math.max(0,Math.floor(p.player?.getCurrentTime?.()||0));
 return 'https://www.youtube.com/watch?v='+p.film+(time?'&t='+time+'s':'')
}
function handoff(link,p,event){
 if(!p||p.local||event.defaultPrevented)return;
 link.href=watchURL(p);
 if(p.ready){p.suspended=p.start=p.playing=false;p.player.pauseVideo()}
}
function aimedFilm(){
 return projections.get(world.where()+world.aim())
}
function stopFilm(p=aimedFilm()){
 if(!p)return;
 projections.delete(p.code);
 if(wideFilm===p){wideFilm=null;document.body.classList.remove('wideFilm')}
 p.observer.disconnect();
 p.player?.destroy();
 p.host.remove();last=''
}
function toggleWallFilm(p){
 if(!p?.wallOnly)return;
 if(!p.ready){p.start=!p.start;last='';hud();cv.focus();return}
 const state=p.player.getPlayerState();
 if(p.playing||p.start||p.suspended||state===1||state===3){p.start=p.suspended=p.playing=false;p.player.pauseVideo()}
 else{p.start=p.suspended=false;p.player.playVideo()}
 last='';hud();cv.focus()
}
function enlarge(wide,p=wideFilm||aimedFilm()){
 if(!p||p.wallOnly)return;
 const {host,screen}=p;
 wideFilm=wide?p:null;stop();
 host.classList.toggle('cinema',wide);
 host.classList.remove('details');
 document.body.classList.toggle('wideFilm',wide);
 screen.style.transform='';screen.hidden=false;
 const info=host.querySelector('.info');
 info.textContent=T('Detalles','Details');info.setAttribute('aria-expanded','false');
 if(wide)host.querySelector('.backToWall').focus();
 else cv.focus();
 projectFilms()
}
// One official API loader, requested only after opening a film.
let playerAPI;
function youtube(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(!playerAPI)playerAPI=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  window.onYouTubeIframeAPIReady=()=>resolve(window.YT);
  script.onerror=()=>{playerAPI=null;reject(new Error('YouTube'))};
  script.src='https://www.youtube.com/iframe_api';
  document.head.append(script)
 });
 return playerAPI
}
function bindPlayer(p,frame){
 p.observer=new IntersectionObserver(entries=>{
  p.visible=entries.at(-1).intersectionRatio
 },{threshold:[0,.01,.05,.1,.15,.2,.25,.35,.5,.51,.75,1]});
 p.observer.observe(p.screen);
 if(frame.tagName==='VIDEO'){
  p.ready=true;p.level=100;
  p.player={
   getVolume:()=>frame.volume*100,setVolume:v=>{frame.volume=Math.min(1,Math.max(0,v/100))},
   isMuted:()=>frame.muted,getPlayerState:()=>frame.paused?2:1,
   pauseVideo:()=>frame.pause(),playVideo:()=>frame.play().catch(()=>{p.start=false}),
   destroy(){frame.pause();frame.removeAttribute('src');frame.load()}
  };
  frame.onplay=()=>{p.start=p.suspended=false;p.playing=true};
  frame.onpause=()=>{p.playing=false};
  frame.onended=()=>{p.suspended=p.playing=false};
  if(p.start){p.start=false;p.player.playVideo()}
  return
 }
 youtube().then(YT=>{
  if(!frame.isConnected)return;
  p.player=new YT.Player(frame,{events:{
   onReady({target}){
    if(!frame.isConnected)return;
    p.ready=true;
    p.level=target.getVolume()??100;
    if(p.wallOnly)last='';
    mixFilm(p,performance.now())
   },
   onStateChange({data}){
    if(!frame.isConnected)return;
    if(data===1){p.start=false;p.playing=true;p.suspended=false}
    if(data===0||data===2){p.playing=false;if(data===0)p.suspended=false}
    if(p.wallOnly)last='';
    if(data===1)mixFilm(p,performance.now())
   }
  }})
 }).catch(()=>{if(frame.isConnected)p.unmanaged=true})
}
function mixFilm(p,now){
 // Leave tab changes to the native YouTube player. Never request playback while hidden.
 if(document.hidden&&!p.local)return;
 const hidden=document.hidden||out.open||panel.open||p.screen.hidden||!p.visible||
  (wideFilm&&(wideFilm!==p||(p.host.classList.contains('details')&&window.matchMedia('(max-width:680px),(max-aspect-ratio:4/5)').matches)));
 if(!p.ready){
  if(p.unmanaged&&hidden)stopFilm(p);
  return
 }
 const player=p.player;
 if(hidden){
  if(p.playing||player.getPlayerState()===3){
   p.suspended=true;p.playing=false;player.pauseVideo()
  }
  return
 }
 if(now-p.updated<45)return;
 p.updated=now;
 // Let a manual change on the YouTube slider set a new ceiling. Never
 // unmute a player, and ignore delayed echoes from our own volume writes.
 const volume=player.getVolume();
 if(p.sent!==undefined&&now-p.written>700&&volume!=null&&Math.abs(volume-p.sent)>1){
  p.level=volume;p.sent=undefined
 }
 const gain=wideFilm===p?1:world.filmGain(p.digit,p.portrait)*Math.min(1,p.visible*4);
 const target=Math.round(gain*p.level);
 const v=p.sent===undefined?target:p.sent+Math.sign(target-p.sent)*Math.ceil(Math.abs(target-p.sent)*.42);
 if(v!==p.sent&&!player.isMuted()){
  player.setVolume(v);p.sent=v;p.written=now
 }
 if((p.start||p.suspended)&&p.visible>.5){
  p.suspended=p.start=false;player.playVideo()
 }
}
function projectFilms(now=performance.now()){
 for(const p of projections.values()){
  if(world.where()!==p.room){stopFilm(p);continue}
  if(!wideFilm){
   const m=world.filmPlane(p.digit,p.portrait,innerWidth,innerHeight);
   p.screen.hidden=!m;
   if(m){
    const transform='matrix3d('+m.join(',')+')';
    if(p.transform!==transform||!p.screen.style.transform)p.screen.style.transform=p.transform=transform
   }
  }
  mixFilm(p,now)
 }
}
function startFilm(code,index,autoplay){
 encounter.record('Video '+code);
 if(panel.open)close();
 const old=projections.get(code);
 if(old?.index===index)return old;
 stopFilm(old||null);
 const entries=exhibits[code],item=entries[index],portrait=isPortrait(item),wallOnly=fixedWallFilm(code);
 const host=document.createElement('section');
 host.className=portrait?'projection portrait':'projection';host.dataset.wall=code;
 host.setAttribute('aria-label',item.caption);cv.after(host);
 const screen=add('div','',host,'screen');
 const local=item.film.startsWith('/');
 const frame=add(local?'video':'iframe','',screen);
 if(local){
  frame.title=item.caption;frame.controls=true;frame.playsInline=true;
  frame.style.cssText='display:block;width:100%;height:100%;object-fit:contain';
  frame.src=item.film
 }else{
 frame.title=item.caption;frame.allow=wallOnly?'autoplay; encrypted-media; fullscreen \'none\'; picture-in-picture \'none\'':'autoplay; encrypted-media; picture-in-picture; fullscreen';
 frame.allowFullscreen=!wallOnly;frame.referrerPolicy='strict-origin-when-cross-origin';
 if(wallOnly)frame.tabIndex=-1;
 frame.src='https://www.youtube.com/embed/'+item.film+'?playsinline=1&enablejsapi=1&rel=0'+(wallOnly?'&controls=0&fs=0&disablekb=1':'')+'&origin='+encodeURIComponent(location.origin);
 }
 if(wallOnly){
  const p={code,index,host,screen,portrait,local,wallOnly,film:item.film,room:code.slice(0,-1),digit:+code.at(-1),start:autoplay,visible:0,updated:-Infinity};
  projections.set(code,p);bindPlayer(p,frame);last='';projectFilms();hud();return p
 }
 const programme=add('div','',host,'programme');
 add('small',T('Muestra ','Exhibit ')+code+'   /   '+describe(code.slice(0,-1)),programme);
 add('h1',item.caption,programme);
 const box=add('section','',programme,'display');
 const youtube=add('a',T('Ver en YouTube ↗','Watch on YouTube ↗'),box);
 if(local)youtube.textContent=T('Abrir corto ↗','Open film ↗');
 youtube.href=local?item.film:'https://www.youtube.com/watch?v='+item.film;youtube.target='_blank';youtube.rel='noopener noreferrer';
 if(item.title!==item.caption)add('p',item.title,box);
 const a=add('a',T('Ficha de la obra ↗','Project details ↗'),box,'gold');
 if(code==='1484'||code==='4271'){a.textContent='Øid Mortales ↗';a.href='https://www.youtube.com/@gauchescafuturista'}
 else if(code==='1481'){a.textContent=T('Afiche del festival ↗','Festival poster ↗');a.href='/images/multiversos/justicia-de-frente.png'}
 else if(code==='861'){a.textContent='UnderTango Music ↗';a.href=music}
 else a.href=publicMap+'&project='+encodeURIComponent(item.slug);
 a.target='_blank';a.rel='noopener noreferrer';
 if(entries.length>1)btn(T('Siguiente obra','Next work')+' · '+(index+1)+' / '+entries.length,()=>{
  const next=(index+1)%entries.length;
  if(entries[next].film)enlarge(true,startFilm(code,next,true));
  else{stopFilm(p);exhibit(code,'next',next)}
 },box);
 btn(T('Volver a la pared','Back to the wall'),()=>enlarge(false),programme);
 btn(T('Mapa','Map'),map,programme);
 const back=btn('×',()=>enlarge(false),host,'backToWall');
 back.setAttribute('aria-label',T('Reducir video','Shrink video'));
 const info=btn(T('Detalles','Details'),()=>{
  const shown=host.classList.toggle('details');
  info.setAttribute('aria-expanded',String(shown));
  info.textContent=shown?T('Volver al video','Back to video'):T('Detalles','Details')
 },host,'info');
 info.setAttribute('aria-expanded','false');
 const p={code,index,host,screen,portrait,local,film:item.film,room:code.slice(0,-1),digit:+code.at(-1),
  href:a.href,start:autoplay,visible:0,updated:-Infinity};
 if(!local){
  youtube.textContent=T('Seguir en YouTube ↗','Continue on YouTube ↗');
  youtube.onclick=e=>handoff(youtube,p,e)
 }
 projections.set(code,p);
 bindPlayer(p,frame);
 last='';projectFilms();hud();
 return p
}
function clearFilm(){
 requested=null;
 if(wideFilm)enlarge(false);
 panel.classList.remove('award')
}
function open(k,title){if(wallNotes.active())wallNotes.close(false);if(currentInvitation?.active())currentInvitation?.close(false);clearFilm();stop();seq++;wallRoom=0;content.replaceChildren();if(!panel.open)panel.showModal();add('small',k);add('h1',title);panel.scrollTop=0}
function close(keepMotion=false){if(wallNotes.active())wallNotes.close(false);if(currentInvitation?.active())currentInvitation?.close(false);if(panel.open)panel.close();if(keepMotion!==true)stop();cv.focus()}
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const encounter=createEncounter({world,cv,hint,T,reduced});
const coins=createCoins({encounter,world,panel,content,open,close,btn,add,T,en,pet:()=>mota});
const mota=createMota(cv,world,en,reduced,n=>{encounter.record('Mota');coins.tap(n)});
const hat=createHat777(cv,world,reduced);
const exhibitionWall=code=>display360(code)&&!reserved(code)&&code!=='877';
const emptyExhibit=code=>exhibitionWall(code)&&!exhibits[code]&&!posters[code];
const invitations=new Map(),invitationState=new Map();
const invitationCue=createInvitationCue(world);
const eventBoard=createBailongoBoard({world,cv,stop,T});
let visibleBoards=[],directBoard='',boardStaging=false;
function updateBoards(walls){
 const active=Array.isArray(walls)?walls:[];
 for(const code of Object.keys(bailongoBoardTitles)){
  const on=active.includes(code)&&!exhibits[code]&&(!posters[code]||posters[code].board);
  if(on===Boolean(posters[code]?.board))continue;
  if(on)posters[code]={board:true,title:bailongoBoardTitles[code]};
  else{delete posters[code];if(eventBoard.active()===code)eventBoard.close(false)}
  world.repaintBook(code,true);last=''
 }
}
function openBoard(code){
 if(!posters[code]?.board)return;
 if(currentInvitation?.active())currentInvitation.close(false);
 if(wallNotes.active())wallNotes.close(false);
 eventBoard.open(code,boardStaging)
}
const eventWall=room=>room==='814'?'8146':room==='83'?'833':null;
let currentInvitation,gaiaMuseumStaging=false;
function updateInvitation(wall,on,staging){
 const show=on===true&&!exhibits[wall];
 if(show===Boolean(posters[wall]?.invitation))return;
 if(show)posters[wall]={invitation:true,title:invitationWalls[wall].title,plate:invitationWalls[wall].image};
 else if(posters[wall]?.invitation){delete posters[wall];invitations.get(wall)?.close(false)}
 world.repaintBook(wall,true);last=''
}
function openInvitation(wall,anchorWall=wall){
 eventBoard.close(false);invitationCue.clear();
 if(currentInvitation?.active())currentInvitation.close(false);
 if(wallNotes.active())wallNotes.close(false);
 if(!invitations.has(anchorWall))invitations.set(anchorWall,createInvitation({world,cv,translate:T,stop,wall,anchorWall,directForm:anchorWall==='8365'}));
 currentInvitation=invitations.get(anchorWall);
 currentInvitation.open(anchorWall==='8365'?gaiaMuseumStaging:invitationState.get(wall)?.staging)
}
const wallNotes=createWallNotes({world,cv,hat,T,stop,hint,known:emptyExhibit,
 canRead:room=>catalogReady&&(eventWall(room)&&!exhibits[eventWall(room)]||[1,2,3,4,5,6,7,8].some(i=>emptyExhibit(room+i))),
 roomInfo:(room,data)=>{
  if(room==='836')gaiaMuseumStaging=data.staging;
  const wall=eventWall(room);if(wall){invitationState.set(wall,data);updateInvitation(wall,data.invitation,data.staging)}
  if(room==='814'){
   visibleBoards=data.boards||[];boardStaging=data.staging;updateBoards(visibleBoards);
   if(directBoard&&posters[directBoard]?.board&&world.where()==='814'&&world.aim()===Number(directBoard.at(-1))){
    const selected=directBoard;directBoard='';openBoard(selected)
   }else if(eventBoard.active())eventBoard.refresh()
  }
 },
 layoutChanged:()=>updateSelection(true)});
const supportPT=!en&&(params.get('lang')||navigator.language).toLowerCase().startsWith('pt');
const contributeText=(es,english,pt)=>supportPT?pt:T(es,english);
function support(fromHelp=false){
 const S=contributeText,lang=supportPT?'pt':T('es','en');
 open('Ø  /  777  ·  UnderTango Club',S('Contribuciones','Contributions','Contribuições'));
 add('p',S('Tu aporte nos ayuda a crear y compartir obras de acceso libre.','Your support helps us create and share art freely.','Seu apoio nos ajuda a criar e compartilhar arte de acesso livre.'));
 btn(S('Pix · Brasil · Monto libre','Pix · Brazil · Any amount','Pix · Brasil · Valor livre'),()=>showPix(fromHelp===true),content,'pixAction');
 link(S('Contribución voluntaria','Voluntary contribution','Contribuição voluntária')+' · Mercado Pago / PayPal','/contribuir?desde=777&lang='+lang,'gold');
 link(S('Hacete miembro · $5.000 ARS por mes','Become a member · ARS 5,000 monthly','Seja membro · ARS 5.000 por mês'),'/contribuir?desde=777-mensual&lang='+lang);
 add('p',S('Cada aporte confirmado en nuestro registro enciende una estrella anónima en la sala 777.','Each contribution confirmed in our records lights an anonymous star in room 777.','Cada contribuição confirmada em nosso registro acende uma estrela anônima na sala 777.'));
 if(world.where()==='777'){
  btn(S('Ver el QR · 7777','View QR · 7777','Ver QR Code · 7777'),()=>{close();world.face(7)});
  btn(S('Descubrir la moneda gratis · 7771','Discover the free coin · 7771','Descobrir a moeda grátis · 7771'),()=>coins.visit())
 }else btn(S('Ir a la sala 777','Go to room 777','Ir para a sala 777'),()=>visit('777'));
 if(fromHelp===true)btn(S('Volver a la ayuda','Back to help','Voltar à ajuda'),help)
}
function showPix(fromHelp=false){
 const S=contributeText,{rows,code}=window.ut777.pix;
 open('Ø  /  7772  ·  UnderTango Club','Pix · Brasil');
 const box=add('section','',content,'pixBox');
 box.lang=supportPT?'pt-BR':T('es','en');
 add('p',S('Escaneá el QR o copiá el código. Elegí el monto en la app de tu banco.','Scan the QR or copy the code. Choose the amount in your banking app.','Escaneie o QR Code ou copie o código. Escolha o valor no app do seu banco.'),box);
 const qr=add('canvas','',box),step=12;
 qr.setAttribute('role','img');qr.setAttribute('aria-label',S('QR Pix de monto libre','Pix QR, any amount','QR Code Pix de valor livre'));
 qr.width=qr.height=(rows.length+8)*step;
 const ctx=qr.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,qr.width,qr.height);ctx.fillStyle='#000';
 rows.forEach((row,y)=>{for(let x=0;x<row.length;x++)if(row[x]==='1')ctx.fillRect((x+4)*step,(y+4)*step,step,step)});
 const copy=btn(S('Copiar código Pix','Copy Pix code','Copiar código Pix'),async()=>{
  try{
   await navigator.clipboard.writeText(code);
   status.textContent=S('Código copiado. Usá Pix Copia e Cola en tu banco.','Code copied. Use Pix Copia e Cola in your banking app.','Código copiado. Use Pix Copia e Cola no seu banco.')
  }catch{
   if(!box.isConnected)return;
   details.open=true;field.focus();field.select();field.setSelectionRange(0,code.length);
   status.textContent=S('Copiá el texto seleccionado y usá Pix Copia e Cola.','Copy the selected text and use Pix Copia e Cola.','Copie o texto selecionado e use Pix Copia e Cola.')
  }
 },box,'pixAction');
 const status=add('div','',box,'pixStatus');status.setAttribute('role','status');
 const details=add('details','',box);
 add('summary',S('Ver código completo','Show full code','Ver código completo'),details);
 const field=add('textarea',code,details);field.readOnly=true;field.spellcheck=false;field.rows=5;field.setAttribute('aria-label','Pix Copia e Cola');
 const note=add('div','',box,'pixRecipient');
 add('strong',S('Antes de confirmar, verificá los datos de cobro de ARQ','Before confirming, check ARQ’s payment details','Antes de confirmar, confira os dados de recebimento da ARQ'),note);
 add('span','Avenia Sociedade Prestadora de Servicos de Ativos Virtuais LTDA · Woovi IP LTDA',note);
 btn(S('Ver todas las contribuciones','All contribution options','Ver todas as formas de contribuir'),()=>support(fromHelp),box);
 copy.focus({preventScroll:true})
}
const zone=()=>+(world.where()[0]||9);
const brief=s=>s.length>8?'…'+s.slice(-7):s;
const publicMap='/mapa-de-proyectos?lang='+T('es','en');
let library;
const documents360=new Map();
function pdf(code){
 if(!documents360.has(code)){
  const base='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
  library??=import(base+'pdf.min.mjs').then(api=>{
   api.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs';return api
  });
  documents360.set(code,library.then(api=>api.getDocument({url:posters[code].url,isEvalSupported:false}).promise))
 }
 return documents360.get(code)
}
async function bookSheet(doc,n,width){
 const page=await doc.getPage(n),canvas=document.createElement('canvas');
 const viewport=page.getViewport({scale:width/page.getViewport({scale:1}).width});
 canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
 await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
 return canvas
}
const files={'1121':'112','1151':'1156','1156':'1156-musical','1131':'113','1145':'114'};
const pendingBooks=['1132','1141','1147'];
const intros={
 '1111':T('Una novela sobre los vínculos familiares y la memoria de la selva. ¿Qué significa volver a casa después de tantos años?','A novel about family ties and the memory of the forest. What does coming home mean after years away?'),
 '1116':T('El día de su cumpleaños, un hombre se enfrenta al deseo, los celos y los recuerdos de la casa de sus padres.','On his birthday a man confronts desire, jealousy and memories of his childhood home.'),
 '1117':T('Veinte estaciones para recorrer una vida en dos direcciones. El futuro también puede cambiar el sentido del primer paso.','Twenty stations trace a life in two directions. The future can change the meaning of the first step.'),
 '1118':T('Una gauchesca futurista. En el sector 8, la historia de Prometeo comienza entre núcleos de alta tensión.','A futuristic gaucho tale. In Sector 8, Prometeo’s story begins among high-voltage cores.'),
 '123':T('3er libro del 111777000. Abrí el libro ilustrado para leerlo en Google Drive.','Third book of 111777000. Open the illustrated book in Google Drive.'),
 '1121':T('Un poema donde el lenguaje vuelve sobre sí mismo. ¿Qué pasa cuando un verso se mira mientras lo escribís?','A poem that turns language back on itself. What happens when a verse watches itself being written?'),
 '1131':T('¿Cuál es la entidad mínima que podemos imaginar? Desde una página en blanco, el ensayo explora cómo damos sentido a lo que percibimos.','What is the smallest thing we can imagine? From a blank page, this essay explores how perception acquires meaning.'),
 '1145':T('Un viaje en nueve actos desde las primeras clases de tango hasta el escenario. Guion cinematográfico de Noche de Tango Electrónico.','Nine acts lead from the first tango lessons to the stage in this screenplay for Noche de Tango Electrónico.'),
 '1151':T('Una tragicomedia sobre el ego y la posibilidad de redimirse. En el subsuelo, hasta una cafetera rota tiene algo que decir.','A tragicomedy about ego and redemption. In the basement even a broken coffee maker has something to say.'),
 '1156':T('Alguien roba un corazón. Morgana, Prudencia y Juan comparten la escena con la Muerte, el Tiempo y un vendedor de corazones.','A heart is stolen. Morgana, Prudencia and Juan share the stage with Death, Time and a seller of hearts.')
};
const posters=Object.fromEntries(Object.entries(books).map(([code,title])=>[code,{
 title,book:true,intro:intros[code],open:!!editions[code],
 notice:T('Antes de continuar, esta novela contiene lenguaje explícito y temática adulta, sea cauto.','Before continuing, this novel contains explicit language and adult themes. Please proceed with caution.'),
 url:editions[code]?'/inmersion/edicion27/'+code+'.pdf':pendingBooks.includes(code)?null:'/inmersion/escritos/'+(files[code]||code)+'.pdf',
 number:1,total:0,
 async cover(delta=0){
  if(!this.open||!this.url||this.busy||(!delta&&this.page))return;
  this.busy=true;
  try{
   const doc=await pdf(code);
   this.total=doc.numPages;
   const next=Math.max(1,Math.min(this.number+delta,this.total));
   if(this.page&&this.number===next)return;
   this.page=await bookSheet(doc,next,1240);this.number=next;encounter.record('Página '+code+' '+next);
   world.repaintBook(code);last=""
  }catch{
   documents360.delete(code);library=null;
   if(world.where()===code.slice(0,-1))hint(T('No se pudo cargar la página. Tocá la pared para reintentar.','Page unavailable. Tap the wall to retry.'))
  }finally{this.busy=false}
 }
}]));
posters['1121']={title:places['1121'],lines:["Sé verlas al revéS","¡Oh!, tú, poeta","Eva y Adán, nada y ave.","sabiduría la de la enigmática grieta dimensional\ndimensional grieta enigmática la de la sabiduría","Eva y Adán, nada y ave.","¡Oh!, tú, poeta","Sé verlas al revéS"],index:0};
for(const [code,title] of Object.entries(prints))posters[code]={title,plate:'/inmersion/edicion27/'+code+(code==='162'?'.png':'.jpg')};
posters['116']={title:places['116'],intro:T('Ópera y ballet inspirados en la leyenda de las cataratas.','An opera and ballet inspired by the legend of the falls.')};
posters['866']={title:places['866'],intro:T('Escuchá los álbumes de UnderTango Music en YouTube.','Explore the albums of UnderTango Music on YouTube.'),link:true};
for(const code of literaryWalls)posters[code]={title:places[code],intro:T('Lecturas, interpretaciones y reseñas de libros.','Readings, interpretations and book reviews.'),link:true};
for(const code of ['1481','1484','4271','861','8368']){
 const item=exhibits[code][0];
 posters[code]={title:item.caption,film:item.film,portrait:isPortrait(item)}
}

const archive29={};
for(const file of ["291.jpg","292.png","293.jpg","294.jpg","295.png","296.jpg","297.jpg","298.jpg"]){
 const code=file.slice(0,3);
 archive29[code]={title:photos29[+code-291],plate:'/inmersion/pablo/'+file};
 posters[code]=gallery29[code]?{title:gallery29[code],plate:'/inmersion/galerias/'+code+'.webp',...(code==='297'?{credit:'Obra de Chema Madoz'}:{})}:archive29[code]
}
posters['191']={title:places['191'],plate:'/inmersion/galerias/191.webp'};
const chessPlates=['/inmersion/galerias/7591-a.jpg','/inmersion/galerias/7591-b.png'];
posters['7591']={title:places['7591'],plate:chessPlates[0],plates:chessPlates};
for(let j=0;j<plates40.length;j++){
 const code=String(401+j);
 posters[code]={title:places[code],plate:'/inmersion/porvenir/'+code+'.png'}
}
const newWallArt={
 '892':{title:places['892'],plate:'/inmersion/galerias/892.jpg',credit:'Servicio de Hidrografía Naval'},
 '225':{title:places['225'],plate:'/inmersion/galerias/225.webp'},
 '231':{title:places['231'],plate:'/inmersion/galerias/231.webp',matte:'#f3eee4'},
 '2382':{title:places['2382'],plate:'/inmersion/galerias/2382.webp',plates:['/inmersion/galerias/2382.webp','/inmersion/galerias/2382b.webp'],stack:true},
 '2388':{title:places['2388'],plate:'/inmersion/galerias/2388.webp',plates:['/inmersion/galerias/2388.webp','/inmersion/galerias/2388b.webp']}
};
Object.assign(posters,newWallArt);
const caption779='Nuestro primer balance financiero programado con código. Realizado en Python con asistencia de inteligencia artificial, el 3 de junio de 2024. Un hito en la historia de Ø UnderTango Club.';
function finance779(){
 open('Ø / 77 / 779',places['779']);const image=add('img','');image.src='/inmersion/galerias/779.webp';image.alt=places['779'];image.style.cssText='display:block;width:100%;max-height:70dvh;object-fit:contain;margin:0 auto 12px';add('p',caption779);btn(T('Volver a la sala','Back to the room'),close)
}
posters['922']={title:places['922'],plate:'/inmersion/922.jpg'};
posters['927']={title:places['927'],plate:'/inmersion/927.webp'};
 for(const [code,art] of Object.entries(gaiaArt))posters[code]={...art,plate:'/inmersion/gaia836/'+code+'.webp'};
 posters['8365']={title:gaiaSignup,gaiaSignup:true};
world.setExhibits(posters);
function showPlate(code,archive=false){
 const room=code.slice(0,-1),gaia=room==='836',first=room==='29'?291:401,count=room==='29'?8:plates40.length;
 const plate=archive&&room==='29'?archive29[code]:posters[code];
 const series=gaia?['8361','8367','8362','8363','8364']:room==='19'?['191']:room==='29'||room==='40'?Array.from({length:count},(_,i)=>String(first+i)):[code];
 open('Ø  /  '+room+'  /  '+code,plate.title);
 const img=add('img','');
 img.alt=plate.title;img.src=plate.plate;
 img.style.cssText='display:block;width:100%;max-height:68dvh;object-fit:contain;margin:0 auto 12px;cursor:zoom-in';if(plate.matte)img.style.background=plate.matte;if(plate.stack){const logoText=add('img','');logoText.src=plate.plates[1];logoText.alt='Moda Ø Undertango';logoText.style.cssText='width:100%;max-height:15dvh;object-fit:contain;background:#050505'}
 img.onclick=()=>{const fit=img.style.maxHeight!=='none';img.style.maxHeight=fit?'none':'68dvh';img.style.cursor=fit?'zoom-out':'zoom-in'};
 if(plate.subtitle||plate.credit){const p=add('p',plate.subtitle||plate.credit);if(gaia)p.lang='pt-BR';p.style.cssText='text-align:center;color:#f7dfb3;margin:0 auto 14px'}
 if(room==='29')btn(archive?T('Volver a la muestra','Return to exhibit'):T('Archivo fotográfico','Photo archive'),()=>showPlate(code,!archive));
 const bar=add('div','');bar.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px';
 const step=d=>showPlate(series[(series.indexOf(code)+d+series.length)%series.length],archive);
 if(series.length>1)btn('←',()=>step(-1),bar).ariaLabel=gaia?'Anterior':T('Anterior','Previous');
 const a=add('a',gaia?'Imagem em tamanho maior ↗':T('Resolución completa ↗','Full resolution ↗'),bar);a.href=plate.plate;a.target='_blank';a.rel='noopener';
 if(series.length>1)btn('→',()=>step(1),bar).ariaLabel=gaia?'Próxima':T('Siguiente','Next')
}
function readBook(code,delta=0){
 const book=posters[code];
 if(!delta)encounter.record('Leer '+code);
 if(editions[code]&&!delta){world.focusBook(+code.at(-1));if(book.page&&book.number===1&&book.total>1)delta=1}
 if(!book.url)return hint(code==='1132'?T('Por escribir','Not written yet'):T('Guion aún no disponible','Script not yet available'));
 if(delta){if(book.open)book.cover(delta);return}
 if(!book.open){
  if(code==='1116'&&!book.warning)book.warning=true;
  else book.open=true;
  world.repaintBook(code)
 }
 if(book.open)book.cover();
 $('hint').style.opacity=0;last='';cv.focus()
}
const fixedExhibits={...exhibits},fixedPosters={...posters};
let updating=null,catalogSignature='';
function updateSelection(fresh=false){
 if(updating)return updating;
 updating=fetch('/api/obras360'+(fresh?'?actual=1':''),{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null).then(data=>{
  loadingWorks=false;
  if(!Array.isArray(data?.works))return null;
  const signature=JSON.stringify(data.works);
  if(signature!==catalogSignature){
   catalogSignature=signature;
   for(const code of Object.keys(exhibits))delete exhibits[code];
   for(const code of Object.keys(posters))delete posters[code];
   Object.assign(exhibits,fixedExhibits,arrange(data.works));
   Object.assign(posters,fixedPosters,Object.fromEntries(Object.entries(exhibits).map(([key,[item]])=>[key,{title:item.caption,film:item.film,portrait:isPortrait(item)}])));
   for(const [wall,state] of invitationState){updateInvitation(wall,state.invitation,state.staging);if(exhibits[wall])invitations.get(wall)?.close(false)}
   updateBoards(visibleBoards);world.setExhibits(posters);last=''
  }
  catalogReady=true;return data
 }).finally(()=>{updating=null});
 return updating
}
const selection=updateSelection();
function exhibit(code,via='click',index=0){
 if(!display360(code))return;
 const parent=code.slice(0,-1);
 if(world.where()!==parent)world.go(parent);
 if(via==='direct')world.face(+code.at(-1));
 if(via==='jump'){close();world.glide({yaw:world.angle(+code.at(-1)),pitch:0,bank:0})}
 if(code==='1121'){if(via==='direct')world.focusBook(1);else if(via==='click')nextVerse();return}
 if(code==='7772')return showPix();
 if(code==='7777'){
  if(via!=='direct')window.open('/contribuir?desde=7777-clic&lang='+T('es','en'),'_blank','noopener,noreferrer');
  return
 }
 if(code==='7771')return coins.visit();
 if(code==='7778')return support();
 if(posters[code]?.gaiaSignup){
  if(via!=='direct'){if(via==='jump')world.face(+code.at(-1));openInvitation('833','8365')}
  return
 }
 if(posters[code]?.board){openBoard(code);return}
 if(posters[code]?.invitation){if(via==='click')openInvitation(code);return}
 if(posters[code]?.plate){
  if(code==='7591'||code==='2388'){
   if(via==='direct')return;
   const work=posters[code];work.plate=work.plates[(work.plates.indexOf(work.plate)+1)%work.plates.length];
   world.repaintBook(code,true);last='';return
  }
  if(code==='922'||code==='927'||via==='direct')return;
  return showPlate(code)
 }
 if(code==='732')return pending360();
 if(code==='866'){
  if(via==='direct')return;
  close();window.open(music+'/releases','_blank','noopener,noreferrer');return
 }
 if(literaryWalls.includes(code)){
  if(via==='jump')return;
  open('Ø / '+parent+' / '+code,'La crítica literaria');
  add('p',T('Un espacio dedicado a leer, interpretar y conversar sobre literatura. Exploramos obras de autores como Hermann Hesse, Fiódor Dostoievski y Milan Kundera, y acompañamos a quienes quieren escribir su propio libro.','A space for reading, interpreting and discussing literature. We explore writers such as Hermann Hesse, Fyodor Dostoevsky and Milan Kundera, and support people who want to write their own book.'));
  link(T('Explorar el canal','Explore the channel'),literaryChannel,'gold');
  link(T('Escribir un libro · Acompañamiento','Write a book · Mentoring'),'/carrera.html?m=libro');
  btn(T('Volver a la sala','Back to the room'),close);return
 }
 if(code==='116'||code==='117'){close();return}
 if(books[code]){
  close();
  if(via==='direct'){world.focusBook(+code.at(-1));return}
  if(via==='jump')return;
  return readBook(code)
 }
 if(loadingWorks&&code!=='777'&&code!=='877'){
  if(requested?.code===code)return;
  const req=requested={code};
  selection.then(()=>{if(requested===req&&world.where()===parent)exhibit(code,via==='direct'?'link':'click',index)});
  return
 }
 requested=null;
 if(emptyExhibit(code)){
  if(via==='click'){
   if(catalogReady)wallNotes.open(code);
   else hint(T('No se pudo consultar la selección.','The catalogue is unavailable.'))
  }
  return
 }
 if(exhibits[code]?.[index]?.film&&code!=='777'&&code!=='877'){
  if((via==='direct'||via==='link')&&!world.pos.x&&!world.pos.z&&world.aim()===+code.at(-1)){
   // Leave the arch number and caption clear of the fixed controls.
   const distance=innerWidth>innerHeight?2.24:2.65;
   $('hint').style.opacity=0;
   world.pos.x=distance*Math.sin(world.pos.yaw);world.pos.z=distance*Math.cos(world.pos.yaw);
   world.invalidate()
  }
  return startFilm(code,index,via!=='direct'&&via!=='link')
 }

 if(code==='877')return branch(code);
 open(T('Muestra ','Exhibit ')+code+'   /   '+describe(parent),describe(code));
 const box=add('section','',content,'display'),ticket=seq;
 const pending=add('p','…',box);
 function paint(data,index=0){
  if(ticket!==seq||!panel.open)return;
  const entries=exhibits[code]||[],item=entries[index];
  clearFilm();box.replaceChildren();
  if(!item){
   pending.textContent=data?T('Este espacio todavía no tiene una obra expuesta.','There is no work on display here yet.'):T('No se pudo abrir la selección.','Unable to load the selection.');
   box.append(pending)
  }else{
   content.querySelector('h1').textContent=item.caption;
   if(item.film)return startFilm(code,index,true);
   if(item.title!==item.caption)add('p',item.title,box);
   const a=add('a',T('Ficha de la obra ↗','Project details ↗'),box,'gold');
   a.href=publicMap+'&project='+encodeURIComponent(item.slug);a.target='_blank';a.rel='noopener noreferrer';
   if(entries.length>1)btn(T('Siguiente obra','Next work')+' · '+(index+1)+' / '+entries.length,()=>paint(data,(index+1)%entries.length),box)
  }
 }
 selection.then(data=>paint(data,index));
 btn(T('Volver a ','Back to ')+parent,close);
 btn(T('Mapa','Map'),map)
}
function fly(...args){
 const previous=world.where(),code=world.walk(...args);
 if(code&&code!=='1121'&&!posters[code]?.plate&&!books[code]&&code!=='866'&&!literaryWalls.includes(code)&&!emptyExhibit(code))exhibit(code);
 if(drag&&previous!==world.where())drag.m=Math.max(7,drag.m)
}

function center(){
 encounter.leave();
 visit('',()=>world.glide({x:0,y:1.7,z:0,yaw:0,pitch:0,bank:0}));hint(T('Arrastrá para mirar. ↑ Avanzar · ↓ Retroceder · Shift para correr','Drag to look. ↑ Fly forward · ↓ Reverse · Shift for faster movement.'))
}
function jump(i,via='jump'){
 if(!i)return leave(true);
 if(i===9)return sky();
 if(room360(world.where()+i)){close(true);world.travel(i);return}
 const code=world.enter(i,reduced());
 if(code)return exhibit(code,via);
 close(true)
}
function leave(through=false){
 if(!world.where()){stop();encounter.plunge();return}
 close(true);world.travel(0)
}
function look(pitch){
 close();world.glide({pitch})
}
function visit(path,done){
 close();
 function next(){
  const here=world.where();
  if(here===path){done?.();return}
  if(Object.hasOwn(baseRoom,path)&&here===baseRoom[path])return look(Math.PI/2);
  const target=Object.hasOwn(baseRoom,path)?baseRoom[path]:path;
  if(here===''&&target.startsWith('9'))return look(Math.PI/2);
  world.travel(target.startsWith(here)?Number(target[here.length]):0,next)
 }
 next()
}
async function pending360(){
 open('7  /  73  /  732',T('Pendientes de Ø 360','Ø 360 tasks'));
 const box=add('section','',content,'tasks732');
 const message=add('p',T('Consultando la Central…','Checking the dashboard…'),box);
 const again=()=>btn(T('Actualizar','Refresh'),pending360,box);
 const central=()=>link(T('Central de Control','Control center'),'/central-de-control');
 try{
  const res=await fetch('/api/panel/732',{cache:'no-store',credentials:'same-origin'});
  if(!panel.open||!box.isConnected)return;
  if(res.status===403){
   message.textContent=T('Panel privado. Abrilo en el navegador habilitado para la Central de Control.','Private panel. Use a browser authorized for the control center.');
   again();central();return
  }
  if(!res.ok)throw Error();
  const {tasks}=await res.json();
  if(panel.open&&box.isConnected)link(T('Visitas de Ø 360','Ø 360 visits'),'/central-de-control/visitas360');
  if(!panel.open||!box.isConnected)return;
  if(!Array.isArray(tasks))throw Error();
  const stages={ready:T('Pendiente','Pending'),waiting:T('En espera','Waiting'),doing:T('En curso','In progress'),recurring:T('Recurrente','Recurring'),scheduled:T('Programada','Scheduled')};
  const deferred=t=>['waiting','scheduled'].includes(t.stage);
  const waiting=tasks.filter(deferred);
  message.textContent=tasks.length?T('Abiertas','Open')+' · '+tasks.length+'     /     '+T('En espera o programadas','Waiting or scheduled')+' · '+waiting.length:T('Todo al día.','All caught up.');
  function row(t,host){
   const item=add('details','',host);
   const summary=add('summary','',item);
   add('strong',t.title,summary);
   add('small',stages[t.stage]+(t.due?'  ·  '+T('Vence ','Due ')+t.due.split('-').reverse().join('/'):'')+'  ·  '+t.front+' '+t.rank,summary);
   if(t.detail)add('p',t.detail,item);
   if(t.note)add('p',t.note,item,'taskNote');
   const code=t.title.match(/^(\d+) ·/)?.[1];
   if(code){
    let path=code;
    while(path&&!room360(path))path=path.slice(0,-1);
    const digit=Number(code[path.length]);
    btn(T('Ir a ','Go to ')+(path||'Ø'),()=>{
     visit(path,()=>{
      if(digit>=1&&digit<=8)world.glide({yaw:world.angle(digit),pitch:0});
      if(digit===0||digit===9)look(digit===0?-Math.PI/2:Math.PI/2)
     })
    },item)
   }
  }
  for(const front of new Set(tasks.map(t=>t.front))){
   const list=tasks.filter(t=>t.front===front&&!deferred(t));
   if(!list.length)continue;
   const host=add('section','',box);
   function page(start){
    host.replaceChildren();
    add('h2',front+' · '+(start+1)+'–'+Math.min(start+3,list.length)+' / '+list.length,host);
    list.slice(start,start+3).forEach(t=>row(t,host));
    if(start)btn(T('‹ Anteriores','‹ Previous'),()=>page(start-3),host);
    if(start+3<list.length)btn(T('Siguientes ›','Next ›'),()=>page(start+3),host);
    panel.scrollTop=0
   }
   page(0)
  }
  if(waiting.length){
   add('h2',T('En espera y programadas','Waiting and scheduled'),box);
   waiting.forEach(t=>row(t,box))
  }
  again();central()
 }catch{
  if(!panel.open||!box.isConnected)return;
  message.textContent=T('No se pudo leer la lista. Volvé a intentar.','Unable to load tasks. Try again.');
  again()
 }
}
function map(){
 encounter.record('Mapa');
 world.settle();
 const path=world.where();
 open('Ø  /  '+(path+'9')+'  ·  '+describe(path+'9'),describe(path));
 add('p',path==='11'?T('El número 111 abre tus logros. Atravesá la puerta para entrar a Novelas.','Select 111 for achievements. Enter the doorway for novels.'):path==='81'?T('Entrá por 814 a la galería audiovisual o elegí una de las siete muestras.','Enter the audiovisual gallery through 814 or choose one of the seven exhibits.'):
  path.length>=2?T('Elegí una de las ocho muestras. El 0 te lleva al nivel anterior.','Choose one of eight displays. 0 returns to the previous level.'):T('Cada puerta es el piso de otra sala. El 9 contiene el mapa. El 0 te devuelve por donde entraste.','Each door is the floor of another room. 9 holds its map. 0 takes you back one level.'));
 let grid=add('div','',content,'tiles');
 for(let i of [2,3,4,8,9,1,5,6,7]){
  if(i===9){
   const c=add('div','',grid);
   btn(brief(path+'9'),()=>path==='8'?archive(9):look(Math.PI/2),c);
   btn(brief(path+'0'),leave,c);continue
  }
  const b=btn('',()=>jump(i),grid);add('b',brief(path+i),b);add('span',describe(path+i),b)
 }
 if(!expanded360.includes(path))btn(T('Obras','Works')+' · '+(path||'Ø'),collection,content,'gold');
 if(path==='71')link(T('Panel de control · acceso privado','Control panel · private access'),'/panel-de-control','gold');
 if(path==='77')link(T('Termómetro de remanente · Finanzas privadas','Reserve thermometer · Private finances'),'/panel-de-control/finanzas#remanente','gold');
 if(path==='83')btn('836 · Tango no Gaia Apometria',()=>visit('836'),content,'gold');
 if(path==='41'||path==='114')btn((path==='41'?'411':'1142')+' · La crítica literaria',()=>exhibit(path==='41'?'411':'1142','click'),content,'gold');
 if(path==='777')btn(places['777'],support,content,'gold');
 if(path==='7'||path==='87')btn('777 · '+places['777'],()=>visit('777'),content,'gold');
 if(path==='7')btn('732 · '+places['732'],()=>visit('73',()=>pending360()),content,'gold');
 if(path==='8')btn('89 · '+dept[9],()=>archive(9));
 if(path==='87'){btn('870 · '+places['870'],()=>branch('870'));btn('877 · '+places['877'],()=>branch('877'))}
 if(path)btn(T('Volver a Ø','Return to Ø'),center);
 btn(T('✎ Estelas','✎ Traces'),()=>notes(zone()));
 btn(T('Salir al mundo','Step outside'),outside);link('360 Proto','/360-proto')
}
function more(i){
 if(i!==0)btn(T('✎  Dejar una estela','✎  Leave a trace'),()=>notes(i),content,'gold');
 if(i&&i!==9)btn(T('Ir a ','Go to ')+i,()=>visit(String(i)));
 btn(T('Mapa','Map'),map)
}
function listWorks(address){
 const box=add('section',''),status=add('p','…',box);
 selection.then(data=>{
  if(!box.isConnected)return;
  if(!data){status.textContent=T('Consultá el mapa público para ver las obras.','See the public map for works.');return}
  const rows=data.works.filter(x=>x.address.startsWith(address)||x.bridge?.startsWith(address));
  status.textContent=(data.snapshot?T('Edición guardada · ','Saved selection · '):'')+(rows.length?T('Obras y proyectos','Works and projects'):T('Un lugar para la próxima obra.','Room for the next work.'));
  for(const item of rows){
   const card=add('article','',box);
   add('small',item.address+(item.confirmed?'':T(' · ubicación propuesta',' · proposed placement')),card);
   const a=add('a',item.title+' ↗',card);a.target='_blank';a.rel='noopener noreferrer';
   a.href=item.slug==='860'?'/860':publicMap+'&project='+encodeURIComponent(item.slug)
  }
 });
 link(T('Mapa público','Public map'),publicMap+(address?'&cell='+address.slice(0,2):''))
}
function branch(code){
 open('Ø / 8 / 87 · '+dept[7],code+' · '+places[code]);
 add('p',code==='870'?log[0]:log[7]);
 if(code==='870'){link(T('Código del recorrido','Walkthrough code'),'/inmersion/sala3d.js');link('360 Proto','/360-proto')}
 if(code==='877')btn(T('Volver a 87','Back to 87'),()=>visit('87'));
 btn('87 · '+dept[7],()=>archive(7));listWorks(code)
}
function collection(){
 world.settle();
 const path=world.where();
 if(!path)return detail(9);

 if(expanded360.includes(path))return map();
 if(path.length===2&&path[0]==='8')return archive(+path[1]);
 open('Ø / '+path+' · '+describe(path),path==='86'?'860':describe(path));
 if(path==='71')link(T('Panel de control · acceso privado','Control panel · private access'),'/panel-de-control','gold');
 if(path==='77')link(T('Termómetro de remanente · Finanzas privadas','Reserve thermometer · Private finances'),'/panel-de-control/finanzas#remanente','gold');
 if(path.length===1){btn(works[+path][0],()=>detail(+path))}
 if(path==='8')btn('89 · '+dept[9],()=>archive(9));
 if(path==='1')btn('10 · '+personal[0],()=>detail(0));
 btn(T('✎ Estelas','✎ Traces')+' · '+zone(),()=>notes(zone()));btn(T('Mapa','Map'),map);
 listWorks(path)
}
function archive(j){
 if(!j)return world.where()==='8'?leave():visit('');
 open('Ø / 8 / '+(80+j),j===6?'86 · '+dept[6]+' → 860':(80+j)+' · '+dept[j]);
 if(j===7){
  add('p',T('Tecnología, automatización y finanzas de UnderTango.','UnderTango technology, automation and finance.'));
  for(const code of ['870','877'])btn(code+' · '+places[code],()=>branch(code),content,'gold')
 }else add('p',log[j]);
 if(j===9&&world.where()!=='89')btn(T('Entrar a 89','Enter 89'),()=>visit('89'),content,'gold');
 if(j<9&&world.where()!==String(80+j))btn(T('Entrar a ','Enter ')+(80+j),()=>visit(String(80+j)));
 if(j===1||j===4)btn('814 · '+describe('814'),()=>visit('814'),content,'gold');
 if([1,4,9].includes(j))link(T('Ver registros','Watch recordings'),'/galeria');
 if(j===3)link(T('Taller','Workshop'),'/musica/componer-sin-instrumentos');
 if(j===2)btn('2 · '+names[2],()=>detail(2));
 if(j===5||j===6){instrument860();link(T('Registro de 860','860 footage'),'https://www.youtube.com/shorts/iaROQQy1MxU');link('Multiversos · 12/12/2026','https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/');btn('6 · '+names[6],()=>detail(6))}
 if(j===8)btn(names[3],()=>detail(3));
 btn('8 · UnderTango',()=>detail(8));btn(T('Estelas','Traces'),()=>notes(8));listWorks(String(80+j))
}
function detail(i){
 
 const kind=i===8||i===6||i===4?T('Archivo','Archive'):i===0?T('Referencia','Reference'):i===9?'Ø':T('Por crear','In development');
 open(kind+' / '+i+' · '+names[i],works[i][0]);add('p',works[i][1]);
 if(i===8){let grid=add('div','',content,'dept');dept.forEach((s,j)=>{let b=btn('',()=>archive(j),grid);add('b',80+j,b);add('span',s,b)});link(T('Galería de video','Video gallery'),'/galeria')}
 if(i===6)instrument860();
 if(i===6||i===4)btn('8  →  86  →  860',()=>archive(6));
 if(i===0)btn('870 · '+places['870'],()=>branch('870'));
 if(i===9){link('360 Proto','/360-proto');link(T('Mapa de proyectos','Project map'),publicMap);btn(T('Salir al mundo','Step outside'),outside)}
 if(i===3){let el=add('blockquote','');let b=btn(T('Leer entre líneas','Read between the lines'),()=>{el.textContent=T('¿Qué acordamos cuando hacemos silencio para escuchar a otro?','What do we agree to when we fall silent to hear another person?');b.remove()})}
 more(i)
}
function help(){
 open('Ø  /  Pablo Cieslik  ·  UnderTango Club',T('Cómo recorrer','How to explore'));
 const actions=add('div','',content,'helpActions');
 const proto=add('a','360 Proto ↗',actions);proto.href='/360-proto';proto.target='_blank';proto.rel='noopener noreferrer';
 const donate=btn(contributeText('¿Querés ayudarnos?','Want to help?','Quer ajudar?'),()=>support(true),actions,'contributeAction');
 add('span',contributeText('Contribuciones','Contributions','Contribuições'),donate);
 add('p',T('Al entrar se avisa al autor. Registramos el recorrido, las interacciones, el tiempo activo, país aproximado, idioma, dispositivo, navegador y dominio de referencia con un identificador por visita.','The artist is notified on entry. A per-visit ID records rooms, interactions, active time, approximate country, language, device, browser and referring domain.'));
 add('p',T('Arrastrá para mirar y usá ↑ para volar hacia donde mirás. Con ↓ retrocedés por el mismo arco. ← → te hacen girar. Podés subir al techo o atravesar el hueco del piso.','Drag to look and use ↑ to fly in that direction. Use ↓ to reverse through the arch and ← → to turn. Fly up to the ceiling or through the floor opening.'));
 add('p',T('Mantené Shift para moverte más rápido. Mantené apretada la ruedita y mové el mouse para desplazarte sin girar. Con la ruedita apretada, ↑ y ↓ cambian la altura. Tocá una portada para leer. Usá las flechas de la pared o Re Pág y Av Pág para pasar de página. PDF ↗ abre otra pestaña.','Hold Shift to move faster. Hold the middle button and drag to pan, or hold it and press ↑ or ↓ to change height. Select a cover to read. Use the wall arrows or Page Up and Page Down to turn pages. PDF ↗ opens a new tab.'));
 add('p',T('Cruzá dos puertas para llegar a las muestras. En 8 → 81, por ejemplo, tocá 811 para ver la obra. Podés activar varios videos a la vez. Acercate a una pared para escucharla más fuerte. Si girás y la pared queda fuera de vista, el video se pausa. Para salir de 360, tocá YouTube ↗ y seguí desde ese momento en otra pestaña.','Cross two doors to reach the exhibits. In 8 → 81, select 811 to view the work. You can play several videos at once. Move closer to a wall to hear it louder. Videos pause when you turn away. Before leaving 360, use YouTube ↗ to continue from that point in a new tab.'));
 add('p',T('Tocá ↓ para ver el piso y después el 0 para volver un nivel. Ø vuelve al origen. Mapa abre el plano de la sala.','Tap ↓ to look down and then 0 to go back one level. Ø returns to the origin. Map opens the room plan.'));
 add('p',T('M abre el mapa. E activa lo que mirás. N abre las estelas de la dimensión. Q y Z suben y bajan la mirada.','M opens the map. E selects what you see. N opens traces for the dimension. Q and Z tilt up and down.'));
 btn(T('Entrar al 8','Visit 8'),()=>visit('8'),content,'gold');btn(T('Mapa','Map'),map)
}
function sky(){look(Math.PI/2)}
function outside(){
 stop();close();const box=$('real'),video=out.querySelector('video');box.replaceChildren();out.showModal();
 const title=add('h1',T('El cielo sigue del otro lado.','The sky continues beyond the screen.'),box);
 const info=add('p',T('Apartá la mirada de la pantalla. ¿Qué hay cerca tuyo?','Look away from the screen. What is close to you?'),box);
 if(navigator.mediaDevices?.getUserMedia){
  const camera=btn(T('Ver mi entorno · Cámara local','See my surroundings · Local camera'),async()=>{
   camera.disabled=true;
   try{let stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
    if(!out.open||!camera.isConnected){stream.getTracks().forEach(t=>t.stop());return}
    video.srcObject=stream;title.hidden=true;camera.hidden=true;info.textContent=T('Solo en este dispositivo. Sin grabar ni enviar.','On this device only. No recording or upload.')
   }catch{info.textContent=T('La cámara no se abrió. Podés cerrar esta pestaña para salir.','Camera unavailable. You can close this tab to leave.');camera.disabled=false}
  },box)}
 btn(T('Volver a Ø','Return to Ø'),()=>out.close(),box)
}
function cameraOff(){let v=out.querySelector('video');v.srcObject?.getTracks().forEach(t=>t.stop());v.srcObject=null}
out.onclose=()=>{cameraOff();if(world){world.invalidate()}};
window.addEventListener('pagehide',cameraOff);

try{token=localStorage.getItem('estelas-v1')||''}catch{}
if(!/^[a-f0-9]{48}$/.test(token)){token=Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('estelas-v1',token)}catch{}}
const cache={},pending={};
async function request(sala,op='read',data={}){
 const k=pending[sala]=(pending[sala]||0)+1;
 const resp=await fetch('/api/estelas360',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,sala,token,...data})});
 const result=await resp.json();
 if(!resp.ok||!Array.isArray(result.notes)) throw Error(result.error||'offline');
 if(k===pending[sala]){cache[sala]=result.notes;}
 return cache[sala]||result.notes
}
function notes(i){
 if(!i)return detail(0);
 open('Ø / '+i+' · '+names[i],T('Estelas','Traces'));wallRoom=i;let ticket=seq;
 add('p',T('¿Qué te gustaría hacer realidad? Escribí en este muro público. Evitá compartir datos privados. Podés borrar tu estela desde este navegador si conservás sus datos.','What would you like to make real? This is a public wall. Avoid private details. You can erase your trace from this browser if you keep its data.'));
 const form=add('form',''),body=add('textarea','',form);body.maxLength=180;body.minLength=2;body.required=true;body.placeholder=questions[i];body.setAttribute('aria-label',T('Tu idea','Your idea'));
 let label=add('label',T('Firma o @usuario público (opcional)','Signature or public @handle (optional)'),form);
 const sig=add('input','',form);sig.id='firma';sig.maxLength=29;sig.autocomplete='off';label.htmlFor='firma';
 const picker=add('div','',form);picker.id='colors';colors.forEach((c,j)=>{const b=btn('',()=>{ink=j;[...picker.children].forEach((e,n)=>e.setAttribute('aria-pressed',String(n===j)))},picker);b.style.background=c;b.setAttribute('aria-label',T('Tinta ','Ink ')+(j+1));b.setAttribute('aria-pressed',String(ink===j))});
 const send=add('button',T('Publicar estela','Post trace'),form,'gold');send.type='submit';

 let status=add('p','');status.setAttribute('role','status');let list=add('section','');
 async function sync(op='read',data={}){
  send.disabled=true;status.textContent='…';
  try{const rows=await request(i,op,data);if(ticket!==seq)return;
   if(op==='write')body.value='';
   status.textContent=op==='write'?T('Publicada en el muro.','Posted on the wall.'):op==='flag'?T('Reportada y oculta para vos.','Reported and hidden for you.'):op==='erase'?T('Estela borrada.','Trace erased.'):rows.length?T('Últimas estelas','Recent traces'):T('Todavía no hay estelas acá.','No traces here yet.');
   list.replaceChildren();
   for(let row of rows){let el=add('article','',list);const p=add('blockquote',row.body,el);p.style.color=colors[row.ink];add('small',(row.signature||'Ø')+' · '+new Date(row.created).toLocaleDateString(en?'en':'es-AR'),el);
    let control=btn(row.mine?T('Borrar','Erase'):T('Reportar','Report'),()=>{if(confirm(row.mine?T('¿Borrar tu estela?','Erase your trace?'):T('¿Reportar y ocultar?','Report and hide?'))){control.disabled=true;sync(row.mine?'erase':'flag',{id:row.id})}},el)}
  }catch(e){status.textContent=e.message==='wait'?T('Esperá un poco antes de volver a publicar.','Please wait before posting again.'):e.message==='invalid'?T('Revisá texto y firma. Sin enlaces, teléfonos ni correos.','Check your text and signature. No links, phone numbers or email addresses.'):T('No se pudo confirmar la conexión al muro. Actualizá para comprobar antes de reenviar.','Connection unconfirmed. Refresh to check before trying again.')}
  finally{send.disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();if(!send.disabled)sync('write',{body:body.value,signature:sig.value,ink})};
 btn(T('Actualizar','Refresh'),()=>sync());sync()
}
const roomTools=$('room-tools'),roomToggle=$('room-toggle'),roomActions=$('room-actions');
const roomLink=$('room-link'),shareStatus=$('share-status');
let shownRoom;
function roomTitle(path){
 const name=describe(path),fallback=T('Sala ','Room ')+path;
 return name&&name!==fallback?(path||'Ø')+' · '+name:fallback
}
function addressRoom(url,path,language){
 if(path)url.searchParams.set('sala',path);else url.searchParams.delete('sala');
 url.searchParams.set('lang',language);
 if(Object.hasOwn(baseRoom,path))url.searchParams.set('entrada','directa');
 else if(url.searchParams.get('entrada')==='directa')url.searchParams.delete('entrada');
 return url.href
}
function closeRoomMenu(focus=false){
 roomActions.hidden=true;roomToggle.setAttribute('aria-expanded','false');
 if(focus)roomToggle.focus({preventScroll:true})
}
function updateRoomMenu(path){
 if(shownRoom===path)return;
 shownRoom=path;closeRoomMenu(roomTools.contains(document.activeElement));
 const title=roomTitle(path);
 $('room-label').textContent=title;
 roomToggle.title=title+' · '+T('Opciones de la sala','Room options');
 const parent=baseRoom[path]||path.slice(0,-1)||'Ø';
 const back=T('Volver a ','Back to ')+parent;
 $('floor').textContent=Object.hasOwn(baseRoom,path)?back:T('Mirar el piso','Look down');
 $('room-back').hidden=!path||Object.hasOwn(baseRoom,path);$('room-back').textContent=back
}
$('room-share').textContent=T('Compartir la sala','Share this room');
roomLink.setAttribute('aria-label',T('Enlace a la sala','Room link'));
roomToggle.onclick=()=>{
 if(!roomActions.hidden){closeRoomMenu();return}
 stop();roomToggle.focus({preventScroll:true});shareStatus.textContent='';roomLink.hidden=true;roomActions.hidden=false;
 roomToggle.setAttribute('aria-expanded','true');
 const label=$('room-label'),full=$('room-full');
 full.textContent=label.textContent;
 full.hidden=label.scrollWidth<=label.clientWidth+1&&label.scrollHeight<=label.clientHeight+1
};
roomTools.addEventListener('keydown',e=>{
 if(roomActions.hidden)return;
 if(e.key==='Escape'){e.preventDefault();closeRoomMenu(true)}
 e.stopPropagation()
});
roomTools.addEventListener('focusout',e=>{if(e.relatedTarget&&!roomTools.contains(e.relatedTarget))closeRoomMenu()});
document.addEventListener('pointerdown',e=>{if(!roomActions.hidden&&!roomTools.contains(e.target))closeRoomMenu()});
$('room-share').onclick=async()=>{
 shareStatus.textContent='';roomLink.hidden=true;
 const path=world.where();
 const url=addressRoom(new URL('/360',document.querySelector('link[rel=canonical]').href),path,path==='836'?'pt':en?'en':'es');
 const data={title:'Ø 360 · '+roomTitle(path),url};
 const current=()=>!roomActions.hidden&&path===world.where();
 if(navigator.share){
  try{
   if(!navigator.canShare||navigator.canShare(data)){
    await navigator.share(data);if(current())closeRoomMenu(true);return
   }
  }catch(e){if(e?.name==='AbortError'||!current())return}
 }
 try{
  await navigator.clipboard.writeText(url)
 }catch{
  if(!current())return;
  roomLink.hidden=false;roomLink.value=url;roomLink.focus({preventScroll:true});roomLink.select();
  let copied=false;
  try{copied=document.execCommand('copy')}catch{}
  if(!copied){shareStatus.textContent=T('Seleccioná y copiá el enlace.','Select and copy the link.');return}
  $('room-share').focus({preventScroll:true});roomLink.hidden=true
 }
 if(current())shareStatus.textContent=T('Enlace copiado.','Link copied.')
};
$('room-back').onclick=()=>{closeRoomMenu();leave()};
let last='';
function hud(){
 const path=world.where();updateRoomMenu(path);
 if(encounter.active()){
  $('over').textContent='Ø  /  '+T('Viaje a la luna','Voyage to the Moon');
  $('enter').hidden=false;$('enter').textContent=T('Volver al portal','Return to portal');last='';return
 }
 active=zone();dir=world.direction();hit=world.aim();
 const key=[path,dir,hit,wallNotes.available(path+hit),wallNotes.hasMessage(path+hit)].join('/');if(key===last)return;last=key;
 $('enter').hidden=hit==='sky';$('pen').textContent=T('Obras','Works');
 const playing=projections.get(path+hit);
 endFilm.hidden=!playing;
 sheet.hidden=!playing||!!playing?.wallOnly;wallSound.hidden=!playing?.wallOnly||!playing.ready;$('pen').hidden=!!playing;$('reticle').hidden=!!playing;
 if(playing?.wallOnly){
  const state=playing.ready?playing.player.getPlayerState():-1;
  $('over').textContent=playing.code+'  /  '+exhibits[playing.code][playing.index].caption;
  $('enter').textContent=playing.playing||playing.start||playing.suspended||state===1||state===3?'Pausar vídeo':'Reproduzir vídeo';
  if(playing.ready){const muted=playing.player.isMuted();wallSound.textContent=muted?'♪̸':'♪';wallSound.title=muted?'Ativar som':'Silenciar som';wallSound.setAttribute('aria-label',wallSound.title)}
  return
 }
 if(path+hit==='8365'){$('over').textContent='8365  /  '+gaiaSignup;$('enter').textContent='Avisar presença';return}
 if(path+hit==='8366'){$('over').textContent='8366  /  Mural de mensagens';$('enter').textContent=wallNotes.hasMessage('8366')?'Ler mensagem':'Deixe sua mensagem';return}
 if(posters[path+hit]?.board){$('over').textContent=path+hit+'  /  '+posters[path+hit].title;$('enter').textContent=T('Abrir pared','Open wall');return}
 if(posters[path+hit]?.plate){
  const plate=posters[path+hit];
  $('over').textContent=path+hit+'  /  '+plate.title;
  if(path+hit==='922'||path+hit==='927'){$('enter').hidden=true;return}
  if(path+hit==='7591'||path+hit==='2388'){$('enter').textContent=T('Cambiar imagen','Change image');return}
  $('enter').textContent=plate.invitation?(path+hit==='833'?'Ler o convite':T('Leer la invitación','Read the invitation')):path==='836'?'Ampliar':T('Ampliar','Enlarge');return
 }
 if(hit==='ceiling779'){$('over').textContent='779 / '+places['779'];$('enter').textContent=T('Ampliar','Enlarge');return}
 if(hit==='google99'){$('over').textContent='99 / Google';$('enter').textContent=T('Ir a Google','Go to Google');return}
 if(/^key/.test(hit)||/^opening/.test(hit)){
  const keyHit=hit.startsWith('key'),room=Object.keys(baseRoom).find(code=>baseRoom[code]===path)||'40';
  $('over').textContent=keyHit?hit.slice(3):'↑ '+room;
  $('enter').textContent=!keyHit?describe(room):world.activeKey()?T('Restaurar el espejo','Restore mirror'):hit==='key292'?T('Ver retrato','Show portrait'):T('Abrir el paso','Open passage');return
 }
 if(path+hit==='7772'){$('over').textContent='7772  /  Pix · Brasil';$('enter').textContent=contributeText('Ver QR y copiar Pix','View QR and copy Pix','Ver QR Code e copiar Pix');return}
 if(path+hit==='732'){$('over').textContent='732  /  '+places['732'];$('enter').textContent=T('Abrir panel','Open panel');$('pen').textContent=T('Obras','Works');return}
 if(path+hit==='1121'){
  $('over').textContent='112ø1  /  '+places['1121'];$('reticle').hidden=true;$('enter').hidden=true;
  $('pen').hidden=!editAllowed;if(editAllowed)$('pen').textContent='✎ Editar';return
 }
 if(books[path+hit]){
  const book=posters[path+hit];
  if(book.open&&book.url){
   sheet.textContent='PDF ↗';sheet.href=book.url+'#page='+book.number;sheet.hidden=false;
   sheet.title=T('Abrir PDF en otra pestaña','Open PDF in a new tab')
  }
  $('reticle').hidden=true;
  $('over').textContent=path+hit+'  /  '+books[path+hit];
  $('enter').textContent=path+hit==='121'?T('Entrar a Historietas','Enter comics'):posters[path+hit].url?T('Leer','Read'):T('Próximamente','Coming soon');
  return
 }
 if(path+hit==='861'&&!playing){
  sheet.hidden=false;sheet.href=music;sheet.title=sheet.textContent='UnderTango Music ↗'
 }
 if(['866','116','117'].includes(path+hit)){
  $('over').textContent=path+hit+' / '+describe(path+hit);
  $('enter').textContent=hit===6&&path==='86'?T('Lanzamientos ↗','Releases ↗'):path+hit==='116'?T('En construcción','In progress'):T('Sin obra','Empty');
  return
 }
 if(playing){
  sheet.textContent=playing.local?T('Afiche ↗','Poster ↗'):'YouTube ↗';
  sheet.title=playing.local?sheet.textContent:T('Seguir en YouTube desde este momento','Continue on YouTube from here');
  sheet.href=playing.local?playing.href:watchURL(playing);
  $('over').textContent=playing.code+'  /  '+exhibits[playing.code][playing.index].caption;
  $('enter').textContent=T('⛶  Ampliar','⛶  Enlarge');
  return
 }
 const skyward=hit==='sky',down=hit===0;
 $('over').textContent=path?brief(path)+'  /  '+describe(path):'Ø  /  '+describe('');
 $('enter').textContent=wallNotes.available(path+hit)?(wallNotes.hasMessage(path+hit)?T('Leer mensaje','Read message'):T('Escribir en ','Write on ')+path+hit):skyward?'':down?
  (path?'0 · '+T('Volver a ','Back to ')+(brief(baseRoom[path]||path.slice(0,-1))||'Ø'):'0 · '+names[0]):
  hit==='profile'?'111':hit?(display360(path+hit)?T('Ver muestra ','View exhibit ')+path+hit:T('Entrar · ','Enter · ')+brief(path+hit)+' '+describe(path+hit)):T('Arrastrá para mirar','Drag to look');
 $('pen').textContent=path==='87'?T('870 · Programación','870 · Programming'):T('Obras','Works');

}
function action(h=world.aim()){
 if(encounter.active())return encounter.back();
 if(h==='profile')return coins.profile();
 if(h==='sky')return;
 if(h==='ceiling779')return finance779();
 if(h==='google99'){stop();location.assign('https://www.google.com/');return}
 if(/^key/.test(h)){const on=world.unlock();last='';hint(!on?T('El espejo vuelve','The mirror returns'):h==='key292'?'Ø · Pablo Cieslik':T('Volá por el hueco o tocalo para subir','Fly through the opening or tap it to ascend'));return}
 if(['opening9','opening59','opening29','opening19','opening759','opening89'].includes(h)){close(true);world.travel(h==='opening59'?'40':h.slice(7));return}
 if(h===0)return leave(true);
 if(!h)return;
 const playing=projections.get(world.where()+h);
 if(playing)return playing.wallOnly?toggleWallFilm(playing):enlarge(true,playing);
 jump(h,'click')
}
$('home').onclick=center;$('map').onclick=map;$('help').onclick=help;
$('floor').onclick=()=>{closeRoomMenu();if(Object.hasOwn(baseRoom,world.where()))leave();else look(-Math.PI/2)};$('sky').onclick=sky;$('enter').onclick=()=>action();
$('pen').onclick=()=>world.where()+world.aim()==='1121'&&editAllowed?editVerse():world.where()==='87'?branch('870'):collection();$('close').onclick=close;
$('map').textContent=T('Mapa','Map');$('sky').textContent=T('✧ Cielo','✧ Sky');$('lang').textContent=T('EN','ES');
$('lang').onclick=()=>location.assign(addressRoom(new URL(location.href),world.where(),en?'es':'en'));
panel.onclose=()=>{if(!panel.open){panel.classList.remove('award','reading');panel.onkeydown=null;seq++;wallRoom=0;content.replaceChildren()}};
panel.addEventListener('click',e=>{let r=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom))close()});
for(const id of ['sky','map','help','pen','floor','room-back'])$(id).addEventListener('click',()=>encounter.leave(),true);
window.onblur=stop;document.onvisibilitychange=()=>{if(document.hidden){stop();projectFilms();if(out.open)out.close();cameraOff()}};

document.querySelectorAll('[data-key]').forEach(b=>{
 b.setAttribute('aria-label',b.dataset.key);b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(b.dataset.key)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>held.delete(b.dataset.key);
 b.onclick=e=>{if(e.detail===0){held.add(b.dataset.key);setTimeout(()=>held.delete(b.dataset.key),175)}}
});
window.onkeydown=e=>{
 if(eventBoard.active()){if(e.key==='Escape')eventBoard.close();return}
 if(currentInvitation?.active()){if(e.key==='Escape')currentInvitation?.close();return}
 if(wallNotes.active()){if(e.key==='Escape')wallNotes.close();return}
 if(encounter.active()&&['Escape','Home','Enter'].includes(e.key)){encounter.back();return}
 if(encounter.active()&&!['arrowup','arrowdown','w','s'].includes(e.key.toLowerCase()))return;
 if(!panel.open&&!out.open&&e.key==='Escape'){if(wideFilm)enlarge(false);else stopFilm();return}
 if(wideFilm||panel.open||out.open||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key.toLowerCase();
 sprint=e.shiftKey;if(k==='shift')return;
 const book=world.where()+world.aim();
 if(books[book]&&['pageup','pagedown'].includes(k)){e.preventDefault();readBook(book,k==='pageup'?-1:1);return}
 if(['arrowup','arrowdown','arrowleft','arrowright','a','d','w','s','q','z','pageup','pagedown'].includes(k)){held.add(k);e.preventDefault();return}
 if(e.repeat)return;
 if(k==='m')map();else if(k==='n')notes(active);else if(k==='home')center();else if(k==='e')action();else if(/^[0-9]$/.test(k))jump(+k)
};
window.onkeyup=e=>{sprint=e.shiftKey;held.delete(e.key.toLowerCase())};
cv.onmousedown=cv.onauxclick=e=>{if(e.button===1)e.preventDefault()};
// Open a flyer on the native click. Opening it on pointerup lets mobile browsers
// deliver the same tap's click to the card, skipping its first page or taking focus.
let pendingInvitationClick='';
cv.onclick=()=>{
 const wall=pendingInvitationClick;pendingInvitationClick='';
 if(wall&&world.where()===wall.slice(0,-1)){if(posters[wall]?.board)openBoard(wall);else if(posters[wall]?.invitation)openInvitation(wall);else if(posters[wall]?.gaiaSignup)openInvitation('833','8365')}
};
cv.onpointerdown=e=>{if(drag)return;directBoard='';pendingInvitationClick='';if(eventBoard.active())eventBoard.close();if(currentInvitation?.active())currentInvitation?.close();if(wallNotes.active())wallNotes.close();world.settle();cv.setPointerCapture(e.pointerId);
 if(e.button===1){
  e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,pan:true,m:0};return
 }
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0,pet:mota.hit(e.clientX,e.clientY),rub:mota.belly(e.clientX,e.clientY)}};
cv.onpointermove=e=>{if(drag?.id!==e.pointerId||encounter.active())return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.m+=Math.abs(dx)+Math.abs(dy);
 if(drag.pan){
  if(!(e.buttons&4)){drag=null;return}
  const scale=4/Math.max(320,innerHeight);
  world.pan(dx*scale,-dy*scale);return
 }
 if(drag.rub){
  if(drag.m>=7)mota.scratch(e.clientX,e.clientY);
  return
 }
 world.turn(-dx*2.3/Math.max(400,innerWidth),dy*2.4/innerHeight)};
cv.onpointerup=e=>{if(drag?.id!==e.pointerId)return;const click=!drag.pan&&drag.m<7,pet=drag.pet;drag=null;
 if(click&&!encounter.active()&&world.dummyNumber(e.clientX/innerWidth,e.clientY/innerHeight))return encounter.spawn();
 if(click&&hat.hit(e.clientX,e.clientY))return hat.offered()?wallNotes.openHat():support();
 if(click&&encounter.tap(e.clientX,e.clientY))return;
 if(click&&pet)return mota.play();
 if(click)mota.interrupt();
 if(click){const x=e.clientX/innerWidth,y=e.clientY/innerHeight,h=world.aim(x,y),code=world.where()+h;
  if(h==null||h===0&&!world.where())return;
  if(books[code])return readBook(code,posters[code].page?world.pageArrow(h,x,y):0);
  if(posters[code]?.invitation||posters[code]?.board||posters[code]?.gaiaSignup){pendingInvitationClick=code;return}
  action(h)
 }};
cv.onpointercancel=cv.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null};
cv.onwheel=e=>{e.preventDefault();if(encounter.active())return encounter.move(-Math.sign(e.deltaY)*.32);if(drag?.pan)return;fly(-Math.sign(e.deltaY),0,0,0,.13)};
window.onresize=world.invalidate;
cv.onwebglcontextlost=e=>{e.preventDefault();map()};cv.onwebglcontextrestored=()=>location.reload();
const key=k=>held.has(k)?1:0;
function loop(ms){
 const dt=Math.min(.14,(ms-since)/1000);since=ms;
 if(!panel.open&&!out.open&&!wideFilm){
  if(encounter.active()){
   encounter.move(dt*2*(key('arrowup')+key('w')-key('arrowdown')-key('s')))
  }else{
  world.advance(dt);
  if(drag?.pan){
   const dx=key('arrowright')-key('arrowleft'),dy=key('arrowup')-key('arrowdown');
   if(dx||dy)world.pan(dx*dt*2.2,dy*dt*2.2)
  }else if(held.size){const steps=Math.max(1,Math.ceil(dt/(sprint?.03:.055)));for(let tick=0;!panel.open&&tick<steps;tick++)fly(key('arrowup')+key('w')-key('arrowdown')-key('s'),key('d')-key('a'),key('arrowright')-key('arrowleft'),key('q')+key('pageup')-key('z')-key('pagedown'),dt/steps,sprint?1.8:1);}
  world.draw(world.moving()||held.size>0||!!drag);mota?.step(dt)
  }
 }
 hat.draw(ms,encounter.active());
 const paused=!!(panel.open||out.open||wideFilm||encounter.active());
 eventBoard.frame(paused);
 currentInvitation?.frame(paused);
 wallNotes.frame(paused);
 const wall=eventWall(world.where());
 invitationCue.frame(ms,wall&&posters[wall]?.invitation&&!paused&&!currentInvitation?.active()&&!wallNotes.active()&&roomActions.hidden?wall:null);
 encounter.frame(ms,dt,panel.open||out.open||wideFilm);
 if(projections.size)projectFilms(ms);
 if(!panel.open&&!out.open&&!wideFilm)hud()
 requestAnimationFrame(loop)
}
const poetry=posters['1121'];
let editAllowed=false,editing=false,poetryRevision=0;
function showVerse(lines,index=0){
 poetry.lines=lines;poetry.index=index;world.repaintBook('1121');last='';
}
function nextVerse(){showVerse(poetry.lines,(poetry.index+1)%poetry.lines.length)}
const poetryRoute='/api/poesia360';
async function refreshPoem(){
 try{
  const data=await (await fetch(poetryRoute,{cache:'no-store'})).json();
  if(editing||!data.pages?.length)return;
  editAllowed=!!data.edit;
  if(data.revision>poetryRevision){poetryRevision=data.revision;showVerse(data.pages)}
  last='';
  if(editAllowed&&params.get('editar')==='1121'&&!editorOpened){editorOpened=true;editVerse()}
 }catch{}
}
let editorOpened=false;
async function editVerse(){
 if(!editAllowed||editing)return;
 editing=true;stop();
 try{
 let versions=await (await fetch(poetryRoute+'?history',{cache:'no-store'})).json();
 if(!versions.length)throw Error();
 let draft=versions[0].pages.slice(),at=0,preview=false;
 const box=document.createElement('div');
 box.style.cssText='position:fixed;z-index:999;bottom:0;left:50%;transform:translateX(-50%);width:min(620px,96vw);max-height:55dvh;overflow:auto;padding:14px;background:#091729f7;color:#fff1d4;border:1px solid #bda372;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px;align-items:center;pointer-events:auto;font:15px system-ui';
 document.body.append(box);
 box.onkeydown=box.onkeyup=e=>e.stopPropagation();
 const draw=()=>{
  box.replaceChildren();
  const control=(name,fn)=>{const el=document.createElement('button');el.type='button';el.textContent=name;el.style.cssText='background:#20324a;color:#fff1d4;border:1px solid #796a50;padding:7px;cursor:pointer;font:inherit';el.onclick=fn;box.append(el)};
  if(preview){control('Volver a editar',()=>{preview=false;draw()});return}
  showVerse(draft,at);
  const pick=document.createElement('select');pick.style.cssText='max-width:100%;color:#142033;background:#fff1d4;padding:5px';
  versions.forEach((v,i)=>pick.add(new Option((v.published?'Publicada':'Borrador')+' · v'+v.revision+' · '+new Date(v.saved_at).toLocaleString('es-AR'),String(i))));
  pick.onchange=()=>{draft=versions[+pick.value].pages.slice();at=0;draw();box.querySelector('select').value=pick.value};box.append(pick);
  control('Cerrar',()=>{box.remove();editing=false;const v=versions.find(v=>v.published);if(v)showVerse(v.pages);else showVerse(originalPages);poetryRevision=0;refreshPoem()});
  const area=document.createElement('textarea');area.rows=3;area.maxLength=600;area.value=draft[at];area.style.cssText='width:100%;color:#fff;background:#061125;border:1px solid #897755;font:18px Georgia;padding:8px';area.oninput=()=>{draft[at]=area.value;showVerse(draft,at)};box.append(area);
  control('‹',()=>{at=(at+draft.length-1)%draft.length;draw()});box.append((at+1)+' / '+draft.length);control('›',()=>{at=(at+1)%draft.length;draw()});
  for(const d of [-1,1])control(d<0?'Mover ←':'Mover →',()=>{const to=at+d;if(to<0||to>=draft.length)return;[draft[at],draft[to]]=[draft[to],draft[at]];at=to;draw()});
  control('+',()=>{if(draft.length<60){draft.splice(++at,0,'');draw()}});
  control('Quitar',()=>{if(draft.length>1){draft.splice(at,1);at=Math.min(at,draft.length-1);draw()}});
  control('Vista previa',()=>{preview=true;draw()});
  for(const mode of ['draft','publish'])control(mode==='draft'?'Guardar borrador':'Publicar',async()=>{
   if(draft.some(t=>!t.trim()||t.split('\n').length>8)){box.append('Cada texto debe tener entre 1 y 8 líneas.');return}
   box.inert=true;
   try{
    const res=await fetch(poetryRoute,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pages:draft,mode,expected:versions[0].revision})});
    if(!res.ok){box.append(res.status===409?'Hay cambios más recientes. Copiá tu texto y volvé a abrir el editor.':'No se guardó. Revisá la sesión.');return}
    versions=await res.json();if(mode==='publish')originalPages=draft.slice();draw();box.append(mode==='publish'?'Publicado':'Borrador guardado');
   }catch{box.append('No se pudo confirmar el guardado.')}finally{box.inert=false}
  });
 };
 let originalPages=poetry.lines.slice();draw()
 }catch{editing=false;hint('No se pudo abrir el editor.')}
}
refreshPoem();setInterval(()=>{if(!document.hidden&&!editing&&world.where()==='112')refreshPoem()},60000);

world.go();close();hint(T('Arrastrá para mirar. ↑ Avanzar · ↓ Retroceder · Shift para correr','Drag to look. ↑ Fly forward · ↓ Reverse · Shift for faster movement.'));
const rawRoom=params.get('sala'),initial=rawRoom?.replace(/[øØ](?=[1-8]$)/,'');
if(coins.resume(params.get('premio'))){/* restored in place */}
// Explicit room shares can open an upper gallery. Legacy links still lead to its ceiling key.
else if(Object.hasOwn(baseRoom,initial)&&params.get('entrada')==='directa')world.go(initial);
else if(display360(initial)&&Object.hasOwn(baseRoom,initial.slice(0,-1))&&params.get('entrada')==='directa')exhibit(initial,'direct');
else if(/^759[1-8]?$/.test(initial)){world.go('75',Math.PI/2);hint(T('Tocá el 759 del techo','Tap 759 on the ceiling'))}
else if(/^19[1-8]?$/.test(initial)){world.go('1',Math.PI/2);hint(T('Tocá el 19 del techo','Tap 19 on the ceiling'))}
else if(/^29[1-8]?$/.test(initial)){world.go('2',Math.PI/2);hint(T('Tocá el 29 del techo','Tap 29 on the ceiling'))}
else if(/^40[1-8]?$/.test(initial)){world.go('5',Math.PI/2);hint(T('Tocá el 54 del techo','Tap 54 on the ceiling'))}
else if(initial==='0')look(-Math.PI/2);
else if(initial==='9')sky();
else if(initial==='99'){world.go('9',Math.PI/2)}
else if(initial==='89'){world.go('8');archive(9)}
else if(initial==='892'){exhibit('892','direct')}
else if(initial==='779'){world.go('77',Math.PI/2)}
else if(Object.hasOwn(bailongoBoardTitles,initial)){directBoard=initial;world.go('814');world.focusBook(+initial.at(-1))}
else if(Object.hasOwn(invitationWalls,initial)&&params.get('evento')===invitationWalls[initial].event){world.go(initial.slice(0,-1));world.focusBook(+initial.at(-1))}
else if(initial==='121'&&rawRoom!=='121'){world.go('12');world.focusBook(1)}
else if(display360(initial))exhibit(initial,'direct');
else if(initial&&room360(initial.replace(/[09]$/,''))){
 const path=initial.replace(/[09]$/,'');
 world.go(path,initial.endsWith('0')?-Math.PI/2:initial.endsWith('9')?Math.PI/2:0);
 if(['836','121','2221','12','112'].includes(initial))world.face(1);
 if(initial==='870')branch('870');
 if(initial==='860')archive(6)
}
requestAnimationFrame(loop);
})();
