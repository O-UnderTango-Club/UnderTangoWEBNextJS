"use client";

import { useEffect, useRef, useState } from "react";
import { isLightingKey, lightingRequest, LightingRelayError, type LightingState } from "../lighting-relay";
import { ACTIVE_SCORE, displaySceneNumber } from "../show-score";
import { activateQlcLook, originalQlcScene, QLC_ADDRESS, QLC_FUNCTIONS, readQlcLooks, type QlcLooks } from "../qlc-lights";
import styles from "./lighting.module.css";

const score = new Map(ACTIVE_SCORE.map(cue => [displaySceneNumber(cue.number), cue.title]));
const sceneName = (scene: number) => "Escena " + scene + " · " + (score.get(scene) ?? "");

export default function Luces860() {
  const [pair, setPair] = useState<{ session: string; key: string } | null>(null);
  const [received, setReceived] = useState<LightingState | null>(null);
  const [network, setNetwork] = useState("Esperando enlace de 860");
  const [linked, setLinked] = useState(false);
  const [qlc, setQlc] = useState("QLC+ sin conectar");
  const [looks, setLooks] = useState<QlcLooks>(new Map());
  const [automatic, setAutomatic] = useState(false);
  const [applied, setApplied] = useState("");
  const socket = useRef<WebSocket | null>(null);
  const map = useRef<QlcLooks>(new Map());
  const arm = useRef(false);
  const seen = useRef(0);
  const generation = useRef(0);

  const activeFader = useRef<number | null>(null);
  function releaseFader() {
    if (activeFader.current !== null && socket.current?.readyState === WebSocket.OPEN)
      socket.current.send(activeFader.current + "|0");
    activeFader.current = null;
  }
  function setArm(enabled: boolean) {
    if (!enabled) releaseFader();
    generation.current++;
    arm.current = enabled;
    setAutomatic(enabled);
    if (enabled) seen.current = 0;
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const session = params.get("session"), key = params.get("key");
    if (isLightingKey(session) && isLightingKey(key)) {
      setPair({ session, key });
      setNetwork("Conectando con 860…");
    }
    return () => { releaseFader(); socket.current?.close(); socket.current = null; arm.current = false; };
  }, []);

  useEffect(() => {
    if (!pair) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const state = await lightingRequest<LightingState>({ ...pair, action: "read" }, controller.signal);
        if (controller.signal.aborted) return;
        setLinked(true);
        setNetwork("Canal de luces disponible");
        setReceived(state);
        const connection = socket.current;
        if (state.scene !== null && state.sequence > seen.current && arm.current && connection?.readyState === WebSocket.OPEN) {
          seen.current = state.sequence;
          const check = generation.current;
          try {
            const preset = originalQlcScene(state.scene);
            const current = map.current.get(preset);
            const tag = current?.name.match(/ F(\d+)$/);
            if (current && tag) {
              const slider = Number(tag[1]);
              if (activeFader.current !== slider) releaseFader();
              connection.send(slider + "|" + (state.level ?? 200));
              activeFader.current = slider;
              setApplied(current.name + " · nivel enviado " + (state.level ?? 200));
            } else {
            const look = await activateQlcLook(connection, map.current, preset,
              () => arm.current && generation.current === check && socket.current === connection);
            if (look) setApplied(look.name);
            }
          } catch {
            setArm(false);
            setQlc("QLC+ no confirmó la escena. Control manual activo.");
          }
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setLinked(false);
        setArm(false);
        if (error instanceof LightingRelayError && (error.status === 403 || error.status === 404)) {
          setNetwork("Enlace cerrado o vencido. Abrí el enlace de esta función.");
          return;
        }
        setNetwork("Se perdió la conexión con 860. Operá desde QLC+.");
      }
      if (!controller.signal.aborted) timer = setTimeout(poll, 650);
    }
    void poll();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [pair]);

  function connect() {
    setArm(false);
    socket.current?.close();
    socket.current = null;
    map.current = new Map();
    setLooks(map.current);
    setApplied("");
    setQlc("Conectando con QLC+…");
    let connection: WebSocket;
    try { connection = new WebSocket(QLC_ADDRESS); }
    catch { setQlc("Chrome no pudo abrir la conexión local con QLC+."); return; }
    socket.current = connection;
    const timeout = setTimeout(() => {
      if (socket.current !== connection) return;
      socket.current = null;
      connection.close();
      setQlc("QLC+ no respondió. Revisá el acceso local de Chrome y el inicio con --web.");
    }, 10000);
    connection.onopen = () => connection.send(QLC_FUNCTIONS);
    connection.onmessage = event => {
      const available = readQlcLooks(event.data);
      if (!available || socket.current !== connection) return;
      clearTimeout(timeout);
      map.current = available;
      setLooks(available);
      setQlc(available.size ? "QLC+ conectado" : "QLC+ conectado. Cargá un proyecto con escenas 860 E060, 860 E061…");
    };
    connection.onclose = () => {
      clearTimeout(timeout);
      if (socket.current !== connection) return;
      socket.current = null;
      map.current = new Map();
      setLooks(map.current);
      setArm(false);
      setQlc("QLC+ desconectado. Revisá que esté abierto con --web.");
    };
  }

  const scene = received?.scene ?? null;
  const next = scene === null ? undefined : [...score.keys()].find(number => number > scene && looks.has(originalQlcScene(number)));

  return <main className={styles.panel}>
    <header><h1>Luces de 860 Multiversos</h1><span data-on={automatic}>{automatic ? "Automático" : "Manual"}</span></header>
    <div className={styles.current} role="region" aria-label="Escena recibida">
      <p>Escena recibida</p>
      <strong>{scene === null ? "Esperando a 860" : sceneName(scene)}</strong>
      {received?.sentAt && <p>Última señal · {new Date(received.sentAt).toLocaleTimeString("es-AR")}</p>}
      {next !== undefined && <p>Siguiente luz programada · {sceneName(next)}</p>}
      {scene !== null && looks.size > 0 && !looks.has(originalQlcScene(scene)) && <p>Esta escena conserva el estado de luz anterior.</p>}
    </div>
    <div className={styles.link} role="region" aria-label="Conexiones">
      <p role="status">{network}</p><p role="status">{qlc}</p>
      {applied && <p role="status">Luz · {applied}</p>}
      <div>
        <button type="button" onClick={connect}>Conectar QLC+</button>
        <button type="button" disabled={!automatic && (!linked || !looks.size)}
          onClick={() => setArm(!automatic)}>{automatic ? "Pasar a manual" : "Activar automático"}</button>
      </div>
    </div>
    <details className={styles.guide}>
      <summary>Preparar la prueba</summary>
      <p><a href="/860-multiversos/respaldo.html">Abrir respaldo de luces y guardar copia sin Internet</a></p>
      <ol>
        <li><a href="/860-multiversos/luces-ensayo.qxw" download>Descargá el proyecto QLC+ de ensayo</a> y abrilo en QLC+ iniciado con <code>--web</code>.</li>
        <li>Abrí el enlace que se crea desde 860. En esta página, conectá QLC+ y permití el acceso local si Chrome te lo pide.</li>
        <li>Activá el modo automático. En 860, enviá 60 y 61 y verificá el dimmer virtual en el monitor DMX.</li>
      </ol>
    </details>
  </main>;
}
