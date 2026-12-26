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

// This museum has its own share card while keeping the public room URL.
export const gaiaMuseumPath = "/360?sala=836&lang=pt";
export const gaiaMuseumPreview = {
  lang: "pt",
  locale: "pt_BR",
  title: "Tango no Gaia Apometria | Ø UnderTango Club",
  description: "Um espaço para compartilhar, aprender juntos e confirmar sua presença na nossa aula de tango.",
} as const;

export function isGaiaMuseumPreview(query: URLSearchParams) {
  const rooms = query.getAll("sala");
  const languages = query.getAll("lang");
  return rooms.length === 1 && rooms[0] === "836" && languages.length === 1 && languages[0] === "pt"
    && !query.has("evento");
}
