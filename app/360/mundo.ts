import { supportQR } from "../aportes";
const qr=supportQR("7777"),n=qr.getModuleCount();
const rows=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>qr.isDark(y,x)?1:0).join(""));
export const mundo = String.raw`<!DOCTYPE html><html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Ø 360 · La obra de las obras — UnderTango Club</title>
<meta name="description" content="Atravesá dos puertas para descubrir ocho muestras. Recorré las obras de UnderTango y dejá una estela.">
<meta property="og:image" content="https://www.undertangoclub.com/inmersion/portada.jpg">
<link rel="canonical" href="https://www.undertangoclub.com/360">
<link rel="icon" href="/marca/undertango-busqueda-96.png">
<link rel="preload" as="image" href="/inmersion/inicio.webp">
<link rel="stylesheet" href="/inmersion/recorrido.css?v=invitaciones27a"></head>
<body><canvas id="view" tabindex="0" aria-label="Ø 360"></canvas>
<header><button id="home" title="Centro">Ø <i>360</i></button><button id="map">Mapa</button><div id="room-tools">
<button id="room-toggle" aria-controls="room-actions" aria-expanded="false"><span id="room-label">Ø</span><span class="room-arrow" aria-hidden="true"></span></button>
<div id="room-actions" hidden><span id="room-full" hidden></span><button id="room-share">Compartir la sala</button><button id="floor">Mirar el piso</button><button id="room-back" hidden></button>
<input id="room-link" type="url" readonly hidden aria-label="Enlace a la sala"><span id="share-status" role="status" aria-atomic="true"></span></div>
</div><button id="sky">✧ Cielo</button><button id="lang">EN</button><button id="help">?</button></header>
<div id="reticle"></div><aside id="pad"><button data-key="arrowup">↑</button><button data-key="arrowleft">←</button><button data-key="arrowdown">↓</button><button data-key="arrowright">→</button></aside>
<footer><div id="over"></div><button id="enter"></button><button id="pen"></button></footer>
<div id="hint" role="status"></div>
<dialog id="panel"><button id="close" aria-label="Cerrar">×</button><div id="content"></div></dialog>
<dialog id="outside"><video muted playsinline autoplay></video><div id="real"></div></dialog>
<noscript>Activá JavaScript para recorrer Ø. <a href="/galeria">Galería</a></noscript>
<script>window.ut777={rows:${JSON.stringify(rows)}}</script><script src="/inmersion/gorra.js?v=paredes360a"></script><script src="/inmersion/sala3d.js?v=invitaciones27a"></script><script src="/inmersion/mota.js?v=gorra777c"></script><script src="/inmersion/moneda.js?v=gorra777c"></script><script src="/inmersion/encuentro.js?v=gorra777c"></script><script src="/inmersion/pared.js?v=invitaciones27a"></script><script src="/inmersion/invitaciones.js?v=invitaciones27a"></script><script src="/inmersion/recorrido.js?v=invitaciones27a"></script></body></html>`;
