export const mundo = String.raw`<!DOCTYPE html><html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Ø 360 · La obra de las obras — UnderTango Club</title>
<meta name="description" content="Atravesá dos puertas para descubrir ocho muestras. Recorré las obras de UnderTango y dejá una estela.">
<meta property="og:image" content="https://www.undertangoclub.com/inmersion/portada.jpg">
<link rel="canonical" href="https://www.undertangoclub.com/360">
<link rel="icon" href="/marca/undertango-busqueda-96.png">
<link rel="preload" as="image" href="/inmersion/inicio.webp">
<link rel="stylesheet" href="/inmersion/recorrido.css?v=escritos2"><style>
#panel.reading{width:96vw;max-width:1520px;max-height:96dvh;padding:16px 18px;box-sizing:border-box}
#panel.reading h1{font-size:clamp(16px,2.6vw,26px);margin:4px 35px 6px 0}
.bookbar{display:flex;align-items:center;justify-content:center;gap:12px;margin:6px 0}
.bookbar button,.bookbar a{font:16px system-ui;color:#f4d498;padding:6px 10px;min-width:0;width:auto;margin:0}
.bookbar button:disabled{opacity:.35}
.spread{height:calc(94dvh - 156px);overflow:auto;display:flex;align-items:flex-start;justify-content:safe center;gap:3px;background:#020814;touch-action:pan-x pan-y pinch-zoom}
.spread canvas{flex:none;max-width:49.7%;max-height:100%;height:auto;width:auto;object-fit:contain}
.spread.zoom canvas{max-width:none;max-height:none;width:max(78vw,650px)}
</style></head>
<body><canvas id="view" tabindex="0" aria-label="Ø 360"></canvas>
<header><button id="home" title="Centro">Ø <i>360</i></button><button id="map">Mapa</button><button id="floor">↓ 0</button><button id="sky">✧ Cielo</button><button id="lang">EN</button><button id="help">?</button></header>
<div id="reticle"></div><aside id="pad"><button data-key="arrowup">↑</button><button data-key="arrowleft">←</button><button data-key="arrowdown">↓</button><button data-key="arrowright">→</button></aside>
<footer><div id="over"></div><button id="enter"></button><button id="pen"></button></footer>
<div id="hint" role="status"></div>
<dialog id="panel"><button id="close" aria-label="Cerrar">×</button><div id="content"></div></dialog>
<dialog id="outside"><video muted playsinline autoplay></video><div id="real"></div></dialog>
<noscript>Activá JavaScript para recorrer Ø. <a href="/galeria">Galería</a></noscript>
<script src="/inmersion/sala3d.js?v=escritos2"></script><script src="/inmersion/mota.js?v=galeria814"></script><script src="/inmersion/moneda.js?v=escritos2"></script><script src="/inmersion/recorrido.js?v=escritos2"></script></body></html>`;
