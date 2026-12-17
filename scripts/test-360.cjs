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
const labels = Array(10).fill('Label');
const w = factory({width:1440,height:900,getContext:()=>gl},labels,labels,labels,false);
for (const [width,height] of [[1440,900],[390,844]]) {
  const cam = {width,height,getContext:()=>gl};
  const scene = factory(cam,labels,labels,labels,false);
  for (let i=1;i<=8;i++){
    scene.go(i,0);
    assert.equal(scene.aim(),i);
    scene.go(i);
    assert.equal(scene.where(),i);
    assert.equal(scene.aim(),i===8?'w8':i);
    scene.pos.yaw+=Math.PI;
    for(const u of [.37,.5,.63])for(const v of [.4,.5,.6])
      assert.equal(scene.aim(u,v),'center', 'exit '+i+' at '+width+' px');
    for(const angle of [-.28,0,.28]){
      scene.go(i);
      scene.pos.yaw+=Math.PI+angle;
      assert.equal(scene.aim(),'center');
    }
    scene.go(i);
    scene.pos.pitch=1.53;
    assert.equal(scene.aim(),'sky');
    scene.go(i);
    for(let j=0;j<32;j++)scene.walk(-1,0,0,0,.05);
    assert.equal(scene.where(),9);
    assert.equal(scene.aim(),i);
    if(i!==8) {
      scene.go(i);
      scene.pos.yaw+=Math.PI/2;
      assert.equal(scene.aim(),'w'+i);
    }
  }
}
w.go(0);
assert.equal(w.aim(),0);
for(const side of [-1,1])for(let j=0;j<5;j++){
 w.go(8,6.9+1.75*j);w.pos.yaw+=side*Math.PI/2;
 assert.equal(w.aim(),80+j+(side===1?5:0));
}
console.log('360 OK: arch returns, central doors, walls, movement, sky, floor and departments');
