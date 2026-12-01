export type LightingLink = { session: string; sender: string; receiver: string };
export type LightingState = { scene: number | null; sequence: number; level?: number | null; sentAt: string | null };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isLightingKey = (value: unknown): value is string => typeof value === "string" && uuid.test(value);

export class LightingRelayError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function lightingRequest<T>(body: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/860-luces", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new LightingRelayError(result.error || "El enlace de luces no respondió.", response.status);
  return result;
}
