"use client";
import "./ensayo.css";
import dynamic from "next/dynamic";
const Partitura=dynamic(()=>import("./partitura"),{ssr:false,loading:()=> <p>Cargando el ensayo de 860…</p>});
export default function Ensayo(){
  return <div id="piloto860"><Partitura/></div>;
}
