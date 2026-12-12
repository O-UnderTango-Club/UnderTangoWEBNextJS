export const dynamic = "force-static";

export function GET() {
  return new Response(`<!doctype html>
<html lang="es-AR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>860 Multiversos · Acceso al ensayo | UnderTango Club</title>
  <meta name="description" content="Abrí 860 Multiversos y prepará el celular como cámara de cabina.">
  <style>
    *{box-sizing:border-box}
    body{margin:0;background:#080f19;color:#f8f4e9;font:1rem/1.52 system-ui,sans-serif}
    main{width:min(100%,43rem);margin:auto;padding:clamp(1.25rem,5vw,3.5rem) 1.25rem}
    header{display:flex;justify-content:space-between;align-items:center;color:#8ce8d0;font-size:.75rem;letter-spacing:.13em;text-transform:uppercase;font-weight:650}
    svg{width:4.6rem;height:3rem}
    h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.12;letter-spacing:-.035em;text-wrap:balance}
    h1{font-size:clamp(2rem,8.5vw,3.75rem);margin:.35em 0 .55em}
    h2{font-size:1.65rem;margin:1.25em 0 .5em}
    a{color:#9fefd9;text-underline-offset:.24em}
    a:focus-visible{outline:3px solid #ffc980;outline-offset:4px}
    .enter{display:flex;align-items:center;justify-content:space-between;padding:.82rem 1.2rem;background:#a0f4dd;color:#092520;border-radius:.65rem;font-weight:750;text-decoration:none;font-size:1.13rem}
    .enter:hover{background:#caffef}
    .enter span{font-size:1.42rem;line-height:1}
    ol{list-style:decimal-leading-zero;padding-left:1.8rem;margin:0}
    li{padding:.5rem 0 .5rem .45rem;color:#ced9e6}
    li::marker{color:#8ce8d0;font-variant-numeric:tabular-nums}
    strong{color:#fff}
    aside{margin:1rem 0;padding:.85rem 1rem;border-left:3px solid #ffcb8f;background:#131f2e;color:#d8e1eb}
    footer{display:flex;flex-wrap:wrap;gap:.65rem 1rem;align-items:center;justify-content:space-between;color:#c3cfdf;font-size:.93rem}
    footer a{padding:.65rem 0;font-weight:600}
  </style>
</head>
<body>
  <main>
    <header>Ø UnderTango Club
      <svg aria-hidden="true" viewBox="0 0 80 52" fill="none" stroke="currentColor">
        <ellipse cx="40" cy="26" rx="37" ry="13" transform="rotate(30 40 26)"/>
        <ellipse cx="40" cy="26" rx="37" ry="13" transform="rotate(-30 40 26)"/>
        <circle cx="40" cy="26" r="5" fill="currentColor"/>
      </svg>
    </header>
    <h1>860 Multiversos</h1>
    <a class="enter" href="/860-multiversos?organon=publicado">Abrir 860 <span aria-hidden="true">→</span></a>
    <h2>Usá el celular como cámara</h2>
    <ol>
      <li>Conectá la PC y el celular a la <strong>misma red Wi-Fi con internet</strong>.</li>
      <li>En la PC, abrí 860. En <strong>Ajustes de cámara</strong>, elegí <strong>Celular por Wi-Fi → Videos</strong> y pulsá <strong>Conectar celular por Wi-Fi</strong>.</li>
      <li>Con el celular, escaneá el <strong>QR privado de cabina</strong>. Tocá <strong>Iniciar cámara</strong>, permití el acceso y dejá la pestaña abierta con la pantalla encendida.</li>
      <li>En la PC, buscá la <strong>escena 83</strong> y pulsá <strong>Probar escena</strong>. Comprobá que la imagen siga tus movimientos.</li>
    </ol>
    <aside>Si falla el enlace, elegí <strong>Solo videos locales</strong> en la PC y usá <strong>Cargar videos de cámara</strong> para elegir los archivos.</aside>
    <footer>
      <span>Después, probá HDMI, audio y MIDI.</span>
      <a href="/860-multiversos/860-Multiversos.zip" download>Descargar 860 portátil (ZIP)</a>
    </footer>
  </main>
</body>
</html>`, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
