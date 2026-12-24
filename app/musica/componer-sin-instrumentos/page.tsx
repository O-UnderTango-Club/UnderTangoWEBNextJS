import Devolucion from "../Devolucion";
import type { Metadata } from "next";
import Header from "../../components/header";
import Footer from "../../components/footer";
import MusicHelp from "../MusicHelp";
import Composer from "./Composer";
export const metadata: Metadata = {
  title:"Componé tu primera canción sin instrumentos | Pablo Cieslik",
  description:"Creá una melodía con cuatro notas, transformala y armá una primera composición sin saber tocar un instrumento. Taller gratuito, sin cronómetro, con acompañamiento humano.",
  alternates:{canonical:"/musica/componer-sin-instrumentos"},
  openGraph:{title:"Componé tu primera canción sin instrumentos",description:"Inventá cuatro notas, transformalas y construí tu primera idea musical. Taller gratuito, sin registro ni cronómetro.",url:"/musica/componer-sin-instrumentos",images:[{url:"/musica/portadas/componer-v1",width:1200,height:630,alt:"Componé tu primera canción. Sin instrumentos. Con Pablo Cieslik."}]},
  twitter:{card:"summary_large_image",title:"Componé tu primera canción sin instrumentos",description:"Taller gratuito de música, a tu ritmo.",images:["/musica/portadas/componer-v1"]}
};
export default function Page(){
  return <><Header/><main className="ut-music-learning" lang="es-AR" style={{background:"radial-gradient(ellipse at top,#254938,#111c17 50%,#0a100d)",color:"#f5f3ec",minHeight:"90vh",padding:"clamp(110px,14vw,155px) 5% 70px",fontFamily:"var(--font-undertango-sans),Arial,sans-serif",lineHeight:1.55}}>
    <style>{".ut-music-learning section{opacity:1!important;transform:none!important;visibility:visible!important}"}</style>
    <div style={{maxWidth:900,margin:"0 auto"}}>
      <div style={{display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:8,marginBottom:12}}>
        <span style={{color:"#a6e4c3",fontSize:14,letterSpacing:".08em"}}>Ø UnderTango Club · Formación musical</span>
        <a href="/tienda" style={{color:"#a6f1ce",fontSize:14}}>Ver catálogo</a>
      </div>
      <h1 style={{fontSize:"clamp(2.4rem,6vw,4rem)",lineHeight:1.08,fontWeight:400,margin:"12px 0"}}>Componé sin instrumentos.</h1>
      <p style={{fontSize:"clamp(1rem,2.4vw,1.3rem)",maxWidth:680,color:"#c9ddcf",margin:"0 0 16px"}}>Creá y escuchá tu primera idea musical en tres ejercicios. No necesitás piano, partituras ni saber cantar. Gratis, sin registro y a tu ritmo.</p>
      <p style={{color:"#a6e4c3",fontSize:14,margin:"0 0 18px"}}>Con Pablo Cieslik · Compositor, pianista y docente. <a href="/pablo-cieslik" style={{color:"#a6f1ce"}}>Conocé mi trabajo</a>. <a href="#ayuda-musical" style={{color:"#a6f1ce",marginLeft:8}}>¿Dudas? WhatsApp</a></p>
      <p style={{fontSize:12,color:"#aac5b6",margin:"0 0 14px"}}>Medimos tiempo visible, avance y clics para mejorar el taller, sin grabar tu voz ni tus notas elegidas. Respetamos Do Not Track y Global Privacy Control.</p>
      <Composer/>
      <Devolucion modulo="componer"/>
      <MusicHelp topic="composicion"/>
      <div style={{borderTop:"1px solid #456453",paddingTop:18,color:"#c9ddcf"}}>
        <h2 style={{fontSize:26}}>¿Querés dar el siguiente paso?</h2>
        <p>Aprendé a reconocer las notas que acabás de usar y encontralas en un teclado.</p>
        <a data-undertango-event="subintent_click" data-undertango-subintent="compose_to_piano" data-undertango-destination="/musica/aprender-piano" href="/musica/aprender-piano" style={{color:"#a6f1ce",fontWeight:700}}>Practicar lectura musical y piano</a>
      </div>
    </div>
  </main><Footer/></>;
}

