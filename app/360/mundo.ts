import { gaiaMuseumPath, gaiaMuseumPreview, invitationPath, invitationPreviews, type InvitationEvent } from "./invitaciones-meta";
import { supportQR } from "../aportes";
const qr=supportQR("7777"),n=qr.getModuleCount();
const rows=Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>qr.isDark(y,x)?1:0).join(""));
const labyrinthImage = "https://www.undertangoclub.com/inmersion/portada.jpg";
const site = "https://www.undertangoclub.com";

export function worldResponse(event?: InvitationEvent, museum = false) {
  const preview = museum ? gaiaMuseumPreview : event && invitationPreviews[event];
  const title = preview?.title ?? "Ø 360 · La obra de las obras — UnderTango Club";
  const description = preview?.description ?? "Atravesá dos puertas para descubrir ocho muestras. Recorré las obras de UnderTango y dejá una estela.";
  const canonical = (site + (museum ? `${gaiaMuseumPath}&v=gaia2` : event ? invitationPath(event) : "/360")).replaceAll("&", "&amp;");
  const image = event === "milonga" ? site + "/inmersion/milonga-27-diciembre.png?v=bailongo27" : labyrinthImage;
  const social = preview ? `
${museum ? `<meta property="og:image:type" content="image/jpeg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">` : ""}
<meta property="og:type" content="website">
<meta property="og:locale" content="${preview.locale}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}${museum ? "" : "&amp;v=27dic"}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">` : "";
  return new Response(String.raw`<!DOCTYPE html><html lang="${preview?.lang ?? "es"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:image" content="${image}">${social}
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/marca/undertango-busqueda-96.png">
<link rel="preload" as="image" href="/inmersion/inicio.webp">
<link rel="stylesheet" href="/inmersion/recorrido.css?v=gaia836-2"></head>
<body><canvas id="view" tabindex="0" aria-label="Ø 360"></canvas>
<header><button id="home" title="Centro">Ø <i>360</i></button><button id="map">Mapa</button><div id="room-tools">
<button id="room-toggle" aria-controls="room-actions" aria-expanded="false"><span id="room-label">Ø</span><span class="room-arrow" aria-hidden="true"></span></button>
<div id="room-actions" hidden><span id="room-full" hidden></span><button id="room-share">Compartir la sala</button><button id="floor">Mirar el piso</button><button id="room-back" hidden></button>
<input id="room-link" type="url" readonly hidden aria-label="Enlace a la sala"><span id="share-status" role="status" aria-atomic="true"></span></div>
</div><button id="sky">✧ Cielo</button><button id="lang">EN</button><button id="help">?</button></header>
<div id="reticle"></div><aside id="pad"><button data-key="arrowup">↑</button><button data-key="arrowleft">←</button><button data-key="arrowdown">↓</button><button data-key="arrowright">→</button></aside>
<footer><div id="over"></div><button id="enter"></button><button id="pen"></button></footer>
<p id="gaia-inscription" lang="pt-BR" hidden>A essência da nossa disciplina é simples: compreender o templo do corpo através do movimento e construir um diálogo corporal saudável e enriquecedor com o outro.</p>
<div id="hint" role="status"></div>
<dialog id="panel"><button id="close" aria-label="Cerrar">×</button><div id="content"></div></dialog>
<dialog id="outside"><video muted playsinline autoplay></video><div id="real"></div></dialog>
<noscript>Activá JavaScript para recorrer Ø. <a href="/galeria">Galería</a></noscript>
<script>window.ut777={rows:${JSON.stringify(rows)}}</script><script src="/inmersion/gorra.js?v=paredes360a"></script><script src="/inmersion/sala3d.js?v=gaia836-1"></script><script src="/inmersion/mota.js?v=gorra777c"></script><script src="/inmersion/moneda.js?v=gorra777c"></script><script src="/inmersion/encuentro.js?v=gorra777c"></script><script src="/inmersion/pared.js?v=gaia836-1"></script><script src="/inmersion/listas.js?v=listas27"></script><script src="/inmersion/invitaciones.js?v=listas27"></script><script src="/inmersion/recorrido.js?v=gaia836-2"></script></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
