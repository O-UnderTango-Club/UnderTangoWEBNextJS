import { operationsConfig } from "./panel-operations";

export async function communityRPC(
  name: "visits" | "form" | "inbox",
  args: object,
) {
  const { url, key } = operationsConfig();
  const res = await fetch(url + "/rest/v1/rpc/ut2027_" + name + "_v1", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(6500),
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw Error("Servicio no disponible");
  return res.json();
}
