import { invitationPreviews, isInvitationEvent } from "../../invitaciones-meta";
import { worldResponse } from "../../mundo";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(invitationPreviews).map((evento) => ({ evento }));
}

export function GET(_request: Request, { params }: { params: { evento: string } }) {
  return isInvitationEvent(params.evento) ? worldResponse(params.evento) : new Response(null, { status: 404 });
}
