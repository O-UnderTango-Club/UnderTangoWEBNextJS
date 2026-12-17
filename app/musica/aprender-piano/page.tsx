import type { Metadata } from "next";
import Header from "../../components/header";
import Footer from "../../components/footer";
import MusicHelp from "../MusicHelp";
import Piano from "./Piano";
import Notation from "./Notation";
import PianoEcho from "./PianoEcho";

export const metadata: Metadata = {
  title: "Aprendé a leer partituras y tocá piano | Pablo Cieslik",
  description: "Practicá lectura de partituras y tus primeras notas, sin cronómetro. Ejercicios interactivos gratuitos para comenzar a leer música, sin instrumento ni registro.",
  alternates: {canonical:"/musica/aprender-piano"},
  openGraph:{title:"Aprendé a leer partituras y tocá piano",description:"Ejercicios de música gratuitos, desde cero y a tu ritmo.",url:"/musica/aprender-piano",images:[{url:"/musica/portadas/piano-v1",width:1200,height:630,alt:"Aprendé a leer partituras. Desde cero. Con Pablo Cieslik."}]},
  twitter:{card:"summary_large_image",title:"Aprendé a leer partituras y tocá piano",description:"Ejercicios de música gratuitos, desde cero y a tu ritmo.",images:["/musica/portadas/piano-v1"]},
};
export default function Page(){
  return <><Header/><main className="ut-music-learning" lang="es-AR" style={{background:"radial-gradient(ellipse at top,#244938,#111c17 48%,#0a100d)",color:"#f5f3ec",minHeight:"90vh",padding:"clamp(110px,14vw,155px) 5% 70px",fontFamily:"var(--font-undertango-sans),Arial,sans-serif",lineHeight:1.6}}>
    <div style={{maxWidth:920,margin:"0 auto"}}>
      <style>{".ut-music-learning section{opacity:1!important;transform:none!important;visibility:visible!important}"}</style>
      <div style={{maxWidth:730,marginBottom:32}}>
        <p style={{color:"#a6e4c3",fontSize:14,letterSpacing:".08em"}}>Ø UnderTango Club · Formación musical</p>
        <h1 style={{fontSize:"clamp(2.5rem,6vw,4.5rem)",lineHeight:1.08,fontWeight:400,margin:"12px 0"}}>Empezá a leer partituras en 7 días.</h1>
        <p style={{fontSize:"clamp(1rem,2.3vw,1.3rem)",color:"#c9ddcf"}}>Un objetivo concreto: reconocer las notas de la clave de sol, relacionarlas con el teclado y ganar fluidez practicando un rato cada día. Empezá gratis, sin necesidad de tener un instrumento.</p>
      </div>
      <div style={{background:"#182c22",borderLeft:"3px solid #a6f1ce",borderRadius:8,padding:"14px 18px",marginBottom:24}}><strong>Pablo Cieslik</strong> · Compositor, pianista y docente. Director de Ø UnderTango Club. <a href="/pablo-cieslik" style={{color:"#a6f1ce"}}>Conocé mi trabajo</a>. <a href="#ayuda-musical" style={{color:"#a6f1ce",marginLeft:8}}>¿Dudas? WhatsApp</a></div>
      <p style={{color:"#a8c4b4",fontSize:13,marginBottom:16}}>Para mejorar los ejercicios, registramos estadísticas de uso con un identificador de visita: tiempo con la página visible, avance y clics. No grabamos tu pantalla, audio ni respuestas textuales. Respetamos Global Privacy Control y Do Not Track.</p>
      <a href="#eco-piano" style={{display:"inline-block",color:"#102b20",background:"#a6f1ce",fontWeight:700,padding:"10px 16px",borderRadius:8,textDecoration:"none",marginBottom:18}}>¿Tenés un piano? Probá el eco de las cinco teclas</a>
      <Notation/>
      <Piano/>
      <PianoEcho/>
      <MusicHelp topic="piano"/>
      <div style={{margin:"24px 0",padding:"18px",border:"1px solid #456453",borderRadius:12,color:"#c9ddcf"}}><strong>¿Querés usar esas notas para crear música?</strong><p style={{margin:"6px 0 10px"}}>Inventá tu primera melodía y convertí una pequeña idea en una composición.</p><a data-undertango-event="subintent_click" data-undertango-subintent="piano_to_compose" data-undertango-destination="/musica/componer-sin-instrumentos" href="/musica/componer-sin-instrumentos" style={{color:"#a6f1ce",fontWeight:700}}>Componé sin instrumentos · gratis</a></div>
      <section style={{borderTop:"1px solid #456453",paddingTop:24,marginTop:30}}>
        <h2 style={{fontSize:26}}>¿Qué te gustaría aprender después?</h2>
        <p style={{color:"#c9ddcf"}}>Estamos creando más material. Contanos por correo si te interesa el piano, leer música, los acordes o entrenar el oído.</p>
        <a data-undertango-event="subintent_click" data-undertango-subintent="piano_interest_email" data-undertango-destination="music_feedback" href="mailto:undertangoclub@gmail.com?subject=Aprender%20m%C3%BAsica%20y%20piano&body=Hola%2C%20prob%C3%A9%20los%20ejercicios.%20Me%20gustar%C3%ADa%20aprender%3A%20" style={{display:"inline-block",background:"#a6f1ce",color:"#102b20",padding:"12px 18px",borderRadius:8,textDecoration:"none",fontWeight:700}}>Contanos qué querés aprender</a>
      </section>
    </div>
  </main><Footer/></>;
}
