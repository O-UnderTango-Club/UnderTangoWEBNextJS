import { gameResponse } from "../game";

export const dynamic = "force-static";

export function GET() {
  return gameResponse("/2027/horizonte");
}
