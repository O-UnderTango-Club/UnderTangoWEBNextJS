import { useCallback, useEffect, useRef, useState } from "react";
import { lightingRequest, type LightingLink, type LightingState } from "./lighting-relay";

import type { ProjectionSignals } from "./projection-signals";
import { ACTIVE_SCORE, BLACKOUT_CUE } from "./show-score";

export function LightingSender({ scene, signals, paused, durations, onArmedChange }: { onArmedChange: (value: boolean) => void; durations: number[]; scene: number | null; signals: ProjectionSignals; paused: boolean }) {
  const [room, setRoom] = useState<LightingLink | null>(null);
  const [href, setHref] = useState("");
  const [armed, setArmed] = useState(false);
  useEffect(() => { onArmedChange(armed); return () => onArmedChange(false); }, [armed, onArmedChange]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const sequence = useRef(0);
  const pending = useRef<AbortController | null>(null);

  async function createRoom() {
    setBusy(true);
    try {
      const link = await lightingRequest<LightingLink>({ action: "create" });
      const target = new URL("/860-multiversos/respaldo.html", window.location.origin);
      target.hash = new URLSearchParams({ session: link.session, key: link.receiver, times: ACTIVE_SCORE.filter(({number})=>number!==BLACKOUT_CUE).map(({number})=>durations[number]).join(',') }).toString();
      sequence.current = 0;
      setRoom(link);
      setHref(target.href);
      setStatus("Enlace creado. Abrilo en la notebook del técnico.");
    } catch {
      setStatus("No se pudo crear el enlace. Comprobá la conexión de 860.");
    } finally { setBusy(false); }
  }

  const send = useCallback(async (number: number | null, level?: number, elapsed = 0, held = false) => {
    if (!room) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const sent = ++sequence.current;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const result = await lightingRequest<LightingState>({
          action: "send", level, elapsed, held, session: room.session, key: room.sender, scene: number, sequence: sent,
        }, controller.signal);
        if (!controller.signal.aborted && sent === sequence.current && result.sequence === sent)
          setStatus("Escena " + number + " enviada.");
        return;
      } catch {
        if (controller.signal.aborted) return;
      }
    }
    if (sent === sequence.current) setStatus("La escena " + number + " no llegó al enlace.");
    throw new Error("Envío interrumpido");
  }, [room]);

  useEffect(() => {
    if (!armed) return;
    if (scene === null) { void send(null).catch(() => {}); return; }
    let level = scene === 60 ? 145 : 172;
    let lastHeartbeat = 0;
    let peak = 0, last = -1, busy = false, disposed = false;
    const sample = window.setInterval(() => {
      const f = signals.current;
      const activity = paused ? 0 : Math.min(1, Math.max(f.rms * 4, f.attack, f.gesture, f.low * .7, f.high * .45));
      peak = Math.max(activity, peak * .90);
    }, 50);
    async function publish() {
      if (busy || disposed || scene === null) return;
      const range = scene >= 62 && scene <= 78 ? 90 : scene === 87 ? 32 : 65;
      const target = (scene === 60 ? 145 : 172) + range * peak;
      level += Math.max(-12, Math.min(15, target - level));
      const next = Math.min(255, Math.max(0, Math.round(level)));
      if (Math.abs(next - last) < 3 && performance.now() - lastHeartbeat < 1650) return;
      busy = true;
      try { await send(scene, next, Math.round(Math.max(0, signals.current.time) * 1000), paused); if (!disposed) { last = next; lastHeartbeat = performance.now(); } }
      catch { /* Reintentar el nivel en la próxima lectura. */ }
      finally { busy = false; }
    }
    void publish();
    const timer = window.setInterval(() => void publish(), 650);
    return () => { disposed = true; clearInterval(timer); clearInterval(sample); pending.current?.abort(); };
  }, [armed, scene, send, signals, paused]);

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
        <button type="button" disabled={busy} onClick={() => { setArmed(!armed); if (armed) void send(null).catch(() => {}); }}>
          {armed ? "Pausar envío" : "Enviar cambios de escena"}
        </button>
      </div>
      <div>
        <button type="button" disabled={armed || busy} onClick={() => void send(60).catch(() => {})}>Probar 60</button>
        <button type="button" disabled={armed || busy} onClick={() => void send(61).catch(() => {})}>Probar 61</button>
        <button type="button" disabled={busy} onClick={() => void closeRoom()}>Cerrar enlace</button>
      </div>
    </> : <button type="button" disabled={busy} onClick={() => void createRoom()}>Crear enlace de luces</button>}
    {status && <p role="status">{status}</p>}
  </details>;
}
