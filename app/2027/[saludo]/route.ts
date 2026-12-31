import { gameResponse } from "../game";

export const dynamic = "force-dynamic";

export function GET(_request: Request, { params }: { params: { saludo: string } }) {
  if (params.saludo.normalize("NFC") !== "lo-mejor-para-este-nuevo-año") {
    return new Response(null, { status: 404 });
  }
  return gameResponse("/2027/lo-mejor-para-este-nuevo-año");
}
