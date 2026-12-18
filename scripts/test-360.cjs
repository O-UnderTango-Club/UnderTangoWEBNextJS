// Run from the repository root with node scripts/test-360.cjs.
// No browser or network. Test the real navigation mesh, ignoring drawing.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const empty = () => {};
const mock = (props) => new Proxy(props, {get: (o, key) => o[key] ?? empty});
let captions=[];
const ctx = mock({fillText:(txt,x,y)=>captions.push([String(txt),x,y]), createRadialGradient: () => mock({}) });
const gl = mock({ getShaderParameter: () => true, getProgramParameter: () => true });
const factory = vm.runInNewContext(
  fs.readFileSync('public/inmersion/sala3d.js', 'utf8') + '\ncreateWorld',
  {document:{createElement:()=>({getContext:()=>ctx})},Image:class{}}
);
for(const [width,height] of [[1440,900],[390,844]]){
  const scene=factory({width,height,getContext:()=>gl},String,false);
  function previews(){
    const top=captions.filter(([,x,y])=>x===0&&y===-242).map(([label])=>label);
    return top.filter(x=>x.length>1).sort()
  }
  assert.deepEqual(previews(),['11','22','33','44','55','66','77','88']);
  assert.equal(scene.aim(),8);
  for(let i=1;i<=8;i++){
    scene.face(i);
    assert.equal(scene.aim(),i);
    captions=[];
    scene.enter(i);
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
        assert.equal(scene.aim(),k);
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
  for(const parent of ['', '8']){
    for(let i=1;i<=8;i++){
      for(const sign of [1,-1]){
        scene.go(parent);scene.face(i);
        scene.pos.yaw+=.08+(sign<0?Math.PI:0);
        scene.pos.pitch=sign*.04;
        const start={...scene.pos};
        for(let n=0;n<38;n++)scene.walk(sign,0,0,0,.05);
        assert.equal(scene.where(),parent+i);
        assert(scene.pos.y>0&&scene.pos.y<1);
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
  captions=[];
}
const ui=fs.readFileSync('public/inmersion/recorrido.js','utf8');
const arrange=vm.runInNewContext(ui.slice(ui.indexOf('const films='),ui.indexOf('function describe'))+'\narrange',{T:s=>s});
const shows={slug:'shows',address:'81'},fixed={slug:'fixed',address:'811'};
assert.equal(arrange([shows])['811'][0].film,'samrNxK2nNw');
assert.equal(arrange([shows,fixed])['811'][0].slug,'fixed');
assert.equal(arrange([shows,fixed])['812'][0].slug,'shows');
assert.equal(arrange([{slug:'brain',address:'870'}])['871'],undefined);
console.log('360 OK: 512 displays, 64 rooms, repeated digits, free flight, two-way portals, arch bounds, return and curatorial slots');
