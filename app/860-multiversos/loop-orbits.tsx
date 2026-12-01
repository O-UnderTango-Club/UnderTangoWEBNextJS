import { useEffect, useRef } from "react";
import { LAYERS as scoreLayers } from "./layer-take";
import { gestureAt, haloBreath, loopPhase, loopPosition, type LoopGesture, type LoopGestureSource, type LoopPhase } from "./loop-gestures";

type Drawing = {
  id: number; slot: number; muted: boolean; stopped: boolean; volume: number;
  wave: Float32Array; gestures: readonly LoopGesture[];
};
type Playing = LoopPhase & { source: { context: BaseAudioContext } };
const circle = 2 * Math.PI;
const AIR_SLOT = 8;
const patterns = [2, 3, 8, 4, 3, 7, 5, 9];
const LAYERS = [...scoreLayers.map((layer, i) => ({ color: layer.color, pattern: patterns[i] })), { color: "#e4ecff", pattern: 1 }];

export function LoopOrbits({ context, clips, voices, notes, slot, paused, audible }: {
  context: AudioContext;
  clips: { current: readonly Drawing[] };
  voices: { current: ReadonlyMap<number, Playing> };
  notes: LoopGestureSource;
  slot: number;
  paused: boolean;
  audible: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const surface = canvas.current;
    const g = surface?.getContext("2d");
    if (!surface || !g) return;
    const drawing = g;
    const element = surface;
    let width = 0, height = 0, frame = 0;

    function size() {
      width = element.clientWidth;
      height = element.clientHeight;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      element.width = Math.round(width * scale);
      element.height = Math.round(height * scale);
      drawing.setTransform(scale, 0, 0, scale, 0, 0);
    }

    function draw() {
      drawing.clearRect(0, 0, width, height);
      const now = context.currentTime;
      const radius = Math.min(width * .47, height * .37);
      const step = radius / 10;
      drawing.save();
      drawing.translate(width * .5, height * .52);
      const radiusOf = (index: number) => step * (index + 1.25);
      const point = (angle: number, distance: number) =>
        [Math.cos(angle) * distance, Math.sin(angle) * distance * .92] as const;

      if (audible) for (const clip of clips.current) {
        const voice = voices.current.get(clip.id);
        if (!voice || voice.source.context !== context || now < voice.phaseTime || clip.stopped || clip.muted || clip.volume === 0) continue;
        const layer = LAYERS[clip.slot];
        if (!layer || !clip.wave.length) continue;
        const pos = loopPosition(voice, now), phase = pos / voice.duration;
        const index = Math.min(clip.wave.length - 1, Math.floor(phase * clip.wave.length));
        const strength = Math.min(1, Math.sqrt(clip.wave[index] * 15));
        const center = radiusOf(clip.slot);
        const isAir = clip.slot === AIR_SLOT;
        const breath = isAir ? haloBreath(pos, voice.duration) : 0;
        drawing.strokeStyle = drawing.fillStyle = layer.color;
        drawing.globalAlpha = .26 + .40 * strength;
        drawing.lineWidth = isAir ? 1.4 : 1 + strength;
        drawing.beginPath();
        for (let i = 0; i <= clip.wave.length; i++) {
          const fraction = i / clip.wave.length;
          const angle = fraction * circle - Math.PI / 2;
          const wave = Math.min(1, Math.sqrt(clip.wave[i % clip.wave.length] * 15));
          const corrugation = Math.cos(angle * layer.pattern) * step * wave * .25;
          const distance = center + corrugation + step * breath * .17;
          if (i === 0) drawing.moveTo(...point(angle, distance));
          else drawing.lineTo(...point(angle, distance));
        }
        drawing.stroke();

        const head = phase * circle - Math.PI / 2;
        if (isAir && strength > .015) {
          drawing.globalAlpha = strength * (.18 + breath * .45);
          drawing.lineWidth = step * (.12 + .18 * breath);
          drawing.beginPath();
          drawing.ellipse(0, 0, center + step * .28, (center + step * .28) * .92, 0, 0, circle);
          drawing.stroke();
        }
        if (strength > .015) {
          drawing.globalAlpha = .5 + .5 * strength;
          const [x, y] = point(head, center);
          drawing.beginPath();
          drawing.arc(x, y, Math.max(1.5, step * (.07 + .11 * strength)), 0, circle);
          drawing.fill();
        }
        for (const note of clip.gestures) {
          const age = loopPhase(pos - note.start, voice.duration);
          if (!gestureAt(note, pos, voice.duration) || strength <= .015) continue;
          const vector = Math.log2(Math.max(18, note.frequency) / 55);
          const detour = Math.sin(age * (.8 + vector)) * step * .21;
          const [x, y] = point(head + (note.pitch % 12 - 5.5) * .018, center + detour);
          drawing.globalAlpha = strength * (.4 + .6 * note.velocity);
          drawing.beginPath();
          drawing.arc(x, y, Math.max(1.3, step * (.08 + note.velocity * .12)), 0, circle);
          drawing.fill();
        }
      }

      if (!paused && LAYERS[slot]) for (const note of notes.held(context)) {
        const age = Math.max(0, now - note.time);
        const [x, y] = point(age * 3 + note.pitch * .13, radiusOf(slot));
        drawing.strokeStyle = LAYERS[slot].color;
        drawing.globalAlpha = .45 + .35 * note.velocity;
        drawing.lineWidth = 1.3;
        drawing.beginPath();
        drawing.arc(x, y, Math.max(2, step * (.09 + note.velocity * .14)), 0, circle);
        drawing.stroke();
      }
      drawing.restore();
      if (!paused) frame = requestAnimationFrame(draw);
    }

    const resize = new ResizeObserver(() => { size(); if (paused) draw(); });
    resize.observe(element);
    size();
    draw();
    return () => { resize.disconnect(); cancelAnimationFrame(frame); };
  }, [context, clips, voices, notes, slot, paused, audible]);
  return <canvas ref={canvas} className="live-set-drawing" aria-label="Órbitas y ondas de las nueve capas" />;
}
