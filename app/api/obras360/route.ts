import { titles } from "../../mapa-de-proyectos/catalog";
import { positions, edition } from "../../mapa-de-proyectos/positions";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const rows = await positions();
  // Only the same reviewed public works as /mapa-de-proyectos.
  const works = Object.entries(titles).flatMap(([slug, title]) => {
    const row = rows.find(x => x.slug === slug);
    if (!row || !row.address) return [];
    const { address, bridge, confirmed } = row;
    return [{ slug, title, address, bridge, confirmed }];
  });
  return Response.json({ works, snapshot: rows === edition }, {
    headers: { "Cache-Control": new URL(req.url).searchParams.has("actual") ? "private, no-store" : "public, max-age=60, s-maxage=120" },
  });
}
