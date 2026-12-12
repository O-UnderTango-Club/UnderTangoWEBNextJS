"use client";
import "./ensayo.css";
import dynamic from "next/dynamic";
const Partitura=dynamic(async()=>{
  const [module,controls]=await Promise.all([import("./partitura"),import("./control-map")]);
  await controls.loadLocalBackup();
  return module.default;
},{ssr:false,loading:()=> <p>Cargando el ensayo de 860…</p>});
export default function Ensayo(){
  return <div id="piloto860"><Partitura/></div>;
}
