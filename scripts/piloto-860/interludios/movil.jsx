import React, {useEffect,useLayoutEffect,useRef,useState} from "react";
import {createRoot} from "react-dom";
import {InterludeWeave} from "./interlude-weave";
import {useWeaveGesture} from "./interlude-gesture";
import {useSceneSignals,ProjectionSignalContext} from "./projection-signals";
import {createSceneInstrument} from "./scene-instrument";
import {TempoProvider,useTempo} from "./tempo";
import {SHOW_SCORE,displaySceneNumber} from "./show-score";
import {GENERAL_TEMPO} from "./control-map";
import {monitorMidiInputs} from "./midi-inputs";
import {protectPeaks,SPEAKER_CEILING} from "./peak-protection";

const keys=[{note:45,name:"La2",key:"a"},{note:57,name:"La3",key:"s"},{note:64,name:"Mi4",key:"d"},{note:69,name:"La4",key:"f"}];
function App() {
  const [scene,setScene]=useState(46);
  const [cue,setCue]=useState(null);
  const [audio,setAudio]=useState(null);
  const [paused,setPaused]=useState(false);
  const [auto,setAuto]=useState(false);
  const [armed,setArmed]=useState(false);
  const [tuning,setTuning]=useState(440);
  const [volume,setVolume]=useState(45);
  const [midiState,setMidiState]=useState("");
  const [issue,setIssue]=useState("");
  const engine=useRef(null),pending=useRef(false),instrument=useRef(null);
  const attack=useRef({count:0,frequency:0,velocity:0}),meter=useRef(null),room=useRef(null);
  const attached=useRef(null), isAlive=useRef(true);
  const {bpm,clock,changeTempo}=useTempo(scene);
  const time=useRef({bpm,clock});
  time.current={bpm,clock};
  const current=SHOW_SCORE.find(row=>row.number===scene);
  const gesture=useWeaveGesture(cue ? scene : null,cue,paused,armed,audio?.bus ?? null);
  const signals=useSceneSignals(scene,audio?.ctx??null,cue?.beginsAt??0,paused,meter,room,attack,null,true,gesture);

  function restart(id) {
    instrument.current?.releaseAll();
    setScene(id);
    if (engine.current) setCue({context:engine.current.ctx,beginsAt:engine.current.ctx.currentTime});
  }
  useEffect(()=>{
    if (!auto || !cue || paused) return;
    const tick=window.setInterval(()=>{
      if (cue.context.currentTime-cue.beginsAt < current.seconds) return;
      if (scene<59) restart(scene+1);
      else {setAuto(false);void pauseSound();}
    },55);
    return ()=>clearInterval(tick);
  },[cue,scene,auto,paused,current.seconds]);
  useLayoutEffect(()=>{
    if(!audio || paused)return;
    const synth=createSceneInstrument(scene,audio.bus,tuning,()=>({bpm:time.current.bpm,origin:time.current.clock(audio.ctx)}),(hz,v)=>{
      attack.current={count:attack.current.count+1,frequency:hz,velocity:v};
    },gesture);
    instrument.current=synth;
    return ()=>{instrument.current=null;synth.close();};
  },[scene,audio,paused,tuning,gesture]);
  useEffect(()=>{
    if(audio)audio.master.gain.setTargetAtTime(volume/100,audio.ctx.currentTime,.035);
  },[audio,volume]);

  async function startSound(){
    if(pending.current)return;
    pending.current=true;
    try{
      let setup=engine.current;
      if(!setup){
        const Audio=window.AudioContext || window.webkitAudioContext;
        if(!Audio)throw Error("Este visor no ofrece Web Audio. Abrí el HTML con un navegador.");
        const ctx=new Audio(), bus=ctx.createGain(), analyser=ctx.createAnalyser(), master=ctx.createGain();
        analyser.fftSize=2048;master.gain.value=volume/100;
        bus.connect(analyser).connect(master);protectPeaks(master,SPEAKER_CEILING).connect(ctx.destination);
        setup={ctx,bus,master};engine.current=setup;meter.current=analyser;
      }
      await setup.ctx.resume();
      if(!isAlive.current)return;
      setIssue("");setAudio(setup);setPaused(false);
      if(!cue)setCue({context:setup.ctx,beginsAt:setup.ctx.currentTime});
    }catch(e){setIssue(e.message || "No se pudo iniciar el sonido.");}
    finally{pending.current=false;}
  }
  async function pauseSound(){
    const setup=engine.current;
    if (!setup || pending.current) return;
    pending.current=true;
    try{
      instrument.current?.releaseAll();setArmed(false);setPaused(true);
      await setup.ctx.suspend();
    }catch{setIssue("El navegador interrumpió el sonido.");}
    finally{pending.current=false;}
  }
  const clear=()=>instrument.current?.releaseAll();
  useEffect(()=>{
    function kb(e){
      const spec=keys.find(k=>k.key===e.key.toLowerCase());
      if(!spec || e.altKey || e.ctrlKey || e.metaKey)return;
      if(e.type==="keyup"){instrument.current?.release("key:"+spec.key);return;}
      if(e.repeat || ["INPUT","TEXTAREA"].includes(e.target?.tagName))return;
      e.preventDefault();instrument.current?.press("key:"+spec.key,spec.note,.8,keys.indexOf(spec));
    }
    window.addEventListener("keydown",kb);window.addEventListener("keyup",kb);
    window.addEventListener("blur",clear);
    const hide=()=>{if(document.hidden)clear();};
    document.addEventListener("visibilitychange",hide);
    return ()=>{
      isAlive.current=false;window.removeEventListener("keydown",kb);window.removeEventListener("keyup",kb);
      window.removeEventListener("blur",clear);document.removeEventListener("visibilitychange",hide);
      attached.current?.();if(engine.current)void engine.current.ctx.close();
    };
  },[]);
  async function connectMidi(){
    if(!navigator.requestMIDIAccess){setMidiState("Web MIDI no está disponible. Usá las tres teclas en pantalla.");return;}
    try {
      attached.current?.();attached.current=null;
      const access=await navigator.requestMIDIAccess({sysex:false});
      if(!isAlive.current)return;
      const ports=monitorMidiInputs(list=>{
        const n=list.filter(d=>d.status==="open").length;
        setMidiState(n ? (n===1 ? "1 entrada MIDI lista." : n+" entradas MIDI listas.") : "Con permiso. Conectá un teclado MIDI.");
      },(port,data)=>{
        const [status,note,value]=data;
        if((status>>4)!==8 && (status>>4)!==9)return;
        const id="midi:"+port.id+":"+(status&15)+":"+note;
        if((status>>4)===9 && value>0)instrument.current?.press(id,note,value/127);
        else instrument.current?.release(id);
      },id=>instrument.current?.releaseFrom("midi:"+id+":"));
      const refresh=()=>ports.refresh(access.inputs.values(),false);
      setMidiState("Con permiso. Conectá un teclado MIDI.");refresh();
      access.addEventListener("statechange",refresh);
      attached.current=()=>{access.removeEventListener("statechange",refresh);ports.close();};
    }catch{setMidiState("Sin permiso MIDI. Las teclas en pantalla siguen disponibles.");}
  }
  const active=!!audio && !paused;
  const transportLabel=!audio?"Activar sonido":paused?"Reanudar":"Pausar";
  return <main>
    <header><p>860 MULTIVERSOS</p><h1>Trama de los interludios</h1></header>
    <section className="frame" aria-label="Proyección">
      {cue ? <ProjectionSignalContext.Provider value={signals}><InterludeWeave scene={scene} cue={cue} seconds={current.seconds} paused={paused}/></ProjectionSignalContext.Provider> :
        <div className="start"><p>De Despliegue a Ascenso</p><button onClick={startSound}>Activar sonido</button></div>}
    </section>
    <div className="scene"><button aria-label="Escena anterior" disabled={scene===46} onClick={()=>restart(scene-1)}>‹</button>
      <label><span>Escena</span><select aria-label="Escena" value={scene} onChange={e=>restart(+e.target.value)}>{SHOW_SCORE.map(c=><option key={c.number} value={c.number}>{displaySceneNumber(c.number)} · {c.title}</option>)}</select></label>
      <button aria-label="Escena siguiente" disabled={scene===59} onClick={()=>restart(scene+1)}>›</button></div>
    <div className="pads" aria-label="Instrumento">{keys.map((k,i)=><button key={k.note} className={"pad p"+i} disabled={!active}
      aria-label={k.name} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);instrument.current?.press("touch:"+e.pointerId,k.note,.82,i);}}
      onLostPointerCapture={e=>instrument.current?.release("touch:"+e.pointerId)}
      onClick={e=>{if(e.detail===0){const id="activate:"+k.note;instrument.current?.press(id,k.note,.82,i);setTimeout(()=>instrument.current?.release(id),220);}}}>
      <strong>{k.name}</strong><small>{k.key.toUpperCase()}</small></button>)}</div>
    <p className="pad-help">Tocá cuatro alturas juntas o en arpegio para sumar la plata.</p>
    <div className="row">
      {audio && <button onClick={paused?startSound:pauseSound}>{transportLabel}</button>}
      <label className="check"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>Avance automático</label>
      <label className="check"><input type="checkbox" checked={armed} disabled={!active} onChange={e=>setArmed(e.target.checked)}/>Refuerzo de 333 Hz</label>
    </div>
    <div className="row settings">
      <label>BPM <input aria-label="BPM" type="number" min="1" max="240" value={bpm} onChange={e=>{if(e.target.value)changeTempo(GENERAL_TEMPO,+e.target.value,scene);}}/></label>
      <label>La4 <select aria-label="Afinación de La4" value={tuning} onChange={e=>setTuning(+e.target.value)}><option value="440">440 Hz</option><option value="444">444 Hz</option></select></label>
      <label>Volumen <input aria-label="Volumen" type="range" min="0" max="100" value={volume} onChange={e=>setVolume(+e.target.value)}/></label>
      <button onClick={connectMidi}>Conectar MIDI</button>
    </div>
    <p aria-live="polite" className="message">{issue || midiState}</p>
  </main>;
}
createRoot(document.getElementById("app")).render(<TempoProvider><App/></TempoProvider>);