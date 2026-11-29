import { useCallback, useEffect, useRef, useState } from "react";
import { lightingRequest, type LightingLink, type LightingState } from "./lighting-relay";

export function LightingSender({ scene }: { scene: number | null }) {
  const [room, setRoom] = useState<LightingLink | null>(null);
  const [href, setHref] = useState("");
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const sequence = useRef(0);
  const pending = useRef<AbortController | null>(null);

  async function createRoom() {
    setBusy(true);
    try {
      const link = await lightingRequest<LightingLink>({ action: "create" });
      const target = new URL("/860-multiversos/luces", window.location.origin);
      target.hash = new URLSearchParams({ session: link.session, key: link.receiver }).toString();
      sequence.current = 0;
      setRoom(link);
      setHref(target.href);
      setStatus("Enlace creado. Abrilo en la notebook del técnico.");
    } catch {
      setStatus("No se pudo crear el enlace. Comprobá la conexión de 860.");
    } finally { setBusy(false); }
  }

  const send = useCallback(async (number: number) => {
    if (!room) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const sent = ++sequence.current;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await lightingRequest<LightingState>({
          action: "send", session: room.session, key: room.sender, scene: number, sequence: sent,
        }, controller.signal);
        if (!controller.signal.aborted && sent === sequence.current && result.sequence === sent)
          setStatus("Escena " + number + " enviada.");
        return;
      } catch {
        if (controller.signal.aborted) return;
      }
    }
    if (sent === sequence.current) setStatus("La escena " + number + " no llegó al enlace.");
  }, [room]);

  useEffect(() => {
    if (armed && scene !== null) void send(scene);
    return () => pending.current?.abort();
  }, [armed, scene, send]);

  async function closeRoom() {
    if (!room) return;
    setArmed(false);
    pending.current?.abort();
    setBusy(true);
    try {
      await lightingRequest({ action: "close", session: room.session, key: room.sender });
      setRoom(null);
      setHref("");
      setStatus("Sesión de luces cerrada.");
    } catch {
      setStatus("El envío quedó desactivado. Reintentá cerrar cuando vuelva la conexión.");
    } finally { setBusy(false); }
  }

  return <details className="zero-lighting">
    <summary>Luces · {armed ? "Enviando escenas" : "Control de sala"}</summary>
    {room ? <>
      <label>Enlace para el técnico<input type="text" readOnly value={href} onFocus={event => event.currentTarget.select()} /></label>
      <div>
        <button type="button" onClick={() => void navigator.clipboard.writeText(href)
          .then(() => setStatus("Enlace copiado."), () => setStatus("Seleccioná y copiá el enlace."))}>Copiar enlace</button>
        <button type="button" disabled={busy} onClick={() => setArmed(!armed)}>
          {armed ? "Pausar envío" : "Enviar cambios de escena"}
        </button>
      </div>
      <div>
        <button type="button" disabled={armed || busy} onClick={() => void send(60)}>Probar 60</button>
        <button type="button" disabled={armed || busy} onClick={() => void send(61)}>Probar 61</button>
        <button type="button" disabled={busy} onClick={() => void closeRoom()}>Cerrar enlace</button>
      </div>
    </> : <button type="button" disabled={busy} onClick={() => void createRoom()}>Crear enlace de luces</button>}
    {status && <p role="status">{status}</p>}
  </details>;
}
