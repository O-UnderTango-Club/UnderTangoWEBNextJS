"use client";
import {useRef,useState} from "react";
const names=["Mi","Fa","Sol","La","Si","Do","Re","Mi","Fa"];
const exercises=[0,2,4,1,3,5,6,8,7];
const options=["Do","Re","Mi","Fa","Sol","La","Si"];
function track(detail:string){document.dispatchEvent(new CustomEvent("ut:shop",{detail}));}
const button={padding:"11px 16px",borderRadius:10,border:"1px solid #6b937e",background:"#243b30",color:"#f5f4ec",fontSize:16,fontWeight:700,cursor:"pointer"};
export default function Notation(){
  const [index,setIndex]=useState(0),[attempts,setAttempts]=useState(0),[hint,setHint]=useState(false),[message,setMessage]=useState("Elegí el nombre de la nota."),[finished,setFinished]=useState(false);
  const started=useRef(false), locked=useRef(false);
  const [answered,setAnswered]=useState(false);
  const position=exercises[index], answer=names[position];
  function choice(name:string){
    if(locked.current||finished)return;
    if(!started.current){started.current=true;track("lectura_start");}
    setAttempts(n=>n+1);
    if(name===answer){track("lectura_step_"+(index+1));locked.current=true;setAnswered(true);setMessage("¡Correcto! Es "+answer+".");}
    else{track("lectura_error");setHint(true);setMessage("Todavía no. Usá la pista y probá otra vez.");}
  }
  function next(){
    if(!locked.current)return;
    locked.current=false;setAnswered(false);setHint(false);
    if(index===exercises.length-1){setFinished(true);track("lectura_finish");}
    else{setIndex(n=>n+1);setMessage("Elegí el nombre de la nota.");}
  }
  function reset(){started.current=false;locked.current=false;setIndex(0);setAttempts(0);setHint(false);setAnswered(false);setFinished(false);setMessage("Elegí el nombre de la nota.");}
  const correct=finished?exercises.length:index+(answered?1:0);
  return <section id="lectura" aria-labelledby="lectura-titulo" style={{background:"#172b24",border:"1px solid #42614f",borderRadius:18,padding:"clamp(16px,3vw,30px)",margin:"24px 0",scrollMarginTop:100}}>
    <div style={{fontSize:14,color:"#b8dfc7"}}>Práctica 1 · Lectura de partituras</div>
    <h2 id="lectura-titulo" style={{fontSize:"clamp(24px,3.5vw,35px)",margin:"6px 0 9px"}}>¿Qué nota estás viendo?</h2>
    <p style={{color:"#d9e6dd"}}>En clave de sol, la línea inferior es Mi. Subí alternando línea y espacio: Mi, Fa, Sol, La, Si, Do, Re, Mi, Fa. No hace falta saberlo de memoria: podés consultar la pista.</p>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,margin:"15px 0"}}><span>{correct} de {exercises.length} notas</span><progress aria-label="Notas reconocidas" max={exercises.length} value={correct} style={{width:"55%",accentColor:"#a6f1ce"}}/></div>
    {!finished?<><div role="img" aria-label={"Pentagrama en clave de sol, nota en "+(position%2===0?"línea "+(position/2+1):"espacio "+((position+1)/2))+" desde abajo"} style={{height:176,position:"relative",background:"#f6f3e9",borderRadius:12,overflow:"hidden",color:"#17231c",maxWidth:620,margin:"12px auto 18px"}}>
      {[0,1,2,3,4].map(i=><span key={i} style={{position:"absolute",top:35+20*i,left:"7%",right:"7%",height:1.5,background:"#34463b"}}/>)}
      <span aria-hidden="true" style={{position:"absolute",left:"10%",top:35,fontSize:92,lineHeight:1.2,fontFamily:"serif"}}>𝄞</span>
      <span aria-hidden="true" style={{position:"absolute",left:"57%",top:115-position*10-6,width:22,height:14,background:"#17231c",borderRadius:"50%",transform:"rotate(-18deg)"}}/>
      <span aria-hidden="true" style={{position:"absolute",left:position<4?"calc(57% + 20px)":"57%",top:position<4?115-position*10-37:115-position*10,height:38,width:2,background:"#17231c"}}/>
    </div>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"center"}}>{options.map(name=><button type="button" key={name} disabled={answered} style={{...button,background:answered&&name===answer?"#a6f1ce":button.background,color:answered&&name===answer?"#102b20":button.color,flex:"1 0 60px"}} onClick={()=>choice(name)}>{name}</button>)}</div>
    <p role="status" style={{color:"#b4efd2",fontWeight:700}}>{message}</p>
    {hint&&<p style={{color:"#f8e5ae"}}>Desde abajo: líneas Mi, Sol, Si, Re, Fa. Espacios Fa, La, Do, Mi. La nota está en {position%2===0?"la línea "+(position/2+1):"el espacio "+((position+1)/2)}.</p>}
    {!answered?<button type="button" onClick={()=>setHint(x=>!x)} style={button}>{hint?"Ocultar pista":"Ver pista"}</button>:<button type="button" onClick={next} style={{...button,background:"#a6f1ce",color:"#102b20"}}>{index===exercises.length-1?"Ver resultado":"Siguiente nota"}</button>}
    </>:<div style={{padding:"15px 0"}}><h3 style={{fontSize:25}}>¡Reconociste las nueve posiciones!</h3><p>Completaste {exercises.length} notas en {attempts} intentos. Repetí mañana y compará: el objetivo es reconocerlas con menos intentos, sin depender de la pista.</p><button style={button} onClick={reset}>Practicar otra vez</button>
      <div style={{borderTop:"1px solid #42614f",marginTop:24,paddingTop:18}}><h3 style={{fontSize:20}}>¿Te sirvió? Ayudanos a crear más ejercicios.</h3><p>Si querés, podés hacer un aporte voluntario en Ko-fi. No es obligatorio ni compra un curso; las próximas prácticas están en desarrollo.</p><a data-undertango-event="subintent_click" data-undertango-subintent="lectura_aporte_kofi" data-undertango-destination="ko-fi.com/pablocieslik" href="https://ko-fi.com/pablocieslik" target="_blank" rel="noopener noreferrer" style={{display:"inline-block",background:"#a6f1ce",color:"#102b20",fontWeight:700,textDecoration:"none",padding:"12px 18px",borderRadius:9}}>Ver opciones de aporte</a></div>
    </div>}
  </section>;
}
