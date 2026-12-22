import { member } from "../aportes";

const title = "Formá parte de Ø UnderTango Club";
const description = "Con $5.000 ARS por mes te sumás como miembro honorífico a la red que sostiene nuestras obras, ensayos y experiencias abiertas.";
export const metadata = { title, description, alternates:{canonical:"/membresia"}, openGraph:{title, description, url:"/membresia", images:["https://www.undertangoclub.com/multiversos/vitral-xv.webp"]} };

export default function Membresia(){
 return <main lang="es" className="utmem">
 <style>{`
 .utmem{background:#071713;color:#f9f5e9;font:18px/1.58 system-ui,sans-serif;min-height:100svh}
 .utmem *{box-sizing:border-box}
 .utmem a{color:#a2efd3;text-underline-offset:5px}
 .utmem a:focus-visible{outline:3px solid #ffd58e;outline-offset:5px}
 .utmem section,.utmem header{max-width:1160px;margin:auto;padding:32px 6%}
 .utmem header{display:flex;justify-content:space-between;align-items:center;font-size:15px;gap:16px}
 .utmem header a{text-decoration:none;color:inherit}
 .utmem article{background:linear-gradient(90deg,#071713 2%,#071713ee 32%,#07171344 100%),linear-gradient(0deg,#071713,transparent 60%),url('/multiversos/vitral-xv.webp') center right/cover}
 .utmem article section{padding-block:clamp(60px,9vw,130px)}
 .utmem h1,.utmem h2{font:normal clamp(36px,4vw,60px)/1.06 Georgia,serif;letter-spacing:-.035em;margin:16px 0 24px;text-wrap:balance;color:inherit}
 .utmem h1{font-size:clamp(52px,7.2vw,100px)}
 .utmem p{max-width:53ch;color:#e0ebe4;margin:0 0 22px}
 .utmem small{display:block;font-size:14px;color:#bbd2c9}
 .utmem b{font-size:12px;letter-spacing:.17em;color:#efd39d;text-transform:uppercase}
 .utmem .cta{display:inline-block;color:#06201a;background:#a2efd3;padding:14px 24px;border-radius:40px;text-decoration:none;font-weight:650;margin:6px 0 14px}
 .utmem .cta:hover{background:#faf2db}
 .utmem .row{display:grid;grid-template-columns:1fr 1.25fr;gap:6%;padding-block:48px;border-top:1px solid #385249}
 @media(max-width:720px){.utmem .row{display:block}.utmem article{background-position:60% center}.utmem article section{background:#04181355}.utmem{font-size:17px}}
 `}</style>
 <header><a href="/?lang=es">Ø　UnderTango Club</a><a href="/360?lang=es">Explorá 360° ↗</a></header>
 <article><section>
 <b>Membresía honorífica</b>
 <h1>¿Con quién<br/>hacemos el camino?</h1>
 <p>En Ø UnderTango Club, músicos, bailarines, docentes, técnicos y programadores hacemos tango, espectáculos y obras digitales que el público puede transformar mientras suceden.</p>
 <p>También hay un lugar para vos de este lado del escenario.</p>
 <a className="cta" href="#sumate">Quiero formar parte ↓</a>
 <small>$5.000 ARS por mes · Cobro automático por Mercado Pago</small>
 </section></article>
 <section className="row"><div><b>01　La red</b><h2>¿Qué significa ser miembro?</h2></div>
 <div><p>Te incorporás como miembro honorífico a la red de Ø UnderTango Club. Podés acompañar el proyecto desde donde estés, sin necesidad de actuar, bailar ni tocar un instrumento.</p>
 <p>Nos interesa saber qué te trajo hasta acá. Si una obra te despertó una idea o querés compartir lo que hacés, <a href="mailto:undertangoclub@gmail.com?subject=Membres%C3%ADa%20UnderTango%20Club">escribinos y presentate</a>.</p></div></section>
 <section className="row"><div><b>02　El trabajo</b><h2>Lo que pasa entre dos funciones</h2></div>
 <div><p>Antes de que una imagen responda a la primera nota de un piano, alguien compuso la música, programó esa respuesta y ensayó con ella. Después de la función queda otro trabajo. Hacer que esa experiencia siga viva y pueda llegar a más personas.</p>
 <p>Tu aporte mensual nos da continuidad para ensayar, producir y mantener las herramientas que compartimos. Así ayudás a que otras personas también puedan <a href="/860">tocar el instrumento audiovisual Ø 860</a> y <a href="/360?lang=es">recorrer las salas de Ø 360</a>. Ambas experiencias siguen abiertas a todo el mundo.</p></div></section>
 <section className="row" id="sumate"><div><b>03　Sumate</b><h2>$5.000 ARS<br/>por mes</h2></div>
 <div><p>La membresía es un aporte mensual voluntario. Al confirmar la suscripción en Mercado Pago, autorizás el cobro automático de $5.000 ARS cada mes.</p>
 <a className="cta" href={member} data-undertango-event="subintent_click" data-undertango-intent="contribuir" data-undertango-subintent="membresia" data-undertango-destination="membresia">Suscribirme en Mercado Pago ↗</a>
 <p><small>¿Preferís hacer un aporte por única vez? <a href="/contribuir?desde=membresia&amp;lang=es">Elegí el monto acá</a>.</small></p></div></section>
 </main>
}
