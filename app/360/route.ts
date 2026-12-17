import { sala } from "./sala";

// Serve the artwork as a full document so the site's floating controls don't cover it.
export const dynamic = "force-static";
export function GET() {
  return new Response(sala, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
