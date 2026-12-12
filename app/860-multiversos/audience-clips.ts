export const CLIP_MILLISECONDS = 5000;
export const CLIP_FRAME_COUNT = 30;
export const LEGACY_CLIP_WIDTH=256;
export const LEGACY_CLIP_HEIGHT=192;
export const CLIP_WIDTH = 384;
export const CLIP_HEIGHT = 288;
export const MAX_FRAME_CHARS = 26000;
export const MAX_CLIP_REQUEST_BYTES = CLIP_FRAME_COUNT * (MAX_FRAME_CHARS + 4) + 2048;

export const CLIP_EFFECTS = {
  ascii: "Retrato ASCII",
  sequence: "Prisma, ASCII y eco",
  prism: "Prisma",
  echo: "Eco",
  fragments: "Fragmentos",
} as const;
export type ClipEffect = keyof typeof CLIP_EFFECTS;
export type AudienceClip = {id:string;frames:string[]};
export type StageClip = AudienceClip & {effect:ClipEffect};

export class ClipRequestError extends Error {
  constructor(readonly status:number, message:string) {super(message);}
}

export async function clipRequest<T>(session:string, action:string, fields:Record<string,unknown> = {},
  options?:{signal?:AbortSignal;keepalive?:boolean}):Promise<T> {
  const response = await fetch("/api/860-clips", {
    method:"POST", headers:{"Content-Type":"application/json"}, cache:"no-store", credentials:"same-origin",
    body:JSON.stringify({session,action,...fields}), ...options,
  });
  if (!response.ok) {
    const value = await response.json().catch(() => null);
    throw new ClipRequestError(response.status, value?.error ?? "No se pudo contactar a la sala.");
  }
  return response.json() as Promise<T>;
}

export async function decodeClip(frames:readonly string[]) {
  return Promise.all(frames.map(async frame => {
    const image = new Image();
    image.src = "data:image/jpeg;base64," + frame;
    await image.decode();
    return image;
  }));
}

export function frameAt(elapsed:number, count:number) {
  return Math.min(count - 1, Math.max(0, Math.floor(elapsed / CLIP_MILLISECONDS * count)));
}
