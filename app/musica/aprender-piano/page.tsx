import type { Metadata } from "next";
import Header from "../../components/header";
import Footer from "../../components/footer";
import Pulso from "../../tienda/Pulso";
import Piano from "./Piano";

export const metadata: Metadata = {
  title: "Aprendé música y piano desde cero | Ø UnderTango Club",
  description: "Dos prácticas interactivas y gratuitas para empezar a desarrollar tu oído, tu pulso y tocar tus primeras notas. Sin instrumento ni registro.",
  alternates: {canonical:"/musica/aprender-piano"},
};
export default function Page(){
  return <><Header/><main lang="es-AR" style={{background:"radial-gradient(ellipse at top,#244938,#111c17 48%,#0a100d)",color:"#f5f3ec",minHeight:"90vh",padding:"clamp(110px,14vw,155px) 5% 70px",fontFamily:"var(--font-undertango-sans),Arial,sans-serif",lineHeight:1.6}}>
    <div style={{maxWidth:920,margin:"0 auto"}}>
      <div style={{maxWidth:730,marginBottom:32}}>
        <p style={{color:"#a6e4c3",fontSize:14,letterSpacing:".08em"}}>Ø UnderTango Club · Formación musical</p>
        <h1 style={{fontSize:"clamp(2.5rem,6vw,4.5rem)",lineHeight:1.08,fontWeight:400,margin:"12px 0"}}>Aprendé música y piano desde cero.</h1>
        <p style={{fontSize:"clamp(1rem,2.3vw,1.3rem)",color:"#c9ddcf"}}>Empezá por el pulso y tus primeras notas. Dos prácticas gratis, sin registro y sin necesidad de tener un instrumento.</p>
      </div>
      <Pulso music/>
      <Piano/>
      <section style={{borderTop:"1px solid #456453",paddingTop:24,marginTop:30}}>
        <h2 style={{fontSize:26}}>¿Qué te gustaría aprender después?</h2>
        <p style={{color:"#c9ddcf"}}>Estamos creando más material. Contanos por correo si te interesa el piano, leer música, los acordes o entrenar el oído.</p>
        <a data-undertango-event="subintent_click" data-undertango-subintent="piano_interest_email" data-undertango-destination="music_feedback" href="mailto:undertangoclub@gmail.com?subject=Aprender%20m%C3%BAsica%20y%20piano&body=Hola%2C%20prob%C3%A9%20los%20ejercicios.%20Me%20gustar%C3%ADa%20aprender%3A%20" style={{display:"inline-block",background:"#a6f1ce",color:"#102b20",padding:"12px 18px",borderRadius:8,textDecoration:"none",fontWeight:700}}>Contanos qué querés aprender</a>
      </section>
    </div>
  </main><Footer/></>;
}
