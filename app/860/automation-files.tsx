"use client";
import {useEffect,useRef,useState} from "react";
import {activeCount,hasVolumes,applyVolumes,currentValues, assignmentCount, fileIsActive, importMap, releaseMap, JOURNAL_KEY, boothKey} from "./control-map";

import {CONTROL_FORMAT,parseControlFile,isControlSetting,describeControls} from "../860-multiversos/control-map";
import type {MidiDevice} from "../860-multiversos/midi-inputs";
type Ports={devices:MidiDevice[]; connect:()=>Promise<void>; connection:string; signal:string};
export function AutomationFiles({devices,connect,connection,signal}:Ports){
  const [requested,request]=useState(false);
  const [volumes,setVolumes]=useState(false);
  const live=devices.filter(d=>d.status==="open");
  const pending=connection==="checking";
  const port=live.find(d=>/W-FADER/i.test(d.name))??live[0];
  useEffect(()=>{
    const show=()=>setN(activeCount());
    show();
    window.addEventListener("860:partitura:contar",show);
    return ()=>window.removeEventListener("860:partitura:contar",show);
  },[]);
  function download(){
    try{
      const controls:Record<string,unknown>={ccMap:{}};
      const settings:Record<string,unknown>={};
      for(const [name,value] of currentValues){
        if(isControlSetting(name)) controls[name]=value;
        else settings[name]=value;
      }
      const map=parseControlFile(JSON.stringify({format:CONTROL_FORMAT,settings:controls})).settings;
      const text=JSON.stringify({format:"undertango-860/automatizaciones-v1",settings,controls:{
        format:CONTROL_FORMAT,fecha:new Date().toISOString(),settings:map,asignaciones:describeControls(map),historial:[]
      }},null,2);
      const url=URL.createObjectURL(new Blob([text],{type:"application/json"}));
      const link=document.createElement("a");
      link.href=url;link.download="Automatizaciones-860.json";link.click();
      window.setTimeout(()=>URL.revokeObjectURL(url),1500);
      setError("");
    }catch{setError("No se pudo exportar el mapa actual.");}
  }

  const picker=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [n,setN]=useState(assignmentCount);
  const [file,setFile]=useState(fileIsActive);
  useEffect(()=>{
    const sync=(e:StorageEvent)=>{
      if(!fileIsActive()&&(!e.key||e.key===JOURNAL_KEY||e.key.startsWith(boothKey(""))))setN(assignmentCount());
    };
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[]);
  async function load(input:File){
    setBusy(true);setError("");
    try {
      if(!input.size || input.size>8*1024*1024)throw Error("Elegí una copia de 860 de hasta 8 MB.");
      const raw=await input.text();
      const count=importMap(raw);
      setN(count);setFile(true);setVolumes(false);
    }catch(e){
      setError(e instanceof Error && !(e instanceof SyntaxError || e instanceof TypeError)
        ? e.message : "No pude leer esa copia. Elegí Automatizaciones-860.json.");
    }finally{setBusy(false);}
  }
  return <div id="archivo8602">
    <button type="button" onClick={download}>Exportar automatizaciones</button>
    <input type="file" hidden id="entrada8602" accept=".json,application/json" ref={picker}
      onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value="";if(f)void load(f);}}/>
    <button type="button" id="cargar8602" disabled={busy} onClick={()=>picker.current?.click()}
      title="Usar el mapa MIDI de Automatizaciones-860.json en esta pestaña sin modificar el respaldo">Anexar automatizaciones</button>
    <div className="mapa-resumen">
      <span id="estado8602" role="status">{busy?"Leyendo archivo…":(file?"Archivo":"Perfil local")+" · "+n+(n===1?" asignación MIDI":" asignaciones MIDI")}</span>
      {file&&<button type="button" id="volver8602" disabled={busy} onClick={()=>{
        releaseMap();setFile(false);setError("");setN(assignmentCount());
      }}>Quitar archivo</button>}
    </div>
    {(file||n>0)&&<div className="mapa-resumen" id="midi860">
      <button type="button" id="abrirmidi860" disabled={pending} onClick={()=>{request(true);void connect();}}>
        {pending?"Buscando MIDI…":port?"Actualizar MIDI":"Conectar MIDI"}
      </button>
      <span role="status">{port? live.map(d=>d.name+" · "+(d.signal||"abierto, mové el fader")).join(" / "):
        connection==="blocked"?"Permiso MIDI bloqueado. Habilitalo en Chrome y volvé a conectar.":
        connection==="unavailable"?"MIDI no disponible en este navegador.":
        pending?"Buscando entradas…":requested?"Sin entradas abiertas. Revisá el cable y volvé a conectar.":"MIDI sin conectar. Conectalo desde una sola pestaña."}</span>
      {port&&signal&&<output>{signal}</output>}
    </div>}
    {file&&<small>Mapa MIDI activo en esta pestaña hasta recargar. Los ajustes de la obra se conservan.</small>}
    {file&&hasVolumes()&&<button id="ajustes860" type="button" disabled={volumes} onClick={()=>{applyVolumes();setVolumes(true);}}>
      {volumes?"Volúmenes aplicados":"Aplicar también los volúmenes del archivo"}
    </button>}
    {error&&<p role="alert">{error} Se mantiene el mapa anterior.</p>}
  </div>;
}

