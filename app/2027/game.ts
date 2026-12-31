import { readFileSync } from "node:fs";
import { join } from "node:path";

export function gameResponse(path: "/2027" | "/2027/emojis" | "/2027/alegria" | "/2027/brindis" | "/2027/horizonte" | "/2027/magia" | "/2027/juntos" | "/2027/suenos" | "/2027/cataratas" | "/2027/lo-mejor-para-este-nuevo-año") {
  const html = readFileSync(join(process.cwd(), "app/2027/game.html"), "utf8");
  // Give each share URL its own social preview, keeping /2027 canonical for search.
  const page = html.replace(
    'property="og:url" content="https://www.undertangoclub.com/2027"',
    `property="og:url" content="https://www.undertangoclub.com${encodeURI(path)}"`,
  );
  return new Response(page, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'",
    },
  });
}
