// Run from the repository root with node scripts/test-360.cjs.
// No browser or network. Test the real navigation mesh, ignoring drawing.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const empty = () => {};
const mock = (props) => new Proxy(props, {get: (o, key) => o[key] ?? empty});
let captions=[],portraitFrames=0;
const ctx = mock({drawImage:img=>{if(img?.src==='/inmersion/pablo/299.jpg')portraitFrames++},fillText:(txt,x,y)=>captions.push([String(txt),x,y]), createRadialGradient: () => mock({}) });
const idle=[],lights=[],portals=[];
let windowPass=false;
let uploads=0,allocated=0;
const gl = mock({
  createTexture:()=>({id:++allocated}),deleteTexture:()=>allocated--,
  texImage2D:()=>uploads++,
  uniform4f:(key,sin,cos,gap)=>{
    if(key==='aperture'){
      windowPass=gap>0;
      if(windowPass)portals.push({sin,cos,gap,count:0})
    }
  },
  drawArrays:()=>{if(windowPass)portals.at(-1).count++},
  getUniformLocation:(_,key)=>key,
  uniform1f:(key,value)=>{if(key==='gateLight')lights.push(value)},
  getShaderParameter: () => true, getProgramParameter: () => true });
const source=fs.readFileSync('public/inmersion/sala3d.js','utf8');
const routes=vm.runInNewContext(source+'\n({room360,display360,expanded360})',{});
const factory = vm.runInNewContext(
  source + '\ncreateWorld',
  {requestIdleCallback:fn=>idle.push(fn),innerWidth:1440,innerHeight:900,devicePixelRatio:1,
   document:{createElement:()=>({getContext:()=>ctx})},Image:class{naturalWidth=1600;naturalHeight=1200}}
);
for(const [width,height] of [[1440,900],[390,844]]){
  const scene=factory({width,height,getContext:()=>gl},String,false);
  function frame(){
    const before=uploads;
    lights.length=portals.length=0;windowPass=false;scene.draw(true);
    assert.equal(uploads,before,'no texture work in draw');
    assert(idle.length<=1);
    idle.shift()?.({timeRemaining:()=>8});
    assert(uploads-before<=1,'at most one room texture per idle slice');
    return lights[0]
  }
  function previews(){
    const top=captions.filter(([,x,y])=>x===0&&y===-242).map(([label])=>label);
    return top.filter(x=>x.length>1).sort()
  }
  assert.deepEqual(previews(),['11','22','33','44','55','66','77','88']);
  scene.go('111');scene.focusBook(1);
  scene.go('111');scene.face(1);
  for(const [y,want] of [[4.78,true],[4.26,false],[2,false]]){
   const p=scene.screenPoint(0,y,-5.975,width,height);
   assert.equal(scene.dummyNumber(p.x/width,p.y/height),want,'1111 at height '+y);
  }
  scene.focusBook(1);
  const beforePan={...scene.pos};
  scene.pan(.3,.4);
  assert.equal(scene.pos.y,beforePan.y+.4);
  assert.equal(scene.pos.yaw,beforePan.yaw);
  assert.equal(scene.pos.pitch,beforePan.pitch);
  assert(Math.abs(scene.pos.z-beforePan.z)<1e-6);
  assert(Math.abs(scene.pos.x-beforePan.x+.3)<1e-6);
  scene.focusBook(1);
  for(const side of [-1,0,1]){
    const v=scene.screenPoint(-side*1.42,1.92,-6.11,width,height);
    assert.equal(scene.pageArrow(1,v.x/width,v.y/height),side)
  }
  scene.go('');
  const foot=scene.screenPoint(0,0,4.5,width,height);
  assert(foot.x===width/2&&foot.y>height/2);
  assert.equal(scene.screenPoint(0,0,-4.5,width,height),null);
  assert.equal(scene.aim(),8);
  for(let i=1;i<=8;i++){
    scene.face(i);
    assert.equal(scene.aim(),i);
    captions=[];
    const before=uploads;
    scene.enter(i);
    assert.equal(uploads,before,'direct jumps do not wait for textures');
    for(let n=0;n<18;n++)frame();
    assert.equal(scene.where(),String(i));
    assert.equal(scene.aim(),'sky');
    assert.deepEqual(previews().filter(x=>x.length===3),Array.from({length:8},(_,n)=>String(i)+(n+1)+(n+1)));
    scene.advance(.6);
    if(i===8)assert.equal(scene.aim(),1);
    for(let j=1;j<=8;j++){
      scene.face(j);
      assert.equal(scene.aim(),j);
      scene.enter(j,true);
      const room=String(i)+j;
      assert.equal(scene.where(),room);
      for(let k=1;k<=8;k++){
        scene.face(k);
        if(room+k==='111'){
          assert.equal(scene.aim(),1);
          scene.pos.pitch=Math.atan((4.5-1.7)/6);
          assert.equal(scene.aim(),'profile');
          scene.face(k)
        }
        assert.equal(scene.aim(),k);
        if(routes.expanded360.includes(room+k)){
          scene.enter(k);
          assert.equal(scene.where(),room+k);
          assert.equal(scene.aim(),'sky');
          for(let n=1;n<=8;n++){
            scene.face(n);
            assert.equal(scene.enter(n),room+k+n);
            assert.equal(scene.go(room+k+n),false);
            assert.equal(scene.where(),room+k)
          }
          scene.back();
          assert.equal(scene.where(),room);
          assert.equal(scene.aim(),k);
          continue
        }
        assert.equal(scene.enter(k),room+k);
        assert.equal(scene.go(room+k),false);
        assert.equal(scene.where(),room);
      }
      scene.pos.pitch=-Math.PI/2;
      assert.equal(scene.aim(),0);
      scene.back();
      assert.equal(scene.aim(),j);
    }
    scene.back();
    assert.equal(scene.where(),'');
    assert.equal(scene.aim(),i);
  }
  // At the centre only the dome is visible. Beside each arch the
  // neighbouring walls must be drawn before the path changes.
  scene.go('');frame();assert.equal(portals.length,0);
  for(const parent of ['', '8','81']){
    for(let digit=1;digit<=8;digit++){
      if(parent==='81'&&digit!==4)continue;
      scene.go(parent);scene.face(digit);
      const a=scene.pos.yaw;
      scene.pos.x=4.6*Math.sin(a)+1.7*Math.cos(a);
      scene.pos.z=4.6*Math.cos(a)-1.7*Math.sin(a);
      scene.pos.yaw-=.85;frame();
      const view=portals.find(p=>Math.abs(p.sin-Math.sin(a))+Math.abs(p.cos-Math.cos(a))<1e-6);
      assert(view&&view.count>=2&&Math.abs(view.gap-1.4)<.001);
      assert.equal(scene.where(),parent);
      scene.pos.yaw=a+Math.PI;scene.invalidate();frame();
      assert(!portals.some(p=>Math.abs(p.sin-Math.sin(a))+Math.abs(p.cos-Math.cos(a))<1e-6));
    }
  }
  // A turn should pan at the zenith and supersede the automatic tilt.
  scene.go('');scene.enter(8);
  scene.turn(.25,0);
  assert(Math.abs(scene.pos.pitch-Math.PI/2+.25)<1e-6);
  const heldPitch=scene.pos.pitch;
  scene.advance(.4);
  assert.equal(scene.pos.pitch,heldPitch);
  scene.turn(.1,-.4);
  assert(scene.pos.pitch<heldPitch);
  scene.go('8',-Math.PI/2);scene.back(true);
  assert.equal(scene.where(),'');assert(scene.pos.z>5.8);
  scene.walk(1,0,0,0,.1);assert(scene.pos.z<5.6);
  scene.turn(.25,.15);assert(scene.pos.pitch>0);
  scene.go('');scene.enter(8);scene.advance(1);
  scene.walk(-1,0,0,0,.025);
  assert(scene.pos.pitch<.1&&scene.pos.y<1.7);
  scene.turn(.2,-.25);
  assert(scene.pos.pitch<0);
  // Approach 8, continue through 81, and reverse. Room preparation must
  // finish before the threshold without rebuilding the previous room.
  scene.go('');
  for(const code of ['8','81']){
    const start=uploads;
    let previous=0;
    for(let n=0;n<33;n++){
      scene.walk(1,0,0,0,.05);
      const brightness=frame();
      if(code==='8'){
        if(!n)assert(brightness<.3);
        assert(brightness>previous);previous=brightness
      }
    }
    if(code==='8')assert(previous>.99);
    if(code==='81')assert(uploads>start);
    const warm=uploads;
    scene.walk(1,0,0,0,.05);
    assert.equal(scene.where(),code);
    assert.equal(uploads,warm);
    if(code==='81'){
      frame();assert.equal(uploads,warm);
      scene.walk(-1,0,0,0,.05);
      assert.equal(scene.where(),'8');assert.equal(uploads,warm)
    }else scene.face(1)
  }
  scene.go('');scene.face(8);
  scene.walk(1,0,0,0,.8);
  const bright=frame();
  scene.walk(-1,0,0,0,.8);
  assert(frame()<bright);
  // A lateral approach to 3 must supersede the room facing the camera.
  captions=[];
  for(let n=0;n<33;n++){scene.walk(0,1,0,0,.05);frame()}
  assert(previews().includes('333'));
  const beforeSide=uploads;
  scene.walk(0,1,0,0,.05);
  assert.equal(scene.where(),'3');assert.equal(uploads,beforeSide);
  scene.go('',Math.PI/2);
  const height0=scene.pos.y;
  scene.walk(1,0,0,0,.15);
  assert(scene.pos.y>height0 && Math.abs(scene.pos.z)<1e-6);
  scene.walk(-1,0,0,0,.15);
  assert(Math.abs(scene.pos.y-height0)<1e-6);
  scene.go('',Math.PI/4);
  scene.walk(1,0,0,0,.1);
  assert(Math.abs(scene.pos.y-height0-scene.pos.z)<1e-6);
  scene.go('');scene.pos.y=4.4;
  for(let n=0;n<42;n++)scene.walk(1,0,0,0,.05);
  assert.equal(scene.where(),'');
  scene.go('',0);
  for(let n=0;n<34;n++)scene.walk(1,0,0,0,.05);
  assert.equal(scene.where(),'8');
  assert.equal(scene.aim(),'sky');
  scene.pos.pitch=-Math.PI/2;
  for(let n=0;n<5;n++)scene.walk(1,0,0,0,.05);
  assert.equal(scene.where(),'');
  // A change of sign must retrace the same ray, also for diagonal arches
  // and oblique approaches. Do not respawn at the centre on crossing.
  for(const parent of ['', '8','81']){
    for(let i=1;i<=8;i++){
      if(parent==='81'&&i!==4)continue;
      for(const sign of [1,-1]){
        scene.go(parent);scene.face(i);
        scene.pos.yaw+=.08+(sign<0?Math.PI:0);
        scene.pos.pitch=sign*.04;
        const start={...scene.pos};
        for(let n=0;n<38;n++)scene.walk(sign,0,0,0,.05);
        assert.equal(scene.where(),parent+i);
        assert(scene.pos.y>0&&scene.pos.y<1);
        // Near the zenith the dial should not roll while we are still
        // looking up, even if the arrival was slightly off centre.
        if(sign===1){
          const roll=scene.pos.bank;
          scene.advance(.08);
          assert.equal(scene.pos.bank,roll)
        }
        for(let n=0;n<38;n++)scene.walk(-sign,0,0,0,.05);
        assert.equal(scene.where(),parent);
        assert(Math.hypot(scene.pos.x,scene.pos.z,scene.pos.y-start.y)<.005);
        assert(Math.abs(Math.sin(scene.pos.yaw-start.yaw))<1e-6);
        assert(Math.abs(scene.pos.pitch-start.pitch)<1e-6);
        assert(Math.abs(scene.pos.bank)<1e-6);
      }
      scene.go(parent);
      scene.enter(i);
      scene.advance(1);
      for(let n=0;n<11;n++)scene.walk(-1,0,0,0,.05);
      assert.equal(scene.where(),parent);
      assert.equal(scene.aim(),i);
      assert(Math.hypot(scene.pos.x,scene.pos.z)>5);
    }
  }
  scene.go('8',-Math.PI/2);
  for(let n=0;n<11;n++)scene.walk(1,0,0,0,.05);
  assert.equal(scene.where(),'');
  assert.equal(scene.aim(),1);
  assert.equal(scene.pos.bank,0);
  scene.go('8',-Math.PI/2);
  scene.pos.x=1.7;
  for(let n=0;n<16;n++)scene.walk(1,0,0,0,.05);
  assert.equal(scene.where(),'8');
  assert.equal(scene.aim(),null);
  scene.pos.x=.9;
  scene.walk(1,0,0,0,.05);
  assert.equal(scene.where(),'');
  assert(Math.abs(scene.pos.x+.9)<.001);
  scene.go('81');scene.face(1);
  let display;
  for(let n=0;n<40&&!display;n++)display=scene.walk(1,0,0,0,.05);
  assert.equal(display,'811');assert.equal(scene.where(),'81');
  for(let n=0;n<50;n++)frame();
  assert(allocated<=4*18+11,'bounded texture cache');
  allocated=0;captions=[];
}
const ride=factory({width:1440,height:900,getContext:()=>gl},String,false);
for(const digit of [1,1,2,0,0,0]){
 const from=ride.where(),before={...ride.pos};
 ride.travel(digit);assert.deepEqual({...ride.pos},before);
 for(let f=0;f<100;f++)ride.advance(1/60);
 assert.equal(ride.where(),digit?from+digit:from.slice(0,-1));
 assert(Math.abs(ride.pos.pitch)<.001)
}
assert(routes.display360('1121')&&routes.display360('123'));
assert(routes.room360('40'));
assert(routes.room360('9')&&routes.room360('92')&&routes.display360('927'));
assert(!routes.room360('91')&&!routes.room360('99')&&!routes.display360('99'));
ride.go('',Math.PI/2);
assert.equal(ride.aim(),'key9');
ride.travel('9');for(let i=0;i<180;i++)ride.advance(1/60);assert.equal(ride.where(),'');
ride.unlock();for(let i=0;i<56;i++)ride.advance(1/60);assert(ride.opening()>0&&ride.opening()<1);
for(let i=0;i<125;i++)ride.advance(1/60);
assert.equal(ride.aim(),'opening9');ride.travel('9');for(let i=0;i<200;i++)ride.advance(1/60);
assert.equal(ride.where(),'9');ride.pos.pitch=Math.PI/2;assert.equal(ride.aim(),'google99');
ride.face(2);ride.travel(2);for(let i=0;i<100;i++)ride.advance(1/60);assert.equal(ride.where(),'92');ride.face(7);assert.equal(ride.aim(),7);
ride.travel(0);for(let i=0;i<120;i++)ride.advance(1/60);assert.equal(ride.where(),'9');
ride.travel(0);for(let i=0;i<200;i++)ride.advance(1/60);assert.equal(ride.where(),'');
ride.go('',Math.PI/2);assert.equal(ride.aim(),'opening9');ride.unlock();for(let i=0;i<125;i++)ride.advance(1/60);assert.equal(ride.aim(),'key9');
ride.unlock();for(let i=0;i<125;i++)ride.advance(1/60);for(let i=0;i<30;i++)ride.walk(1,0,0,0,.05);assert.equal(ride.where(),'9');ride.go('');
for(let n=1;n<=8;n++)assert(routes.display360('40'+n));
ride.go('4');
assert.equal(ride.floorRadius(),1.43);
ride.travel(0);
for(let i=0;i<110;i++)ride.advance(1/60);
assert.equal(ride.where(),'');
ride.go('5',Math.PI/2);
assert.equal(ride.aim(),'sky');
ride.travel('40');
for(let i=0;i<180;i++)ride.advance(1/60);
assert.equal(ride.where(),'5');
assert.equal(ride.aim(),'sky');
const p54=ride.screenPoint(-Math.sin(ride.angle(5))*2.03*2/3,5.4,-Math.cos(ride.angle(5))*2.03*2/3,1440,900);
assert.equal(ride.aim(p54.x/1440,p54.y/900),'key54');
assert.equal(ride.aim(1-p54.x/1440,1-p54.y/900),'sky');
captions=[];
const tick=n=>{for(let k=0;k<n;k++)ride.advance(1/60)};
ride.unlock();tick(45);assert(ride.opening()>0&&ride.opening()<1);
ride.unlock();tick(120);assert.equal(ride.opening(),0);
captions=[];ride.unlock();tick(120);
assert(captions.some(([label])=>label==='54'));
assert.notEqual(captions.at(-1)[0],'59');
ride.draw(true);
assert.equal(ride.aim(),'opening59');
ride.pos.x=.15;ride.pos.z=-.19;ride.pos.y=5.36;
const gaze=[ride.pos.yaw,ride.pos.pitch,ride.pos.bank];
ride.walk(1,0,0,0,.03);
assert.equal(ride.where(),'40');
ride.draw(true);
assert(Math.abs(ride.pos.y-.0665)<1e-6);
assert.deepEqual([ride.pos.yaw,ride.pos.pitch,ride.pos.bank],gaze);
ride.walk(-1,0,0,0,.03);
assert.equal(ride.where(),'5');
assert(Math.abs(ride.pos.y-5.36)<1e-6);
assert.deepEqual([ride.pos.yaw,ride.pos.pitch,ride.pos.bank],gaze);
ride.pos.x=1.1;ride.walk(1,0,0,0,.05);
assert.equal(ride.where(),'5');
ride.go('5',Math.PI/2);
assert.equal(ride.aim(),'opening59');
const before40={...ride.pos};
ride.travel('40');
assert.deepEqual({...ride.pos},before40);
for(let i=0;i<180;i++)ride.advance(1/60);
assert.equal(ride.where(),'40');assert.equal(ride.aim(),1);
assert(ride.floorRadius()>.85&&ride.floorRadius()<.88);
ride.travel(0);
for(let i=0;i<180;i++)ride.advance(1/60);
assert.equal(ride.where(),'5');assert.equal(ride.floorRadius(),1.43);
ride.travel(0);
for(let i=0;i<100;i++)ride.advance(1/60);
assert.equal(ride.where(),'');
ride.go('5',Math.PI/2);
assert.equal(ride.aim(),'sky');
ride.walk(1,0,0,0,1.2);
assert.equal(ride.where(),'5');
ride.go('');
ride.go('2',Math.PI/2);
const p21=ride.screenPoint(0,5.4,-2.03*2/3,1440,900);
assert.equal(ride.aim(p21.x/1440,p21.y/900),'key21');
ride.unlock();tick(125);assert.equal(ride.aim(),'opening29');ride.draw(true);
ride.travel('29');tick(180);assert.equal(ride.where(),'29');
for(let i=1;i<=8;i++)assert(routes.display360('29'+i));
ride.pos.pitch=Math.PI/2;
const p292=ride.screenPoint(2.03*Math.SQRT1_2*2/3,5.4,2.03*Math.SQRT1_2*2/3,1440,900);
assert.equal(ride.aim(p292.x/1440,p292.y/900),'key292');
assert.equal(ride.unlock(),true);tick(120);
assert( portraitFrames>12 );assert.notEqual(captions.at(-1)[0],'299');
assert.equal(ride.unlock(),false);tick(120);assert.equal(captions.at(-1)[0],'299');
ride.travel(0);tick(180);assert.equal(ride.where(),'2');
ride.unlock();tick(125);assert.equal(ride.opening(),0);
const ui=fs.readFileSync('public/inmersion/recorrido.js','utf8');
assert(ui.includes("posters['927']={title:places['927'],plate:'/inmersion/927.webp'}"));
assert(fs.statSync('public/inmersion/927.webp').size>0);
{
 const start=ui.indexOf('function action(h=world.aim())');
 const end=ui.indexOf("$('home').onclick",start);
 const calls=[];
 const action=vm.runInNewContext(ui.slice(start,end)+'\naction',{
  encounter:{active:()=>false},world:{unlock(){calls.push('unlock');return true},travel(code){calls.push(code)}},
  stop(){},location:{assign(url){calls.push(url)}},close(){},hint(){},T:a=>a,last:'',
  jump(h){calls.push(h)},leave(){},coins:{}
 });
 action('sky');assert.deepEqual(calls,[]);
 action('key9');action('opening9');action('google99');
 assert.deepEqual(calls,['unlock','9','https://www.google.com/']);
}

// A room link must reopen the same physical room, even when its number is
// also a legacy ceiling/floor shortcut. Exercise the production entry dispatch.
{
 const baseRoom={'9':'','29':'2','40':'5'};
 const address=vm.runInNewContext(ui.slice(ui.indexOf('function addressRoom('),ui.indexOf('function closeRoomMenu('))+'\naddressRoom',{baseRoom});
 const config=fs.readFileSync('public/inmersion/invitaciones.js','utf8');
 const invitationWalls=vm.runInNewContext(config+'\ninvitationWalls');
 const boardScript=fs.readFileSync('public/inmersion/listas.js','utf8');
 const bailongoBoardTitles=vm.runInNewContext(boardScript+'\nbailongoBoardTitles');
 const start=ui.indexOf("const initial=params.get('sala')");
 const entry=new vm.Script(ui.slice(start,ui.indexOf('requestAnimationFrame(loop);',start)));
 function follow(url){
  const result={room:'',pitch:0,event:null};
  entry.runInNewContext({baseRoom,invitationWalls,bailongoBoardTitles,directBoard:'',room360:routes.room360,display360:routes.display360,params:url.searchParams,
   coins:{resume:()=>false},T:s=>s,hint(){},world:{go(room,pitch=0){Object.assign(result,{room,pitch})},focusBook(i){result.event=i},face(i){assert.equal(i,1);assert.equal(result.room,'836')}},
   look(pitch){result.pitch=pitch},sky(){result.pitch=Math.PI/2},
   exhibit(code){result.event=code},branch(code){result.event=code},archive(n){result.event=n}});
  return result
 }
 const rooms=['','29','40',...routes.expanded360];
 for(let i=1;i<=8;i++){rooms.push(String(i));for(let j=1;j<=8;j++)rooms.push(String(i)+j)}
 for(const lang of ['es','en','pt'])for(const room of rooms){
  const url=new URL(address(new URL('https://www.undertangoclub.com/360'),room,lang));
  assert.equal(url.searchParams.get('lang'),lang);
  assert.equal(url.searchParams.get('sala'),room||null);
  assert.equal(url.searchParams.get('entrada'),Object.hasOwn(baseRoom,room)?'directa':null);
  assert.deepEqual(follow(url),{room,pitch:0,event:null},url.href);
 }
 for(const [code,{event}] of Object.entries(invitationWalls))assert.deepEqual(follow(new URL('https://www.undertangoclub.com/360?sala='+code+'&evento='+event)),{room:code.slice(0,-1),pitch:0,event:Number(code.at(-1))});
 for(const wall of Object.keys(bailongoBoardTitles))assert.deepEqual(follow(new URL('https://www.undertangoclub.com/360?sala='+wall+'&lang=es')),{room:'814',pitch:0,event:Number(wall.at(-1))});
 const legacy=sala=>follow(new URL('https://www.undertangoclub.com/360?sala='+sala));
 for(const code of ['29','292','40','401'])assert.deepEqual(legacy(code),{room:baseRoom[code.slice(0,2)],pitch:Math.PI/2,event:null});
 assert.equal(legacy('1116').event,'1116');assert.equal(legacy('89').event,9);
 assert.equal(legacy('0').pitch,-Math.PI/2);assert.equal(legacy('9').pitch,Math.PI/2);
 assert.deepEqual(follow(new URL(address(new URL('https://www.undertangoclub.com/360'),'9','es'))),{room:'9',pitch:0,event:null});
 assert.deepEqual(legacy('99'),{room:'9',pitch:Math.PI/2,event:null});
 assert.equal(legacy('927').event,'927');
 assert.equal(legacy('870').event,'870');assert.equal(legacy('860').event,6);
 assert.deepEqual(legacy('836'),{room:'836',pitch:0,event:null});
 assert.equal(legacy('8361').event,'8361');
 assert.equal(legacy('8365').event,'8365');
 assert.equal(legacy('8366').event,'8366');
 assert.equal(legacy('8367').event,'8367');
}
// The cue starts when the painted flyer is in view and resets when the visitor leaves.
{
 const label={style:{},setAttribute(){}};
 let onVisibilityChange,anchor=null;
 const document={hidden:false,createElement:()=>label,body:{append(){}},
  addEventListener:(_,listener)=>{onVisibilityChange=listener}};
 const source=fs.readFileSync('public/inmersion/invitaciones.js','utf8');
 const create=vm.runInNewContext(source+'\ncreateInvitationCue',{document,innerWidth:390,innerHeight:760});
 const cue=create({invitationAnchor:()=>anchor});
 cue.frame(0,'8146');cue.frame(4000,'8146');assert(label.hidden);
 anchor={x:110,y:220};cue.frame(4200,'8146');cue.frame(6199,'8146');assert(label.hidden);
 cue.frame(6200,'8146');assert.equal(label.hidden,false);assert.equal(label.textContent,'¡Haceme clic!');
 assert.deepEqual(label.style,{left:'110px',top:'220px'});
 cue.frame(6300,null);assert(label.hidden);
 cue.frame(6400,'833');cue.frame(8300,'833');assert(label.hidden);
 document.hidden=true;onVisibilityChange();cue.frame(9000,'833');
 document.hidden=false;onVisibilityChange();cue.frame(10000,'833');cue.frame(11999,'833');assert(label.hidden);
 cue.frame(12000,'833');assert.equal(label.hidden,false);assert.equal(label.textContent,'Clique em mim!');
 cue.clear();assert(label.hidden);
}
// Keep the pointer gesture across a physical crossing. Releasing a
// stationary drag after flying should not activate the newly aimed door.
const gesture=vm.runInNewContext("let drag={m:0},code=''; const world={where:()=>code,walk:()=>{code='8'}};"+
  ui.slice(ui.indexOf('function fly('),ui.indexOf('function center('))+'\nfly();'+
  '\ndrag',{Math});
assert(gesture&&gesture.m>=7);
const arrange=vm.runInNewContext(ui.slice(ui.indexOf('const films='),ui.indexOf('function describe'))+'\narrange',{T:s=>s,...routes});
const shows={slug:'shows',address:'81'},fixed={slug:'fixed',address:'811'};
assert.equal(arrange([shows])['811'][0].film,'samrNxK2nNw');
assert.equal(arrange([shows,fixed])['811'][0].slug,'fixed');
assert.equal(arrange([shows,fixed])['812'][0].slug,'shows');
assert.equal(arrange([{slug:'brain',address:'870'}])['871'],undefined);
assert.equal(Object.keys(arrange([{slug:'poetry',address:'12'}])).length,0);
assert(routes.display360('411')&&routes.room360('114')&&routes.display360('1142'));
assert.equal(arrange([{slug:'literary-neighbour',address:'41'}])['412'][0].slug,'literary-neighbour');
assert.equal(arrange([{slug:'other',address:'411'}])['411'],undefined);
assert.equal(arrange([{slug:'other',address:'1142'}])['1142'],undefined);
assert(ui.includes("const literaryWalls=['411','1142'];"));
const novel=arrange([{slug:'obra-3',address:'111'},{slug:'story',address:'11'}]);
assert.equal(novel['111'],undefined);
assert.equal(Object.values(novel).flat().some(x=>x.slug==='obra-3'),false);
assert.equal(novel['118'][0].slug,'story');
assert.equal(novel['117'],undefined);
const book={number:1,url:'example.pdf',cover(n=0){this.number+=n}};
let focused=0;
const read=vm.runInNewContext(ui.slice(ui.indexOf('function readBook('),ui.indexOf('const fixedExhibits='))+'\nreadBook',{
 encounter:{record(){}},posters:{'1116':book},world:{focusBook(){focused++},repaintBook(){}},stop(){},cv:{focus(){}},$:()=>({style:{}})
});
read('1116');assert(book.warning&&!book.open);
read('1116',1);assert.equal(book.number,1);
read('1116');assert(book.open);
read('1116',1);assert.equal(book.number,2);assert.equal(focused,0);
const gallery=arrange([shows,shows,shows,shows,shows,...['8141','8148','8140','8149','8152'].map(address=>({...shows,address}))]);
assert.equal(gallery['814'],undefined);
assert.equal(gallery['815'][0].slug,'shows');
assert.equal(gallery['8141'][0].film,'samrNxK2nNw');
assert.equal(gallery['8148'][0].slug,'shows');
for(const code of ['8140','8149','8152'])assert.equal(gallery[code],undefined);
assert.equal(Object.values(gallery).flat().length,7);
for(const [w,h] of [[1280,720],[390,844]]){
 const stage=factory({width:w,height:h,getContext:()=>gl},String,false);
 assert.equal(stage.filmPlane(2,false,w,h),null);
 stage.go('81');stage.face(4);
 assert.equal(stage.filmPlane(4,false,w,h),null);
 for(const code of ['81','814'])for(let i=1;i<=8;i++)for(const tall of [false,true]){
  if(code==='81'&&i===4)continue;
  stage.go(code);stage.face(i);
  const a=stage.angle(i);
  Object.assign(stage.pos,{x:.28,z:.41,yaw:a+.19,pitch:.08,bank:.14});
  const m=stage.filmPlane(i,tall,w,h);
  assert(m&&m.length===16);
  for(const u of [0,.5,1])for(const v of [0,1]){
   const x=(tall?360:640)*u,y=(tall?640:360)*v;
   const scale=m[3]*x+m[7]*y+m[15];
   const side=3.38*((tall?222+324*u:54+660*u)/768-.5);
   const high=3.92*(1-(tall?175+576*v:235+371*v)/896);
   const p=stage.screenPoint(side*Math.cos(a)+6.11*Math.sin(a),high,6.11*Math.cos(a)-side*Math.sin(a),w,h);
   assert(Math.abs((m[0]*x+m[4]*y+m[12])/scale-p.x)<1e-6);
   assert(Math.abs((m[1]*x+m[5]*y+m[13])/scale-p.y)<1e-6)
  }
  stage.pos.yaw+=Math.PI;
  assert.equal(stage.filmPlane(i,tall,w,h),null)
 }
}
// Two independent players on adjacent walls. Exercise the real distance
// calculation, without making network requests or changing an account.
{
 const world=factory({width:1280,height:720,getContext:()=>gl},String,false);
 world.go('81');
 const projections=new Map(),panel={open:false},out={open:false},document={hidden:false};
 const context={world,projections,panel,out,document,innerWidth:1280,innerHeight:720,wideFilm:null,last:''};
 const render=vm.runInNewContext(ui.slice(ui.indexOf('function aimedFilm('),ui.indexOf('function startFilm('))+'\nprojectFilms',context);
 function start(code){
  const player={plays:0,pauses:0,volume:100,muted:false,isMuted(){return this.muted},
   getVolume(){return this.volume},setVolume(v){this.volume=v},getPlayerState(){return 1},
   playVideo(){this.plays++},pauseVideo(){this.pauses++},destroy(){this.closed=true}};
  const p={code,digit:+code.at(-1),room:'81',portrait:true,screen:{style:{}},host:{remove(){}},
   observer:{disconnect(){}},ready:true,playing:true,level:100,updated:-Infinity,visible:1,player};
  projections.set(code,p);return p
 }
 const a=start('813'),b=start('812');
 const face=(i,d=0)=>{
  const yaw=world.angle(i);
  Object.assign(world.pos,{yaw,x:d*Math.sin(yaw),z:d*Math.cos(yaw)})
 };
 face(3);render(0);
 const centre=a.player.volume;
 assert(centre>0&&centre<60);
 assert.equal(b.player.volume,centre);
 face(3,2);world.pos.yaw-=Math.PI/6;
 for(let ms=50;ms<=600;ms+=50)render(ms);
 assert(a.player.volume>centre&&b.player.volume<a.player.volume);
 assert.equal(b.player.pauses,0);
 face(3,-4);for(let ms=650;ms<=1400;ms+=50)render(ms);
 assert.equal(a.player.volume,0);
 face(3);render(1450);
 assert(a.player.volume>0&&a.player.volume<centre);
 b.playing=false; // user paused
 face(6);render(1500);
 assert.equal(a.player.pauses,1);assert.equal(b.player.pauses,0);
 face(3);render(1550);
 assert.equal(a.player.plays,1);assert.equal(b.player.plays,0);
 a.playing=true;a.player.muted=true;const before=a.player.volume;
 face(3,3);render(1600);assert.equal(a.player.volume,before);
 document.hidden=true;render(1650);assert.equal(a.player.pauses,1);
 a.visible=0;render(1680);assert.equal(a.player.pauses,1);
 const follow=vm.runInNewContext(ui.slice(ui.indexOf('function watchURL('),ui.indexOf('function aimedFilm('))+'\nhandoff',{});
 const link={};a.film='jKjgHl4xL0A';a.player.getCurrentTime=()=>69.8;
 follow(link,a,{});assert.equal(link.href,'https://www.youtube.com/watch?v=jKjgHl4xL0A&t=69s');assert.equal(a.player.pauses,2);
 document.hidden=false;world.go('814');render(1700);
 assert.equal(projections.size,0);
 assert(a.player.closed&&b.player.closed)
}
const curated=vm.runInNewContext(ui.slice(ui.indexOf('const exhibits='),ui.indexOf('const films='))+'\nexhibits',{T:s=>s});
assert.equal(curated['861'][0].orientation,'portrait');
assert.equal(curated['4271'][0].film,curated['1484'][0].film);
assert.equal(curated['8368'][0].film,'5XglweWc60w');
assert.equal(curated['8368'][0].orientation,'portrait');
assert(routes.room360('427')&&routes.display360('4271'));
const petSource=fs.readFileSync('public/inmersion/mota.js','utf8');
const makeWalk=vm.runInNewContext(petSource+'\ncreateWalk',routes);
const angle=d=>[8,2,3,4,1,7,6,5].indexOf(d)*Math.PI/4;
let seed=128,rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const walk=makeWalk(angle,rand);
let prev=walk(0),crossings=0;
for(let i=0;i<60000;i++){
 const next=walk(.05);
 let {x,y,z}=next;
 if(next.room!==prev.room){
  crossings++;
  const child=next.room.length>prev.room.length;
  const digit=+(child?next:prev).room.slice(-1);
  assert.equal((child?prev:next).room,(child?next:prev).room.slice(0,-1));
  const a=angle(digit);
  if(child){const r=Math.hypot(x,z);x=6*Math.sin(a);z=6*Math.cos(a);y=1.7-r}
  else{x=-1.12*Math.sin(a);z=-1.12*Math.cos(a);y=0}
 }
 assert(Math.hypot(x-prev.x,z-prev.z,y-prev.y)<.067,'no jumps between frames');
 prev=next
}
assert(crossings>40);
const continued=makeWalk(angle,rand);
continued.restore(JSON.parse(JSON.stringify(walk.save())));
assert.deepEqual(continued(0),walk(0));
const starts=new Set(Array.from({length:10000},()=>makeWalk(angle,rand)(0).room));
assert.equal(starts.size,1+8+64+routes.expanded360.length);assert(starts.has('427'));
assert(starts.has('814'));assert(starts.has('148'));
const nodes=[];
const createMota=vm.runInNewContext(petSource+'\ncreateMota',{
 ...routes,
 document:{createElement:()=>mock({style:{},getContext:()=>mock({createLinearGradient:()=>mock({})})})},
 window:{},innerWidth:1280,innerHeight:720
});
let roomCode='',counts=[];
const pet=createMota({after:e=>nodes.push(e)},{
 angle,petFrame:()=>roomCode?null:{p:{x:640,y:560,scale:171,depth:5},q:{x:640,y:421},visibility:1},
 pos:{yaw:0},where:()=>roomCode
},false,()=>false,n=>counts.push(n));
pet.step(.04);
assert(pet.belly(640,527));
assert(!pet.belly(640,477));
assert(pet.hit(640,477));
for(let i=0;i<24;i++){pet.scratch(640+8*Math.sin(i),527);pet.step(.04)}
assert.equal(counts.length,0,'belly strokes never simulate taps');
let spoken='';const quotes=new Set();
for(let n=1;n<=17;n++){
 assert(pet.hit(640,514));
 pet.play();pet.step(.08);
 const current=nodes.find(el=>el.textContent&&!el.hidden)?.textContent||'';
 if(current!==spoken)quotes.add(current);assert.equal(current!==spoken,[1,4,7,14].includes(n));spoken=current;
}
assert.deepEqual(counts,Array.from({length:17},(_,i)=>i+1));
pet.play();pet.interrupt();pet.play();assert.equal(counts.at(-1),1);
pet.play();pet.play();pet.step(.04);
for(let i=21;i<=63;i++){
 if(i>21){pet.play();pet.step(.04)}
 if(i%7===0)quotes.add(nodes.find(el=>el.textContent&&!el.hidden)?.textContent)
}
assert.equal(quotes.size,11);assert(!quotes.has(undefined));
roomCode='8';pet.step(.1);
assert(!pet.hit(640,514));
async function testCatCoin(){
 const coinsSource=fs.readFileSync('public/inmersion/moneda.js','utf8');
 const storage=new Map();
 let shown=0,calls=0;
 const make=vm.runInNewContext(coinsSource+'\ncreateCoins',{
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  AbortSignal,fetch:async()=>({ok:true,json:async()=>({ticket:'mota.'+(++calls)+'.'+(Date.now()+3600000)})})
 });
 const start=()=>make({open:()=>shown++,panel:{classList:{add(){}}},T:s=>s,btn:()=>mock({}),add:()=>mock({style:{}})});
 const cat=start();
 for(let i=1;i<=34;i++)cat.tap((i-1)%17+1);
 await new Promise(r=>setImmediate(r));
 const refreshed=start();
 for(let i=1;i<=17;i++)refreshed.tap(i);
 await new Promise(r=>setImmediate(r));
 assert.equal(calls,17);assert.equal(shown,1);
}
testCatCoin().then(()=>console.log('Mota OK: one offer per valid ticket, including a reload'));
console.log('360 OK: Mota, belly rubs, wall mix, distance, suspension, projected films, 427 animation, 11 shuffled quotes and YouTube handoff, repeated digits, free flight, progressive light, idle preparation, two-way portals, wall previews, continuous look, arch bounds, return and curatorial slots');

// Room 836 reserves artwork, video and signup; wall 6 uses the existing visitor-note flow.
{
 assert(routes.room360('836')&&!routes.display360('836'));
 for(let n=1;n<=8;n++)assert(routes.display360('836'+n));
 const artCodes=['8361','8362','8363','8364','8367'];
 for(const code of artCodes)assert(fs.statSync('public/inmersion/gaia836/'+code+'.webp').size>0);
 assert(ui.includes('Esta imagem foi compartilhada por nossa mestra diretora, Ruth Sanchez'));
 assert(ui.includes('Mural de mensagens'));
 assert(source.includes('Um espaço para compartilhar'));
 const gaiaInvitation=ui.match(/const gaiaInvitation='([^']+)'/)[1];
 const url=new URL(gaiaInvitation,'https://www.undertangoclub.com');
 assert.equal(url.searchParams.get('sala'),'833');
 assert.equal(url.searchParams.get('evento'),'gaia');
 assert.equal(url.searchParams.get('lang'),'pt');
 assert.equal(Object.keys(arrange([...'1234578'].map(n=>({slug:'other-'+n,address:'836'+n})))).length,0);
 assert.equal(arrange([{slug:'academy',address:'83'},{slug:'obra-64',address:'83'}])['836'],undefined);
}
{
 const html=fs.readFileSync('app/360/mundo.ts','utf8');
 const css=fs.readFileSync('public/inmersion/recorrido.css','utf8');
 assert(html.includes('id="gaia-inscription" lang="pt-BR" hidden'));
 assert(html.includes('compreender o templo do corpo através do movimento'));
 assert(ui.includes("inscription.hidden=path!=='836'"));
 assert(css.includes('pointer-events:none'));
 const metadata=fs.readFileSync('app/360/invitaciones-meta.ts','utf8');
 assert(metadata.includes('Tango no Gaia Apometria | Ø UnderTango Club'));
 assert(metadata.includes('Um espaço para compartilhar, aprender juntos e confirmar sua presença na nossa aula de tango.'));
}
console.log('Gaia 836 OK: room share, five artwork assets, attribution, signup to unchanged 833, message mural, protected exhibits');
