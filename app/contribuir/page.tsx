import { member } from "../aportes";
import s from "./aportes.module.css";

const title="Este también es tu espacio · Ø UnderTango Club";
const description="Elegí un aporte de monto libre o una membresía mensual para sostener las obras de UnderTango.";
export const metadata={title,description,alternates:{canonical:"/contribuir"},openGraph:{title,description,url:"/contribuir"}};

const copy={
 es:["Este también es tu espacio","Si alguna de nuestras obras te conmovió, te hizo pensar o simplemente te hizo bien, podés ayudarnos a seguir creando y compartiendo experiencias de acceso libre.","Contribución voluntaria","Monto libre · Una sola vez","Hacete miembro","$5.000 ARS por mes · Cobro automático","Aportar desde el exterior","Ø UnderTango · @pablocieslik","Explorar la sala 777"],
 en:["This is your space too","If a work moved you, made you think or simply brightened your day, you can help us keep making art that everyone can access freely.","Voluntary contribution","Choose your amount · One time","Become a member","ARS 5,000 per month · Automatic billing","Contribute from abroad","Ø UnderTango · @pablocieslik","Explore room 777"],
 pt:["Este espaço também é seu","Se alguma obra te emocionou, fez você pensar ou simplesmente te fez bem, você pode nos ajudar a criar e compartilhar experiências de livre acesso.","Contribuição voluntária","Valor livre · Uma única vez","Seja membro","ARS 5.000 por mês · Cobrança automática","Contribuir do exterior","Ø UnderTango · @pablocieslik","Explorar a sala 777"]
};
export default function Support({searchParams:q}:{searchParams:{lang?:string;desde?:string}}){
 const lang=q.lang==="en"||q.lang==="pt"?q.lang:"es";
 const t=copy[lang];
 const monthly=typeof q.desde==="string"&&q.desde.endsWith("-mensual");
 const links=[
   ["monto_libre","https://link.mercadopago.com.ar/tarotargentino","Undertango Club Ø Tarot Argentino",`${t[2]} · ${t[3]}`,"Mercado Pago"],
   ["membresia",member,t[4],t[5],"Mercado Pago"],
   ["pix","/360?sala=7772&lang="+lang,"Pix · Brasil",lang==="pt"?"Valor livre · QR Code ou Pix Copia e Cola":lang==="en"?"Choose your amount · Scan or copy the Pix code":"Monto libre · Escaneá el QR o copiá el código","Pix"],
   ["paypal","https://paypal.me/pablocieslik",t[6],t[7],"PayPal"]
 ];
 return <main className={s.page} lang={lang}><div className={s.wrap}>
   <a className={s.brand} href={"/?lang="+lang}><span>Ø</span> UnderTango Club</a>
   <h1>{t[0]}</h1><p>{t[1]}</p>
   <div className={s.links}>{(monthly?[1,0,2,3]:lang==="pt"?[2,0,1,3]:[0,2,1,3]).map(i=>{
    const [id,url,name,detail,platform]=links[i];
    return <a key={id} href={url} rel="noreferrer noopener" data-undertango-event="subintent_click" data-undertango-intent="contribuir" data-undertango-subintent={id} data-undertango-destination={id}>
      <span><strong>{name}</strong><small>{detail}</small></span><span>{platform} ↗</span>
    </a>
   })}</div>
   <a className={s.room} href={"/360?sala=777&lang="+(lang==="en"?"en":"es")}>✧　{t[8]} →</a>
 </div></main>
}
