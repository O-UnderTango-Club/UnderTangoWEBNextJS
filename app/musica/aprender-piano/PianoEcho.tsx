"use client";

import { useEffect, useRef, useState } from "react";
import { accompaniment, detectPitch, FIVE_NOTES, ROUNDS } from "./pianoPitch";

type Phase = "idle" | "model" | "turn" | "success" | "practice" | "finished";
type Hand = "derecha" | "izquierda" | "ambas";
type Mic = "off" | "asking" | "on";
type Tone = { note: number; at: number; length: number; bpm: number };
const chromatic = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const track = (detail: string) => document.dispatchEvent(new CustomEvent("ut:shop", { detail }));

function startTone(ctx: AudioContext, note: number, at: number, length: number) {
  const midi = FIVE_NOTES[note].midi;
  const gain = ctx.createGain();
  const osc = ctx.createOscillator();
  osc.type = "triangle";
  osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.13, at + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  osc.start(at); osc.stop(at + length + 0.02);
  return osc;
}

export default function PianoEcho() {
  const [level, setLevel] = useState(0), [highest, setHighest] = useState(-1);
  const [phase, setPhase] = useState<Phase>("idle"), [hand, setHand] = useState<Hand>("derecha");
  const [mic, setMic] = useState<Mic>("off"), [hint, setHint] = useState(true);
  const [position, setPosition] = useState(0), [visual, setVisual] = useState(-1);
  const [heard, setHeard] = useState(""), [message, setMessage] = useState("Escuchá tres notas. Después probá tocarlas vos.");
  const [error, setError] = useState(""), [remaining, setRemaining] = useState(40), [bpm, setBpm] = useState(56);
  const phaseRef = useRef<Phase>("idle"), levelRef = useRef(0), positionRef = useRef(0);
  const ctxRef = useRef<AudioContext | null>(null), streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null), micFrame = useRef(0), soundFrame = useRef(0);
  const requestRef = useRef(0), soundToken = useRef(0), notesRef = useRef<OscillatorNode[]>([]);
  const heldRef = useRef<number | null>(null), candidateRef = useRef<number | null>(null);
  const stableRef = useRef(0), quietRef = useRef(0);
  const round = ROUNDS[level], sequence = round.sequence, busy = phase === "model" || phase === "practice";
  const changePhase = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  function resetDetector() {
    candidateRef.current = null; heldRef.current = null; stableRef.current = 0; quietRef.current = 0;
  }
  function cancelSound() {
    soundToken.current++;
    cancelAnimationFrame(soundFrame.current);
    for (const node of notesRef.current) { try { node.stop(); } catch { /* already stopped */ } }
    notesRef.current = [];
  }
  function releaseMic() {
    requestRef.current++;
    cancelAnimationFrame(micFrame.current);
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
    sourceRef.current?.disconnect(); sourceRef.current = null;
    resetDetector();
  }
  function disableMic() {
    releaseMic(); setMic("off"); setHeard("");
  }
  function stop() {
    cancelSound(); disableMic();
    positionRef.current = 0; setPosition(0); setVisual(-1); changePhase("idle");
    setMessage("Pausamos. Cuando quieras, volvemos a escuchar la melodía.");
  }
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") stop();
    };
    const onExit = () => stop();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onExit);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onExit);
      cancelSound(); releaseMic();
      if (ctxRef.current) void ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    };
    // Cleanup only operates on refs; it does not depend on rendered state.
  }, []);
  async function audioContext() {
    const ctx = ctxRef.current ?? (ctxRef.current = new AudioContext({ latencyHint: "interactive" }));
    if (ctx.state !== "running") await ctx.resume();
    if (ctx.state !== "running") throw new Error("audio unavailable");
    return ctx;
  }
  function acceptNote(midi: number) {
    if (phaseRef.current !== "turn") return;
    const current = ROUNDS[levelRef.current].sequence, index = positionRef.current;
    const pitchClass = (midi % 12 + 12) % 12;
    const actual = chromatic[pitchClass];
    setHeard(actual);
    if (index >= current.length) return;
    const wanted = FIVE_NOTES[current[index]];
    // Octaves are equivalent here so students can use either hand/register.
    if (wanted.midi % 12 !== pitchClass) {
      setMessage("Escuché " + actual + ". Probá " + wanted.name + " cuando quieras.");
      return;
    }
    const next = ++positionRef.current; setPosition(next); setVisual(current[index]);
    if (next === current.length) {
      changePhase("success"); setHighest(value => Math.max(value, levelRef.current));
      track("eco_level_" + (levelRef.current + 1));
      setMessage("¡Exacto! La melodía está completa. ¿Probamos una más?");
      // Keep the opt-in mic ready between rounds, but do not examine samples
      // outside the student's turn. Release it after the last round.
      if (levelRef.current === ROUNDS.length - 1) disableMic();
    } else {
      setMessage(next + " de " + current.length + " notas. ¡Seguí a tu ritmo!");
    }
  }
  async function enableMic() {
    if (mic !== "off" || busy) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError("Este navegador no permite usar el micrófono aquí. Podés practicar con el teclado de la página.");
      return;
    }
    const request = ++requestRef.current; setMic("asking"); setError("");
    const isHidden = () => document.visibilityState === "hidden";
    let stream: MediaStream | null = null;
    try {
      const ctx = await audioContext();
      if (requestRef.current !== request || isHidden()) return;
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        video: false,
      });
      if (requestRef.current !== request || isHidden()) {
        stream.getTracks().forEach(t => t.stop()); return;
      }
      streamRef.current = stream;
      const analyser = ctx.createAnalyser(); analyser.fftSize = 4096;
      const source = ctx.createMediaStreamSource(stream); sourceRef.current = source;
      source.connect(analyser); // Never connected to speakers, recorder, or network.
      setMic("on"); resetDetector(); track("eco_mic_on");
      setHeard(""); setError("");
      stream.getAudioTracks().forEach(t => {
        t.onended = () => {
          if (requestRef.current === request && streamRef.current) {
            disableMic(); setError("El micrófono se desconectó. Podés seguir con el teclado de la página.");
          }
        };
      });
      const buffer = new Float32Array(analyser.fftSize);
      let last = 0;
      const listen = (now: number) => {
        if (requestRef.current !== request || !streamRef.current) return;
        micFrame.current = requestAnimationFrame(listen);
        // During the model, ignore the program's own sound.
        if (phaseRef.current !== "turn" || now - last < 65) return;
        last = now; analyser.getFloatTimeDomainData(buffer);
        const pitch = detectPitch(buffer, ctx.sampleRate);
        if (!pitch) {
          candidateRef.current = null; stableRef.current = 0;
          if (++quietRef.current >= 2) heldRef.current = null;
          return;
        }
        quietRef.current = 0;
        const note = pitch.midi % 12;
        if (candidateRef.current === note) stableRef.current++;
        else { candidateRef.current = note; stableRef.current = 1; }
        if (stableRef.current < 2 || heldRef.current === note) return;
        heldRef.current = note;
        acceptNote(pitch.midi);
      };
      micFrame.current = requestAnimationFrame(listen);
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      if (requestRef.current !== request) return;
      disableMic(); track("eco_mic_unavailable");
      setError("No pudimos activar el micrófono. Revisá el permiso del navegador o usá el teclado de la página.");
    }
  }
  async function playSchedule(tones: Tone[], total: number, kind: "model" | "practice") {
    cancelSound(); resetDetector();
    const token = soundToken.current;
    setVisual(-1); setError(""); setHeard("");
    changePhase(kind);
    try {
      const ctx = await audioContext();
      if (token !== soundToken.current) return;
      const start = ctx.currentTime + 0.12;
      notesRef.current = tones.map(tone => startTone(ctx, tone.note, start + tone.at, tone.length));
      let previous = -2, index = 0, prevTime = -1, prevBpm = -1;
      const draw = () => {
        if (token !== soundToken.current) return;
        const t = ctx.currentTime - start;
        while (index + 1 < tones.length && tones[index + 1].at <= t) index++;
        const tone = tones[index];
        const visualNote = t >= tone.at && t < tone.at + tone.length ? tone.note : -1;
        if (visualNote !== previous) { setVisual(visualNote); previous = visualNote; }
        if (kind === "practice") {
          const seconds = Math.max(0, Math.ceil(total - Math.max(0, t)));
          if (seconds !== prevTime) { setRemaining(seconds); prevTime = seconds; }
          if (tone.bpm !== prevBpm) { setBpm(tone.bpm); prevBpm = tone.bpm; }
        }
        // Leave a silent guard period after the reference. No score by latency.
        if (t >= total) {
          notesRef.current = []; setVisual(-1); resetDetector();
          if (kind === "model") {
            changePhase("turn"); setMessage("¡Ahora vos! Repetí la melodía, sin apurarte.");
            track("eco_turn");
          } else {
            changePhase("finished"); setMessage("¡Bien ahí! Descansá la mano y probá con la otra.");
            track("eco_practice_finish");
          }
          return;
        }
        soundFrame.current = requestAnimationFrame(draw);
      };
      soundFrame.current = requestAnimationFrame(draw);
    } catch {
      if (token !== soundToken.current) return;
      cancelSound(); changePhase("idle");
      setError("No pudimos iniciar el sonido. Revisá el volumen y probá otra vez.");
    }
  }
  function echo() {
    positionRef.current = 0; setPosition(0); setMessage("Escuchá y mirá las teclas iluminadas.");
    const current = ROUNDS[levelRef.current], beat = 60 / current.bpm;
    track("eco_start");
    void playSchedule(current.sequence.map((note, i) => ({ note, at: i * beat, length: beat * 0.65, bpm: current.bpm })),
      current.sequence.length * beat + 0.42, "model");
  }
  function next() {
    if (levelRef.current >= ROUNDS.length - 1) return;
    cancelSound(); resetDetector();
    const nextLevel = ++levelRef.current;
    setLevel(nextLevel); positionRef.current = 0; setPosition(0); setVisual(-1);
    changePhase("idle");
    setMessage("Una melodía un poquito más larga. Escuchala primero.");
  }
  function first() {
    cancelSound(); resetDetector(); levelRef.current = 0; positionRef.current = 0;
    setLevel(0); setHighest(-1); setPosition(0); setVisual(-1); changePhase("idle");
    setMessage("Volvemos al primer ejercicio. Esta vez, probá con la otra mano.");
  }
  function practice() {
    disableMic(); setRemaining(40); setBpm(56);
    setMessage("Tocá junto con la melodía. Empezamos despacito, aceleramos y volvemos a aflojar.");
    track("eco_practice_start");
    void playSchedule(accompaniment(ROUNDS[levelRef.current].sequence, 40), 40, "practice");
  }
  async function tap(note: number) {
    if (phaseRef.current === "turn" && !streamRef.current) {
      acceptNote(FIVE_NOTES[note].midi);
      setVisual(note);
    } else if (phaseRef.current !== "practice") return;
    try {
      const ctx = await audioContext();
      startTone(ctx, note, ctx.currentTime + .012, .35);
    } catch { /* visual note entry still works if sound is blocked */ }
  }

  return <section id="eco-piano" aria-label="Eco de cinco teclas" className="piano-eco">
    <style>{`
      .piano-eco{background:linear-gradient(159deg,#193329,#11241c);border:1px solid #53715e;border-radius:22px;padding:clamp(18px,4vw,34px);margin:24px 0;scroll-margin-top:125px;box-shadow:0 16px 50px #07170d44;overflow:hidden}
      .piano-eco h2{font-size:clamp(26px,5vw,40px);font-weight:500;line-height:1.15;margin:9px 0 10px;color:#f8f5ed}
      .piano-eco h3{font-size:20px;line-height:1.25;margin:0 0 8px;color:#f8f5ed}
      .piano-eco p{font-size:16px;line-height:1.5;margin:8px 0;color:#ccdfd1}
      .piano-eco button{font:inherit;font-size:15px;line-height:1.2;min-height:46px;border-radius:10px;cursor:pointer;touch-action:manipulation}
      .piano-eco button:disabled{opacity:.55;cursor:default}
      .piano-eco button:focus-visible{outline:3px solid #f7dc95;outline-offset:3px}
      .eco-progress{display:flex;align-items:center;gap:8px;margin:20px 0 12px}.eco-progress span{height:5px;background:#41634c;flex:1;border-radius:4px}.eco-progress .ok{background:#a6f1ce}.eco-progress .current{background:#f7dc95}
      .eco-panel{background:#10241b;border:1px solid #355c47;border-radius:15px;padding:14px;margin:14px 0}
      .eco-flex{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
      .eco-primary{background:#a6f1ce;border:1px solid #a6f1ce;color:#102b20;font-weight:700!important;padding:12px 18px}
      .eco-second{background:#263e30;border:1px solid #658571;color:#f5f5ea;padding:10px 14px}
      .eco-second[aria-pressed="true"]{background:#f5e8bd;color:#26331f;border-color:#f5e8bd;font-weight:700}
      .eco-privacy{font-size:13px!important;color:#a9c7b3!important}
      .eco-signal{font-size:14px;font-weight:600;color:#b3efd0;display:flex;align-items:center;gap:8px}.eco-dot{width:10px;height:10px;display:inline-block;background:#819b88;border-radius:100%}.eco-dot.on{background:#a6f1ce;box-shadow:0 0 8px #a6f1ce}
      .eco-phrase{display:flex;flex-wrap:wrap;gap:6px;margin:15px 0}
      .eco-phrase span{display:flex;align-items:center;justify-content:center;min-width:36px;padding:6px 9px;border-radius:7px;border:1px solid #637d6a;background:#243b2c;color:#dceadb;font-weight:600}
      .eco-phrase span.done{background:#a6f1ce;color:#102b20;border-color:#a6f1ce}
      .eco-phrase span.waiting{background:#ffe7ab;color:#28301e;border-color:#ffe7ab}
      .eco-keys{display:flex;position:relative;gap:3px;min-height:clamp(130px,27vw,215px);background:#0a140f;padding:5px 5px 9px;border-radius:11px}
      .eco-keys button{flex:1 1 0;min-width:0;border:1px solid #e0ded2;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:5px;padding:10px 0;background:linear-gradient(#fbfaf6,#ede9db);color:#15241b;box-shadow:0 4px 0 #a1a89c;border-radius:0 0 8px 8px;font-size:clamp(16px,4vw,24px);font-weight:700}
      .eco-keys button:disabled{opacity:1}
      .eco-keys button.lit{background:#f6de9d;border-color:#f6de9d;box-shadow:0 4px 0 #dfbc63}
      .eco-keys button span{font-size:12px;color:#526051;font-weight:600}
      .eco-black{position:absolute;pointer-events:none;top:5px;width:10%;height:47%;background:linear-gradient(#202c25,#101a13);border-radius:0 0 5px 5px;box-shadow:0 3px 4px #0008}
      .eco-status{border-left:3px solid #a6f1ce;padding:10px 13px;margin:17px 0 12px;background:#173629;border-radius:6px;color:#f2f9ef;min-height:58px}
      .eco-status strong{font-size:16px}.eco-status p{font-size:14px;margin:4px 0 0}
      .eco-error{color:#ffd39b!important}
      .eco-tempo{height:8px;background:#355745;overflow:hidden;border-radius:6px}.eco-tempo div{background:#a6f1ce;height:100%;transition:width .2s}
      @media(max-width:430px){.piano-eco{padding:17px}.eco-primary{flex:1}.eco-keys{min-height:145px}.eco-second{font-size:14px!important}}
    `}</style>
    <h2>El eco de las cinco teclas</h2>
    <p>Escuchá una melodía y devolvésela al piano. Empezamos con tres notas y llegamos a Do, Re, Mi, Fa y Sol. No hace falta tocar rápido ni seguir un cronómetro.</p>
    <div className="eco-panel">
      <h3>¿Con qué mano practicás?</h3>
      <div className="eco-flex" role="group" aria-label="Mano para practicar">
        {(["derecha", "izquierda", "ambas"] as const).map(h => <button key={h} type="button" disabled={busy}
          className="eco-second" aria-pressed={hand === h} onClick={() => setHand(h)}>{h === "ambas" ? "Las dos" : "Mano " + h}</button>)}
      </div>
      <p>{hand === "derecha" ? "Pulgar en Do (1), índice en Re (2), medio en Mi (3), anular en Fa (4) y meñique en Sol (5)." :
        hand === "izquierda" ? "Meñique en Do (5), anular en Re (4), medio en Mi (3), índice en Fa (2) y pulgar en Sol (1)." :
        "Primero cada mano por separado. Después, si te sentís cómodo, una mano en cada octava y tocá las mismas notas. Para ambas manos usá el acompañamiento libre."}</p>
      <p className="eco-privacy">Mantené los hombros y las muñecas relajados. No fuerces los dedos; si te duele o te cansa, descansá.</p>
    </div>

    <div className="eco-panel">
      <h3>¿Tenés un piano o teclado cerca?</h3>
      <p>Activá el micrófono para que la página reconozca una nota por vez. Si no tenés instrumento, jugá con las cinco teclas de abajo.</p>
      <div className="eco-flex">
        {mic === "off" ? <button type="button" className="eco-second" disabled={busy} onClick={() => void enableMic()}>Activar micrófono</button> :
          <button type="button" className="eco-second" onClick={disableMic}>{mic === "asking" ? "Cancelar permiso" : "Apagar micrófono"}</button>}
        <span className="eco-signal"><span className={"eco-dot" + (mic === "on" ? " on" : "")}/>{mic === "on" ? "Micrófono activo" : mic === "asking" ? "Esperando permiso…" : "Teclado de pantalla"}</span>
      </div>
      <p className="eco-privacy">El audio se analiza solamente en tu dispositivo. No se graba ni se envía. No activamos la cámara. El micrófono solo analiza durante tu turno y se apaga al completar los cuatro ejercicios, al pausar, al tocar juntos, al salir de la página o cuando lo pidas.</p>
      {error && <p className="eco-error" role="alert">{error}</p>}
    </div>
    <div className="eco-progress" aria-label={"Ejercicio " + (level + 1) + " de 4"}>
      {ROUNDS.map((_, i) => <span key={i} className={i <= highest ? "ok" : i === level ? "current" : ""}/>)}
    </div>
    <h3>Ejercicio {level + 1}: {round.name}</h3>
    <p>Escuchá el ejemplo de {round.bpm} pulsos por minuto y repetilo. El reconocimiento comprueba el orden de las notas, no tu velocidad.</p>
    <div className="eco-flex">
      <button type="button" className="eco-primary" onClick={echo} disabled={busy || mic === "asking"}>{phase === "turn" || phase === "success" ? "Volver a escuchar" : "Escuchar y repetir"}</button>
      <button type="button" className="eco-second" aria-pressed={hint} onClick={() => setHint(!hint)}>{hint ? "Ocultar ayuda" : "Ver notas"}</button>
      {(busy || phase === "turn" || mic !== "off") && <button type="button" className="eco-second" onClick={stop}>Pausar</button>}
    </div>
    <div className="eco-phrase" aria-label="Progreso de la melodía">
      {sequence.map((note, i) => <span key={i} className={i < position ? "done" : phase === "turn" && i === position ? "waiting" : ""}>{hint || i < position ? FIVE_NOTES[note].name : "·"}</span>)}
    </div>
    <div className="eco-keys" role="group" aria-label="Cinco teclas del piano">
      {FIVE_NOTES.map((note, i) => <button key={note.name} type="button" aria-label={"Tocar " + note.name} disabled={!(phase === "turn" && mic === "off") && phase !== "practice"}
        onClick={() => void tap(i)} className={visual === i ? "lit" : ""}>{note.name}<span>{hand === "ambas" ? `D${i + 1} · I${5 - i}` : "Dedo " + (hand === "derecha" ? i + 1 : 5 - i)}</span></button>)}
      {[20,40,80].map(x => <span key={x} className="eco-black" aria-hidden="true" style={{left:`calc(${x}% - 5%)`}}/>)}
    </div>
    <div className="eco-status" role="status" aria-live="polite"><strong>{message}</strong>
      <p>{phase === "model" ? "Esperá la señal «Ahora vos»." : phase === "practice" ? "Sin evaluación de ritmo. No importa si te atrasás." :
        phase === "turn" ? `${position}/${sequence.length} notas${heard ? " · Última nota: " + heard : ""}` :
        phase === "success" ? "¡Lo hiciste! Podés repetir, seguir o tocar con acompañamiento." : " "}</p>
    </div>
    {(phase === "practice" || phase === "finished") && <div className="eco-panel"><h3>{phase === "finished" ? "¡Terminaste la práctica!" : `${remaining} s · ${bpm} BPM`}</h3>
      <div className="eco-tempo" role="progressbar" aria-label="Avance del acompañamiento" aria-valuenow={40 - remaining} aria-valuemin={0} aria-valuemax={40}><div style={{width:((40-remaining)/40*100)+"%"}}/></div>
      <p>El ejemplo empieza lento, aumenta suavemente y vuelve a bajar. El micrófono está apagado: tu objetivo es disfrutar y coordinar los dedos, no conseguir un puntaje.</p></div>}
    {highest >= 0 && <div className="eco-flex">
      {highest >= level && level < ROUNDS.length - 1 && !busy && <button type="button" className="eco-primary" onClick={next}>Siguiente melodía</button>}
      <button type="button" disabled={busy || mic === "asking"} className="eco-second" onClick={practice}>Tocar juntos · 40 s</button>
      {level > 0 && !busy && <button type="button" className="eco-second" onClick={first}>Volver al primer ejercicio</button>}
    </div>}
    <p className="eco-privacy">Si el reconocimiento no responde bien, acercá el micrófono, tocá notas individuales en una habitación tranquila o elegí el teclado en pantalla. Todavía estamos mejorando la escucha: tu devolución nos ayuda mucho.</p>
  </section>;
}
