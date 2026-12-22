export const invitationPreviews = {
  milonga: {
    wall: "8146",
    lang: "es",
    locale: "es_AR",
    title: "Invitación especial para vos",
    description: "Una mano que se extiende desde lo digital. Una promesa de encontrarnos en el mundo físico.",
  },
  gaia: {
    wall: "833",
    lang: "pt",
    locale: "pt_BR",
    title: "Um convite especial para você",
    description: "Um gesto de acolhimento no mundo digital. Um encontro real para sentir, respirar e dançar juntos.",
  },
} as const;

export type InvitationEvent = keyof typeof invitationPreviews;

export function isInvitationEvent(value: string | null): value is InvitationEvent {
  return value !== null && Object.hasOwn(invitationPreviews, value);
}

export function eventForPreview(query: URLSearchParams): InvitationEvent | null {
  const event = query.get("evento");
  if (!isInvitationEvent(event) || query.getAll("evento").length !== 1) return null;
  const walls = query.getAll("sala");
  return walls.length === 1 && walls[0] === invitationPreviews[event].wall ? event : null;
}

export function invitationPath(event: InvitationEvent) {
  const { wall, lang } = invitationPreviews[event];
  return `/360?sala=${wall}&lang=${lang}&evento=${event}`;
}
