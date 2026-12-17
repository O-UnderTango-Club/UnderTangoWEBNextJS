import { mundo } from "./mundo";
export const dynamic = "force-static";
export function GET() {
  return new Response(mundo, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
