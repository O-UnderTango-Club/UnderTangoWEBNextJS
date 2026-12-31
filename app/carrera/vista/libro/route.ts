import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

// Conserva el taller y sus formularios originales. La tarjeta se renderiza
// en el HTML inicial, incluso para redes sociales que no ejecutan JavaScript.
export function GET() {
  const html = readFileSync(join(process.cwd(), "public", "carrera.html"), "utf8");
  const social = `<title>Escribí ese libro que siempre quisiste escribir · Ø 360</title>
<meta name="description" content="Cada libro empieza con una idea. Creá tu portada y tus primeras palabras; te acompañamos a encontrar tu propia voz.">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="Método Aprende · Ø 360">
<meta property="og:title" content="Escribí ese libro que siempre quisiste escribir">
<meta property="og:description" content="Cada libro empieza con una idea. Creá tu portada y tus primeras palabras; te acompañamos a encontrar tu propia voz.">
<meta property="og:url" content="https://www.undertangoclub.com/carrera.html?m=libro">
<meta property="og:image" content="https://www.undertangoclub.com/libro-social.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Un mundo imaginario nace de las páginas de un libro mientras una mano se dispone a escribir.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Escribí ese libro que siempre quisiste escribir">
<meta name="twitter:description" content="Cada libro empieza con una idea. Creá tu portada y tus primeras palabras; te acompañamos a encontrar tu propia voz.">
<meta name="twitter:image" content="https://www.undertangoclub.com/libro-social.jpg">
<meta name="twitter:image:alt" content="Un mundo imaginario nace de las páginas de un libro mientras una mano se dispone a escribir.">
<link rel="canonical" href="https://www.undertangoclub.com/carrera.html?m=libro">
<script>if(!new URLSearchParams(location.search).has('m')){history.replaceState(null,'','/carrera.html?m=libro')}</script>`;
  return new Response(html.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description" content="[^"]*">/, social), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}
