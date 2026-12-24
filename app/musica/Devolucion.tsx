"use client";
import Script from "next/script";
import { useRef, useState } from "react";

export default function Devolucion({modulo}:{modulo:"piano"|"componer"}){
 const target=useRef<HTMLDivElement>(null);
 const [failed,setFailed]=useState(false);
 return <>
  <link rel="stylesheet" href="/aula.css"/>
  <div ref={target} id="devolucion"/>
  <Script src="/aula.js" onReady={()=>{
   const render=(window as Window & {utReview?:(box:HTMLElement,key:string)=>void}).utReview;
   if(target.current&&render)render(target.current,modulo);
   else setFailed(true);
  }} onError={()=>setFailed(true)}/>
  {failed&&<a href={"/carrera.html?m="+modulo+"&opinar=1"}>Contanos cómo te fue y abrí el módulo entero con seguimiento de 7 días</a>}
 </>;
}
