"use client";
import {useEffect,useRef,useState} from "react";
import {assignmentCount, fileIsActive, importMap, releaseMap, JOURNAL_KEY, boothKey} from "./control-map";

export function PilotAutomation(){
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
      setN(count);setFile(true);
    }catch(e){
      setError(e instanceof Error && !(e instanceof SyntaxError || e instanceof TypeError)
        ? e.message : "No pude leer esa copia. Elegí Automatizaciones-860.json.");
    }finally{setBusy(false);}
  }
  return <div id="archivo8602">
    <input type="file" hidden id="entrada8602" accept=".json,application/json" ref={picker}
      onChange={e=>{const f=e.currentTarget.files?.[0];e.currentTarget.value="";if(f)void load(f);}}/>
    <button type="button" id="cargar8602" disabled={busy} onClick={()=>picker.current?.click()}
      title="Usar el mapa MIDI de Automatizaciones-860.json en esta pestaña sin modificar 860">Cargar automatizaciones de 860</button>
    <div className="mapa-resumen">
      <span id="estado8602" role="status">{busy?"Leyendo archivo…":(file?"Archivo":"Perfil local")+" · "+n+(n===1?" asignación MIDI":" asignaciones MIDI")}</span>
      {file&&<button type="button" id="volver8602" disabled={busy} onClick={()=>{
        releaseMap();setFile(false);setError("");setN(assignmentCount());
      }}>Quitar archivo</button>}
    </div>
    {file&&<small>Solo en esta pestaña hasta recargar. 860 queda intacto.</small>}
    {error&&<p role="alert">{error} Se mantiene el mapa anterior.</p>}
  </div>;
}

