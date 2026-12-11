import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useProjectionSignals, type ProjectionMeter } from "./projection-signals";
import type { ProjectionMidiStrike } from "./midi-projection";

export const TRAILER_VISUAL_CUE = 70; // Bombo psy, escena visible 69.

export const PADS_TREATMENT_CUE = 34; // Pads abiertos, escena visible 33.
const visualTreatments = { 50: "umbral", 87: "ensamble" } as const;
type Treatment = "pads" | typeof visualTreatments[keyof typeof visualTreatments];
export function treatmentForScene(scene: number): Treatment | undefined {
  return visualTreatments[scene as keyof typeof visualTreatments];
}

const visualLabels: Record<Treatment, string> = {
  pads: "Velos de vidrio que se abren con los acordes",
  umbral: "Corredor cristalino de marcos que se abren al tocar",
  ensamble: "Fuelle de láminas de cobre que respira con la música",
};

type LoopHit = {
  at: number;
  strength: number;
  kind: string;
};
type LoopDetector = {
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
  render: (seconds: number) => void;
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
};

const engineEntry = "/multiversos/visual-trailer/indice.js";

export function TrailerVisual({ cue, seconds, paused, mix, sampleOutput, fallback, treatment }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { midi } = useProjectionSignals();
  const [ready, setReady] = useState(false);
  const control = useRef<((paused: boolean) => void) | null>(null);
  const pausedState = useRef(paused);
  const duration = useRef(seconds);
  useLayoutEffect(() => { duration.current = seconds; }, [seconds]);
  useLayoutEffect(() => {
    pausedState.current = paused;
    control.current?.(paused);
  }, [paused]);

  useEffect(() => {
    const surface = canvas.current;
    if (!surface) return;
    const { beginsAt, context } = cue;
    const clock = () => context.currentTime;
    const progress = (time: number) => Math.min(1, Math.max(0, (time - beginsAt) / Math.max(1, duration.current * .88)));
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seenNotes = new WeakSet<ProjectionMidiStrike>();
    const seenLoopHits = new WeakSet<LoopHit>();
    let alive = true;
    const canLoad = () => alive && context.state !== "closed";
    let frame = 0, lastPaint = -Infinity, loopSerial = 0;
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

    function paint(stamp: number) {
      frame = 0;
      if (!visual || pausedState.current || context.state === "closed") return;
      frame = requestAnimationFrame(paint);
      if (context.state !== "running") return;
      try {
        const time = clock(), wall = stamp / 1000;
        const take = midi.current;
        if (take?.cue === cue) for (const hit of take.notes) {
          if (seenNotes.has(hit)) continue;
          seenNotes.add(hit);
          const age = Math.max(0, wall - hit.at);
          if (age < .20) visual.input.noteOn(hit.note, hit.velocity, Math.max(beginsAt, time - age));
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
        visual.setProgress(progress(time));
        visual.render(time);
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
          clock, autoStart: false, maxPixels: treatment ? 245000 : 200000, pixelRatio: 1, shadowSize: 256,
          variante: treatment, movimientoReducido: reduced,
        });
        if (!canLoad()) { created.dispose(); return; }
        visual = created;
        if (sampleOutput?.context === context) {
          detector = new engine.Senal860(clock);
          detector.tapAudio(sampleOutput);
        }
        currentMeter = mix.current;
        created.input.useAnalyser(currentMeter);
        created.setProgress(progress(clock()), { inmediato: true });
        created.render(clock());
        setReady(true);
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
  }, [cue, midi, mix, sampleOutput, treatment]);

  return <>
    {!ready && fallback}
    <canvas ref={canvas} className="live-set-drawing trailer-visual" data-ready={ready} data-variant={treatment} aria-hidden={!ready}
      role="img" aria-label={treatment ? visualLabels[treatment] : "Escultura de cristal que responde a la música, al teclado y a la lupera"} />
  </>;
}
