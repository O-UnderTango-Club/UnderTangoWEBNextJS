"use client";

import { useEffect, useRef, useState } from "react";
import { accompaniment, FIVE_NOTES, ROUNDS } from "./pianoPitch";
import { createNoteReader, micMessage } from "./pianoInput";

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
  const inputNodes = useRef<AudioNode[]>([]), micFrame = useRef(0), soundFrame = useRef(0);
  const requestRef = useRef(0), soundToken = useRef(0), notesRef = useRef<OscillatorNode[]>([]);
  const reader = useRef(createNoteReader());
  const [meter, setMeter] = useState(0), [signal, setSignal] = useState("waiting"), [detected, setDetected] = useState("");
  const [inputs, setInputs] = useState<MediaDeviceInfo[]>([]), [inputName, setInputName] = useState(""), [selected, setSelected] = useState("");
  const micFeedback = signal === "paused" ? "Se pausó el audio. Reiniciá el micrófono." :
    signal === "muted" ? "La entrada está silenciada. Revisá el micrófono o elegí otro." :
    signal === "silent" ? "Todavía no llega sonido." :
    detected ? "Escucho " + detected :
    signal === "sound" ? "Llega sonido. Tocá una sola nota y sostenela un poquito." :
    "Tocá una nota para probar el sonido.";
  const round = ROUNDS[level], sequence = round.sequence, busy = phase === "model" || phase === "practice";
  const changePhase = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  function resetDetector() {
    reader.current.reset();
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
    inputNodes.current.forEach(node => node.disconnect()); inputNodes.current = [];
    resetDetector();
  }
  function disableMic() {
    releaseMic(); setMic("off"); setHeard(""); setMeter(0); setSignal("waiting"); setDetected("");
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
  async function resumeAudio(ctx: AudioContext) {
    if (ctx.state === "running") return;
    let timer = 0;
    try {
      await Promise.race([ctx.resume(), new Promise<never>((_, reject) => {
        timer = window.setTimeout(() => reject(new Error("Audio paused")), 4000);
      })]);
      if (String(ctx.state) !== "running") throw new Error("Audio unavailable");
    } finally { window.clearTimeout(timer); }
  }
  async function audioContext() {
    const ctx = ctxRef.current ?? (ctxRef.current = new AudioContext({ latencyHint: "interactive" }));
    await resumeAudio(ctx);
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
      // during reference playback. Release it after the last round.
      if (levelRef.current === ROUNDS.length - 1) disableMic();
    } else {
      setMessage(next + " de " + current.length + " notas. ¡Seguí a tu ritmo!");
    }
  }
  function refreshInputs() {
    if (window.location.search.includes("test_piano_signal")) {
      setInputs([{deviceId:"quiet",label:"Prueba de silencio"},{deviceId:"tone", label:"Prueba de notas suaves"}] as MediaDeviceInfo[]); return;
    }
    const attempt = requestRef.current;
    void navigator.mediaDevices?.enumerateDevices?.().then(list => {
      if (attempt === requestRef.current) setInputs(list.filter(d => d.kind === "audioinput" && d.deviceId));
    }).catch(() => {});
  }
  useEffect(() => {
    if (mic !== "on") return;
    const devices = navigator.mediaDevices;
    devices.addEventListener?.("devicechange", refreshInputs);
    return () => devices.removeEventListener?.("devicechange", refreshInputs);
  }, [mic]);
  async function enableMic(deviceId = "") {
    if (mic === "asking" || busy) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setError("Abrí el enlace directamente en Chrome o Safari para usar el micrófono. También podés tocar en pantalla.");
      return;
    }
    releaseMic();
    const request = requestRef.current;
    const current = () => requestRef.current === request && !document.hidden;
    setMeter(0); setMic("asking"); setError(""); setSignal("waiting"); setDetected(""); setHeard("");
    let input: MediaStream | null = null;
    try {
      const ctx = await audioContext();
      if (!current()) return;
      const preferred: MediaTrackConstraints = {
        ...(deviceId ? {deviceId: {exact: deviceId}} : {}),
        channelCount: {ideal: 1}, echoCancellation: {ideal: false},
        noiseSuppression: {ideal: false}, autoGainControl: {ideal: false}
      };
      try {
        if (window.location.search.includes("test_piano_signal")) {
          const dest = ctx.createMediaStreamDestination();
          input = dest.stream;
          if (deviceId === "tone") {
            for (let i=0; i<120; i++) {
              const at = ctx.currentTime + .25 + i*.52;
              const osc = ctx.createOscillator(), g = ctx.createGain();
              osc.frequency.value = [261.626,293.665,329.628][i%3];
              g.gain.value=.002; osc.connect(g); g.connect(dest);
              osc.start(at);osc.stop(at+.34);
            }
          }
        } else input = await navigator.mediaDevices.getUserMedia({audio: preferred, video: false});
      } catch (e) {
        if (!current()) return;
        // Retry unsupported constraints only, never a permission denial.
        if (deviceId || !["TypeError","OverconstrainedError"].includes((e as Error).name)) throw e;
        input = await navigator.mediaDevices.getUserMedia({audio: true, video: false});
      }
      if (!current()) { input.getTracks().forEach(t => t.stop()); return; }
      const stream = input;
      streamRef.current = stream;
      const trackIn = stream.getAudioTracks()[0];
      if (!trackIn || trackIn.readyState !== "live") throw new DOMException("No input", "NotFoundError");
      await resumeAudio(ctx);
      if (!current()) return;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = ctx.sampleRate > 55000 ? 4096 : 2048;
      const source = ctx.createMediaStreamSource(stream);
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass"; filter.frequency.value = 80; filter.Q.value = 0.7;
      const mute = ctx.createGain(); mute.gain.value = 0;
      inputNodes.current = [source, filter, analyser, mute];
      // Keep the graph rendering even when the example is silent. No monitoring.
      source.connect(filter); filter.connect(analyser); analyser.connect(mute); mute.connect(ctx.destination);
      setSelected(deviceId || "quiet");
      setInputName(trackIn.label || "Entrada predeterminada");
      setMic("on"); resetDetector(); track("eco_mic_on");
      refreshInputs();
      trackIn.onended = () => {
        if (current()) {
          disableMic(); setSelected(""); refreshInputs(); setError("El micrófono se desconectó. Activá otra entrada o seguí con el teclado de pantalla.");
        }
      };
      const buffer = new Float32Array(analyser.fftSize);
      let last = -Infinity, painted = -Infinity, lastLevel = -Infinity, lastPitch = -Infinity;
      let since = performance.now(), previous = "";
      const listen = (now: number) => {
        if (!current()) return;
        micFrame.current = requestAnimationFrame(listen);
        const mode = phaseRef.current;
        if (mode !== previous) {
          resetDetector(); setDetected(""); setMeter(0); setSignal("waiting");
          previous = mode; since = now; lastLevel = lastPitch = -Infinity;
        }
        // Reference and joint playback cannot contribute to the answer.
        if ((mode !== "idle" && mode !== "turn") || now - last < 32) return;
        last = now;
        if (ctx.state !== "running" || trackIn.muted) {
          setSignal(ctx.state !== "running" ? "paused" : "muted");
          resetDetector(); setMeter(0); setDetected(""); since = now; return;
        }
        analyser.getFloatTimeDomainData(buffer);
        const result = reader.current.read(buffer, ctx.sampleRate);
        if (result.level > 14) lastLevel = now;
        if (result.midi !== null) {
          lastPitch = now; setDetected(chromatic[result.midi % 12]);
        }
        if (now - painted >= 85) {
          setMeter(result.level); painted = now;
          if (now - lastPitch > 1400) setDetected("");
          setSignal(now - lastPitch < 1400 ? "note" : now - lastLevel < 900 ? "sound" :
            now - since > 3200 ? "silent" : "waiting");
        }
        if (mode === "turn" && result.attack !== null) acceptNote(result.attack);
      };
      micFrame.current = requestAnimationFrame(listen);
    } catch (e) {
      input?.getTracks().forEach(t => t.stop());
      if (!current()) return;
      disableMic(); track("eco_mic_unavailable"); setError(micMessage(e)); setSelected("");
      refreshInputs();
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
    setHeard("");
    const nextLevel = ++levelRef.current;
    setLevel(nextLevel); positionRef.current = 0; setPosition(0); setVisual(-1);
    changePhase("idle");
    setMessage("Una melodía un poquito más larga. Escuchala primero.");
  }
  function first() {
    cancelSound(); resetDetector(); setHeard(""); levelRef.current = 0; positionRef.current = 0;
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
      .eco-input{display:block;margin:12px 0;color:#ccdfd1;font-size:14px;overflow-wrap:anywhere}
      .eco-input select{display:block;width:100%;max-width:100%;margin-top:5px;padding:10px 8px;font-size:16px;background:#203d30;color:#f5f5ea;border:1px solid #658571;border-radius:8px}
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
      <p>Activá el micrófono y tocá un Do cerca del centro del teclado. Si aparece «Escucho Do», ya podés empezar. También podés jugar con las teclas de la pantalla.</p>
      <div className="eco-flex">
        {mic === "off" ? <button type="button" className="eco-second" disabled={busy} onClick={() => void enableMic(selected)}>Simular micrófono</button> :
          <button type="button" className="eco-second" onClick={disableMic}>{mic === "asking" ? "Cancelar" : "Apagar micrófono"}</button>}
        <span className="eco-signal"><span className={"eco-dot" + (mic === "on" ? " on" : "")}/>{mic === "on" ? "Micrófono activo" : mic === "asking" ? "Esperando permiso del navegador…" : "Teclado de pantalla"}</span>
      </div>
      {(mic === "on" || error) && (inputs.length > 1 || (inputs.length > 0 && mic === "off")) ?
        <label className="eco-input">Entrada de audio
          <select value={selected} disabled={busy || mic === "asking"} onChange={event => void enableMic(event.target.value)}>
            {!inputs.some(d => d.deviceId === selected) && <option value={selected}>{mic === "on" ? inputName : "Elegí un micrófono"}</option>}
            {inputs.map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || "Micrófono " + (i + 1)}</option>)}
          </select>
        </label> : mic === "on" && <p className="eco-input">{inputName}</p>}
      {mic === "on" && (phase === "idle" || phase === "turn") && <>
        <div className="eco-tempo" role="meter" aria-label="Nivel del micrófono" aria-valuenow={meter} aria-valuemin={0} aria-valuemax={100}><div style={{width: meter + "%"}}/></div>
        <p><strong>{micFeedback}</strong></p>
        {signal === "silent" && <p>¿Se mueve la barra si hablás? Si queda quieta, revisá el botón de silencio y la entrada de audio de la PC. Si se mueve, acercá el micrófono al piano y comprobá que suene por los parlantes.</p>}
        {["paused","muted","silent"].includes(signal) && <button type="button" className="eco-second" onClick={() => void enableMic(selected)}>Reiniciar micrófono</button>}
        {phase === "idle" && detected && <p>Para empezar, tocá «Escuchar y repetir».</p>}
      </>}
      {mic === "on" && phase === "model" && <p>Mientras suena el ejemplo, la escucha está en pausa.</p>}
      {error && <p className="eco-error" role="alert">{error}</p>}
      <p className="eco-privacy">El micrófono analiza el sonido en tu dispositivo al probar la entrada y durante tu turno. No se graba ni se envía audio. No usamos la cámara. Se apaga al pausar, salir, cambiar de pestaña, tocar juntos o completar los cuatro ejercicios.</p>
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
    {phase === "turn" && mic === "on" && <div className="eco-flex">
      <span className="eco-signal">{micFeedback}</span>
      <button type="button" className="eco-second" onClick={disableMic}>Usar teclado en pantalla</button>
    </div>}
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
