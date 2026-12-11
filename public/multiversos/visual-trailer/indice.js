import { Geometria860,clip } from './geometria.js';
import { Senal860 } from './senal.js';
import { FormasTratamiento } from './tratamiento-o.js';
import { Optica860,cargarRecursos } from './optica.js';
export { Senal860 };
const pool=new Map();
function recursos(url){
 const key=url.href;if(!pool.has(key))pool.set(key,cargarRecursos(url).catch(e=>{pool.delete(key);throw e;}));
 return pool.get(key);
}
export async function crearEscena860(canvas,options={}){
 const clock=options.clock??(()=>performance.now()/1000);
 const base=new URL(options.recursos??'./recursos/',import.meta.url);
 const data=await recursos(base);
 const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:true,powerPreference:'high-performance'});
 if(!gl)throw new Error('La escena necesita un canvas WebGL2 propio');
 const forms=options.variante ? new FormasTratamiento(options.variante,options.movimientoReducido) : new Geometria860(data);
 const input=new Senal860(clock);
 let gpu=new Optica860(gl,data,options);
 let frameId=0,running=false,lost=false,disposed=false,previous=null,age=0,phase=0,position=0,target=null;
 const maxPixels=options.maxPixels??1350000,pixelRatio=options.pixelRatio??Math.min(devicePixelRatio||1,1.5);
 function render(time=clock(),loopBands){
  if(disposed||lost||gl.isContextLost())return;
  if(!Number.isFinite(time))throw new Error('El reloj debe entregar segundos monotónicos');
  const dt=previous==null?0:clip(time-previous,0,.12);previous=time;age+=dt;
  input.sample(time);input.advance(time);
  const sustained=Math.max(...input.bands);
  input.energy*=Math.exp(-dt*1.2);
  if(target===null){
   phase=(phase+dt*(.037*input.energy+.011*sustained))%2;
   position=phase<=1?phase:2-phase;
  }else position+=(target-position)*(1-Math.exp(-dt*3.6));
  const box=canvas.getBoundingClientRect(),width=box.width||canvas.width||1,height=box.height||canvas.height||1;
  const ratio=Math.min(pixelRatio,Math.sqrt(maxPixels/(width*height)));
  const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  forms.update(position,age,time,input,loopBands);gpu.frame(forms,position,age,w,h);
 }
 function tick(){if(!running||disposed)return;render();if(running)frameId=requestAnimationFrame(tick);}
 function start(){if(disposed||running)return;running=true;previous=null;frameId=requestAnimationFrame(tick);}
 function pause(){running=false;if(frameId)cancelAnimationFrame(frameId);frameId=0;previous=null;}
 function setProgress(value,{inmediato=false}={}){
  if(value==null){target=null;phase=position;return;}
  if(!Number.isFinite(value))throw new Error('El progreso debe estar entre cero y uno');
  target=clip(value,0,1);if(inmediato)position=target;
 }
 function onLost(e){e.preventDefault();lost=true;previous=null;}
 function onRestored(){if(disposed)return;gpu=new Optica860(gl,data,options);lost=false;previous=null;}
 canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
 function dispose(){
  if(disposed)return;pause();disposed=true;input.dispose();
  canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
  if(!gl.isContextLost())gpu.dispose();
 }
 function setTreatment(name,time=clock()){
  if(forms instanceof FormasTratamiento)forms.setTreatment(name,time);
 }
 const api={input,render,start,pause,setProgress,setTreatment,dispose,get progress(){return position;}};
 if(options.autoStart!==false)start();return api;
}
