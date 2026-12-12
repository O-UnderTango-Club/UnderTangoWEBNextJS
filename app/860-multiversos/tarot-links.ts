const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const VIDEO_ROUTE = "/860-multiversos/video";
export const TAROT_ROUTE = "/860-multiversos/tarot";

export function isTarotId(value: unknown): value is string {
  return typeof value === "string" && uuid.test(value);
}

export type TarotCard = {
  nombre: string;
  imagen: string;
  frase: string;
};
