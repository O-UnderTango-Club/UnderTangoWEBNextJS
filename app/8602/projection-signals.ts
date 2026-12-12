import {createContext, useContext, useEffect, useMemo, useRef} from "react";
import type {WeaveGesture} from "../860-multiversos/interlude-gesture";
import {ORIGINAL_NOTES} from "../860-multiversos/frequency-tuning";
import {useTempo} from "./tempo";
import type {PercussionCursor} from "../860-multiversos/score-percussion";
import type {ProjectionMidiSource} from "../860-multiversos/midi-projection";

const SPECTRUM_BANDS = 12;
const spectrumEdge = (i:number) => 35 * (12000 / 35) ** (i / SPECTRUM_BANDS);

function emptyFrame() {
  return {noteCount:0,low:0, mid:0, high:0, rms:0, attack:0, frequency:0, time:0, beat:0, beats:0, gesture:0,
    bpm:0, hasAudio:false, sampleRms:0, spectrum:new Float32Array(SPECTRUM_BANDS), harmonics:new Float32Array(ORIGINAL_NOTES.length), wave:new Uint8Array(1024).fill(128)};
}
export type ProjectionSignals = {current:ReturnType<typeof emptyFrame>;percussion:PercussionCursor|null;weave:WeaveGesture|null;midi:ProjectionMidiSource};
export type ProjectionMeter = {current:AnalyserNode|null};
export type ProjectionAttack = {current:{count:number; frequency:number; velocity:number}};
export const ProjectionSignalContext = createContext<ProjectionSignals|null>(null);
export function useProjectionSignals(): ProjectionSignals {
  const signals = useContext(ProjectionSignalContext);
  if (!signals) throw new Error("Falta la señal de la proyección");
  return signals;
}

function bandLevel(bins:Uint8Array, widthHz:number, fromHz:number, toHz:number) {
  const first=Math.max(1,Math.ceil(fromHz/widthHz)), end=Math.min(bins.length,Math.ceil(toHz/widthHz));
  if (end<=first) {
    const nearest=Math.round(Math.sqrt(fromHz*toHz)/widthHz);
    return (bins[Math.max(1,Math.min(bins.length-1,nearest))] ?? 0)/255;
  }
  let peak=0, sum=0;
  for(let i=first;i<end;i++) {peak=Math.max(peak,bins[i]);sum+=bins[i]*bins[i];}
  return (.55*peak + .45*Math.sqrt(sum/(end-first)))/255;
}

export function useSceneSignals(scene:number|null, context:AudioContext|null, beginsAt:number,
    paused:boolean, mix:ProjectionMeter, room:ProjectionMeter, strikes:ProjectionAttack,
    percussion:PercussionCursor|null, midi:ProjectionMidiSource, captureBands=false, weave:WeaveGesture|null=null, sampleOutput:AudioNode|null=null):ProjectionSignals {
  const state = useRef<ReturnType<typeof emptyFrame>|null>(null);
  const frame=state.current ?? (state.current=emptyFrame());
  const signals=useMemo(()=>({current:frame,percussion,weave,midi}),[frame,percussion,weave,midi]);
  const {bpm,clock}=useTempo(scene);
  const transport=useRef({bpm,clock});
  useEffect(()=>{transport.current={bpm,clock};},[bpm,clock]);

  useEffect(()=>{
    if (scene===null || !context) return;
    const frame=signals.current;
    let seen=strikes.current.count, lastAttack=-Infinity, velocity=0;
    let pending=0, lastSample=-Infinity;
    let bins=new Uint8Array(0);
    frame.wave.fill(128);
    frame.harmonics.fill(0);
    frame.spectrum.fill(0);
    frame.low=frame.mid=frame.high=frame.rms=frame.attack=frame.frequency=frame.gesture=0;
    frame.hasAudio=false;
    frame.sampleRms=0;
    const sampleMeter = sampleOutput?.context === context ? context.createAnalyser() : null;
    const samples = sampleMeter ? new Float32Array(1024) : null;
    if (sampleMeter) {
      sampleMeter.fftSize = 1024;
      sampleOutput?.connect(sampleMeter);
    }
    function sample(timestamp:number) {
      const ctx=context!;
      const now=ctx.currentTime;
      frame.time=Math.max(0,now-beginsAt);
      const {bpm,clock}=transport.current;
      frame.bpm=bpm;
      frame.beats=Math.max(0,now-clock(ctx))*bpm/60;
      frame.beat=frame.beats%1;
      if (paused) return;
      pending=requestAnimationFrame(sample);
      if (timestamp-lastSample<1000/40) return;
      frame.gesture*=Math.exp(-.005*(timestamp-lastSample));
      lastSample=timestamp;
      const note=strikes.current;
      frame.noteCount=note.count;
      if (note.count!==seen) {
        seen=note.count;lastAttack=now;velocity=note.velocity;frame.frequency=note.frequency;
      }
      frame.attack=velocity*Math.exp(-5.5*Math.max(0,now-lastAttack));
      if (sampleMeter && samples) {
        sampleMeter.getFloatTimeDomainData(samples);
        let power = 0;
        for (const sample of samples) power += sample * sample;
        frame.sampleRms = Math.sqrt(power / samples.length);
      }
      const node=(scene===89 && room.current) || mix.current;
      frame.hasAudio=Boolean(node);
      if (node) {
        node.getByteTimeDomainData(frame.wave);
        let power=0;
        for (const value of frame.wave) power+=((value-128)/128)**2;
        frame.rms=Math.sqrt(power/frame.wave.length);
        if (captureBands || weave || scene===44 || scene===78) {
          if (bins.length!==node.frequencyBinCount) bins=new Uint8Array(node.frequencyBinCount);
          node.getByteFrequencyData(bins);
          const widthHz=ctx.sampleRate/node.fftSize;
          if (weave) {
            for (const [i, hz] of ORIGINAL_NOTES.entries()) {
              const bin = hz / widthHz, left = Math.floor(bin), fraction = bin - left;
              frame.harmonics[i] = ((1 - fraction) * bins[left] + fraction * bins[left + 1]) / 255;
            }
          }
          frame.low=bandLevel(bins,widthHz,20,250);
          frame.mid=bandLevel(bins,widthHz,250,2400);
          frame.high=bandLevel(bins,widthHz,2400,16000);
          if (captureBands) for (let i=0;i<frame.spectrum.length;i++) {
            frame.spectrum[i]=bandLevel(bins,widthHz,spectrumEdge(i),spectrumEdge(i+1));
          }
        }
      } else {
        if (frame.rms>0) frame.wave.fill(128);
        frame.harmonics.fill(0);
        frame.spectrum.fill(0);
        frame.low=frame.mid=frame.high=frame.rms=0;
      }
    }
    sample(performance.now());
    return () => {
      cancelAnimationFrame(pending);
      if (sampleMeter) sampleOutput?.disconnect(sampleMeter);
    };
  },[scene,context,beginsAt,paused,mix,room,strikes,signals,captureBands,weave,sampleOutput]);
  return signals;
}
