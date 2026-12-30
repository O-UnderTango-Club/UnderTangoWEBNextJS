import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

// Reutiliza el taller original: una sola fuente para la práctica y sus formularios.
export function GET() {
  const html = readFileSync(join(process.cwd(), "public", "taller360.html"), "utf8");
  const social = `<title>Método Aprende · Aprender también se aprende</title>
<meta name="description" content="Descubrí cómo comprender, recordar y relacionar ideas. Probá una práctica gratuita, a tu ritmo.">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="Método Aprende · Ø 360">
<meta property="og:title" content="Método Aprende · Aprender también se aprende">
<meta property="og:description" content="Descubrí cómo comprender, recordar y relacionar ideas. Probá una práctica gratuita, a tu ritmo.">
<meta property="og:url" content="https://www.undertangoclub.com/taller360.html?t=aprende">
<meta property="og:image" content="https://www.undertangoclub.com/aprende-social.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Una biblioteca cálida iluminada por el sol de la mañana">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Método Aprende · Aprender también se aprende">
<meta name="twitter:description" content="Descubrí cómo comprender, recordar y relacionar ideas. Probá una práctica gratuita, a tu ritmo.">
<meta name="twitter:image" content="https://www.undertangoclub.com/aprende-social.jpg">
<meta name="twitter:image:alt" content="Una biblioteca cálida iluminada por el sol de la mañana">
<link rel="canonical" href="https://www.undertangoclub.com/taller360.html?t=aprende">
<script>if(!new URLSearchParams(location.search).has('t')){history.replaceState(null,'','/taller360.html?t=aprende')}</script>`;
  return new Response(html.replace("<title>Ø 360 · Taller abierto</title>", social), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}
