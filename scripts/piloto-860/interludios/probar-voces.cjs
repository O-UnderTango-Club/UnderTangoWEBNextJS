const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

const file = path.resolve(process.argv[2]);
const output = path.resolve(process.argv[3]);
fs.mkdirSync(output, { recursive:true });

// Observe the positions, widths and centre colours actually drawn by the canvas.
// This keeps the regression independent of the component's internal state.
function observeDrawing() {
  const colors=["#8af2c5","#699fff","#f6b875","#d5e2ef"];
  const centers=["#f6fff9","#add4ff","#ffdb9b","#f9fbff"];
  const p=CanvasRenderingContext2D.prototype;
  const clear=p.clearRect, arc=p.arc, begin=p.beginPath, line=p.lineTo, stroke=p.stroke;
  p.clearRect=function(...a){
    if(this.canvas.classList.contains("interlude-weave")){
      this.canvas.marks={heads:[],widths:[],silver:0};
    }
    return clear.apply(this,a);
  };
  p.beginPath=function(){if(this.canvas.marks)this.testSegments=0;return begin.call(this);};
  p.lineTo=function(...a){if(this.canvas.marks)this.testSegments++;return line.apply(this,a);};
  p.stroke=function(...a){
    const m=this.canvas.marks, i=colors.indexOf(this.strokeStyle);
    if(m && i>=0 && this.testSegments>80 && this.globalAlpha>.25)m.widths[i]=this.lineWidth;
    return stroke.apply(this,a);
  };
  p.arc=function(x,y,...a){
    const m=this.canvas.marks, i=centers.indexOf(this.fillStyle);
    if(m && i>=0 && this.globalAlpha>.05){
      m.heads[i]=[x,y];
      if(i===3)m.silver=this.globalAlpha;
    }
    return arc.call(this,x,y,...a);
  };
  const input={id:"ensayo",name:"Piano de prueba",connection:"open",state:"connected",open:async()=>{}};
  const port={inputs:new Map([[input.id,input]]),addEventListener:()=>{},removeEventListener:()=>{}};
  Object.defineProperty(navigator,"requestMIDIAccess",{value:async()=>port});
  window.playMidi=(n,v,channel=0)=>input.onmidimessage({data:new Uint8Array([(v?144:128)+channel,n,v])});
}

(async()=>{
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge",args:["--mute-audio"]});
  const checks=[],motion=[];
  const check=(name,ok)=>{assert.ok(ok,name);checks.push(name);console.log("OK",name);};
  try {
    const context=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:2,offline:true});
    await context.addInitScript(observeDrawing);
    const page=await context.newPage(), errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    await page.getByRole("button",{name:"Activar sonido"}).tap();
    await page.getByRole("combobox",{name:"Escena",exact:true}).selectOption({label:"53 · Interferencia"});
    const canvas=page.locator("canvas");
    const read=()=>canvas.evaluate(c=>c.marks);
    const midi=(n,v,channel=0)=>page.evaluate(args=>window.playMidi(...args),[n,v,channel]);
    const touch=await context.newCDPSession(page);
    const pads=await Promise.all(["La2","La3","Mi4","La4"].map(async name=>{
      const b=await page.getByRole("button",{name,exact:true}).boundingBox();
      return {x:b.x+b.width/2,y:b.y+b.height/2};
    }));
    const touchPoints=(n)=>pads.slice(0,n).map((pt,i)=>({...pt,id:i+1}));
    await page.waitForTimeout(380);
    await page.keyboard.down("f");await page.waitForTimeout(360);
    check("Una sola tecla aguda no platea la escena",!(await read()).silver);
    await page.keyboard.up("f");await page.waitForTimeout(1800);
    for(const [i,key] of ["a","s","d"].entries()){
      const before=await read();
      await page.keyboard.down(key);await page.waitForTimeout(400);
      const after=await read();await page.keyboard.up(key);
      const dist= Math.hypot(after.heads[i][0]-before.heads[i][0],after.heads[i][1]-before.heads[i][1]);
      const own=after.widths[i]-before.widths[i];
      const others=[0,1,2].filter(j=>j!==i).map(j=>after.widths[j]-before.widths[j]);
      motion.push({key,dist,own,others});
      check("Giro y onda independientes con "+key.toUpperCase(),dist>9 && own>.20 && Math.max(...others)<.18);
      await page.waitForTimeout(1150);
    }
    check("Tres voces sin plata",!(await read()).silver);
    for(let n=1;n<=4;n++) {
      await touch.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:touchPoints(n)});
      await page.waitForTimeout(n===4?650:100);
      if(n===3)check("El acorde táctil de tres conserva los tres colores",!(await read()).silver);
    }
    check("La cuarta tecla táctil platea el acorde",(await read()).silver>.60);
    await canvas.screenshot({path:path.join(output,"interferencia-plata.png")});
    await touch.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
    await page.waitForTimeout(2550);
    check("La plata se retira al soltar",!(await read()).silver);
    await page.getByRole("button",{name:"Conectar MIDI"}).click();
    // These arbitrary pitches share the bass patch in Interferencia. Press them
    // from high to low: the assignment still follows their original musical order.
    await midi(78,110);await midi(74,95);await midi(66,101);await midi(74,105,1);
    await page.waitForTimeout(480);
    check("Repetir una altura en otro canal MIDI cuenta una sola vez",!(await read()).silver);
    await midi(55,109);await page.waitForTimeout(650);
    check("Un acorde MIDI descendente y transportado activa las cuatro voces",(await read()).silver>.60);
    await midi(55,0);await page.waitForTimeout(2550);
    check("Al retirar el bajo quedan tres alturas y se apaga la plata",!(await read()).silver);
    await midi(78,0);await midi(74,0);await midi(74,0,1);await midi(66,0);
    await page.waitForTimeout(1800);
    for(const pitch of [50,55,62,69]) {await midi(pitch,110);await midi(pitch,0);await page.waitForTimeout(110);}
    await page.waitForTimeout(180);
    check("Un arpegio MIDI de cuatro alturas también platea la trama",(await read()).silver>.30);
    await page.getByRole("button",{name:"Pausar"}).tap();
    await page.getByRole("button",{name:"Reanudar"}).tap();
    await page.getByRole("combobox",{name:"Escena",exact:true}).selectOption({label:"45 · Despliegue"});
    await page.waitForTimeout(130);
    check("Volver al inicio limpia las voces futuras",!(await read()).silver && !(await read()).heads[2]);
    check("Cuatro pads dentro del ancho del teléfono",pads.every(p=>p.x>0 && p.x<393));
    check("Sin errores de página",errors.length===0);
  } finally {
    fs.writeFileSync(path.join(output,"voces.json"),JSON.stringify({checks,motion},null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
