import { member } from "../aportes";
import s from "./aportes.module.css";

const title="Este también es tu espacio · Ø UnderTango Club";
const description="Elegí un aporte de monto libre o una membresía mensual para sostener las obras de UnderTango.";
export const metadata={title,description,alternates:{canonical:"/contribuir"},openGraph:{title,description,url:"/contribuir"}};

const copy={
 es:["Este también es tu espacio","Si alguna de nuestras obras te conmovió, te hizo pensar o simplemente te hizo bien, podés ayudarnos a seguir creando y compartiendo experiencias de acceso libre.","Contribución voluntaria","Monto libre · Una sola vez","Hacete miembro","$5.000 ARS por mes · Cobro automático","Aportar desde el exterior","Ø UnderTango · @pablocieslik","Los aportes de monto libre usan la misma cuenta de Mercado Pago que Tarot Argentino. Vas a ver «tarotargentino» en el enlace.","Explorar la sala 777"],
 en:["This is your space too","If a work moved you, made you think or simply brightened your day, you can help us keep making art that everyone can access freely.","Voluntary contribution","Choose your amount · One time","Become a member","ARS 5,000 per month · Automatic billing","Contribute from abroad","Ø UnderTango · @pablocieslik","One-time contributions use the same Mercado Pago account as Tarot Argentino. You’ll see “tarotargentino” in the link.","Explore room 777"],
 pt:["Este espaço também é seu","Se alguma obra te emocionou, fez você pensar ou simplesmente te fez bem, você pode nos ajudar a criar e compartilhar experiências de livre acesso.","Contribuição voluntária","Valor livre · Uma única vez","Seja membro","ARS 5.000 por mês · Cobrança automática","Contribuir do exterior","Ø UnderTango · @pablocieslik","Os aportes avulsos usam a mesma conta do Mercado Pago que o Tarot Argentino. Você verá “tarotargentino” no link.","Explorar a sala 777"]
};
export default function Support({searchParams:q}:{searchParams:{lang?:string;desde?:string}}){
 const lang=q.lang==="en"||q.lang==="pt"?q.lang:"es";
 const t=copy[lang];
 const monthly=typeof q.desde==="string"&&q.desde.endsWith("-mensual");
 const links=[
   ["monto_libre","https://link.mercadopago.com.ar/tarotargentino",t[2],t[3],"Mercado Pago"],
   ["membresia",member,t[4],t[5],"Mercado Pago"],
   ["paypal","https://paypal.me/pablocieslik",t[6],t[7],"PayPal"]
 ];
 return <main className={s.page} lang={lang}><div className={s.wrap}>
   <a className={s.brand} href={"/?lang="+lang}><span>Ø</span> UnderTango Club</a>
   <h1>{t[0]}</h1><p>{t[1]}</p>
   <div className={s.links}>{(monthly?[1,0,2]:[0,1,2]).map(i=>{
    const [id,url,name,detail,platform]=links[i];
    return <a key={id} href={url} rel="noreferrer noopener" data-undertango-event="subintent_click" data-undertango-intent="contribuir" data-undertango-subintent={id} data-undertango-destination={id}>
      <span><strong>{name}</strong><small>{detail}</small></span><span>{platform} ↗</span>
    </a>
   })}</div>
   <p className={s.note}>{t[8]}</p>
   <a className={s.room} href={"/360?sala=777&lang="+(lang==="en"?"en":"es")}>✧　{t[9]} →</a>
 </div></main>
}
