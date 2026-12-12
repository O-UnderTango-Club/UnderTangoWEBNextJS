import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { SETTINGS_PREFIX } from "./control-map";
import {DJ_CONTROL, DJ_MIDI, DJ_MIDI_NAMES, DJ_PADS, isDjPad, isInpulse200,
  type DeckSide, type DjCommand, type DjMidiMap, type DjMidiMessage, type DjMidiTarget, type DjPad} from "../860-multiversos/dj-midi";
import {MIDI_REASSIGNMENT, reassignMidi, sameMidiSignal, type MidiReassignment} from "../860-multiversos/midi-reassignment";
import { localMediaFiles, type LibraryFile } from "./media-library";
import { ACTIVE_SCORE, displaySceneNumber, FUTURIST_FILM_CUE, FUTURIST_PRELUDE_CUE, PRELUDE_FADE_IN_SECONDS, type ShowScene } from "../860-multiversos/show-score";
import { useSavedSetting } from "./saved-setting";
import type { MidiDevice } from "../860-multiversos/midi-inputs";
import { DjPadWaveform, djTime as time } from "../860-multiversos/dj-pad-waveform";
import { FOCUS_CUE, leadInPlan, useDjLeadIn, type LeadInClock } from "../860-multiversos/dj-lead-in";
import { useKickTrack } from "../860-multiversos/electronic-kick";
import { fitBpm, MAX_BPM, MIN_BPM, useTempo } from "../8602/tempo";

type Track = { id:string; name:string; url:string; bpm?:number; fadeIn?:number; downbeat?:number; leadInRoot?:number; skipLeadIn?:boolean };
type AudioBus = GainNode | null;
type ScoreCue = { context: AudioContext; beginsAt: number };
type Launch = { trackId: string; startAt: number; fadeIn?:number };
type PadPreset = { trackId: string; cueAt?: number; autoScene?: ShowScene; preludeCueSelected?: boolean };
type ScheduledPad = { pad: DjPad; trackId: string; side: DeckSide };
type DeckStarters = { current: Partial<Record<DeckSide,{ trackId: string; start: (at: number, fadeIn?:number) => void }>> };
type SceneEntry = { cue: ScoreCue; scene: ShowScene; pads: ScheduledPad[]; started: Set<DeckSide> };

const unEstiloDificil: Track = {
  id: "860-un-estilo-dificil",
  name: "Un estilo difícil",
  url: "/multiversos/hardstyle.mp3",
  bpm: 152,
  downbeat: .027,
  leadInRoot: 41, // F2, the tonal center of the recorded entrance.
  fadeIn: .08,
};
const trancePsicomusical: Track = {
  id: "860-trance-psicomusical",
  name: "trance psicomusical",
  url: "/multiversos/electro.mp3",
  bpm: 145,
};
const unCuerpo: Track = {
  id: "860-un-cuerpo-musical-electronico",
  name: "Un Cuerpo Musical Electrónico",
  url: "/multiversos/un-cuerpo-musical-electronico.ogg",
  bpm: 136,
};
const quero: Track = {
  id: "860-quero-ver-quem-sente-de-verdade",
  name: "Quero Ver Quem Sente de Verdade",
  url: "/multiversos/quero-ver-quem-sente-de-verdade.ogg",
  bpm: 150,
};
const futuristPrelude: Track = {
  id: "860-preludio-futurista", name: "Preludio Futurista",
  url: "/multiversos/preludio-futurista.m4a", bpm: 100, skipLeadIn: true,
};
const viajeLuna: Track = {id:"860-viaje-a-la-luna", name:"Viaje a la Luna", url:"/multiversos/viaje-a-la-luna.m4a", bpm:120, skipLeadIn:true};
const defaultTracks: Track[] = [
  unEstiloDificil, trancePsicomusical, unCuerpo, quero, futuristPrelude, viajeLuna,
  {id:"860-59", name:"een vriend van Hakken uit Nederland · fragmento", url:"/multiversos/repertorio-hakken.mp3", bpm:188},
  {id:"860-67", name:"Un Cuerpo Musical Electrónico · fragmento", url:"/multiversos/repertorio-cuerpo.mp3", bpm:137},
  {id:"860-79", name:"trance psicomusical · fragmento", url:"/multiversos/repertorio-trance.mp3", bpm:145},
  {id:"860-91", name:"Quero Ver Quem Sente de Verdade · fragmento", url:"/multiversos/repertorio-quero.mp3", bpm:150},
];
const AUTO_SCENES = ACTIVE_SCORE.filter(({number}) => number !== 0);
const djLibrary = "860-multiversos-dj";
const DECKS = ["A","B"] as const;
const DECK_PADS: Record<DeckSide, readonly DjPad[]> = {A:["pad1","pad2","padFinal"], B:["pad3","pad4","padA3"]};
const padDeck = (pad: DjPad): DeckSide => DECK_PADS.A.includes(pad) ? "A" : "B";

function padScene(pad: DjPad, preset: PadPreset): ShowScene {
  if (!preset.trackId) return 0;
  if (pad === "padA3" && preset.trackId === futuristPrelude.id &&
      (preset.autoScene === undefined || (!preset.preludeCueSelected && preset.autoScene === FUTURIST_FILM_CUE))) {
    // Older profiles attached the music to the cue that still owns the film.
    return FUTURIST_PRELUDE_CUE;
  }
  return preset.autoScene ?? (pad === "pad1" && preset.trackId === unEstiloDificil.id ? 60 : 0);
}
const defaultPads: Record<DjPad, PadPreset> = {
  pad1: {trackId: unEstiloDificil.id},
  pad2: {trackId: trancePsicomusical.id},
  pad3: {trackId: unCuerpo.id},
  pad4: {trackId: quero.id},
  padFinal: {trackId: viajeLuna.id},
  padA3: {trackId: futuristPrelude.id},
};

function initialPads(): Record<DjPad, PadPreset> {
  const presets = { ...defaultPads };
  try {
    const previous = JSON.parse(localStorage.getItem(SETTINGS_PREFIX + "djPadPresetsV3") ?? "null");
    if (previous) return {...presets, ...previous};
    const v2 = localStorage.getItem(SETTINGS_PREFIX + "djPadPresetsV2");
    const saved: Partial<Record<DjPad, PadPreset>> | null = JSON.parse(v2 ?? localStorage.getItem(SETTINGS_PREFIX + "djPadPresets") ?? "null");
    if (v2 !== null && typeof saved?.pad1?.trackId === "string") {
      presets.pad1 = {...presets.pad1, trackId: saved.pad1.trackId};
    }
  } catch { /* Use the defaults if the previous presets cannot be read. */ }
  return presets;
}

function initialDeckPads(presets: Record<DjPad, PadPreset>): Record<DeckSide, DjPad> {
  const initial: Record<DeckSide, DjPad> = {A:"pad1", B:"pad3"};
  try {
    // Migrate the selected pads along with the prelude. Keep the stable preset and MIDI identifiers.
    const previousPads = JSON.parse(localStorage.getItem(SETTINGS_PREFIX + "djDeckPads") ?? "null");
    if (previousPads) {
      if (DECK_PADS.A.includes(previousPads.A)) initial.A=previousPads.A;
      if (previousPads.A==="padA3") initial.B="padA3";
      else if (DECK_PADS.B.includes(previousPads.B)) initial.B=previousPads.B;
      return initial;
    }
    const saved = JSON.parse(localStorage.getItem(SETTINGS_PREFIX + "djDeckFilesV2") ??
      localStorage.getItem(SETTINGS_PREFIX + "djDeckFiles") ?? "null");
    for (const side of DECKS) {
      const pads: readonly DjPad[] = DECK_PADS[side];
      const previous = pads.find(pad => presets[pad].trackId && presets[pad].trackId === saved?.[side]);
      initial[side] = previous ?? pads.find(pad => presets[pad].trackId) ?? initial[side];
    }
  } catch { /* Fall back to the first pad on each deck. */ }
  return initial;
}

function padStart(preset?: PadPreset) {
  const at = preset?.cueAt;
  return typeof at === "number" && Number.isFinite(at) && at >= 0 ? at : 0;
}

function Deck({side,pad,track,output,crossGain,launch,defaultStart,onBusy,onLaunch,onPlayback,volume,setVolume,midi,
  originalBpm,setOriginalBpm,starters}: {
  side:DeckSide;pad:DjPad;track?:Track;output:AudioBus;
  crossGain:number;launch?:Launch;defaultStart:number;onBusy:(side:DeckSide,busy:boolean)=>void;
  onLaunch:(side:DeckSide)=>void;onPlayback:(side:DeckSide,playing:boolean)=>void;
  volume:number;setVolume:(value:number)=>void;midi:ReactNode;
  originalBpm:number; setOriginalBpm:(bpm:number)=>void; starters:DeckStarters;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const node = useRef<MediaElementAudioSourceNode|null>(null);
  const gain = useRef<GainNode|null>(null);
  const entrance=useRef<GainNode|null>(null);
  const resumeAt = useRef(0);
  const resumeOnScorePlay = useRef(false);
  // A media element can only be attached to one AudioContext.
  const [route,setRoute] = useState({output, version:0});
  if (route.output !== output) setRoute({output, version:route.version+1});
  const request = useRef(0), starting = useRef(false), cue = useRef(defaultStart);
  const hasPosition = useRef(false);
  const consumedLaunch = useRef<Launch | undefined>(undefined);
  const [position,setPosition] = useState(0), [duration,setDuration] = useState(0);
  const [playing,setPlaying] = useState(false), [error,setError] = useState("");
  useLayoutEffect(()=>{
    const player=audio.current;
    if(!player)return;
    player.preservesPitch=true;
    player.defaultPlaybackRate=1;
    player.playbackRate=1;
  },[route.version]);
  const level = crossGain * volume / 100;
  useEffect(() => {
    const control = gain.current;
    if (control) control.gain.setTargetAtTime(level,control.context.currentTime,.015);
  },[level]);
  const contextState = useCallback(() => {
    const el = audio.current;
    const context = node.current?.context;
    if (!el || !context) return;
    if (context.state === "suspended" && !el.paused) {
      resumeOnScorePlay.current=true;
      el.pause();
    } else if (context.state === "running" && resumeOnScorePlay.current) {
      resumeOnScorePlay.current=false;
      onBusy(side,true);
      void el.play().catch(() => {
        onBusy(side,false);
        setError("Pulsá Play para reanudar el deck.");
      });
    }
  },[onBusy,side]);
  useLayoutEffect(() => {
    const el=audio.current;
    setPlaying(false);
    return () => {
      request.current++; starting.current=false;
      resumeOnScorePlay.current=false;
      onBusy(side,false);onPlayback(side,false);
      if (el && el.readyState >= 1) resumeAt.current=el.currentTime;
      el?.pause();
      if (node.current) {
        node.current.context.removeEventListener("statechange",contextState);
        node.current.disconnect(); node.current=null;
      }
      gain.current?.disconnect(); gain.current=null;
      entrance.current?.disconnect(); entrance.current=null;
    };
  },[contextState,onBusy,onPlayback,route.version,side]);
  function pause() {
    request.current++; starting.current=false; resumeOnScorePlay.current=false;
    audio.current?.pause(); onBusy(side,false);
  }
  function reportStopped() {
    setPlaying(false);onPlayback(side,false);
    if (!resumeOnScorePlay.current && !starting.current) onBusy(side,false);
  }
  async function play(startAt?: number, fadeIn?:number) {
    const el = audio.current;
    if (!el || !track || !output || output.context.state !== "running") return;
    const seconds = startAt ?? (hasPosition.current ? undefined : defaultStart);
    if (seconds !== undefined) {
      const end = Number.isFinite(el.duration) ? Math.max(0, el.duration - .05) : seconds;
      cue.current = Math.min(seconds, end);
      resumeAt.current = cue.current;
      el.currentTime = cue.current;
      setPosition(cue.current);
      hasPosition.current = true;
    }
    if (starting.current || !el.paused) return;
    const token=++request.current;
    starting.current=true;onBusy(side,true);setError("");
    try {
      if (!node.current) {
        const context=output.context as AudioContext;
        node.current=context.createMediaElementSource(el);
        gain.current=context.createGain();
        gain.current.gain.value=level;
        entrance.current=context.createGain();
        node.current.connect(entrance.current).connect(gain.current).connect(output);
        context.addEventListener("statechange",contextState);
      }
      if (el.ended) el.currentTime=cue.current;
      const secondsIn=fadeIn ?? (el.currentTime===0 ? track.fadeIn : 0);
      const envelope=entrance.current?.gain;
      envelope?.cancelScheduledValues(output.context.currentTime);
      envelope?.setValueAtTime(secondsIn ? 0 : 1,output.context.currentTime);
      await el.play();
      if(secondsIn && envelope && token===request.current){
        const now=output.context.currentTime;
        envelope.setValueAtTime(0,now);
        envelope.linearRampToValueAtTime(1,now+secondsIn);
      }
    } catch { if (token===request.current) setError("Revisá el archivo y pulsá Play en el deck."); }
    finally {
      if (token===request.current) {
        starting.current=false;
        if (el.paused && !resumeOnScorePlay.current) onBusy(side,false);
      }
    }
  }
  useEffect(() => {
    if (!launch || launch===consumedLaunch.current || launch.trackId!==track?.id) return;
    // Wait for the current mount to settle before consuming this one-shot cue.
    let active=true;
    queueMicrotask(()=>{
      if (!active || launch===consumedLaunch.current) return;
      consumedLaunch.current=launch;
      void play(launch.startAt,launch.fadeIn);
      onLaunch(side);
    });
    return ()=>{active=false;};
  });
  useLayoutEffect(() => {
    if (!track) return;
    const starter = { trackId: track.id, start: (at: number, fadeIn?:number) => { void play(at,fadeIn); } };
    starters.current[side] = starter;
    return () => { if (starters.current[side] === starter) delete starters.current[side]; };
  });
  function toggle() {
    if (starting.current || !audio.current?.paused || resumeOnScorePlay.current) pause();
    else void play();
  }
  function stop() {
    pause();
    if (audio.current && duration) {audio.current.currentTime=cue.current;setPosition(cue.current);}
  }
  useLayoutEffect(()=>{
    function command(e:Event) {
      const c=(e as CustomEvent<DjCommand>).detail;
      if (!("side" in c) || c.side!==side) return;
      if(c.action==="play")void toggle();
      if(c.action==="cue")stop();
    }
    window.addEventListener(DJ_CONTROL,command);return ()=>window.removeEventListener(DJ_CONTROL,command);
  });
  return <div className="dj-deck" role="region" aria-label={"Deck "+side} data-side={side} data-playing={playing}>
    <div className="dj-deck-head"><strong>Deck {side}</strong><small>{DJ_MIDI_NAMES[pad]}</small></div>
    <p className="dj-track">{track?.name ?? "Sin tema cargado"}</p>
    {track && <div className="dj-track-tempo">
      <label title="Tempo original de la pista, usado para preparar su entrada.">BPM original
        <input aria-label={"BPM original del deck "+side} type="number" key={originalBpm} defaultValue={originalBpm || ""}
          placeholder="Sin confirmar" min={MIN_BPM} max={MAX_BPM} step={1}
          onBlur={event=>{
            const number=event.currentTarget.valueAsNumber;
            const value=Number.isFinite(number) ? fitBpm(number) : 0;
            event.currentTarget.value=String(value || track.bpm || "");
            if(value!==originalBpm)setOriginalBpm(value);
          }}
          onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();event.currentTarget.blur();}}}/>
      </label>
      {originalBpm>0 ? <output aria-label={"BPM efectivo del deck "+side}>
        {originalBpm} BPM · Velocidad original · 1×
      </output> : <small>Velocidad original · 1×</small>}
    </div>}
    <audio key={route.version} ref={audio} preload="auto" src={track?.url} data-dj-track={track?.id}
      onLoadedMetadata={e=>{const n=e.currentTarget.duration;setDuration(Number.isFinite(n)?n:0);
        if(resumeAt.current>0 && Number.isFinite(n)) e.currentTarget.currentTime=Math.min(resumeAt.current,n);}}
      onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)}
      onPlay={()=>{setPlaying(true);onBusy(side,true);onPlayback(side,true);}} onPause={reportStopped} onEnded={reportStopped}
      onError={()=>{if(track)setError("Este archivo no se puede reproducir.");}} />
    <input aria-label={"Posición del deck "+side} type="range" min={0} max={duration || 1} step=".01" disabled={!duration}
      value={Math.min(position,duration)} aria-valuetext={time(position)+" de "+time(duration)}
      onChange={e=>{if(audio.current){hasPosition.current=true;cue.current=Number(e.target.value);audio.current.currentTime=cue.current;setPosition(cue.current);}}}/>
    <div className="dj-transport"><button type="button" aria-label={(playing?"Pausar":"Reproducir")+" deck "+side}
      disabled={!track || !output || output.context.state!=="running"} title={output ? undefined : "Elegí una escena para reproducir"} onClick={toggle}>{playing?"Ⅱ Pausa":"▶ Play"}</button>
      <button type="button" title="Volver al punto elegido" aria-label={"Detener deck "+side} disabled={!track} onClick={stop}>■ Cue</button>
      <output>{time(position)} / {time(duration)}</output></div>
    <div className="dj-mix-row"><label>Volumen {side} · {volume} %
      <input type="range" min={0} max={100} value={volume} aria-label={"Volumen deck "+side}
        onChange={event=>setVolume(event.currentTarget.valueAsNumber)} />
    </label>{midi}</div>
    {error && <small role="status">{error}</small>}
  </div>;
}

export function DjConsole({output,pulseKick,leadKick,scoreOutput,holdFocusPads,inputs,scene,cue,durations,leadInClock,transportRun,paused,connectMidi}: {
  output:AudioBus; pulseKick:AudioBus; leadKick:AudioBus; transportRun:number; inputs:MidiDevice[]; scene:ShowScene|null; cue:ScoreCue|null;
  durations:number[]; scoreOutput:AudioBus; holdFocusPads:boolean; leadInClock:{ current: LeadInClock | null };
  paused:boolean;connectMidi:(retry?:boolean)=>Promise<void>;
}) {
  const {generalBpm,generalClock}=useTempo();
  const [trackBpms,setTrackBpms]=useSavedSetting<Record<string,number>>("djTrackBpms",{});
  const [library,setLibrary]=useState<Track[]>(defaultTracks);
  const [cross,setCross]=useState(50);
  const [volumeA,setVolumeA]=useSavedSetting("djDeckVolumeA",100);
  const [volumeB,setVolumeB]=useSavedSetting("djDeckVolumeB",100);
  const [savedPresets,setPresets]=useSavedSetting("djPadPresetsV4",initialPads);
  const presets=useMemo(()=>{
    const next={...defaultPads,...savedPresets};
    for(const pad of DJ_PADS) if(next[pad]?.trackId==="860-afro-house")
      next[pad]={...next[pad],trackId:viajeLuna.id,cueAt:0,autoScene:0};
    return next;
  },[savedPresets]);
  useEffect(()=>{
    if(DJ_PADS.some(pad=>savedPresets[pad]?.trackId==="860-afro-house"))setPresets(presets);
  },[savedPresets,presets,setPresets]);
  const [deckPads,setDeckPads]=useSavedSetting("djDeckPadsV2",()=>initialDeckPads(presets));
  const [midiMap,setMidiMap]=useSavedSetting<DjMidiMap>("djMidi",{});
  const mapRef=useRef(midiMap);
  mapRef.current=midiMap;
  const [learning,setLearning]=useState<DjMidiTarget|null>(null);
  const learnRef=useRef<DjMidiTarget|null>(null);
  const held=useRef(new Set<string>());
  const [playing,setPlaying]=useState({A:false,B:false});
  const onPlayback=useCallback((side:DeckSide,value:boolean)=>{
    setPlaying(current=>current[side]===value?current:{...current,[side]:value});
  },[]);
  const automatic = DJ_PADS.flatMap(pad => {
    const preset = presets[pad], at = padScene(pad, preset);
    const track = library.find(item => item.id === preset.trackId);
    return at && track && !track.skipLeadIn && !(holdFocusPads && at === FOCUS_CUE) ? [{ pad, at, track, preset }] : [];
  }).sort((a,b) => a.at - b.at)[0];
  const originalBpm = (track: Track) => trackBpms[track.id] || track.bpm || 0;
  const original = automatic ? originalBpm(automatic.track) : 0;
  const side = automatic ? padDeck(automatic.pad) : "A";
  const alreadyPlaying = automatic && deckPads[side] === automatic.pad && playing[side];
  const bar = original > 0 ? 240 / original : 0;
  const firstBeat = automatic && bar ? (automatic.track.downbeat ?? 0) - padStart(automatic.preset) : 0;
  const phase = bar ? ((firstBeat % bar) + bar) % bar : 0;
  const guide = leadInPlan(scene, cue, automatic && !alreadyPlaying
    ? { scene: automatic.at, bpm: original, phase, root: automatic.track.leadInRoot } : null, durations);
  useKickTrack(pulseKick, cue, generalBpm, guide?.endsAt, transportRun, paused,generalClock);
  useDjLeadIn(guide, leadKick, scoreOutput, cue?.context ?? null, leadInClock);

  const [launches,setLaunches]=useState<Partial<Record<DeckSide,Launch>>>({});
  const pending=useRef(new Set<DeckSide>());
  const launchPad = useCallback((pad: DjPad, trackId: string, startAt: number, fadeIn?:number) => {
    const side = padDeck(pad);
    pending.current.add(side);
    setDeckPads(current => current[side] === pad ? current : {...current, [side]: pad});
    setLaunches(current => ({...current, [side]: {trackId, startAt, fadeIn}}));
  }, [setDeckPads]);
  const onLaunch=useCallback((side:DeckSide)=>{pending.current.delete(side);},[]);
  const busy=useRef(new Set<DeckSide>());
  const starters = useRef<DeckStarters["current"]>({});
  const onBusy=useCallback((side:DeckSide,active:boolean)=>{
    if (active) busy.current.add(side);
    else busy.current.delete(side);
  },[]);
  const prepareAt = guide?.layers === 2 ? guide.endsAt : undefined;
  const autoPad = automatic?.pad;
  const autoTrackId = automatic?.track.id;
  const autoStart = padStart(automatic?.preset);
  useEffect(() => {
    if (prepareAt === undefined || !output || !autoPad) return;
    const deck = padDeck(autoPad);
    if (busy.current.has(deck) || pending.current.has(deck)) return;
    // Load the first automatic pad before the boundary if its deck is free.
    setDeckPads(current => current[deck] === autoPad ? current : {...current,[deck]:autoPad});
  }, [autoPad, autoTrackId, output, prepareAt, setDeckPads]);

  useEffect(() => {
    if (prepareAt === undefined || !output || !autoPad || !autoTrackId || paused) return;
    const deck = padDeck(autoPad), context = output.context;
    if (deckPads[deck] !== autoPad) return;
    let timer: number | undefined;
    function startOnTime() {
      if (context.state !== "running") return;
      // Start on the outgoing scene's clock, before rendering the next scene can delay the deck.
      const remaining = prepareAt! - context.currentTime - .022;
      if (remaining > .006) {
        timer = window.setTimeout(startOnTime, Math.max(6,remaining*1000));
        return;
      }
      const starter = starters.current[deck];
      if (!busy.current.has(deck) && !pending.current.has(deck) && starter?.trackId === autoTrackId) {
        starter.start(autoStart);
      }
    }
    startOnTime();
    return () => window.clearTimeout(timer);
  }, [autoPad, autoStart, autoTrackId, deckPads, output, paused, prepareAt]);
  const sceneEntry = useRef<SceneEntry | null>(null);
  const [cueNotice,setCueNotice]=useState("");
  const [notice,setNotice]=useState("");
  const urls=useRef(new Map<string,string>()), mounted=useRef(false);
  const merge=useCallback((files:LibraryFile[])=>{
    const tracks=files.map(({id,file})=>{
      let url=urls.current.get(id);
      if(!url){url=URL.createObjectURL(file);urls.current.set(id,url);}
      return {id,name:file.name,url};
    });
    setLibrary(current=>{
      const byId=new Map(current.map(track=>[track.id,track]));
      for(const track of tracks)byId.set(track.id,track);
      return Array.from(byId.values());
    });
  },[]);
  useEffect(()=>{
    let active=true;mounted.current=true;
    void localMediaFiles(djLibrary).then(files=>{if(active)merge(files);}).catch(()=>{if(active)setNotice("Biblioteca disponible durante esta sesión.");});
    return ()=>{active=false;mounted.current=false;urls.current.forEach(url=>URL.revokeObjectURL(url));urls.current.clear();};
  },[merge]);
  async function add(files:File[]) {
    const records=files.filter(f=>f.type.startsWith("audio/") || /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(f.name))
      .map(file=>({id:JSON.stringify([file.name,file.size,file.lastModified]),file}));
    if(!records.length){setNotice("Elegí un archivo de audio.");return;}
    merge(records);setNotice("");
    try {await localMediaFiles(djLibrary,records);} catch {if(mounted.current)setNotice("Archivos disponibles durante esta sesión. El navegador no pudo guardarlos.");}
  }
  function assignTrack(pad: DjPad, trackId: string) {
    if (presets[pad].trackId === trackId) return;
    const side = padDeck(pad);
    if (deckPads[side] === pad) {
      pending.current.delete(side);
      setLaunches(current => ({...current, [side]:undefined}));
    }
    setPresets(current => ({
      ...current, [pad]: {trackId, autoScene: trackId ? padScene(pad,current[pad]) : 0},
    }));
    const track = library.find(item => item.id === trackId);
    setCueNotice(track ? DJ_MIDI_NAMES[pad]+" · "+track.name+" → "+side : DJ_MIDI_NAMES[pad]+" vacío");
  }
  function stageOtherPad(side: DeckSide) {
    if (pending.current.has(side) || busy.current.has(side)) {
      setCueNotice("Pausá el deck "+side+" para cambiar de pad.");
      return;
    }
    const pad = DECK_PADS[side].find(candidate => candidate !== deckPads[side] && presets[candidate].trackId);
    if (!pad) return;
    setLaunches(current => ({...current,[side]:undefined}));
    setDeckPads(current => ({...current,[side]:pad}));
    setCueNotice(DJ_MIDI_NAMES[pad]+" cargado en "+side);
  }
  const setLevel={cross:setCross,volumeA:setVolumeA,volumeB:setVolumeB};
  function triggerPad(pad: DjPad, seekTo?: number) {
    const preset = presets[pad];
    const {trackId} = preset;
    const side = padDeck(pad);
    const track = library.find(item => item.id === trackId);
    if (!track) {setCueNotice("Cargá el archivo asignado al " + DJ_MIDI_NAMES[pad] + ".");return;}
    if (seekTo !== undefined) {
      setPresets(current => current[pad].trackId === trackId
        ? {...current, [pad]: {...current[pad], cueAt: seekTo}} : current);
    }
    if (!output || output.context.state !== "running") {
      setCueNotice(seekTo === undefined ? "Para tocar los pads, iniciá o reanudá una escena."
        : "Inicio guardado en " + time(seekTo) + ". Iniciá o reanudá una escena para escucharlo.");
      return;
    }

    const toggle = seekTo === undefined && deckPads[side] === pad && !pending.current.has(side);
    setCueNotice(DJ_MIDI_NAMES[pad] + " · " + track.name + " → " + side);
    if (toggle) window.dispatchEvent(new CustomEvent<DjCommand>(DJ_CONTROL, {detail:{action:"play",side}}));
    else flushSync(() => launchPad(pad, track.id, seekTo ?? padStart(preset)));
  }
  function toggleLearn(target:DjMidiTarget){
    const next=learnRef.current===target?null:target;
    if(next){
      window.dispatchEvent(new CustomEvent("860-midi-learn",{detail:"dj"}));
      void connectMidi(true);
    }
    learnRef.current=next;setLearning(next);
  }
  useLayoutEffect(()=>{
    function changeMidi(next:DjMidiMap){
      mapRef.current=next;
      setMidiMap(next);
    }
    function receiveMidi(event:Event){
      const e=event as CustomEvent<DjMidiMessage>;
      const {id,alias,value,type,label}=e.detail;
      const signal={id,alias,owner:"dj" as const};
      const chosen=learnRef.current;
      if(chosen){
        e.preventDefault();
        if(isDjPad(chosen)?type==="bend" || value===0:type==="note")return;
        reassignMidi(signal);
        const next={...mapRef.current};
        for(const key of Object.keys(next) as DjMidiTarget[]){
          const binding=next[key];
          if(binding && sameMidiSignal(binding.id,binding.alias,signal))delete next[key];
        }
        next[chosen]={id,alias,label};
        changeMidi(next);
        learnRef.current=null;setLearning(null);
        if(isDjPad(chosen)){held.current.add(id);return;}
        setLevel[chosen](Math.round(value*100));
        return;
      }
      const target=(Object.keys(mapRef.current) as DjMidiTarget[]).find(key=>{
        const binding=mapRef.current[key];
        return binding && sameMidiSignal(binding.id,binding.alias,signal);
      });
      if(!target)return;
      e.preventDefault();
      if(!isDjPad(target)){setLevel[target](Math.round(value*100));return;}
      if(!value){held.current.delete(id);return;}
      if(held.current.has(id))return;
      held.current.add(id);
      triggerPad(target);
    }
    function release(event:Event){
      const signal=(event as CustomEvent<MidiReassignment>).detail;
      if(signal.owner==="dj")return;
      const next={...mapRef.current};
      let changed=false;
      for(const key of Object.keys(next) as DjMidiTarget[]){
        const binding=next[key];
        if(!binding || !sameMidiSignal(binding.id,binding.alias,signal))continue;
        delete next[key];
        changed=true;
      }
      if(changed)changeMidi(next);
    }
    function reset(event:Event){
      if((event as CustomEvent).detail==="dj")return;
      learnRef.current=null;setLearning(null);
    }
    function disconnect(){held.current.clear();}
    window.addEventListener(DJ_MIDI,receiveMidi);
    window.addEventListener(MIDI_REASSIGNMENT,release);
    window.addEventListener("860-midi-learn",reset);
    window.addEventListener("860-midi-disconnect",disconnect);
    return ()=>{
      window.removeEventListener(DJ_MIDI,receiveMidi);
      window.removeEventListener(MIDI_REASSIGNMENT,release);
      window.removeEventListener("860-midi-learn",reset);
      window.removeEventListener("860-midi-disconnect",disconnect);
    };
  });
  function midiButton(target:DjMidiTarget){
    return <button type="button" className="dj-midi-learn" aria-label={"Asignar MIDI a "+DJ_MIDI_NAMES[target]}
      title={midiMap[target]?.label??"Asignar un control físico"} aria-pressed={learning===target}
      onClick={()=>toggleLearn(target)}>{learning===target?"Cancelar":midiMap[target]?"MIDI ✓":"MIDI"}</button>;
  }
  useEffect(()=>{
    const receive=(e:Event)=>{
      const c=(e as CustomEvent<DjCommand>).detail;
      // A controller can send Load and Play before the next browser paint.
      if(c.action==="load")flushSync(()=>stageOtherPad(c.side));
      if(c.action==="pad" && (c.pad==="padA3" || !mapRef.current[c.pad])) triggerPad(c.pad);
    };
    window.addEventListener(DJ_CONTROL,receive);return ()=>window.removeEventListener(DJ_CONTROL,receive);
  });
  useLayoutEffect(()=>{
    if (output) return;
    pending.current.clear();
    sceneEntry.current = null;
    setLaunches({});
    setCueNotice("");
  },[output]);
  useEffect(() => {
    if (!cue || !output || scene === null || paused || (holdFocusPads && scene === FOCUS_CUE)) return;
    const {context,beginsAt} = cue;
    if (sceneEntry.current?.cue !== cue || sceneEntry.current.scene !== scene) {
      const pads = DJ_PADS.flatMap(pad => {
        const preset=presets[pad];
        return padScene(pad,preset) === scene && scene !== 0
          ? [{pad, trackId:preset.trackId, side:padDeck(pad)}] : [];
      });
      sceneEntry.current = {cue, scene, pads, started:new Set()};
    }
    const entry = sceneEntry.current;
    if (!entry.pads.length || entry.pads.every(({side}) => entry.started.has(side))) return;

    let timer: number | undefined;
    function startPads() {
      if (context.state !== "running") return;
      const remaining = beginsAt - context.currentTime;
      if (remaining > .005) {
        timer = window.setTimeout(startPads, Math.max(8, remaining * 1000));
        return;
      }
      for (const {pad,trackId,side} of entry.pads) {
        if (entry.started.has(side)) continue;
        const preset = presets[pad];
        if (padScene(pad,preset) !== scene || preset.trackId !== trackId) continue;
        const track = library.find(item => item.id === trackId);
        if (!track) continue;
        entry.started.add(side);
        const starter = starters.current[side];
        if (deckPads[side] === pad && (busy.current.has(side) || pending.current.has(side))) continue;
        if (deckPads[side] === pad && starter?.trackId === trackId) starter.start(padStart(preset),scene===FUTURIST_PRELUDE_CUE ? PRELUDE_FADE_IN_SECONDS : undefined);
        else launchPad(pad, trackId, padStart(preset),scene===FUTURIST_PRELUDE_CUE ? PRELUDE_FADE_IN_SECONDS : undefined);
        setCueNotice("Escena "+displaySceneNumber(scene)+" · "+DJ_MIDI_NAMES[pad]+" · "+track.name+" → "+side);
      }
    }
    startPads();
    return () => window.clearTimeout(timer);
  }, [cue, deckPads, launchPad, library, output, paused, presets, scene, holdFocusPads]);

  function sceneOnDeck(pad: DjPad, scene: ShowScene) {
    if (scene === 0) return undefined;
    return DECK_PADS[padDeck(pad)].find(other => pad !== other && padScene(other,presets[other]) === scene);
  }

  const hercules=inputs.filter(p=>isInpulse200(p.name));
  const port=hercules.find(p=>p.status==="open") ?? hercules[0];
  return <details className="dj-drawer"><summary>Consola DJ · A / B</summary>
    <div className="dj-sheet">
      <small role="status">{port?.status==="open"?"Inpulse 200 MK3 conectada":port?.status==="failed"?"Puerto Hercules ocupado · revisá DJUCED":"Consola A/B · control en pantalla"}</small>
      {!output && <small>Podés cargar pistas ahora. Para escucharlas, elegí una escena.</small>}
      {cueNotice && <small role="status">{cueNotice}</small>}
      {automatic && <small data-dj-entry={guide ? Number(original.toFixed(1)) : undefined}>
        {original > 0 ? "Entrada de " + automatic.track.name + " · " + Number(original.toFixed(1)) + " BPM"
          : "Indicá el BPM original de " + automatic.track.name + " para preparar su entrada."}
      </small>}
      <small>Esc. programa el arranque del pad. Con 0, el pad queda manual.</small>
      {DECKS.map(side=>{
        return <div key={side} className="dj-pad-bank" data-side={side} role="group" aria-label={"Pads del deck "+side}>
          <strong>Deck {side}</strong>
          <div className="dj-pads">
            {DECK_PADS[side].map(pad=>{
              const preset=presets[pad], track=library.find(item=>item.id===preset.trackId);
              const active=deckPads[side]===pad && playing[side];
              const startScene = padScene(pad,preset);
              return <div key={pad} className="dj-pad-cell">
                <button type="button" className="dj-pad" aria-label={DJ_MIDI_NAMES[pad]+" · "+(track?.name??"Sin tema")+" · Deck "+side}
                  title={track?.name} aria-pressed={active} onClick={()=>triggerPad(pad)}>
                  <strong>{DJ_MIDI_NAMES[pad]}</strong><span>{track?.name ?? (preset.trackId ? "Archivo pendiente" : "Sin tema")}</span>
                  {track && <small>{originalBpm(track) ? originalBpm(track)+" BPM originales" : "BPM original sin confirmar"}</small>}
                </button>
                <div className="dj-pad-actions">
                  {midiButton(pad)}
                  <label className="dj-pad-auto">
                    <span aria-hidden="true">Esc.</span>
                    <select aria-label={"Escena automática del "+DJ_MIDI_NAMES[pad]} value={startScene}
                      disabled={!preset.trackId} title="Escena de arranque · 0 = manual"
                      onChange={event=>{
                        const autoScene=Number(event.currentTarget.value) as ShowScene;
                        setPresets(current=>({...current,[pad]:{...current[pad],autoScene,
          preludeCueSelected: pad === "padA3" && current[pad].trackId === futuristPrelude.id || undefined}}));
                      }}>
                      <option value={0}>0</option>
                      {AUTO_SCENES.map(({number,title})=>{
                        const occupied = sceneOnDeck(pad,number);
                        return <option key={number} value={number} disabled={!!occupied && number!==startScene}>
                          {displaySceneNumber(number)} · {occupied ? DJ_MIDI_NAMES[occupied]+" en "+side : title}
                        </option>;
                      })}
                    </select>
                  </label>
                </div>
                {track && <DjPadWaveform key={track.id} track={track} label={DJ_MIDI_NAMES[pad]}
                  cueAt={preset.cueAt} select={seconds => triggerPad(pad, seconds)}/>}
              </div>;
            })}
          </div>

        </div>;
      })}
      <details className="dj-library">
        <summary>Temas guardados</summary>
        <ul className="dj-track-list">
          {library.map(track=><li key={track.id}>
            <span className="dj-track-title" title={track.name}>{track.name}</span>
            <select aria-label={"Cargar "+track.name+" en pad"} value=""
              onChange={event=>{const pad = event.currentTarget.value as DjPad; if (pad) assignTrack(pad,track.id);}}>
              <option value="">Cargar en pad</option>
              {DJ_PADS.map(pad=><option key={pad} value={pad}>
                {DJ_MIDI_NAMES[pad]} · {padDeck(pad)}{presets[pad].trackId===track.id ? " ✓" : ""}
              </option>)}
            </select>
          </li>)}
        </ul>
        <select aria-label="Vaciar un pad" value=""
          onChange={event=>{const pad = event.currentTarget.value as DjPad; if (pad) assignTrack(pad,"");}}>
          <option value="">Vaciar un pad</option>
          {DJ_PADS.filter(pad=>presets[pad].trackId).map(pad=><option key={pad} value={pad}>{DJ_MIDI_NAMES[pad]} · {padDeck(pad)}</option>)}
        </select>
        <label className="dj-files">Agregar temas <input type="file" multiple accept="audio/*,.mp3,.wav" aria-label="Agregar archivos de audio"
          onChange={e=>{const files=Array.from(e.currentTarget.files ?? []);e.currentTarget.value="";void add(files);}}/></label>
        {notice && <small role="status">{notice}</small>}
      </details>
      {learning && <small role="status">{isDjPad(learning)?"Pulsá el pad físico":"Mové el fader físico"} para asignar {DJ_MIDI_NAMES[learning]}.</small>}
      <div className="dj-mix-row"><label>Crossfader
        <input type="range" min={0} max={100} value={cross} aria-label="Crossfader A/B"
          aria-valuetext={cross===50 ? "Centro" : cross<50 ? (100-2*cross)+" % hacia A" : (2*cross-100)+" % hacia B"}
          onChange={event=>setCross(event.currentTarget.valueAsNumber)} />
        <span className="dj-cross-labels"><span>A</span><span>B</span></span>
      </label>{midiButton("cross")}</div>
      {DECKS.map(side=>{
        const pad=deckPads[side];
        const track=library.find(t=>t.id===presets[pad].trackId);
        const crossGain=side==="A" ? Math.cos(cross*Math.PI/200) : Math.sin(cross*Math.PI/200);
        return <Deck key={pad+(track?.id ?? "")} side={side} pad={pad} track={track}
          output={output} crossGain={crossGain} launch={output ? launches[side] : undefined}
          defaultStart={padStart(presets[pad])} onBusy={onBusy} onLaunch={onLaunch}
          onPlayback={onPlayback} volume={side==="A"?volumeA:volumeB} setVolume={side==="A"?setVolumeA:setVolumeB}
          starters={starters} originalBpm={track ? originalBpm(track) : 0}
          setOriginalBpm={value=>{if(track)setTrackBpms(current=>({...current,[track.id]:value}));}}
          midi={midiButton(side==="A"?"volumeA":"volumeB")}/>;
      })}
      <img className="dj-controller-photo" src="/multiversos/hercules-inpulse-200-mk3.jpg"
        width={546} height={346} alt="Controladora Hercules DJControl Inpulse 200 MK3" loading="lazy" />
    </div>
  </details>;
}
