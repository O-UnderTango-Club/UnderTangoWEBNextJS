"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { isTarotId, type TarotCard } from "../tarot-links";
import styles from "./tarot.module.css";
import {AudienceCapture} from "../votar/audience-capture";

type View =
  | { state: "loading" }
  | { state: "card"; card: TarotCard }
  | { state: "error"; message: string; retry: boolean };

export function TarotReader({session,live,videoFirst=false}:{session:string|null;live:string|null;videoFirst?:boolean}) {
  const [requested,setRequested]=useState(!videoFirst);
  const page=useRef<HTMLElement>(null);
  const cardArea=useRef<HTMLDivElement>(null);
  function showCard(){
    setRequested(true);
    requestAnimationFrame(()=>cardArea.current?.scrollIntoView({block:"start"}));
  }
  const [view, setView] = useState<View>(session ? { state: "loading" }
    : { state: "error", message: "Abrí el QR del festival para recibir una carta.", retry: false });
  const [attempt, setAttempt] = useState(0);
  const visitor = useRef<string | null>(null);

  useEffect(() => {
    if (!session || !requested) return;
    const controller = new AbortController();
    async function draw() {
      try {
        if (!visitor.current) {
          const key = "860:tarot:" + session;
          try {
            const previous = localStorage.getItem(key);
            visitor.current = isTarotId(previous) ? previous : crypto.randomUUID();
            localStorage.setItem(key, visitor.current);
          } catch {
            visitor.current ??= crypto.randomUUID();
          }
        }
        const response = await fetch("/api/860-tarot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ session, reader: visitor.current }),
        });
        const result: { card?: TarotCard; error?: string } = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok && result.card) {
          setView({ state: "card", card: result.card });
        } else {
          setView({ state: "error", message: result.error ?? "No pudimos repartir tu carta.", retry: response.status >= 500 });
        }
      } catch {
        if (!controller.signal.aborted) setView({ state: "error", message: "No pudimos conectar con el mazo.", retry: true });
      }
    }
    void draw();
    return () => controller.abort();
  }, [attempt, session, requested]);

  return <main ref={page} className={styles.page}>
    {live && <div className={styles.participation}>
      <AudienceCapture key={live} session={live} videoFirst={videoFirst} onCard={showCard} />
    </div>}
    {requested && <div ref={cardArea} className={styles.cardArea} aria-busy={view.state==="loading"}>
    {live && <button className={styles.back} type="button" onClick={()=>page.current?.scrollTo(0,0)}>Volver a participar</button>}
    {view.state === "card" ? <article className={styles.reading} aria-labelledby="tarot-card-title">
      <div className={styles.art}>
        <Image src={view.card.imagen} alt={"Carta del Tarot Argentino: " + view.card.nombre}
          fill priority unoptimized sizes="(min-width: 760px) 340px, 72vw" />
      </div>
      <div className={styles.text}>
        <h1 id="tarot-card-title">{view.card.nombre}</h1>
        <p>{view.card.frase}</p>
      </div>
    </article> : <div className={styles.status}>
      <h1>Tarot Argentino</h1>
      <p role="status">{view.state === "loading" ? "Repartiendo tu carta…" : view.message}</p>
      {view.state === "error" && view.retry && <button type="button" onClick={() => {
        setView({ state: "loading" });
        setAttempt(n => n + 1);
      }}>Reintentar</button>}
    </div>}
    </div>}
  </main>;
}
