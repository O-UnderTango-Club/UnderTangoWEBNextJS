const whatsApp = "https://wa.me/5493757618270";
export default function MusicHelp({topic,compact=false}:{topic:"piano"|"composicion";compact?:boolean}){
  const text = topic === "piano" ? "Hola, estoy practicando lectura musical y piano. Tengo una consulta." : "Hola, estoy practicando composición sin instrumentos. Tengo una consulta.";
  return <aside id="ayuda-musical" className="ut-music-help" aria-label="Acompañamiento humano" style={{border:"1px solid #41694f",borderRadius:14,padding:compact?"13px 16px":"22px 24px",background:"#14291f",scrollMarginTop:120,margin:compact?"18px 0":"24px 0",display:"flex",flexWrap:"wrap",alignItems:"center",justifyContent:"space-between",gap:14}}>
    <div style={{flex:"1 1 250px"}}>
      <strong style={{color:"#e2f8ec",fontSize:compact?16:20}}>Estamos para acompañarte.</strong>
      <p style={{color:"#c9ddcf",margin:"4px 0 0",fontSize:14}}>Soy Pablo Cieslik. Si una consigna no te queda clara o querés seguir aprendiendo, escribinos. Hay personas detrás de estos ejercicios, dispuestas a ayudarte.</p>
    </div>
    <a href={whatsApp+"?text="+encodeURIComponent(text)} target="_blank" rel="noopener noreferrer" data-undertango-event="whatsapp_click" data-undertango-subintent={topic==="piano"?"piano_whatsapp":"compose_whatsapp"} data-undertango-destination="music_whatsapp" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8,background:"#a6f1ce",color:"#102b20",fontSize:15,fontWeight:700,padding:"13px 17px",borderRadius:9,textDecoration:"none",minHeight:44}}>
      <span aria-hidden="true">↗</span> Escribinos por WhatsApp
    </a>
  </aside>;
}
