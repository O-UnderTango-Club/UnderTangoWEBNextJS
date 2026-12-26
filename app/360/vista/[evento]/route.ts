import { invitationPreviews, isInvitationEvent } from "../../invitaciones-meta";
import { worldResponse } from "../../mundo";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...Object.keys(invitationPreviews), "gaia-museu"].map((evento) => ({ evento }));
}

export function GET(_request: Request, { params }: { params: { evento: string } }) {
  if (params.evento === "gaia-museu") return worldResponse(undefined, true);
  return isInvitationEvent(params.evento) ? worldResponse(params.evento) : new Response(null, { status: 404 });
}
