const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {createRequire}=require("node:module");
const work=path.resolve(__dirname,"../../.."), req=createRequire(path.join(work,"package.json"));
if(!process.argv[2]) throw Error("Indicá la carpeta de salida del piloto.");
const output=path.resolve(process.argv[2]);
fs.mkdirSync(output,{recursive:true});
const ts=req("typescript"),route=path.join(work,"app","860-multiversos");
const read=p=>fs.readFileSync(p,"utf8");
const transpile=(src,file)=>ts.transpileModule(src,{fileName:file,compilerOptions:{
  allowJs:true,jsx:ts.JsxEmit.React,esModuleInterop:true,target:ts.ScriptTarget.ES2021,module:ts.ModuleKind.CommonJS
}}).outputText;
const score={exports:{}};
vm.runInNewContext(transpile(read(path.join(route,"show-score.ts")),"show-score.ts"),{exports:score.exports,module:score});
const montage=score.exports.SHOW_SCORE.filter(c=>c.number>=46 && c.number<=59);
if(montage.length!==14)throw Error("Se esperaban catorce escenas de ensayo.");
const terms=["GENERAL_TEMPO","SCENE_TEMPO","DJ_TEMPO","LOOP_TEMPO"];
const map=read(path.join(route,"control-map.ts"));
const defines={};
for(const name of terms){
 const hit=map.match(new RegExp('export const '+name+' = "([^"]+)"'));
 if(!hit)throw Error("Falta el control "+name);
 defines[name]=hit[1];
}
const pkg=n=>path.dirname(req.resolve(n+"/package.json"));
const modules={};
for(const file of ["frequency-tuning.ts","extended-scenes.ts","scene-instrument.ts","interlude-gesture.ts","interlude-weave.tsx","projection-signals.ts","tempo.tsx","midi-inputs.ts","peak-protection.ts"]){
 const code=(file.endsWith(".tsx")?'import React from "react";\n':'')+read(path.join(route,file));
 modules[file.split(".")[0]]=transpile(code,file);
}
const reduced={TEMPERAMENT_SCENE:score.exports.TEMPERAMENT_SCENE,SHOW_SCORE:montage.map(({number,title,seconds})=>({number,title,seconds})),
 SHOW_INTERLUDES:Object.fromEntries(montage.map(c=>[c.number,c.title])),SHOW_EXTENDED_SECONDS:Object.fromEntries(montage.map(c=>[c.number,c.seconds]))};
modules["show-score"]='Object.assign(exports,'+JSON.stringify(reduced)+');exports.displaySceneNumber=id=>id-'+(montage[0].number-score.exports.displaySceneNumber(montage[0].number))+';';
modules["control-map"]='Object.assign(exports,'+JSON.stringify(defines)+');';
modules["saved-setting"]='exports.useSavedSetting=(_name,initial)=>require("react").useState(initial);';
modules["player"]=transpile(read(path.join(__dirname,"movil.jsx")),"movil.jsx");
function boot(factories){
 const cache={react:React,"react-dom":ReactDOM};
 function load(id){
   id=id.replace(/^\.\//,"");
   if(cache[id])return cache[id];
   const exp=cache[id]={};
   if(!factories[id])throw Error("Módulo ausente: "+id);
   factories[id](exp,{exports:exp},load);
   return exp;
 }
 load("player");
}
const body='('+boot.toString()+')({'+Object.entries(modules).map(([id,code])=>JSON.stringify(id)+':function(exports,module,require){\n'+code+'\n}').join(',\n')+'})';
const scripts=[read(path.join(pkg("react"),"umd/react.production.min.js")),read(path.join(pkg("react-dom"),"umd/react-dom.production.min.js")),body];
const html='<!doctype html><html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; base-uri \'none\'; form-action \'none\'"><link rel="icon" href="data:,"><title>860 · Trama de los interludios</title><style>'+read(path.join(__dirname,"movil.css"))+'</style></head><body><div id="app"></div><noscript>Para tocar el ensayo, abrí este archivo en un navegador con JavaScript.</noscript>'+scripts.map(js=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>').join('')+'</body></html>';
const dest=path.join(output,"Interludios-860.html");
fs.writeFileSync(dest,html);
const licenses=["react","react-dom"].map(n=>n+"\n"+read(path.join(pkg(n),"LICENSE"))).join("\n\n");
fs.writeFileSync(path.join(output,"Licencias.txt"),licenses);
console.log(montage.length+" escenas, "+Buffer.byteLength(html)+" bytes, sin recursos audiovisuales.");