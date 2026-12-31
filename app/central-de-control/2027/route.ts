import { deviceActor } from "../../../src/lib/panel-access";
import { communityRPC } from "../../../src/lib/community2027";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Type": "text/html; charset=utf-8",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
};
const escapeText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
type Entry = { id: number; value: string; created_at: string };

export async function GET(request: Request) {
  if (!deviceActor(request))
    return new Response(
      "Abrí la Central de Control desde un dispositivo habilitado para consultar este buzón.",
      { status: 403, headers },
    );
  const params = new URL(request.url).searchParams;
  const news = params.get("lista") === "suscripciones";
  const before = Number(params.get("antes"));
  if (!Number.isSafeInteger(before) || before < 0)
    return new Response(null, { status: 400, headers });
  try {
    const rows: Entry[] = await communityRPC("inbox", {
      p_kind: news ? "subscribe" : "idea",
      p_before: before || null,
    });
    const content = rows
      .slice(0, 50)
      .map(
        (row) =>
          `<li><time>${new Date(row.created_at).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })} · #${row.id}</time><p>${escapeText(row.value)}</p></li>`,
      )
      .join("");
    return new Response(
      `<!doctype html><html lang="es-AR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Buzón 2027 · UnderTango</title>
  <style>body{background:#fff9e7;color:#14131b;max-width:740px;margin:5vh auto;padding:0 6%;font:18px/1.5 system-ui}a{color:#213be9;margin-right:18px;display:inline-block;padding:6px 0}ul{list-style:none;padding:0}li{border-top:1px solid #bbb;padding:16px 0}time{font-size:14px;color:#5a5063}p{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0}</style>
  <a href="/central-de-control">← Central de Control</a><h1>Buzón 2027</h1>
  <nav><a href="?lista=ideas">Sugerencias anónimas</a><a href="?lista=suscripciones">Suscripciones</a></nav>
  <h2>${news ? "Suscripciones" : "Sugerencias anónimas"}</h2>
  ${content ? "<ul>" + content + "</ul>" : "Todavía no hay entradas."}
  ${rows.length > 50 ? '<a href="?lista=' + (news ? "suscripciones" : "ideas") + "&amp;antes=" + rows[49].id + '">Ver anteriores →</a>' : ""}</html>`,
      { headers },
    );
  } catch {
    return new Response(
      "El buzón no está disponible. Volvé a intentar en unos minutos.",
      { status: 503, headers },
    );
  }
}
