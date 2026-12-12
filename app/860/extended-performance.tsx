import type { LoopGestureSource } from "../860-multiversos/loop-gestures";
import { showsRubikField } from "../860-multiversos/rubik-connections";
import { useSavedSetting } from "./saved-setting";
import { TOP_KEYS } from "./control-map";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { InterlockedSpirals, SpiralProjection } from "../8602/spiral";
import type { ProjectionMidiSource } from "../860-multiversos/midi-projection";
import { appendVisualNotes, createVisualHistory, LiveChordTimeline } from "../8602/chord-loop-view";
import { cubeIndexForMidi, CUBE_FIRST_MIDI, CUBE_SIZE, CUBE_TRACK_NAMES, CUBE_TRACKS, DEFAULT_A4, FACE_NAMES, getCubeKeys, isTimbreScene, MATRIX_ORDER, TIMBRE_NAMES,
  type CubeTrack, type ExtendedScene, type TimbreScene } from "../860-multiversos/extended-scenes";
import { createPerformanceNotes, type NoteFrequency, type PerformanceInput } from "../860-multiversos/performance-notes";
import { createTimbreRack } from "../860-multiversos/timbre-rack";
import { playOpeningStrings, playMelodicStudy, playStudyFace, createSceneInstrument, usesSceneKeyboard } from "../860-multiversos/scene-instrument";
import {createRitualInstrument} from "../860-multiversos/ritual-percussion";
import {ritualLayer} from "../860-multiversos/ritual-patterns";
import {noiseKeyboard} from "../860-multiversos/noise-keyboard";
import {createPlayedPercussion,isPlayedPercussionScene,type PercussionCapture,type PercussionCursor} from "../860-multiversos/score-percussion";
import { NUMEROLOGY_PROLOGUE_CUE, TONAL_FIRST_CUE } from "../860-multiversos/show-score";
import { useTempo } from "../8602/tempo";
import type { LeadInClock } from "../860-multiversos/dj-lead-in";
import type { WeaveGesture } from "../860-multiversos/interlude-gesture";

type OutputRef = { current: GainNode | null };
type TrackNotes = [NoteFrequency[], NoteFrequency[], NoteFrequency[]];
const EMPTY_TRACKS: TrackNotes = [[], [], []];

export function isPlayableExtendedScene(scene: ExtendedScene | null) {
  return scene === 15 || scene === 18 || isTimbreScene(scene);
}

// Each MIDI pitch class selects one one-shot, across the entire keyboard.
const octaveDrums = [
  ["sine", 135, 45, .32],       // C: kick
  ["triangle", 1370, 820, .045], // C#: rim
  ["noise", 1700, 920, .16],    // D: snare
  ["clap", 1600, 1080, .19],    // D#: clap
  ["sine", 215, 98, .29],       // E: low tom
  ["sine", 325, 171, .23],      // F: high tom
  ["noise", 8400, 6300, .052],  // F#: closed hat
  ["triangle", 660, 360, .10],  // G: woodblock
  ["noise", 7500, 4100, .38],   // G#: open hat
  ["sine", 480, 225, .14],      // A: bongo
  ["square", 580, 546, .12],    // A#: cowbell
  ["metal", 1850, 1760, .62],   // B: triangle
] as const;
const kitNoise=new WeakMap<BaseAudioContext,AudioBuffer>();
function strikeOctaveDrum(bus:GainNode,note:number,velocity:number){
  const [kind,from,to,tail]=octaveDrums[(note%12+12)%12];
  const ctx=bus.context,now=ctx.currentTime,end=now+tail;
  const env=ctx.createGain(), peak=(kind==="square"?.10:.32)*Math.max(.03,Math.min(1,velocity));
  env.connect(bus);
  env.gain.setValueAtTime(.00001,now);
  env.gain.exponentialRampToValueAtTime(peak,now+.003);
  if(kind==="clap") for(const offset of [.013,.027]){
    env.gain.exponentialRampToValueAtTime(peak*.12,now+offset);
    env.gain.exponentialRampToValueAtTime(peak,now+offset+.003);
  }
  env.gain.exponentialRampToValueAtTime(.00001,end);
  if(kind==="noise" || kind==="clap"){
    let buffer=kitNoise.get(ctx);
    if(!buffer){buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      kitNoise.set(ctx,buffer);}
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    src.buffer=buffer;filter.type="bandpass";filter.Q.value=.75;
    filter.frequency.setValueAtTime(from,now);filter.frequency.exponentialRampToValueAtTime(to,end);
    src.connect(filter).connect(env);src.onended=()=>{src.disconnect();filter.disconnect();env.disconnect();};
    src.start(now,Math.random()*.45);src.stop(end);
  }else{
    const ratios=kind==="metal"?[1,1.48,2.16]:kind==="square"?[1,1.47]:[1];
    let remaining=ratios.length;
    for(const ratio of ratios){const src=ctx.createOscillator();src.type=kind==="metal"?"sine":kind;
      src.frequency.setValueAtTime(from*ratio,now);src.frequency.exponentialRampToValueAtTime(to*ratio,now+tail*.7);
      src.connect(env);src.onended=()=>{src.disconnect();if(--remaining===0)env.disconnect();};src.start(now);src.stop(end);}
  }
}

export function useExtendedPerformance(scene: ExtendedScene | null, clock: AudioContext | null, output: OutputRef,
  routing: { current: PerformanceInput | null }, manualOutput: GainNode | null, firstMidi: number,
  percussionCursor: PercussionCursor | null, percussionCapture: PercussionCapture, weaveGesture: WeaveGesture, loopGestures: LoopGestureSource,
  leadInClock: { current: LeadInClock | null }) {
  const [selected, setSelected] = useSavedSetting<CubeTrack>("selected", 0);
  const [a4, setA4] = useSavedSetting("a4", DEFAULT_A4);
  const [amounts, setAmounts] = useSavedSetting<Partial<Record<TimbreScene, number>>>("amounts", {});
  const [live, setLive] = useState<TrackNotes>(EMPTY_TRACKS);
  const heldVisualNotes = useRef<TrackNotes>(EMPTY_TRACKS);
  const cubeFieldActive = useRef(false);
  cubeFieldActive.current = showsRubikField(scene);
  const showKeyVisuals = scene === null || scene <= 24 || scene > 30;
  const keyVisualsEnabled = useRef(showKeyVisuals);
  keyVisualsEnabled.current = showKeyVisuals;
  useEffect(() => {
    if (showKeyVisuals) setLive(heldVisualNotes.current);
  }, [showKeyVisuals]);
  const selectedRef = useRef(selected);
  const numeric = scene !== null && scene < TONAL_FIRST_CUE;
  const instrument = useRef<OutputRef["current"]>(null);
  const rack = useRef<ReturnType<typeof createTimbreRack> | null>(null);
  const auditionRack = useRef<ReturnType<typeof createTimbreRack> | null>(null);
  const attack = useRef({ count: 0, frequency: 0, velocity: 0 });
  const {bpm,clock:beatOrigin}=useTempo(scene);
  const study = scene !== null && scene >= 16 && scene <= 30;
  // The performer may hold a chord across these cues. Only new attacks read the new color.
  const tonalFace = useRef<number | null>(null);
  tonalFace.current = scene === TONAL_FIRST_CUE ? 18 : scene === TONAL_FIRST_CUE + 1 ? 0 : null;
  const melodicScene = useRef(0);
  melodicScene.current = scene !== null && scene >= 22 && scene <= 30 ? scene-1 : 0;
  const studyColor = useRef(16);
  studyColor.current = study && scene !== null && scene >= 23 ? scene : 16;
  const voiceGroup = study ? 16 : scene;
  const percussion=!study && !(scene!==null && scene>=32 && scene<=40) && !isPlayedPercussionScene(scene) && !!ritualLayer(scene);
  const transport=useRef({bpm,beatOrigin});
  transport.current={bpm,beatOrigin};
  const player = useRef<{ strike: (id: string, track: CubeTrack, index: number, velocity: number) => void; release: (id: string) => void } | null>(null);
  const timbre = isTimbreScene(scene) ? scene : null;
  const loopScene = scene!==null && scene>=31 && scene<=40 ? null : study ? 20 : percussion ? null : timbre ? 20 : scene === 15 || scene === 18 ? scene : null;
  const loopCue = useMemo(() => clock && loopScene ? { context: clock, beginsAt: clock.currentTime } : null, [clock, loopScene]);
  const three = loopScene === 15 || scene === 18;
  const keys = useMemo(() => getCubeKeys(!numeric, a4, firstMidi), [a4, numeric, firstMidi]);
  const strength = timbre ? amounts[timbre] ?? 72 : 72;
  const rackStrength = study ? (scene !== null && scene >= 23 ? strength * .10 : 0) : strength;
  const rackScene = study && scene !== null && scene <= 22 ? 20 : timbre;

  useEffect(() => {
    const bus=manualOutput;
    if(!bus || scene===null || study)return;
    if(percussion){
      const drum=createRitualInstrument(scene,bus,firstMidi,(frequency,velocity)=>{
        attack.current={count:attack.current.count+1,frequency,velocity};
      }, a4);
      const touch={strike:(_id:string,track:CubeTrack,index:number,v:number)=>drum.strike(firstMidi+track*CUBE_SIZE+index,v),release:()=>{}};
      routing.current=drum.routing;player.current=touch;
      return ()=>{
        if(routing.current===drum.routing)routing.current=null;
        if(player.current===touch)player.current=null;
        drum.close();
      };
    }
    if(scene!==31 && !usesSceneKeyboard(scene))return;
    const onAttack=(frequency:number,velocity:number)=>{
      attack.current={count:attack.current.count+1,frequency,velocity};
    };
    const synth=scene===31 ? noiseKeyboard(bus,firstMidi,onAttack) : percussionCursor && isPlayedPercussionScene(scene)
      ? createPlayedPercussion(scene,bus,percussionCursor,onAttack,()=>({bpm:transport.current.bpm,origin:transport.current.beatOrigin(bus.context)}))
      : createSceneInstrument(scene,bus,a4,()=>{
        const guide = leadInClock.current;
        return guide?.context === bus.context ? guide
          : { bpm: transport.current.bpm, origin: transport.current.beatOrigin(bus.context) };
      },onAttack,weaveGesture,loopGestures,firstMidi);
    const prefix=(device:string)=>`midi:${JSON.stringify(device)}:`;
    const pedals=new Set<string>(), sustained=new Set<string>();
    const play=(key:string,note:number,velocity:number)=>{
      if(velocity<=0)synth.release(key);
      else if(bus.context.state==="running")synth.press(key,note,Math.min(1,velocity));
    };
    const destination: PerformanceInput={
      midiNote:(device,channel,note,velocity)=>{
        const channelKey=prefix(device)+channel+":", key=channelKey+note;
        if(velocity<=0 && pedals.has(channelKey))sustained.add(key);
        else {
          sustained.delete(key);
          const pitch = numeric ? CUBE_FIRST_MIDI + note - firstMidi : note;
          if (velocity <= 0 || scene===15 || !numeric || pitch >= CUBE_FIRST_MIDI) play(key,pitch,velocity);
        }
      },
      sustainMidi:scene!==88 && scene!==89 ? undefined : (device,channel,down)=>{
        const channelKey=prefix(device)+channel+":";
        if(down)pedals.add(channelKey);
        else {
          pedals.delete(channelKey);
          for(const key of sustained)if(key.startsWith(channelKey)){sustained.delete(key);synth.release(key);}
        }
      },
      computerNote:(key,note,down)=>play("piano:"+key,note,down?.82:0),
      releaseMidi:(device,channel)=>{
        const start=prefix(device)+(channel===undefined?"":channel+":");
        for(const key of pedals)if(key.startsWith(start))pedals.delete(key);
        for(const key of sustained)if(key.startsWith(start))sustained.delete(key);
        synth.releaseFrom(start);
      },
      releaseAll:()=>{pedals.clear();sustained.clear();synth.releaseAll();},
    };
    const releaseAll=()=>destination.releaseAll?.();
    const hidden=()=>{if(document.hidden)releaseAll();};
    const touch={strike:(id:string,track:CubeTrack,index:number,v:number)=>play(id,48+track*12+index,v),release:synth.release};
    routing.current=destination;player.current=touch;
    window.addEventListener("blur",releaseAll);document.addEventListener("visibilitychange",hidden);
    return ()=>{
      if(routing.current===destination)routing.current=null;
      if(player.current===touch)player.current=null;
      window.removeEventListener("blur",releaseAll);document.removeEventListener("visibilitychange",hidden);
      synth.close();
    };
  },[scene,study,manualOutput,routing,a4,firstMidi,numeric,percussion,percussionCursor,weaveGesture,loopGestures,leadInClock]);


  useEffect(() => {
    const master = output.current;
    if (!loopCue || !master) return;
    const effects = loopScene === 20 ? createTimbreRack(master) : null;
    rack.current = effects;
    instrument.current = effects?.input ?? master;
    return () => {
      effects?.close();
      rack.current = null;
      instrument.current = null;
    };
  }, [loopCue, loopScene, output]);

  useEffect(() => {
    if (rackScene) rack.current?.select(rackScene, rackStrength);
  }, [loopCue, rackStrength, rackScene]);

  const auditionOutput = manualOutput && manualOutput.context !== clock ? manualOutput : null;
  useEffect(() => {
    if (!auditionOutput || loopScene !== 20) return;
    const effect = createTimbreRack(auditionOutput);
    auditionRack.current = effect;
    return () => { effect.close(); auditionRack.current = null; };
  }, [auditionOutput, loopScene]);
  useEffect(() => {
    if (rackScene) auditionRack.current?.select(rackScene, rackStrength);
  }, [auditionOutput, rackStrength, rackScene]);

  const histories = useMemo(() => CUBE_TRACKS.map(() => createVisualHistory()), [voiceGroup, clock]);

  useEffect(() => {
    if (!manualOutput || !loopCue || loopScene===15) return;
    const bus = auditionOutput ? auditionRack.current?.input ?? auditionOutput : instrument.current;
    if (!bus) return;
    const publishNotes = (track: CubeTrack, notes: NoteFrequency[]) => {
      const latest: TrackNotes = [...heldVisualNotes.current];
      latest[track] = notes;
      heldVisualNotes.current = latest;
      // Visible scenes 22–29 draw the meter independently of the keys.
      if (!keyVisualsEnabled.current) return;
      appendVisualNotes(histories[track], notes);
      startTransition(() => setLive(latest));
    };
    const players = CUBE_TRACKS.map(track => createPerformanceNotes(bus, notes => publishNotes(track,notes), undefined, study ? .22 : .15, study, !numeric,
      study ? (gain,hz,velocity,ended) => {
        const index = numeric ? Math.round(hz/111)-1 : Math.round(69 + 12*Math.log2(hz/a4)) - firstMidi;
        return playStudyFace(gain,hz,velocity,ended,index,studyColor.current);
      } : undefined));
    const melodic = study ? createPerformanceNotes(bus, notes => {
      if (!keyVisualsEnabled.current && !cubeFieldActive.current) return;
      for (const track of CUBE_TRACKS) {
        publishNotes(track,notes.filter(hz=>{
          const key=Math.round(69+12*Math.log2(hz/a4))-firstMidi;
          return key>=track*CUBE_SIZE && key<(track+1)*CUBE_SIZE;
        }));
      }
    }, undefined, .22, true, true, (gain,hz,velocity,ended)=>
      tonalFace.current === 0 ? playOpeningStrings(gain,hz,velocity,ended) : tonalFace.current === null
        ? playMelodicStudy(gain,hz,velocity,ended,melodicScene.current)
        : playStudyFace(gain,hz,velocity,ended,tonalFace.current,studyColor.current)) : null;
    const held = new Map<string, CubeTrack | 'melodic'>();
    const release = (id: string) => {
      const track = held.get(id);
      if (track === undefined) return;
      held.delete(id);
      loopGestures.release(bus.context,id);
      if (track==='melodic') melodic?.release(id);
      else players[track].release(id);
    };
    const releaseAll = () => { for (const id of held.keys()) release(id); };
    const strike = (id: string, track: CubeTrack, index: number, velocity: number) => {
      if (velocity <= 0) { release(id); return; }
      if (bus.context.state !== "running" || index < 0 || index >= CUBE_SIZE) return;
      if (studyColor.current===29) { strikeOctaveDrum(bus,firstMidi+track*CUBE_SIZE+index,velocity); return; }
      if ((tonalFace.current !== null || melodicScene.current) && melodic) {
        const key=keys[track][Math.floor(index/9)][index%9];
        playMelody(id,key.midi,key.frequency,velocity);
        return;
      }
      if (held.has(id) && held.get(id) !== track) release(id);
      held.set(id, track);
      const {midi,frequency} = keys[track][Math.floor(index / 9)][index % 9];
      attack.current = {count: attack.current.count + 1, frequency, velocity};
      players[track].press(id, frequency, velocity);
      if (cubeFieldActive.current) loopGestures.press(bus.context,id,midi,frequency,velocity);
    };
    function playMelody(id:string,pitch:number,hz:number,velocity:number) {
      if (!melodic || bus?.context.state!=="running") return;
      if (held.has(id) && held.get(id)!=="melodic") release(id);
      held.set(id,"melodic");
      attack.current={count:attack.current.count+1,frequency:hz,velocity};
      melodic.press(id,hz,velocity);
      if (cubeFieldActive.current) loopGestures.press(bus.context,id,pitch,hz,velocity);
    }
    const midiPrefix = (id: string) => `midi:${JSON.stringify(id)}:`;
    const destination: PerformanceInput = {
      midiNote: (id, channel, note, velocity) => {
        const identity = `${midiPrefix(id)}${channel}:${note}`;
        if (velocity <= 0) { release(identity); return; }
        if (studyColor.current===29) { if(bus.context.state==="running")strikeOctaveDrum(bus,note,velocity); return; }
        if ((tonalFace.current !== null || melodicScene.current) && melodic) { playMelody(identity,note,a4*2**((note-69)/12),velocity); return; }
        const index = cubeIndexForMidi(note, firstMidi);
        if (index < 0 || index >= CUBE_TRACKS.length * CUBE_SIZE) return;
        const track = CUBE_TRACKS[Math.floor(index / CUBE_SIZE)];
        strike(identity, track, index % CUBE_SIZE, velocity);
      },
      releaseMidi(id, channel) {
        const prefix = midiPrefix(id) + (channel === undefined ? "" : `${channel}:`);
        for (const key of held.keys()) if (key.startsWith(prefix)) release(key);
      },
      computerNote: (key, note, pressed) => {
        if(studyColor.current===29){if(pressed && bus.context.state==="running")strikeOctaveDrum(bus,note,.85);return;}
        strike(`piano:${key}`,selectedRef.current,note-60,pressed?.85:0);
      },
      releaseAll,
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || (event.target instanceof Element && event.target.closest("input, select, textarea, [contenteditable=true]"))) return;
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(event.code)?.[1];
      const top = TOP_KEYS.indexOf(event.code);
      if (!digit && top < 0) return;
      event.preventDefault();
      const index = digit ? Number(digit) - 1 + (event.shiftKey ? 9 : 0) : 18 + top;
      strike(`keys:${event.code}`, selectedRef.current, index, 0.85);
    };
    const keyUp = (event: KeyboardEvent) => release(`keys:${event.code}`);
    const hide = () => { if (document.hidden) releaseAll(); };
    const active = { strike, release };
    player.current = active;
    routing.current = destination;
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", hide);
    return () => {
      releaseAll();
      if (player.current === active) player.current = null;
      if (routing.current === destination) routing.current = null;
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [study, histories, keys, loopCue, loopScene, manualOutput, auditionOutput, routing, a4, numeric, firstMidi, loopGestures]);

  return {
    attack, keys, three, timbre, selected, a4, setA4, firstMidi, live, cubeNotes:heldVisualNotes, strength, histories,
    select: (track: CubeTrack) => { selectedRef.current = track; setSelected(track); },
    setStrength: (amount: number) => { if (timbre) setAmounts((current) => ({ ...current, [timbre]: amount })); },
    press: (id: string, track: CubeTrack, index: number) => player.current?.strike(id, track, index, 0.85),
    release: (id: string) => player.current?.release(id),
  };
}

type Performance = ReturnType<typeof useExtendedPerformance>;
const hz = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1, useGrouping: false });

export function ExtendedPerformanceProjection({ analyser, performance, clock, beginsAt, paused, scene, midi }: {
  analyser:{current:AnalyserNode|null}; performance: Performance; clock: AudioContext; beginsAt: number; paused: boolean; scene: ExtendedScene;
  midi: ProjectionMidiSource;
}) {
  const { selected, keys, live, histories, three, select, press, release } = performance;
  const pulseId = useRef(0);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = strip.current;
    const track = list?.children[selected] as HTMLElement | undefined;
    if (list && track && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: track.offsetLeft - (list.clientWidth - track.clientWidth) / 2,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }, [selected]);
  const liveNotes = [...new Set(live.flat())].sort((a, b) => a - b);
  const percussion=scene >= 16 && scene <= 31 ? undefined : ritualLayer(scene);
  const cubes = (<div className="extended-cubes" ref={strip} role="group" aria-label={percussion ? "Tres cubos de percusión" : "Tres cubos de frecuencias"}>
      {CUBE_TRACKS.map((track) => {

        const sounding = live[track];
        return <div role="group" className="extended-track" key={track} aria-label={`Cubo ${CUBE_TRACK_NAMES[track].toLowerCase()}`} data-selected={selected === track}>
          <button type="button" className="extended-track-select" aria-pressed={selected === track} onClick={() => select(track)}>{CUBE_TRACK_NAMES[track]}</button>
          <div className="extended-cube-space">
            <div className="zero-cube extended-cube" data-folding="true" data-show-sides="true">
              {(["front", "right", "top"] as const).map((face, faceIndex) => <div className={`zero-cube-face zero-cube-${face}`} key={face} role="group" aria-label={FACE_NAMES[faceIndex]}>
                {MATRIX_ORDER.map((index) => {
                  const key = keys[track][faceIndex][index];
                  const address = faceIndex * 9 + index;
                  const drum=percussion ? percussion.name+" · tecla "+(track*CUBE_SIZE+address+1) : null;
                  return <button key={key.midi} type="button" className="zero-note-key" data-hz={drum ? undefined : key.frequency}
                    data-sounding={sounding.includes(key.frequency)} aria-label={drum ?? `${key.label}${scene === 15 ? " hercios" : `, ${hz.format(key.frequency)} hercios`}`}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      press(`pointer:${event.pointerId}`, track, address);
                    }} onPointerUp={(event) => release(`pointer:${event.pointerId}`)} onPointerCancel={(event) => release(`pointer:${event.pointerId}`)}
                    onLostPointerCapture={(event) => release(`pointer:${event.pointerId}`)} onClick={(event) => {
                      if (event.detail !== 0) return;
                      const id = `button:${++pulseId.current}`;
                      press(id, track, address);
                      window.setTimeout(() => release(id), 220);
                    }}><span className="zero-note-hz">{drum ? track*CUBE_SIZE+address+1 : key.label}</span></button>;
                })}
              </div>)}
            </div>
          </div>
          {scene === 15 && <LiveChordTimeline histories={[histories[track]]} live={live[track]} compact />}
        </div>;
      })}
    </div>);
  if(scene >= 18 && scene <= NUMEROLOGY_PROLOGUE_CUE) return <>
    {scene === NUMEROLOGY_PROLOGUE_CUE && <div className="rubik-caption"><dl className="number-prologue" aria-label="Mapa numerológico">
      <div><dt>0–9</dt><dd>Recorrimos los conceptos abstractos.</dd></div>
      <div><dt>10–19</dt><dd>Con el primer material sonoro esbozamos nuestra primera creación.</dd></div>
      <div><dt>20–29</dt><dd>Vamos a construir un mapa numerológico basado únicamente en la naturaleza propia de los números.</dd></div>
    </dl></div>}
    <details className="extended-instrument" style={{position:"absolute",bottom:8,left:8,zIndex:2,width:"auto",maxWidth:"94%",padding:4,background:"#11151dea",color:"#fff"}}>
      <summary style={{cursor:"pointer"}}>Tocar cubos</summary>
      {cubes}
    </details>
  </>;
  return <div className="extended-instrument" data-extended-scene={scene}>
    {scene === 31 && <SpiralProjection analyser={analyser} attack={performance.attack} clock={clock} notes={liveNotes} />}
    {scene === 45 && <InterlockedSpirals clock={clock} beginsAt={beginsAt} paused={paused} midi={midi} />}
    {cubes}
    {performance.timbre && scene !== NUMEROLOGY_PROLOGUE_CUE && <>
      <div className="extended-manual-strip">
        {!percussion && <LiveChordTimeline histories={histories} live={liveNotes} compact />}
      </div>
      <p className="extended-effect-caption">{percussion?.name ?? TIMBRE_NAMES[performance.timbre]}</p>
    </>}
  </div>;
}

export function ExtendedPerformanceControls({ performance, paused, scene }: { performance: Performance; paused: boolean; scene: ExtendedScene }) {
  const { a4, setA4, selected, select, three, firstMidi, timbre, strength, setStrength } = performance;
  const tuning = scene >= TONAL_FIRST_CUE && <>
    <label htmlFor="extended-a4">La4 de referencia <output>{a4} Hz</output></label>
    <input id="extended-a4" type="range" min={400} max={480} step={1} value={a4} onChange={(event) => setA4(Number(event.currentTarget.value))} />
    <div className="zero-loop-presets">{[440, 444].map((value) => <button type="button" key={value} aria-pressed={a4 === value} onClick={() => setA4(value)}>{value} Hz</button>)}</div>
  </>;
  const percussion=scene >= 16 && scene <= 31 ? undefined : ritualLayer(scene);
  if(percussion)return <div className="extended-settings">
    <p>{percussion.name} · Tocá el teclado para variar la altura del mismo golpe y usá Grabar capa para capturarlo.</p>
  </div>;
  if (!three && !timbre) {
    return <div className="extended-settings">
      {tuning}
      <p>{scene===16 ? "El teclado recorre los armónicos de 111 Hz mientras se apaga la lupera. Cada nueve teclas cambia el timbre." : "Piano MIDI · A–K en la computadora, con las teclas negras en la fila superior."}</p>
      {(scene===88 || scene===89) && <p>CC64 · Pedal de resonancia del piano.</p>}
      {scene===79 && <p>Graves hasta Fa2 para el bombo, de Fa♯2 a Si3 para el bajo y desde Do4 para la melodía.</p>}
    </div>;
  }
  return <div className="extended-settings">
    {tuning}
    <label htmlFor="extended-track-choice">Cubo del teclado</label>
    <select id="extended-track-choice" value={selected} onChange={(event) => select(Number(event.currentTarget.value) as CubeTrack)}>
      {CUBE_TRACKS.map((track) => <option value={track} key={track}>{CUBE_TRACK_NAMES[track]}</option>)}
    </select>
    <p>MIDI · Desde la nota {firstMidi}. Nueve teclas por cara, 27 por cubo. Teclas 1–27 a la izquierda, 28–54 en el centro y desde la 55 a la derecha.</p>
    <p className="extended-keys">1–9 frente · Mayús + 1–9 derecha · Z, X, C, V, B, N, M, coma y punto arriba.</p>
    {timbre && <>
      <label htmlFor="extended-effect-mix">{TIMBRE_NAMES[timbre]} <output>{strength}%</output></label>
      <input id="extended-effect-mix" type="range" min={0} max={100} step={1} value={strength} onChange={(event) => setStrength(Number(event.currentTarget.value))} />
    </>}
  </div>;
}
