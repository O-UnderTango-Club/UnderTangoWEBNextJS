import { worldResponse } from "./mundo";

export const dynamic = "force-static";

export function GET() {
  return worldResponse();
}
