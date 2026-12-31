import type { Channel } from "../84/channels";

export const states = [
  "Pendiente",
  "Preparado",
  "En procesamiento",
  "Publicado",
  "Verificado",
  "Bloqueado",
] as const;
export type Entry = {
  id: string;
  channel: string;
  status: (typeof states)[number];
  piece: string;
  proof: string;
  time: string;
};
export type Ledger = { extra: Channel[]; entries: Entry[]; revision: number };
export function published(e: Entry) {
  return e.status === "Publicado" || e.status === "Verificado";
}
export function webUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}
export function validate(data: Ledger, defaults: Channel[]) {
  const short = (v: unknown, n = 200) => typeof v === "string" && v.length <= n;
  const id = (v: string) => short(v, 64) && /^[a-z0-9-]+$/.test(v);
  if (
    !data ||
    !Number.isSafeInteger(data.revision) ||
    !Array.isArray(data.extra) ||
    !Array.isArray(data.entries)
  )
    return false;
  const ids = new Set(defaults.map((c) => c.id));
  const names = new Set(
    defaults.map((c) => (c.name + "|" + c.account).toLowerCase()),
  );
  for (const c of data.extra) {
    if (
      !c ||
      !id(c.id) ||
      ids.has(c.id) ||
      !short(c.name) ||
      !c.name.trim() ||
      !short(c.account) ||
      !c.account.trim() ||
      !short(c.url, 800) ||
      (c.url && !webUrl(c.url)) ||
      !short(c.idea, 600) ||
      c.group !== "Agregados" ||
      c.about !== ""
    )
      return false;
    const key = (c.name + "|" + c.account).toLowerCase();
    if (names.has(key)) return false;
    names.add(key);
    ids.add(c.id);
  }
  const entries = new Set<string>();
  for (const e of data.entries) {
    if (
      !e ||
      !id(e.id) ||
      entries.has(e.id) ||
      !ids.has(e.channel) ||
      !states.includes(e.status) ||
      !short(e.time, 16) ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(e.time) ||
      !Number.isFinite(Date.parse(e.time)) ||
      !short(e.piece, 600) ||
      !e.piece.trim() ||
      !short(e.proof, 800) ||
      (e.status === "Verificado" && !e.proof.trim())
    )
      return false;
    entries.add(e.id);
  }
  return true;
}
