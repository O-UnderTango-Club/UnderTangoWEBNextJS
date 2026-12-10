export type QlcLook = { id: number; name: string };
export type QlcLooks = Map<number, QlcLook>;
export const QLC_ADDRESS = "ws://127.0.0.1:9999/qlcplusWS";
export const QLC_FUNCTIONS = "QLC+API|getFunctionsList";

const originalLooks: Partial<Record<number, number>> = {42:45,43:46,44:42,45:43,46:44};
export const originalQlcScene = (visible: number) => originalLooks[visible] ?? visible;

export function readQlcLooks(message: unknown): QlcLooks | null {
  if (typeof message !== "string") return null;
  const [protocol, command, ...pairs] = message.split("|");
  if (protocol !== "QLC+API" || command !== "getFunctionsList") return null;
  const looks: QlcLooks = new Map();
  const duplicates = new Set<number>();
  for (let i = 0; i + 1 < pairs.length; i += 2) {
    const [rawId, name] = pairs.slice(i, i + 2);
    const match = /^860 E(\d{3})(?:\s|$)/.exec(name);
    if (!match || !/^\d+$/.test(rawId)) continue;
    const scene = Number(match[1]);
    if (looks.has(scene)) duplicates.add(scene);
    looks.set(scene, { id: Number(rawId), name });
  }
  for (const scene of duplicates) looks.delete(scene);
  return looks;
}

function askStatus(socket: WebSocket, id: number) {
  return new Promise<boolean>(resolve => {
    function finish(running: boolean) {
      clearTimeout(timer);
      socket.removeEventListener("message", reply);
      socket.removeEventListener("close", disconnected);
      resolve(running);
    }
    function disconnected() { finish(false); }
    function reply(event: MessageEvent) {
      if (typeof event.data !== "string" || !event.data.startsWith("QLC+API|getFunctionStatus|")) return;
      const parts = event.data.split("|").filter(Boolean);
      if (parts.length > 3 && Number(parts[2]) !== id) return;
      finish(parts[parts.length - 1] === "Running");
    }
    const timer = setTimeout(disconnected, 700);
    socket.addEventListener("message", reply);
    socket.addEventListener("close", disconnected);
    try { socket.send("QLC+API|getFunctionStatus|" + id); }
    catch { finish(false); }
  });
}

export async function activateQlcLook(socket: WebSocket, looks: QlcLooks, scene: number, armed: () => boolean) {
  const look = looks.get(scene);
  if (!look || !armed()) return null;
  socket.send("QLC+API|setFunctionStatus|" + look.id + "|1");
  for (let attempt = 0; attempt < 2; attempt++) {
    await new Promise(resolve => setTimeout(resolve, 100));
    if (!armed()) return null;
    const running = await askStatus(socket, look.id);
    if (!armed()) return null;
    if (running) {
      for (const other of looks.values()) {
        if (other.id !== look.id) socket.send("QLC+API|setFunctionStatus|" + other.id + "|0");
      }
      return look;
    }
  }
  throw new Error("QLC+ no confirmó la escena de luces.");
}
