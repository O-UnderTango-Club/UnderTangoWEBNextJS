import makeQR from "qrcode-generator";
import {isTarotId,TAROT_ROUTE} from "../../tarot-links";
import {publicShowOrigin} from "../../public-show-origin";

export function GET(request: Request) {
  const url = new URL(request.url);
  const session = url.searchParams.get("s") || "";
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(session)) {
    return new Response("La sesión no es válida.", { status: 400 });
  }
  const kind = url.searchParams.get("kind");
  const destination = kind === "video" || kind === "tarot" ? TAROT_ROUTE : "/860-multiversos/votar";
  const join = new URL(destination, publicShowOrigin(request));
  join.searchParams.set("s", session);
  const live=url.searchParams.get("live");
  if(destination===TAROT_ROUTE && isTarotId(live))join.searchParams.set("live",live);
  if(kind==="video" && isTarotId(live))join.searchParams.set("v","1");
  const code = makeQR(0, "M");
  code.addData(join.href);
  code.make();
  const svg = code.createSvgTag({cellSize: 6, margin: 24, scalable: true});
  return new Response(svg, { headers: {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
  } });
}
