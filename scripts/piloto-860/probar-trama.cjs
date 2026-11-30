const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");

const target = process.argv[2] || "http://127.0.0.1:3860/860-multiversos";
const portable = !target.startsWith("http");
const url = portable ? pathToFileURL(path.resolve(target)).href : target;
if (!portable && new URL(url).hostname !== "127.0.0.1") throw Error("Usar exclusivamente el servidor local.");
const out = path.resolve(process.argv[3] || "verificacion-860");
fs.mkdirSync(out, { recursive: true });

async function run() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge", headless: true, args: [
    "--mute-audio", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream",
    "--autoplay-policy=no-user-gesture-required"
  ] });
  const passed = [];
  let toneMeasurement;
  function check(name, value) { assert.ok(value, name); passed.push(name); console.log("OK", name); }
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    let lightCues = [], ballotCalls = [], ballotScene = null;
    const errors = [];
    await ctx.route("**/*", async route => {
      const req = route.request(), u = new URL(req.url());
      if (["file:","data:","blob:"].includes(u.protocol)) return route.continue();
      if (u.hostname !== "127.0.0.1") return route.abort();
      const data = req.method() === "POST" ? (() => { try { return req.postDataJSON() || {}; } catch {return {};} })() : {};
      if (u.pathname === "/api/860-luces") {
        if (data.action === "send") lightCues.push(data.scene);
        return route.fulfill({json: data.action === "create" ? {session:"local",sender:"cabina",receiver:"sala"} :
          {scene:data.scene,sequence:data.sequence}});
      }
      if (u.pathname === "/api/860-votos") {
        ballotCalls.push(data.action || "get");
        if (data.action === "create") return route.fulfill({json:{session:data.session,hostToken:data.hostToken}});
        if (data.action === "open") ballotScene = data.scene;
        return route.fulfill({json:{session:data.session || u.searchParams.get("session"),scene:ballotScene,open:ballotScene!==null,
          serverTime:new Date().toISOString(),closesAt:new Date(Date.now()+22000).toISOString(),total:0,winner:null,voted:false}});
      }
      if (u.pathname.startsWith("/api/")) return route.fulfill({json:{}});
      return route.continue();
    });
    await ctx.addInitScript(() => {
      if (location.pathname === "/860-multiversos")
        localStorage.setItem("860-multiversos:settings:v1:a4","444");
      window.ensayoSines = [];
      const edges = new WeakMap(), connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function(target,...ports) {
        if (this instanceof OscillatorNode && target instanceof GainNode) edges.set(this,target);
        return connect.call(this,target,...ports);
      };
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function(...args) {
        if (this.type==="sine" && Math.abs(this.frequency.value-333)<.0001 && edges.has(this)) {
          const meter=this.context.createAnalyser(); meter.fftSize=1024;
          const envelope=edges.get(this); envelope.connect(meter);
          const sample=new Float32Array(meter.fftSize);
          const probe={hz:this.frequency.value,peak:0,tail:0,age:0,ended:false};
          const begin=this.context.currentTime;
          window.ensayoSines.push(probe);
          const timer=setInterval(()=>{
            meter.getFloatTimeDomainData(sample);
            probe.tail=sample.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
            probe.peak=Math.max(probe.peak,probe.tail); probe.age=this.context.currentTime-begin;
          },20);
          this.addEventListener("ended",()=>{probe.ended=true;clearInterval(timer);meter.disconnect();});
        }
        return start.apply(this,args);
      };
      const clear = CanvasRenderingContext2D.prototype.clearRect;
      CanvasRenderingContext2D.prototype.clearRect = function(...args) {
        if (this.canvas.classList.contains("interlude-weave"))
          this.canvas.ensayoPaints = (this.canvas.ensayoPaints || 0) + 1;
        return clear.apply(this,args);
      };
      const input = {id:"keys-860",name:"Teclado de ensayo 860",manufacturer:"Ensayo",type:"input",state:"connected",connection:"open",
        onmidimessage:null,open:async()=>input,close:async()=>input};
      const access = { inputs:new Map([[input.id,input]]),outputs:new Map(),onstatechange:null };
      Object.defineProperty(navigator,"requestMIDIAccess",{configurable:true,value:async()=>access});
      window.ensayoNota = (note, velocity) => {
        if (!input.onmidimessage) return false;
        input.onmidimessage({data:Uint8Array.of(velocity?144:128,note,velocity),currentTarget:input,target:input});
        return true;
      };
    });
    const page = await ctx.newPage();
    page.on("pageerror", e => { errors.push(e.message); console.error("PAGE",e.message); });
    page.setDefaultTimeout(25000);
    await page.goto(url, { waitUntil:"domcontentloaded",timeout:180000 });
    const row = id => page.locator('.zero-scene[data-cue-id="'+id+'"]');
    const view = page.locator(".zero-stage");
    const canvas = view.locator("canvas.interlude-weave");
    const toggle = page.getByRole("switch",{name:"Trama de los interludios"});
    const step = async (id) => {
      await row(id).getByRole("button",{name:"Probar escena",exact:true}).click();
      await page.waitForFunction(n => document.querySelector('.zero-scene[data-cue-id="'+n+'"]')?.getAttribute("aria-current")==="step",id);
      if (id>=46 && id<=59 && await toggle.isChecked()) await canvas.waitFor();
    };
    async function colors() {
      return canvas.evaluate(c => {
        const {data}=c.getContext("2d").getImageData(0,0,c.width,c.height);
        let mint=0,blue=0,amber=0;
        for(let i=0;i<data.length;i+=4) {
          const r=data[i],g=data[i+1],b=data[i+2],a=data[i+3];
          if(a>110){
            if(g>r*1.25 && g>b*1.11) mint++;
            if(b>r*1.32 && b>g*1.17) blue++;
            if(r>g*1.18 && g>b*1.2) amber++;
          }
        }
        return {mint,blue,amber};
      });
    }
    const cap = name => view.screenshot({path:path.join(out,name+".png"),timeout:30000});
    const pause = page.getByRole("button",{name:"Pausar",exact:true});
    const next = page.getByRole("button",{name:"Escena siguiente",exact:true});
    const back = page.getByRole("button",{name:"Escena anterior",exact:true});
    async function midi(note, velocity) { return page.evaluate(([n,v])=>window.ensayoNota(n,v),[note,velocity]); }
    await row(46).waitFor();
    const settings=page.locator(".zero-player-settings");
    const summary=settings.locator(":scope > summary");
    const master=page.locator("#zero-master-volume");
    const list=page.locator(".zero-settings");
    const scrolls=()=>list.evaluate(el=>{
      const before=el.scrollTop;
      el.scrollTop=before>0 ? 0 : 100;
      const moved=el.scrollTop!==before;
      el.scrollTop=before;
      return moved && el.clientHeight>60;
    });
    check("Ajustes cerrado deja visibles el transporte y las escenas",!await master.isVisible() && await pause.isVisible() && await scrolls());
    await summary.click();
    const original=await master.inputValue();
    await master.focus(); await master.press(original==="0" ? "ArrowRight" : "ArrowLeft");
    const edited=await master.inputValue();
    await summary.click(); await summary.click();
    check("El máster conserva el ajuste al plegar",edited!==original && await master.inputValue()===edited);
    check("La lista también se desplaza con Ajustes abierto",await scrolls());
    check("Números de consola e IDs",await row(46).getAttribute("data-scene")==="45" && await row(60).getAttribute("data-scene")==="59");
    check("Trama habilitada en la copia de ensayo",await toggle.isChecked());
    if (portable) {
      await step(56); await page.waitForTimeout(350);
      const c=await colors();
      check("Partitura portátil con las tres capas",c.mint>50 && c.blue>50 && c.amber>50);
      const extra=page.getByRole("switch",{name:"Refuerzo de 333 Hz"});
      check("El piloto abre con el refuerzo apagado",!await extra.isChecked());
      await extra.check(); await midi(45,103); await midi(57,108); await midi(64,112); await midi(64,0); await midi(57,0); await midi(45,0);
      await page.waitForFunction(()=>window.ensayoSines[0]?.peak>.008);
      check("El seno opcional también suena en el piloto",await page.evaluate(()=>window.ensayoSines.length===1));
      await toggle.uncheck(); check("Comparación en la partitura portátil",await canvas.count()===0);
      await page.reload({waitUntil:"domcontentloaded",timeout:120000});
      await summary.click();
      check("Preferencia conservada en el piloto",!await toggle.isChecked());
    } else {
      // These edits are applied by the UI in this disposable browser context.
      async function seconds(id, n) {const field=row(id).locator('input[type="number"]').first(); await field.fill(String(n)); await field.press("Enter");}
      for (const id of [48,51,54,55,56,57,59,61,71,78,92]) await seconds(id,90);
      await seconds(46,2); await seconds(47,4);
      const lighting = page.locator("details.zero-lighting");
      await lighting.locator("summary").click();
      await lighting.getByRole("button",{name:/crear/i}).click();
      await lighting.getByRole("button",{name:"Enviar cambios de escena"}).click();
      await step(46);
      const handle = await canvas.elementHandle();
      await page.waitForFunction(()=>!!document.querySelector('.live-set[data-scene="47"]'),null,{timeout:18000});
      check("Avance automático 46→47 conserva el lienzo",await handle.evaluate(c=>c===document.querySelector(".interlude-weave")));
      await step(48);
      await midi(45,106);
      await page.waitForFunction(()=>document.querySelector('.zero-stage [data-source="piano"]')?.textContent.includes("111 Hz"));
      await page.waitForTimeout(250); await midi(45,0);
      const early=await colors();
      check("Primera etapa menta",early.mint>30 && early.blue<15 && early.amber<15);
      await cap("01-onda");
      async function anticipate(note, color) {
        await midi(note,108);
        for (let i=0;i<12 && (await colors())[color]<100;i++) await page.waitForTimeout(70);
        await midi(note,0);
        return (await colors())[color]>80;
      }
      const extra=page.getByRole("switch",{name:"Refuerzo de 333 Hz"});
      check("El refuerzo arranca apagado",!await extra.isChecked());
      check("Las notas adelantan azul y ámbar dentro de Espejo",await anticipate(57,"blue") && await anticipate(64,"amber"));
      check("Con el refuerzo apagado se toca sólo el instrumento",await page.evaluate(()=>window.ensayoSines.length===0));
      await step(46); await step(48); await extra.check();
      await midi(45,108); await page.waitForTimeout(240); await midi(57,108);
      await page.waitForFunction(()=>document.querySelector('.zero-stage [data-source="piano"]')?.textContent.includes("222 Hz"));
      await page.waitForTimeout(320);
      check("111 y 222 juntos mantienen en espera la tercera órbita y su seno",(await colors()).amber<15 && await page.evaluate(()=>!window.ensayoSines.length));
      await midi(64,112);
      for(let i=0;i<20 && (await colors()).amber<50;i++) await page.waitForTimeout(60);
      check("Un solo ataque abre ámbar y crea el seno a 333 Hz",(await colors()).amber>40 && await page.evaluate(()=>window.ensayoSines.length===1 && window.ensayoSines[0].hz===333));
      await midi(64,0); await midi(45,0); await midi(57,0);
      await page.waitForFunction(()=>window.ensayoSines[0]?.age>1);
      toneMeasurement=await page.evaluate(()=>{const {hz,peak,tail,age}=window.ensayoSines[0];return {hz,peak,tail,age};});
      check("La envolvente de 333 Hz queda por debajo de 0,025 y vuelve a silencio",toneMeasurement.peak>.008 && toneMeasurement.peak<=.0251 && toneMeasurement.tail<.0001);
      await midi(64,115); await page.waitForTimeout(90); await midi(64,0);
      await midi(64,105); await page.waitForTimeout(90); await midi(64,0);
      check("Los reataques reutilizan una sola voz",await page.evaluate(()=>window.ensayoSines.length===1));
      await extra.uncheck();
      await page.waitForFunction(()=>window.ensayoSines[0].ended);
      toneMeasurement.releasedAfterDisarm=true;
      check("El interruptor libera el oscilador",true);
      await step(46);
      await step(51); await midi(57,108); await page.waitForTimeout(350); await midi(57,0);
      const middle=await colors();
      check("La órbita azul entra con la onda presente",middle.mint>40 && middle.blue>50 && middle.amber<15);
      await cap("02-orbita");
      await step(54); await page.waitForTimeout(250);
      const slots=view.locator(".piano-voice-slots li");
      check("Cuatro casillas vacías al entrar",await slots.count()===4 && (await slots.allTextContents()).every(x=>!x));
      const pitches=[48,55,62,67,71];
      for (const pitch of pitches) await midi(pitch,98);
      await page.waitForFunction(()=>document.querySelectorAll(".piano-voice-slots [data-midi]").length===4);
      check("Tres alturas graves y el extremo agudo",JSON.stringify(await slots.evaluateAll(items=>items.map(x=>Number(x.dataset.midi))))==="[48,55,62,71]");
      const notation=page.getByRole("switch",{name:"Mostrar notas del piano"});
      const voices=page.getByLabel("Mostrar cuatro voces",{exact:true});
      await notation.check();
      check("Ambas vistas simultáneas",await view.locator(".piano-notation li").count()===5 && await slots.count()===4);
      await voices.uncheck();
      check("Notación independiente",await view.locator(".piano-notation li").count()===5 && await slots.count()===0);
      await voices.check(); await notation.uncheck();
      for (const pitch of pitches) await midi(pitch,0);
      await page.waitForFunction(()=>!document.querySelector(".piano-voice-slots [data-midi]"));
      check("Las casillas se vacían al soltar",await slots.count()===4);
      await toggle.uncheck();
      check("54 recupera el muaré y el visual resonante",await view.locator('[data-reference-scene="54"]').count()===1 && await view.locator('[data-resonant-scene="54"]').count()===1);
      await cap("03-anterior");
      await toggle.check(); await canvas.waitFor(); await page.waitForTimeout(250); await cap("03-trama-mismo-cue");
      await step(56);
      const tempos=page.locator(".scene-mixer-tools summary").filter({hasText:/^Grabación /});
      await tempos.click();
      const tempo=page.getByRole("spinbutton",{name:"BPM de escena",exact:true});
      await tempo.fill("127"); await tempo.press("Enter");
      await page.waitForFunction(()=>document.querySelector('.zero-stage [data-source="tempo"]')?.textContent.includes("127 BPM"));
      check("El reloj visual sigue los 127 BPM elegidos",await tempo.inputValue()==="127");
      await tempos.click();
      const sent=await midi(64,112);
      const piano=view.locator('[data-source="piano"]');
      await page.waitForFunction(()=>document.querySelector('.zero-stage [data-source="piano"]')?.getAttribute("data-active")==="true");
      check("MIDI llega por el instrumento y muestra su altura",sent && (await piano.innerText()).includes("Hz"));
      await midi(64,0); await page.waitForTimeout(300);
      const late=await colors();
      check("Menta, azul y ámbar conviven en la trama",late.mint>50 && late.blue>50 && late.amber>50);
      await cap("04-trama");
      const mixer=page.getByRole("region",{name:"Lupera de objetos sonoros"});
      await mixer.getByLabel("Matriz",{exact:true}).uncheck();
      await mixer.getByLabel("En vivo",{exact:true}).check();
      const record=mixer.getByRole("button",{name:"Grabar",exact:true});
      await record.focus(); await page.keyboard.down("Space"); await midi(57,110);
      await page.waitForTimeout(800); await midi(57,0); await page.keyboard.up("Space");
      const sample=mixer.getByRole("group",{name:"Sample 1",exact:true});
      await sample.waitFor(); check("Toma de S1 al BPM de escena",(await sample.innerText()).includes("127 BPM"));
      await sample.getByRole("button",{name:"Detener sample",exact:true}).click();
      await mixer.getByRole("button",{name:"Reproducir todos los loops",exact:true}).click();
      await toggle.uncheck(); await toggle.check();
      check("S1 sigue reproduciendo al comparar proyecciones",await sample.locator(".sample-wave:not([data-stopped])").count()>0);
      await sample.getByRole("button",{name:"Detener sample",exact:true}).click();
      await pause.click();
      await view.locator('.stimulus-bar[data-paused="true"]').waitFor();
      await page.waitForTimeout(500);
      const paints=await canvas.evaluate(c=>c.ensayoPaints);
      await canvas.evaluate(c=>{c.ensayoFrozen=c.getContext("2d").getImageData(0,0,c.width,c.height);});
      await page.waitForTimeout(350);
      const delta=await canvas.evaluate(c=>{
        const before=c.ensayoFrozen, after=c.getContext("2d").getImageData(0,0,c.width,c.height);
        if(before.width!==after.width || before.height!==after.height) return {resized:true};
        let count=0,maximum=0;
        for(let i=0;i<after.data.length;i++){const d=Math.abs(after.data[i]-before.data[i]); if(d>0) count++; maximum=Math.max(maximum,d);}
        return {paints:c.ensayoPaints, count, maximum};
      });
      console.log("Pausa",JSON.stringify({paints,...delta,dibujosNuevos:delta.paints-paints}));
      check("Pausa congela el dibujo",delta.paints===paints && delta.maximum<=2);
      await next.click(); await page.waitForFunction(()=>!!document.querySelector('.live-set[data-scene="57"]'));
      await back.click(); await page.waitForFunction(()=>!!document.querySelector('.live-set[data-scene="56"]'));
      await step(48); const rewound=await colors();
      check("Volver al comienzo retira las órbitas futuras",rewound.blue<15 && rewound.amber<15);
      await step(59);
      const play=page.locator(".zero-general-play button").first();
      if (await pause.isDisabled()) await play.click();
      await page.waitForTimeout(350); await extra.check();
      await page.reload({waitUntil:"domcontentloaded",timeout:120000});
      await row(59).waitFor();
      await summary.click();
      check("F5 recupera Ascenso",await row(59).getAttribute("data-recovered")==="true" || await row(59).getAttribute("aria-current")==="step");
      const restore=page.locator('.zero-general-play button').first();
      await restore.click();
      await canvas.waitFor(); await page.waitForTimeout(250);
      check("Ascenso reconstruye las tres capas en frío",(await colors()).amber>50);
      await cap("05-ascenso");
      check("Recargar desarma el refuerzo",!await extra.isChecked());
      await lighting.locator("summary").click();
      await lighting.getByRole("button",{name:/crear/i}).click();
      await lighting.getByRole("button",{name:"Enviar cambios de escena"}).click();
      check("Lupera accesible en el tramo",await page.getByRole("region",{name:"Lupera de objetos sonoros"}).count()===1);
      await extra.check(); await midi(45,103); await midi(57,108); await midi(64,112);
      await page.waitForFunction(()=>window.ensayoSines[0]?.peak>.008);
      await next.click(); await view.locator('[data-reference-scene="60"]').waitFor();
      await midi(64,0); await midi(57,0); await midi(45,0); await page.waitForFunction(()=>window.ensayoSines[0]?.ended);
      check("La salida 59→60 libera la voz de 333 Hz",true);
      check("Entrada original de Primera voluntad",await canvas.count()===0 && await extra.count()===0);
      await back.click(); await canvas.waitFor();
      check("Al volver desde Primera voluntad el refuerzo sigue apagado",!await extra.isChecked());
      await next.click(); await view.locator('[data-reference-scene="60"]').waitFor();
      await next.click(); await row(61).waitFor();
      await page.waitForFunction(()=>document.querySelector('.zero-scene[data-cue-id="61"]')?.getAttribute("aria-current")==="step");
      await page.waitForFunction(()=>document.querySelector('.zero-stage video')?.srcObject instanceof MediaStream ||
         Array.from(document.querySelectorAll('input[role="switch"]')).some(el=>el.closest('label')?.textContent.includes('Mostrar cámara') && el.checked));
      check("La entrada de público activa cámara",await page.getByRole("switch",{name:"Mostrar cámara"}).isChecked());
      await page.getByRole("switch",{name:"Mostrar cámara"}).uncheck();
      await step(71); check("El bajo rodante conserva la familia psy",await view.locator('.live-set[data-family="psy"][data-scene="71"]').count()===1 && await canvas.count()===0);
      await step(78); check("El lead conserva su visual resonante",await view.locator('[data-resonant-scene="78"]').count()===1);
      check("La cabina recibe IDs visibles al cambiar de cue",lightCues.includes(45) && lightCues.includes(46) && lightCues.includes(55) && lightCues.includes(59) && lightCues.includes(60));
      check("Los interludios no abren votación",ballotCalls.length===0);
      await step(92);
      const voter=view.locator('a[href*="/860-multiversos/votar?s="]').first();
      await voter.waitFor({state:"attached"});
      await page.waitForFunction(()=>document.querySelector('img[src*="/votar/qr"]')?.naturalWidth>0,null,{timeout:60000});
      check("La coda abre el enlace de sala y dibuja su QR",await view.locator('img[src*="/votar/qr"]').count()>0 && ballotCalls.includes("open"));
      for(let id=45;id<=60;id++) await seconds(id,1);
      const index=lightCues.length;
      await step(45);
      await page.waitForFunction(()=>document.querySelector('.zero-scene[data-cue-id="61"]')?.getAttribute("aria-current")==="step",null,{timeout:60000});
      for(let n=0;n<20 && lightCues.at(-1)!==60;n++) await page.waitForTimeout(100);
      check("Pasada automática 45→61 envía las 17 señales visibles en orden",
        JSON.stringify(lightCues.slice(index))===JSON.stringify(Array.from({length:17},(_,i)=>44+i)));
    }
    check("Sin excepciones de página",errors.length===0);
    fs.writeFileSync(path.join(out,portable?"piloto.json":"ruta.json"),JSON.stringify({passed,lightCues,ballotCalls,toneMeasurement},null,2));
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
