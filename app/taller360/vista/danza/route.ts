import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-static";

// Conserva el taller y sus formularios originales. La tarjeta se renderiza
// en el HTML inicial, incluso para redes sociales que no ejecutan JavaScript.
export function GET() {
  const html = readFileSync(join(process.cwd(), "public", "taller360.html"), "utf8");
  const social = `<title>Aprendé a bailar lo que sea · Ø 360</title>
<meta name="description" content="Da igual la música que suene o el lugar donde estés, vos podés brillar. Animate a bailar con una práctica gratuita.">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="Método Aprende · Ø 360">
<meta property="og:title" content="Aprendé a bailar lo que sea">
<meta property="og:description" content="Da igual la música que suene o el lugar donde estés, vos podés brillar. Animate a bailar con una práctica gratuita.">
<meta property="og:url" content="https://www.undertangoclub.com/taller360.html?t=danza">
<meta property="og:image" content="https://www.undertangoclub.com/danza-social.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Una mujer y un grupo de amigos bailando y riendo con entusiasmo.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Aprendé a bailar lo que sea">
<meta name="twitter:description" content="Da igual la música que suene o el lugar donde estés, vos podés brillar. Animate a bailar con una práctica gratuita.">
<meta name="twitter:image" content="https://www.undertangoclub.com/danza-social.jpg">
<meta name="twitter:image:alt" content="Una mujer y un grupo de amigos bailando y riendo con entusiasmo.">
<link rel="canonical" href="https://www.undertangoclub.com/taller360.html?t=danza">
<script>if(!new URLSearchParams(location.search).has('t')){history.replaceState(null,'','/taller360.html?t=danza')}</script>`;
  return new Response(html.replace("<title>Ø 360 · Taller abierto</title>", social), {
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}
