// Run from the repository root with node scripts/test-360.cjs.
// No browser or network. Test the real navigation mesh, ignoring drawing.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const empty = () => {};
const mock = (props) => new Proxy(props, {get: (o, key) => o[key] ?? empty});
const ctx = mock({ createRadialGradient: () => mock({}) });
const gl = mock({ getShaderParameter: () => true, getProgramParameter: () => true });
const factory = vm.runInNewContext(
  fs.readFileSync('public/inmersion/sala3d.js', 'utf8') + '\ncreateWorld',
  {document:{createElement:()=>({getContext:()=>ctx})},Image:class{}}
);
for (const [width,height] of [[1440,900],[390,844]]) {
  const scene = factory({width,height,getContext:()=>gl},String,false);
  const finish=()=>{for(let n=0;n<100&&scene.moving();n++)scene.advance(.05);assert(!scene.moving())};
  assert.equal(scene.where(),'');
  assert.equal(scene.aim(),8);
  for(let i=1;i<=8;i++){
    scene.face(i);
    assert.equal(scene.aim(),i);
    scene.enter(i);
    for(let t=0;t<20;t++)scene.advance(.05);
    assert.equal(scene.where(),String(i));
    assert.equal(scene.aim(),'sky');
    assert.equal(scene.pos.pitch,Math.PI/2);
    finish();
    assert.equal(scene.pos.pitch,0);
    assert.equal(scene.aim(),1);
    scene.pos.yaw+=Math.PI;
    assert.equal(scene.aim(),8);
    for(let j=1;j<=8;j++){
      scene.face(j);
      assert.equal(scene.aim(),j);
      scene.enter(j,true);
      assert.equal(scene.where(),String(i)+j);
      scene.pos.pitch=-Math.PI/2;
      assert.equal(scene.aim(),0);
      scene.back(true);
      assert.equal(scene.where(),String(i));
      assert.equal(scene.aim(),j);
    }
    scene.pos.pitch=-Math.PI/2;
    assert.equal(scene.aim(),0);
    scene.back();finish();
    assert.equal(scene.where(),'');
    assert.equal(scene.aim(),i);
  }
  scene.go();
  for(let j=0;j<35;j++)scene.walk(1,0,0,0,.05);
  finish();
  assert.equal(scene.where(),'8');
  scene.enter(7,true);scene.enter(7,true);
  assert.equal(scene.where(),'877');
  scene.back(true);assert.equal(scene.where(),'87');assert.equal(scene.aim(),7);
  scene.back(true);assert.equal(scene.where(),'8');
  for(let i=0;i<20;i++)scene.enter(2,true);
  assert.equal(scene.where(),'8'+'2'.repeat(20));
}
console.log('360 OK: desktop and mobile, 64 pairings, zenith, horizon, floor, walking and deep returns');
