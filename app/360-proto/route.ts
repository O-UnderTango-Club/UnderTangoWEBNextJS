import { sala } from "../360/sala";

// Serve the artwork as a full document so the site's floating controls don't cover it.
export const dynamic = "force-static";
export function GET() {
  return new Response(sala.replaceAll("undertangoclub.com/360","undertangoclub.com/360-proto")
    .replaceAll("El mapa que te mira","360 Proto · El mapa que te mira"), { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
