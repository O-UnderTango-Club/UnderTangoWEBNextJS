import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useProjectionSignals, type ProjectionMeter } from "./projection-signals";
import type { ProjectionMidiStrike } from "../860-multiversos/midi-projection";

export const TRAILER_VISUAL_CUE = 70; // Bombo psy, escena visible 69.

// El bloque visible 33–39 conserva un solo canvas entre sus tomas.
const thoughtTreatments = { 34: "pads", 35: "cubo", 36: "vacio", 37: "circuito", 38: "mundos", 39: "resonancia", 40: "pulso" } as const;
const visualTreatments = { 50: "umbral", 87: "ensamble" } as const;
type Treatment = typeof thoughtTreatments[keyof typeof thoughtTreatments] | typeof visualTreatments[keyof typeof visualTreatments];
export function thoughtTreatmentForScene(scene: number | null): Treatment | undefined {
  return scene === null ? undefined : thoughtTreatments[scene as keyof typeof thoughtTreatments];
}
export function treatmentForScene(scene: number): Treatment | undefined {
  return visualTreatments[scene as keyof typeof visualTreatments];
}

const visualLabels: Record<Treatment, string> = {
  pads: "Velos de vidrio que se abren con los acordes y la lupera",
  cubo: "Cubo de veintisiete celdas reactivas",
  vacio: "Conjunto vacío de vidrio atravesado por una diagonal",
  circuito: "Carriles luminosos que conducen entre dos polos",
  mundos: "Cinco mundos en órbita",
  resonancia: "Anillos de resonancia que se ondulan entre sí",
  pulso: "Facetas que convergen en un pulso compartido",
  umbral: "Corredor cristalino de marcos que se abren al tocar",
  ensamble: "Fuelle de láminas de cobre que respira con la música",
};

type LoopHit = {
  at: number;
  strength: number;
  kind: string;
};
type LoopDetector = {
  bands: Float32Array;
  events: readonly LoopHit[];
  tapAudio: (node: AudioNode) => void;
  sample: (seconds: number) => void;
  dispose: () => void;
};
type TrailerEngine = {
  input: {
    useAnalyser: (node: AnalyserNode | null) => void;
    noteOn: (note: number, velocity: number, at: number) => void;
    loopAttack: (hit: LoopHit & { id: string }) => void;
  };
  render: (seconds: number, loopBands?: Float32Array) => void;
  setTreatment: (name: Treatment, time: number) => void;
  setProgress: (progress: number, options?: { inmediato: boolean }) => void;
  dispose: () => void;
};
type EngineModule = {
  crearEscena860: (canvas: HTMLCanvasElement, options: {
    clock: () => number;
    autoStart: boolean;
    maxPixels: number;
    pixelRatio: number;
    shadowSize: number;
    variante?: Treatment;
    movimientoReducido?: boolean;
  }) => Promise<TrailerEngine>;
  Senal860: new (clock: () => number) => LoopDetector;
};
type Props = {
  cue: { context: AudioContext; beginsAt: number };
  seconds: number;
  paused: boolean;
  mix: ProjectionMeter;
  sampleOutput: AudioNode | null;
  fallback?: ReactNode;
  treatment?: Treatment;
  leadSeconds?: number;
};

const engineEntry = "/multiversos/visual-trailer/indice.js";

export function TrailerVisual({ cue, seconds, paused, mix, sampleOutput, fallback, treatment, leadSeconds = 0 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { midi } = useProjectionSignals();
  const [ready, setReady] = useState(false);
  const control = useRef<((paused: boolean) => void) | null>(null);
  const pausedState = useRef(paused);
  const context = cue.context;
  const procedural = treatment !== undefined;
  const current = useRef({ cue, seconds, treatment, leadSeconds });
  useLayoutEffect(() => { current.current = { cue, seconds, treatment, leadSeconds }; }, [cue, seconds, treatment, leadSeconds]);
  useLayoutEffect(() => {
    pausedState.current = paused;
    control.current?.(paused);
  }, [paused]);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const clock = () => context.currentTime;
    const startTime = () => current.current.cue.beginsAt + current.current.leadSeconds;
    const progress = (time: number) => {
      const { seconds, leadSeconds } = current.current;
      return Math.min(1, Math.max(0, (time - startTime()) / Math.max(1, (seconds - leadSeconds) * .88)));
    };
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seenNotes = new WeakSet<ProjectionMidiStrike>();
    const seenLoopHits = new WeakSet<LoopHit>();
    let alive = true;
    const canLoad = () => alive && context.state !== "closed";
    let frame = 0, lastPaint = -Infinity, loopSerial = 0;
    let visible = false, renderedCue: Props['cue'] | undefined;
    setReady(false);
    let visual: TrailerEngine | undefined, detector: LoopDetector | undefined;
    let currentMeter: AnalyserNode | null = null;

    function dispose() {
      cancelAnimationFrame(frame);
      frame = 0;
      detector?.dispose();
      visual?.dispose();
      detector = undefined;
      visual = undefined;
    }

    function fallbackToDrawing() {
      if (!alive) return;
      dispose();
      setReady(false);
    }

    function renderVisual(time: number) {
      if (!visual) return;
      const { cue, treatment } = current.current;
      const reframe = renderedCue !== cue;
      if (reframe && treatment) visual.setTreatment(treatment, time);
      renderedCue = cue;
      visual.setProgress(progress(time), { inmediato: reframe });
      visual.render(time, detector?.bands);
      if (!visible && time >= startTime()) {
        visible = true;
        setReady(true);
      }
    }

    function paint(stamp: number) {
      frame = 0;
      if (!visual || pausedState.current || context.state === "closed") return;
      frame = requestAnimationFrame(paint);
      if (context.state !== "running") return;
      try {
        const time = clock(), wall = stamp / 1000;
        const { cue } = current.current;
        if (time < startTime()) return;
        const take = midi.current;
        if (take?.cue === cue) for (const hit of take.notes) {
          if (seenNotes.has(hit)) continue;
          seenNotes.add(hit);
          const age = Math.max(0, wall - hit.at);
          if (age < .20) visual.input.noteOn(hit.note, hit.velocity, Math.max(cue.beginsAt, time - age));
        }
        if (detector) {
          detector.sample(time);
          for (const hit of detector.events) {
            if (seenLoopHits.has(hit) || hit.at > time) continue;
            seenLoopHits.add(hit);
            visual.input.loopAttack({ at: hit.at, strength: hit.strength, kind: hit.kind, id: "lupera:" + loopSerial++ });
          }
        }
        if (stamp - lastPaint < (reduced ? 100 : 40)) return;
        lastPaint = stamp;
        if (mix.current !== currentMeter) {
          currentMeter = mix.current;
          visual.input.useAnalyser(currentMeter);
        }
        renderVisual(time);
      } catch {
        fallbackToDrawing();
      }
    }

    control.current = (stop: boolean) => {
      if (stop) {
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (visual && !frame) {
        lastPaint = -Infinity;
        frame = requestAnimationFrame(paint);
      }
    };

    async function load() {
      try {
        const engine = await import(/* webpackIgnore: true */ engineEntry) as EngineModule;
        if (!canLoad()) return;
        const created = await engine.crearEscena860(surface!, {
          clock, autoStart: false, maxPixels: procedural ? 245000 : 200000, pixelRatio: 1, shadowSize: 256,
          variante: current.current.treatment, movimientoReducido: reduced,
        });
        if (!canLoad()) { created.dispose(); return; }
        visual = created;
        if (sampleOutput?.context === context) {
          detector = new engine.Senal860(clock);
          detector.tapAudio(sampleOutput);
        }
        currentMeter = mix.current;
        created.input.useAnalyser(currentMeter);
        renderVisual(clock());
        control.current?.(pausedState.current);
      } catch {
        fallbackToDrawing();
      }
    }

    surface.addEventListener("webglcontextlost", fallbackToDrawing);
    void load();
    return () => {
      alive = false;
      surface.removeEventListener("webglcontextlost", fallbackToDrawing);
      control.current = null;
      dispose();
    };
  }, [context, midi, mix, sampleOutput, procedural]);

  return <>
    {!ready && fallback}
    <canvas ref={canvas} className="live-set-drawing trailer-visual" data-ready={ready} data-variant={treatment} aria-hidden={!ready}
      role="img" aria-label={treatment ? visualLabels[treatment] : "Escultura de cristal que responde a la música, al teclado y a la lupera"} />
  </>;
}
