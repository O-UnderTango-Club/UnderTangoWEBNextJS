import { FUTURIST_CONTACT_CUE, FUTURIST_FILM_CUE, FUTURIST_PRELUDE_CUE, LOOP_FADE_SECONDS, isNumberStudy, isClosingStudy, FOUR_STUDY_CUE, FIVE_STUDY_CUE, isVerticalStudy, isDiagonalStudy, SEVEN_STUDY_CUE, NUMBER_STUDY_CUE, MIRROR_STUDY_CUE, SIX_STUDY_CUE, TONAL_FIRST_CUE } from "../860-multiversos/show-score";
import { makeStudyLoops } from "../860-multiversos/mirror-membrane";
import { ClosingStudy, pulseLoop } from "../860-multiversos/closing-study";
import { DiagonalStudy, guiroLoop } from "../860-multiversos/diagonal-study";
import { metalLoop, ThreeStudy } from "../860-multiversos/three-study";
import { RubikField, type RubikNotes } from "../8602/rubik-field";
import { showsRubikField } from "../860-multiversos/rubik-connections";
import { NumberStudy } from "../860-multiversos/number-study";
import { LoopOrbits } from "../860-multiversos/loop-orbits";
import { gestureAt, loopPosition, loopWave, type LoopGesture, type LoopGestureSource } from "../860-multiversos/loop-gestures";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { protectPeaks, RECORDING_CEILING } from "../860-multiversos/peak-protection";
import { captureFactory } from "../860-multiversos/measure-recorder";
import { useSavedSetting } from "./saved-setting";
import { BANK_ACTIONS, SETTINGS_PREFIX, type BankAssignment as Assignment } from "./control-map";

import { useTempo } from "../8602/tempo";
import { TransportMidiButton, type TransportMidi } from "./transport-midi";
import { MIDI_REASSIGNMENT, reassignMidi, sameMidiSignal, type MidiReassignment } from "../860-multiversos/midi-reassignment";
import { ThoughtScore } from "../860-multiversos/thought-score";
import { thoughtTreatmentForScene, TrailerVisual } from "../8602/trailer-visual";
import { LiveSetProjection } from "../8602/live-set-projection";
import { LAYERS, isEntryTake, hasScoredTake, isManualLayer, takeSlot, takeName, nextTakeBeat, countLayer, firstRepeat, type LayerPlan } from "../860-multiversos/layer-take";
import { SCENE_INSTRUMENT_NAMES } from "../860-multiversos/scene-instrument";
import type { LiveSetScene } from "../860-multiversos/extended-scenes";
import type { PerformanceInput } from "../860-multiversos/performance-notes";
import { getVoiceMicrophone, useVoiceLoop, VOICE_CUES, type VoiceScene } from "../860-multiversos/voice-loop";
import { SampleWaveform } from "../860-multiversos/sample-waveform";
import { HOUSE_TAKE_BEATS, playHouseTake, playPatternTake, isPlayedPercussionScene, type PercussionCapture } from "../860-multiversos/score-percussion";

type BankAction = keyof typeof BANK_ACTIONS;
type BankMessage = {id:string;alias?:string;value:number;type:"cc"|"note"|"bend";reserved:boolean;label:string};

type Mode = "matrix" | "live";
const BANK_SIZE = 9;
const DEFAULT_SAMPLE_VOLUME = 75;
const sampleVolumeKey = (slot: number) => SETTINGS_PREFIX + "sampleBankVolume:" + slot;

function readBankVolumes() {
  const levels = new Map<number, number>();
  for (let slot = 0; slot < BANK_SIZE; slot++) {
    try {
      const saved = localStorage.getItem(sampleVolumeKey(slot));
      if (saved === null) continue;
      const value = Number(saved);
      if (saved === String(value) && Number.isInteger(value) && value >= 0 && value <= 100) levels.set(slot, value);
    } catch {
      // The bank can still be mixed when browser storage is unavailable.
    }
  }
  return levels;
}

type RecordingBatch = { version:number; lastCompleted:number };
type AutoStart = "pulse" | "cycle";
type AutoTake = {mode:AutoStart; clock:BaseAudioContext; start:number; end:number; beats:number; beatSeconds:number; processing?:boolean};
function AutoCaptureControls({take,disabled,arm,transportMidi}:{
  take:AutoTake|null; disabled:boolean; arm:(mode:AutoStart)=>void; transportMidi:TransportMidi;
}) {
  const [,refresh]=useState(0);
  useEffect(()=>{
    if(!take || take.processing)return;
    const timer=window.setInterval(()=>refresh(n=>n+1),80);
    return ()=>window.clearInterval(timer);
  },[take]);
  const now=take?.clock.currentTime ?? 0;
  const recording=!!take && !take.processing && now>=take.start && now<take.end;
  const remaining=take ? Math.max(0,Math.min(take.beats,Math.ceil((take.end-now)/take.beatSeconds-1e-9))) : 0;
  const red=(mode:AutoStart)=>recording && take?.mode===mode
    ? {backgroundColor:"#a61831",color:"#fff",borderColor:"#ff7182",opacity:1} : undefined;
  return <>
       <button type="button" disabled={disabled}
         title="Grabar los golpes elegidos desde el próximo pulso" aria-label="Grabar los golpes elegidos desde el próximo pulso"
         onClick={()=>arm("pulse")} style={red("pulse")}>P</button>
       <TransportMidiButton compact midi={transportMidi} action="recordNextPulse" />
       <button type="button" disabled={disabled}
         title="Grabar los golpes elegidos desde el primer pulso de la próxima vuelta" aria-label="Grabar los golpes elegidos desde el primer pulso de la próxima vuelta"
         onClick={()=>arm("cycle")} style={red("cycle")}>V</button>
       <TransportMidiButton compact midi={transportMidi} action="recordNextCycle" />
    {take && <output style={{fontVariantNumeric:"tabular-nums"}}>{take.mode==="pulse"?"P":"V"} · {recording
      ? "Grabando · "+remaining+(remaining===1?" golpe":" golpes")
      : now<take.start && !take.processing ? "En espera" : "Procesando…"}</output>}
  </>;
}
type AutoBeats = 16 | 32;
function nextCaptureTime(now:number, origin:number, pulseSeconds:number, stride:number) {
  const period = pulseSeconds * stride;
  return origin + Math.max(0, Math.floor((now - origin) / period) + 1) * period;
}
type Recording = { autoStart?:AutoStart; beatsRequested?:AutoBeats; kind:Mode; slot:number; batch:RecordingBatch; order:number };
type Clip = {
  studySlot?:number; phaseBeat?:number; slot:number; stopped:boolean; once?:boolean; finalGridBeat?:number; fade?:boolean; launchBeat?:number; layer?:number; mode:Mode;
  id:number; scene:string; buffer:AudioBuffer; meter:number; bars:number; recordedBpm:number; playbackReferenceBpm?:number; wave:Float32Array; gestures:readonly LoopGesture[]; muted:boolean; volume:number;
};
type Voice = {
  bpm:number; rate:number; gain:GainNode; source:AudioBufferSourceNode; dispose:(keepPrevious?:boolean)=>void;
  fadeDepth:GainNode; shape:AudioBufferSourceNode; previous?:Voice;
  phaseTime:number; phaseOffset:number; duration:number;
};

// A phase-locked control signal fades the outer eighths of each loop.
const fadeShapes=new WeakMap<BaseAudioContext,AudioBuffer>();
function loopFadeShape(ctx:BaseAudioContext){
  let shape=fadeShapes.get(ctx);
  if(!shape){
    shape=ctx.createBuffer(1,1024,ctx.sampleRate);
    const values=shape.getChannelData(0);
    for(let i=0;i<values.length;i++){
      const edge=Math.min(i,values.length-1-i)/(values.length/8);
      values[i]=Math.min(1,edge)-1;
    }
    fadeShapes.set(ctx,shape);
  }
  return shape;
}

// Estimate one common displacement. Keep expressive timing within the take intact.
function studyTakeLag(channels:Float32Array[], rate:number, beat:number, startPhase:number) {
  const hop=Math.max(1,Math.round(rate*.004));
  const window=Math.min(.075,beat*.14);
  const attacks:number[]=[];
  let previous=0, last=-Infinity, pending=-1, strength=0;
  for(let frame=0;frame<channels[0].length;frame+=hop){
    let level=0;
    const end=Math.min(frame+hop,channels[0].length);
    for(let i=frame;i<end;i+=8){
      for(const channel of channels) level=Math.max(level,Math.abs(channel[i]));
    }
    const rise=level-previous;
    previous=level;
    const time=frame/rate;
    if(rise>.004 && rise>level*.18 && time-last>.055){
      if(pending<0) pending=time;
      strength=Math.max(strength,rise);
    } else if(pending>=0){
      if(strength>.008) { attacks.push(pending); last=pending; }
      pending=-1; strength=0;
    }
  }
  const offsets=attacks.map(t=>{
    const phase=t+startPhase;
    return phase-Math.round(phase/beat)*beat;
  }).filter(t=>Math.abs(t)<=window).sort((a,b)=>a-b);
  if(offsets.length<3 || offsets.length<attacks.length*.55) return 0;
  const median=offsets[Math.floor(offsets.length/2)];
  const agreement=offsets.filter(t=>Math.abs(t-median)<=.014).length;
  return agreement>=Math.ceil(offsets.length*.75) && Math.abs(median)>.007 ? median : 0;
}

function phaseInCycle(time:number, cycle:number) {
  const wrap=time%cycle;
  const phase=wrap<0 ? wrap+cycle : wrap;
  return phase<1e-9 || cycle-phase<1e-9 ? 0 : phase;
}

export function SceneMixer({children, narrationOutput, rubikNotes, studyKick, studyOutput, studySamples, sampleEnvelope, studyDuration, takeBeats, onStudyComplete, studyMetronome, trailerSampleOutput, hand, paper, flower, tunnel, folds, starPair, fourPoles, filmLayer, stageBackground, extendedDark, showPianoNotation, canPlayNote,connectMidi,transportMidi,playGeneral,pauseScene,stopScene,toggleKick,advanceDestination,analyser,roomAnalyser,monitor, recordingMonitor, recordingDj, score, djOutput, loopGestures, loopOrbits, loopVolume, scene, tempoScene, percussionCapture, routing, takeScene, onTakeComplete, liveSet, codaScene, countingTake, input, master, paused, startScene, ready, voiceScene, cue, seconds, preludeSeconds}: {
  loopGestures: LoopGestureSource; loopOrbits: boolean; loopVolume: number;
  takeScene: number|null; onTakeComplete: (cue:{context:AudioContext;beginsAt:number}, downbeat?:number)=>void;
  filmLayer: ReactNode;
  narrationOutput: GainNode|null;
  rubikNotes: RubikNotes;
  studyDuration:number; takeBeats:number; onStudyComplete:(at:number)=>void;
  trailerSampleOutput: AudioNode | null;
  studyMetronome: boolean; studyOutput: GainNode | null; studySamples: GainNode | null; sampleEnvelope: GainNode | null; studyKick: GainNode | null; children: ReactNode; stageBackground: string; extendedDark: boolean; showPianoNotation: boolean;
  voiceScene: VoiceScene | null; cue: {context: AudioContext; beginsAt: number} | null; seconds: number; preludeSeconds: number;
  roomAnalyser: {current:AnalyserNode|null};
  codaScene: number | null;
  tempoScene:number|null; percussionCapture:PercussionCapture;
  hand:boolean; paper:boolean; flower:boolean; tunnel:boolean; folds:boolean; starPair:boolean; fourPoles:boolean; liveSet: LiveSetScene | null; countingTake: {current:boolean}; routing:{current:PerformanceInput|null};
  canPlayNote: boolean; transportMidi: TransportMidi; playGeneral: () => void; pauseScene: () => void; stopScene: () => void; toggleKick: () => void; advanceDestination: () => void;
  connectMidi:(rescan?:boolean)=>Promise<void>;
  analyser?:{current:AnalyserNode|null}; monitor:AudioNode|null;
  recordingDj: AudioNode | null; score: AudioNode | null; recordingMonitor: AudioNode | null; djOutput: AudioNode | null;
  startScene:()=>void; ready:boolean; scene?: string; input: GainNode | null; master: GainNode | null; paused: boolean;
}) {
  const [clips, setClips] = useState<Clip[]>([]);
  const [studyClips,setStudyClips] = useState<Clip[]>([]);
  const studyBank = useRef<Clip[]>([]);
  studyBank.current = studyClips;
  const drumCache = useRef<{context:BaseAudioContext;bpm:number;loops:ReturnType<typeof makeStudyLoops>} | null>(null);
  const transport=useTempo(tempoScene);
  const {setLocked}=transport;
  const sharedPulse=takeScene===18 || isEntryTake(takeScene) || isNumberStudy(takeScene) || hasScoredTake(takeScene);
  const bpm=transport.generalBpm;
  const clock=transport.generalClock;
  const loopClock=transport.loopClock;
  const [savedMeter,setMeter] = useSavedSetting("mixerMeter",4);
  const [savedBars,setBars] = useSavedSetting("mixerBars",4);
  const automatic = hasScoredTake(takeScene);
  const manualLayer=isManualLayer(takeScene);
  const meter = sharedPulse ? 4 : savedMeter, bars = sharedPulse ? 4 : savedBars;
  const playbackBpm=bpm;
  const playbackBeat=60/playbackBpm;
  const playbackTempo=useRef(playbackBpm);
  playbackTempo.current=playbackBpm;
  const [room,setRoom] = useState(false);
  const [recordDj, setRecordDj] = useState(false);
  const [bankMap,setBankMap]=useSavedSetting<Record<string,Assignment>>("sampleBankMidi",{});
  const target=useRef<number|null>(null);
  const [selected,setSelected]=useState<number|null>(null);
  const reservedSlots=useRef(new Set<number>());
  const previous=useRef(new Map<number,Clip>());
  const currentClips=useRef(clips);
  currentClips.current=clips;
  const selectionVersion=useRef(0);
  function selectSlot(slot:number|null){
    selectionVersion.current++;
    showDestination(slot);
  }
  function showDestination(slot:number|null){
    target.current=slot;setSelected(slot);
    setBankSlot(slot??0);
  }
  const [bankSlot,setBankSlot]=useState(0);
  const [bankLearn,setBankLearn]=useState<BankAction|null>(null);
  const downControls=useRef(new Set<string>());
  const [bankVolumes, setBankVolumes] = useState(readBankVolumes);
  const latestBankVolumes = useRef(bankVolumes);

  function changeBankVolume(slot: number, value: number) {
    if (!Number.isFinite(value) || !Number.isInteger(slot) || slot < 0 || slot >= BANK_SIZE) return;
    const volume = Math.max(0, Math.min(100, Math.round(value)));
    const levels = latestBankVolumes.current;
    // Keep the latest value per slot, even when two tabs adjust different slots.
    try { localStorage.setItem(sampleVolumeKey(slot), String(volume)); }
    catch { /* Keep the value for this session. */ }
    if (levels.get(slot) === volume) return;
    const next = new Map(levels).set(slot, volume);
    latestBankVolumes.current = next;
    setBankVolumes(next);
    if (occupied.current.has(slot)) {
      setClips(all => all.map(clip => clip.slot === slot && clip.volume !== volume ? {...clip, volume} : clip));
    }
  }
  const [matrix,setMatrix]=useSavedSetting("mixerMatrixEnabled",true);
  const [live,setLive]=useSavedSetting("mixerLiveEnabled",false);
  const [state,setState] = useState<"idle"|"padding"|"recording">("idle");
  useLayoutEffect(()=>{setLocked(state!=="idle");},[state,setLocked]);
  useEffect(()=>()=>setLocked(false),[setLocked]);
  const [position,setPosition] = useState(0);
  const [message,setMessage] = useState("");
  const [clearArmed,setClearArmed] = useState(false);
  const clearPress = useRef<{button:string;until:number;timer:number} | null>(null);
  const disarmClear = useCallback(() => {
    if (!clearPress.current) return;
    window.clearTimeout(clearPress.current.timer);
    clearPress.current=null;
    setClearArmed(false);
  },[]);
  useEffect(() => {
    disarmClear();
    return disarmClear;
  },[cue,transportMidi.learning,disarmClear]);
  const voices = useRef(new Map<number, Voice>());
  // Both playback paths for a bank slot share this gate. The live input stays upstream.
  const slotOutputs=useRef(new Map<number,{target:GainNode;node:GainNode}>());
  function slotOutput(slot:number,target:GainNode){
    const existing=slotOutputs.current.get(slot);
    if(existing?.target===target)return existing.node;
    existing?.node.disconnect();
    const node=target.context.createGain();
    node.connect(target);
    slotOutputs.current.set(slot,{target,node});
    return node;
  }
  const waveCursors = useRef(new Map<number, HTMLSpanElement>());
  const launchContext=useRef(new WeakMap<AudioBuffer,BaseAudioContext>());
  const captureStarts=useRef(new WeakMap<BaseAudioContext,WeakMap<AudioBuffer,number>>());
  const serial = useRef(0);
  const occupied=useRef(new Set<number>());
  const stopGeneration=useRef(0);
  const generation = useRef(0);
  const pending=useRef(new Map<Mode,{slot:number;silence:()=>void;cancel:()=>void}>());
  const manualTake=useRef<{cue:typeof cue;finish:()=>void}|null>(null);
  const matrixStart=useRef(0);
  const [autoBeats,setAutoBeats]=useSavedSetting<AutoBeats>("autoCaptureBeats",16);
  const [autoTake,setAutoTake]=useState<AutoTake|null>(null);
  const matrixAutoStart=useRef<AutoStart | undefined>(undefined);
  const [waiting,setWaiting]=useState(false);
  const mic = useRef<MediaStream|null>(null);
  const sceneMic = useRef(false);
  const micRequest = useRef<AbortController | null>(null);
  const voice = useVoiceLoop(voiceScene, cue, seconds, room ? mic.current : null, input, bpm);

  const [countIn,setCountIn] = useState<number|null>(null);
  const [threeEntry, setThreeEntry] = useState<{ cue: NonNullable<typeof cue>; beat: number } | null>(null);
  const startThreeMetal = useCallback((beat: number) => {
    setStudyClips(all => all.map(c => c.studySlot === 2 ? {...c, stopped:false, once:false, launchBeat:beat, phaseBeat:beat} : c));
  }, []);
  useEffect(() => {
    if (!isNumberStudy(takeScene) || !cue || !master) { setThreeEntry(null); return; }
    const context = cue.context;
    const recordedBpm = Math.max(60, playbackTempo.current);
    const vertical = isVerticalStudy(takeScene), descending = takeScene === SIX_STUDY_CUE;
    const diagonal = isDiagonalStudy(takeScene);
    const closing=isClosingStudy(takeScene);
    const order=[0,7,2,5,1,6,3,4];
    const slots=order.slice(0,1+Number(takeScene)-NUMBER_STUDY_CUE);
    const names=["Bombo del 1","Güiro del 2","Metal del 3","Hi-hat del 4","Metal del 5","Metal invertido del 6","Madera del 7","Bombo invertido del 8"];
    let active = true;
    if (drumCache.current?.context !== context || drumCache.current.bpm !== recordedBpm)
      drumCache.current = {context,bpm:recordedBpm,loops:makeStudyLoops(context,recordedBpm)};
    void drumCache.current.loops.then(drums => {
      const install = () => {
        if (!active) return;
        const tempo = playbackTempo.current;
        // Buffer preparation may finish just after beat one. Anchor the pattern to the scheduled cue.
        const nowBeat = Math.max(0, (cue.beginsAt-loopClock(context,tempo))*tempo/60);
        const downbeat = Math.ceil((nowBeat-.00001)/8)*8;
        const oldThree = studyBank.current.find(c => c.studySlot === 2);
        const phase = oldThree?.phaseBeat ?? downbeat;
        const segment=takeScene===FIVE_STUDY_CUE?32:16;
        const period=takeScene===SEVEN_STUDY_CUE?7:takeScene===FOUR_STUDY_CUE?4:takeScene===FIVE_STUDY_CUE?5:0;
        const segmentStart=Math.floor(nowBeat/segment)*segment;
        const patternOrigin=nowBeat>segmentStart+period-1+.00001 ? segmentStart+segment : segmentStart;
        const entry = period ? patternOrigin : descending ? phase + Math.max(0, Math.ceil((nowBeat-phase-.00001)/3))*3 : downbeat;
        const rows = slots.map((slot): Clip => {
          const old = studyBank.current.find(c => c.slot === slot && launchContext.current.get(c.buffer) === context);
          const metal = slot===2 || slot===5;
          const guiro = slot===1;
          const stride = slot===6 ? 7 : slot===3 ? 4 : slot===4 ? 5 : 0;
          const meter=stride || (guiro ? 2 : metal ? 3 : 4);
          const clipPhase = stride ? (stride===period ? patternOrigin : Math.floor(nowBeat/(stride===5?32:16))*(stride===5?32:16)) : guiro ? 0 : phase;
          const staged = !closing && !diagonal && (!vertical || (slot===2 && !descending));
          if (old?.studySlot === slot) {
            if (staged) { halt(old.id); return {...old,stopped:true,once:false,phaseBeat:undefined}; }
            if (stride!==period || !period || old.phaseBeat===clipPhase) {
              if (!old.stopped && !old.once && launchContext.current.get(old.buffer)===context) return old;
            }
            halt(old.id);
            launchContext.current.set(old.buffer,context);
            return {...old, stopped:false, once:false, launchBeat:stride===period && period ? entry : downbeat, phaseBeat:metal || guiro || stride ? clipPhase : 0};
          }
          const buffer = stride ? pulseLoop(context,recordedBpm,stride) : guiro ? guiroLoop(context,recordedBpm) : metal ? metalLoop(context,recordedBpm,slot===5) : drums[slot===0 ? 0 : 1];
          launchContext.current.set(buffer,context);
          return {slot, studySlot:slot, scene:names[slot], buffer, id:++serial.current, launchBeat:stride || period ? (stride===period ? entry : Math.min(downbeat,entry)) : entry,
            phaseBeat:(metal || guiro || stride) && !staged ? clipPhase : undefined, recordedBpm, mode:"matrix", meter, bars:metal || guiro || stride ? 1 : 2,
            stopped:staged, muted:false, volume:DEFAULT_SAMPLE_VOLUME,
            gestures:[], wave:new Float32Array(0)};
        });
        const later=new Set(studyBank.current.filter(c=>c.studySlot!==undefined && !slots.includes(c.slot) && !c.stopped).map(c=>c.id));
        later.forEach(halt);
        setStudyClips(all => [...all.filter(c => !slots.includes(c.slot)).map(c=>later.has(c.id)?{...c,stopped:true}:c), ...rows]);
        setThreeEntry(vertical || diagonal || closing ? {cue, beat:entry} : null);
      };
      install();
    }).catch(() => { if (active) setMessage("No se pudieron preparar los samples del estudio numerológico."); });
    return () => { active = false; };
  }, [cue, master, takeScene, loopClock]);
  useEffect(() => {
    if (!master || !takeScene || takeScene < NUMBER_STUDY_CUE) setStudyClips(all => all.length ? [] : all);
  }, [master,takeScene]);
  const armed = useRef<typeof cue>(null);
  const layer = useRef<LayerPlan|null>(null);
  const firstPasses = useRef(new Map<number,ReturnType<typeof firstRepeat>>());
  const [layerState,setLayerState]=useState("");
  const external = useRef<MediaStream|null>(null);
  const [shared,setShared] = useState(false);
  const [requestKind,setRequestKind] = useState<"room"|"computer"|null>(null);
  const requesting = requestKind !== null;
  const alive=useRef(true);
  const queued=useRef<Recording[]>([]);
  function chooseDestination(slot:number, explicit=false) {
    if (reservedSlots.current.has(slot) || queued.current.some(take=>take.slot===slot)) return;
    if (!explicit && occupied.current.has(slot)) return;
    selectSlot(slot);
  }
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;micRequest.current?.abort();for(const stream of [mic.current,external.current])stream?.getTracks().forEach(t=>t.stop());};},[]);
  const stereo=useRef<GainNode|null>(null);
  useEffect(()=>{
    if(!monitor)return;
    const bus=monitor.context.createGain();
    bus.channelCount=2;bus.channelCountMode="explicit";
    monitor.connect(bus);stereo.current=bus;
    // Meter and recorder own their outgoing edges and release them independently.
    return ()=>{monitor.disconnect(bus);stereo.current=null;};
  },[monitor]);
  useEffect(()=>{
    const bus=stereo.current;
    if(!bus || !analyser)return;
    const meter=bus.context.createAnalyser();
    meter.fftSize=1024;meter.smoothingTimeConstant=0.65;
    bus.connect(meter);analyser.current=meter;
    return ()=>{bus.disconnect(meter);analyser.current=null;};
  },[monitor,analyser]);
  async function chooseSource(kind:"room"|"computer", enabled:boolean) {
    const ref=kind==="room"?mic:external;
    const update=kind==="room"?setRoom:setShared;
    if(!enabled){ref.current?.getTracks().forEach(t=>t.stop());ref.current=null;update(false);return;}
    setRequestKind(kind);setMessage("");
    const request = kind === "room" ? new AbortController() : null;
    if (request) {
      micRequest.current?.abort();
      micRequest.current = request;
      sceneMic.current = voiceScene !== null;
    }
    try {
      const stream=request ? (voiceScene ? await getVoiceMicrophone(request.signal) : await navigator.mediaDevices.getUserMedia({audio:true})) :
        await navigator.mediaDevices.getDisplayMedia({video:true,audio:true,systemAudio:"include",selfBrowserSurface:"exclude"} as DisplayMediaStreamOptions);
      if(request?.signal.aborted){stream.getTracks().forEach(t=>t.stop());return;}
      if(!alive.current || !stream.getAudioTracks().length){
        stream.getTracks().forEach(t=>t.stop());
        if(alive.current)setMessage("Elegí una fuente con la opción Compartir audio activada.");
        return;
      }
      ref.current=stream;update(true);
      stream.getAudioTracks()[0].onended=()=>{stream.getTracks().forEach(t=>t.stop());if(ref.current===stream){ref.current=null;update(false);}};
    } catch {
      if(alive.current && !request?.signal.aborted)
        setMessage(kind==="room"?"No se pudo abrir el micrófono. Revisá la entrada y el permiso de Sala.":"Se mantiene el estéreo de 860.");
    } finally {
      if(alive.current && !request?.signal.aborted) setRequestKind(null);
    }
  }
  const tone = useRef<PerformanceInput|null>(null);
  const stopTone = useCallback(() => { tone.current?.computerNote("mixer-preview",60,false); tone.current = null; }, []);
  const beat = 60 / bpm;
  const beatsPerCycle = meter * bars;
  const cycle = beat * beatsPerCycle;
  const cancel = useCallback(() => {
    setAutoTake(null);
    countingTake.current=false;setCountIn(null);
    generation.current++;
    for(const take of pending.current.values())take.cancel();
    pending.current.clear();setWaiting(false);

    setState("idle");
  },[]);
  useEffect(() => () => { cancel(); stopTone(); }, [input,cancel,stopTone]);
  useEffect(() => () => stopTone(), [scene,stopTone]);

  function replayCubeNotes(now:number) {
    const active=new Set<number>();
    if(paused || loopVolume<=0)return active;
    const cutoff=takeScene===TONAL_FIRST_CUE ? cue : null;
    const starts=cutoff ? captureStarts.current.get(cutoff.context) : undefined;
    for(const clip of currentClips.current){
      if(cutoff && (starts?.get(clip.buffer) ?? -Infinity)<cutoff.beginsAt)continue;
      const voice=voices.current.get(clip.id);
      if(!voice || now<voice.phaseTime || clip.stopped || clip.muted || clip.volume<=0)continue;
      const at=loopPosition(voice,now);
      for(const note of clip.gestures){
        if(gestureAt(note,at,voice.duration))active.add(note.frequency);
      }
      if(!clip.gestures.length && clip.wave.length){
        const bin=Math.floor(at/voice.duration*clip.wave.length);
        if(clip.wave[bin]>.025){
          const key=rubikNotes.keys[clip.slot%3][0][clip.slot%9];
          active.add(key.frequency);
        }
      }
    }
    return active;
  }
  const studyGuide = isVerticalStudy(takeScene) || isDiagonalStudy(takeScene) || isClosingStudy(takeScene);
  const guideEntry = threeEntry && threeEntry.cue === cue ? threeEntry.beat : null;
  const firstStudyBeat=useRef<{cue:NonNullable<typeof cue>;beat:number}|null>(null);
  useEffect(() => {
    if (!cue || paused || isEntryTake(takeScene) || !isNumberStudy(takeScene) || (studyGuide && guideEntry===null)) return;
    const ctx=cue.context;
    const tempo=studyGuide ? playbackBpm : bpm;
    const origin=studyGuide ? loopClock(ctx,tempo) : clock(ctx);
    if (firstStudyBeat.current?.cue!==cue) {
      const entry=(cue.beginsAt-origin)*tempo/60;
      const first=studyGuide ? Math.max(guideEntry ?? 0,Math.ceil(entry-.00001))
        : Math.ceil(entry/beatsPerCycle-.00001)*beatsPerCycle;
      firstStudyBeat.current={cue,beat:first};
    }
    const nextDownbeat=16*Math.ceil((firstStudyBeat.current.beat+studyDuration-.00001)/16);
    const end=origin+nextDownbeat*60/tempo;
    if(takeScene===31 && master){
      const fadeStart=end-16*60/tempo;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.min(1,Math.max(0,(end-ctx.currentTime)/(end-fadeStart))),Math.max(ctx.currentTime,fadeStart));
      master.gain.linearRampToValueAtTime(0,Math.max(ctx.currentTime,end));
    }
    let timer:number;
    function advance() {
      if(ctx.currentTime+.002>=end){if(takeScene===31)clearAtTransition.current();onStudyComplete(end);}
      else timer=window.setTimeout(advance,Math.max(4,(end-ctx.currentTime)*1000));
    }
    advance();
    return ()=>{window.clearTimeout(timer);if(takeScene===31 && master){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setValueAtTime(1,ctx.currentTime);}};
  },[master,cue,paused,takeScene,studyGuide,guideEntry,playbackBpm,bpm,clock,loopClock,beatsPerCycle,studyDuration,onStudyComplete]);
  useEffect(() => {
    if (!input) return;
    const context=input.context;
    function drawCursors(now:number) {
      const playing=context.state==="running" && !paused;
      for (const [id,cursor] of waveCursors.current) {
        const voice=voices.current.get(id);
        if (!voice || voice.source.context!==context) {
          delete cursor.dataset.playback;
          continue;
        }
        const position=voice.phaseOffset + Math.max(0,now-voice.phaseTime)*voice.rate;
        const progress=phaseInCycle(position,voice.duration)/voice.duration;
        cursor.style.transform=`translateX(${progress * 100}%)`;
        const playback=now<voice.phaseTime ? "waiting" : playing ? "playing" : "paused";
        if (cursor.dataset.playback!==playback) cursor.dataset.playback=playback;
      }
    }
    if (paused) { drawCursors(context.currentTime); return; }
    const origin=clock(context);
    let frame=0;
    const draw=()=> {
      const now=context.currentTime;
      drawCursors(now);
      const left = Math.ceil((matrixStart.current-now)/beat);
      setCountIn(countingTake.current && left>=1 && left<=meter ? meter+1-left : null);
      setWaiting(pending.current.has("matrix") && now<matrixStart.current);
      const elapsed=Math.max(0,(now-origin)/beat);
      setPosition(Math.floor(elapsed)%beatsPerCycle);
      frame=requestAnimationFrame(draw);
    };
    draw();return ()=>cancelAnimationFrame(frame);
  },[clock,input,paused,beat,meter,beatsPerCycle]);

  const play = useCallback(() => {
    if (!canPlayNote || tone.current) return;
    tone.current = routing.current;
    tone.current?.computerNote("mixer-preview",60,true);
  }, [canPlayNote, routing]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyP" && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey &&
        !(e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]"))) play();
    };
    const up = (e: KeyboardEvent) => { if (e.code === "KeyP") stopTone(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    window.addEventListener("blur", stopTone);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", stopTone); };
  }, [play, stopTone]);

  function pressRecord(){
    if(paused || requesting || queued.current.length)return;
    if(manualLayer && cue){
      const current=manualTake.current;
      if(current){current.finish();return;}
      if(pending.current.size)return;
      const slot=target.current??0;
      record({kind:"live",slot,batch:{version:++selectionVersion.current,lastCompleted:-1},order:0});
      return;
    }
    const modes:Mode[]=[];
    if(matrix && !pending.current.has("matrix"))modes.push("matrix");
    if(live && !pending.current.has("live"))modes.push("live");
    if(!modes.length)return;
    const first=target.current??0;
    const slots=modes.map((_,i)=>(first+i)%BANK_SIZE);
    const busy=slots.find(slot=>reservedSlots.current.has(slot));
    if(busy!==undefined){
      setMessage(`S${busy+1} está grabando.`);
      return;
    }
    const batch={version:++selectionVersion.current,lastCompleted:-1};
    const plan=modes.map((kind,order)=>({kind,slot:slots[order],batch,order}));
    if(!scene || !input || !master){
      queued.current=plan;
      if(ready)startScene();
      return;
    }
    for(const take of plan)record(take);
  }
  function armAutoCapture(autoStart:AutoStart) {
    if (paused || requesting || pending.current.size || queued.current.length) return;
    const take:Recording = {autoStart,beatsRequested:autoBeats===32?32:16,kind:"matrix",slot:target.current ?? 0,
      batch:{version:++selectionVersion.current,lastCompleted:-1},order:0};
    if (!scene || !input || !master) {
      if (ready) { queued.current=[take]; startScene(); }
      return;
    }
    record(take);
  }
  function record({kind,slot,batch,order,autoStart,beatsRequested=16}:Recording,plan?:LayerPlan) {
    if(!scene || !input || !master || pending.current.has(kind) || reservedSlots.current.has(slot))return;
    if(paused || requesting)return;
    const ctx=input.context as AudioContext;
    const beat = plan?.beat ?? 60/bpm;
    const captureCycle = plan ? plan.bars*plan.meter*beat : autoStart ? beatsRequested * beat : cycle;
    if(autoStart && captureCycle>180){setMessage(`${beatsRequested} golpes superan los 3 minutos al BPM de grabación elegido.`);return;}
    if(captureCycle>180.000001){setMessage("Para grabar hasta 3 minutos a este tempo, elegí menos compases.");return;}
    reservedSlots.current.add(slot);
    const stopAtStart=stopGeneration.current;
    const attempt=generation.current;
    setMessage("");
    try {
      const makeCapture=captureFactory(ctx);
      const origin=clock(ctx);
      const start=ctx.currentTime;
      const pressBeat=(start-origin)/beat;
      const startBeat=plan?.startBeat ?? (kind==="matrix" ? Math.ceil(pressBeat/meter)*meter : pressBeat);
      const base = autoStart ? nextCaptureTime(start,origin,beat,
        autoStart === "cycle" ? beatsPerCycle : 1) : plan?.base ?? (origin+startBeat*beat);
      const isolated=!autoStart && manualLayer && !plan && cue!==null;
      // Scene 17 layers repeat on the bank grid instead of filling the remaining cue.
      const fixedCycle=isolated && takeScene===TONAL_FIRST_CUE;
      const end=isolated ? Math.min(cue.beginsAt+seconds,base+(fixedCycle ? captureCycle : 180)) : base+captureCycle;
      const takeBars=plan ? plan.bars : autoStart ? beatsRequested/meter :
        isolated && !fixedCycle ? Math.max(bars,Math.ceil((end-base)/(meter*beat))) : bars;
      const takeCycle=autoStart ? captureCycle : takeBars*meter*beat;
      if(end<=start){
        reservedSlots.current.delete(slot);
        return;
      }
      if(kind==="matrix"){matrixAutoStart.current=autoStart;matrixStart.current=base;setWaiting(base>start);}
      if(plan)countingTake.current=true;
      const length=Math.round(ctx.sampleRate*takeCycle);
      const offset=autoStart || plan ? 0 : Math.round(phaseInCycle(base-origin,takeCycle)*ctx.sampleRate)%length;
      const capture=makeCapture(Math.round(base*ctx.sampleRate),length,Math.round(end*ctx.sampleRate),onLoop);
      const node=capture.node;
      const gain=ctx.createGain();gain.gain.value=0;
      // The processor outputs silence. Keep it outside the recorded master graph.
      node.connect(gain).connect(ctx.destination);
      const gate=ctx.createGain();
      const sources:AudioNode[]=[];
      const instrumentTake = Boolean(plan) || isolated || Boolean(autoStart && manualLayer);
      const desktop = !instrumentTake && shared ? external.current : null;
      const surface = desktop?.getVideoTracks()[0]?.getSettings().displaySurface;
      if (!desktop || surface === "browser") {
        const mix = recordDj ? recordingDj : recordingMonitor;
        sources.push(instrumentTake ? input : mix ?? master);
        if (instrumentTake && recordDj && djOutput) sources.push(djOutput);
      }
      if (desktop) sources.push(ctx.createMediaStreamSource(desktop));
      if (!instrumentTake && room && mic.current) sources.push(ctx.createMediaStreamSource(mic.current));
      for(const source of sources)source.connect(gate);
      // The recording taps already limit below the take limiter's knee.
      // Avoid constructing a second waveshaper on the Record gesture.
      const singleTap = sources.length === 1 &&
        (sources[0] === recordingMonitor || sources[0] === recordingDj);
      const protectedTake = singleTap ? gate : protectPeaks(gate,RECORDING_CEILING);
      protectedTake.connect(node);
      const click=plan?.scene===15 ? playHouseTake(gate,score ?? master,base,beat) : plan ? countLayer(ctx,score ?? master,plan) : null;
      const pattern=plan && plan.scene===39
        ? playPatternTake(input,base-4*beat,beat,4+takeBars*meter,plan.scene) : null;
      const previewTimers:number[]=[];
      const previewKey="860-layer-count";
      const previewInput=routing.current;
      if(plan && hasScoredTake(plan.scene) && plan.scene!==32 && !pattern && previewInput){
        for(let pulse=0;pulse<4;pulse++){
          const startAt=base-(4-pulse)*beat;
          const stopAt=startAt+Math.min(.18,beat*.45);
          previewTimers.push(window.setTimeout(()=>{
            if(ctx.currentTime<stopAt)previewInput.computerNote(previewKey,48,true);
          },Math.max(0,(startAt-ctx.currentTime)*1000)));
          previewTimers.push(window.setTimeout(()=>previewInput.computerNote(previewKey,48,false),
            Math.max(0,(stopAt-ctx.currentTime)*1000)));
        }
      }
      const replaced=currentClips.current.find(c=>c.slot===slot);
      const volume=latestBankVolumes.current.get(slot) ?? replaced?.volume ?? DEFAULT_SAMPLE_VOLUME;
      const weight=currentClips.current.reduce((sum,c)=>sum+(c.slot!==slot && !c.stopped && !c.muted?(c.volume/100)**2:0), (volume/100)**2);
      const bridge=plan ? firstRepeat(ctx,protectedTake,slotOutput(slot,master),base,takeCycle,(replaced?.muted ? 0 : volume/100)/Math.sqrt(Math.max(1,weight))) : null;
      const replacementGate=plan && hasScoredTake(plan.scene) && replaced ? slotOutput(slot,master).gain : null;
      if(replacementGate){
        const now=ctx.currentTime;
        replacementGate.cancelAndHoldAtTime(now);
        replacementGate.setValueAtTime(1,Math.max(now,base-.004));
        replacementGate.linearRampToValueAtTime(0,base);
      }
      const releaseSlot=()=>{
        if(!replacementGate)return;
        const now=ctx.currentTime;
        replacementGate.cancelAndHoldAtTime(now);
        replacementGate.linearRampToValueAtTime(1,now+.004);
      };
      const captureWindow=kind==="matrix" ? {context:ctx,start:base,end} : null;
      let gestureEnd = end;
      const gestures = loopGestures.capture(ctx, base, end, length / ctx.sampleRate, offset / ctx.sampleRate);
      const indicator:AutoTake|null=autoStart ? {mode:autoStart,clock:ctx,start:base,end,beats:beatsRequested,beatSeconds:beat} : null;
      if(indicator)setAutoTake(indicator);
      let released=false;
      const dispose=()=>{
        if(released)return;
        released=true;
        if(indicator)setAutoTake(null);
        gestures.cancel();
        click?.();pattern?.();
        previewTimers.forEach(id=>window.clearTimeout(id));
        if(previewTimers.length)previewInput?.computerNote(previewKey,48,false);
        releaseSlot();
        if(captureWindow && percussionCapture.current===captureWindow)percussionCapture.current=null;
        if(manualTake.current?.finish===finish)manualTake.current=null;
        for(const source of sources)source.disconnect(gate);
        if(protectedTake!==gate)protectedTake.disconnect();gate.disconnect();capture.stop();gain.disconnect();
      };
      function finish(){
        gate.gain.setValueAtTime(0,ctx.currentTime);
        gestureEnd = Math.min(end, ctx.currentTime);
        capture.finish(Math.round(ctx.currentTime*ctx.sampleRate));
      }
      if(isolated)manualTake.current={cue,finish};
      pending.current.set(kind,{slot,silence:finish,cancel:()=>{bridge?.stop();reservedSlots.current.delete(slot);dispose();}});
      if(captureWindow)percussionCapture.current=captureWindow;
      const label=scene;
      function onLoop(channels:Float32Array[]){
        if(released || attempt!==generation.current)return;
        if(indicator){
          setAutoTake({...indicator,processing:true});
          window.setTimeout(()=>storeLoop(channels),0);
        } else storeLoop(channels);
      }
      function storeLoop(channels:Float32Array[]){
        if(released || attempt!==generation.current)return;
        if(plan){countingTake.current=false;setCountIn(null);if(cue){
          onTakeComplete(cue,plan.scene===15 || hasScoredTake(plan.scene) ? end : undefined);
        }}
        const recordedGestures = gestures.finish(gestureEnd);
        dispose();pending.current.delete(kind);
        const old=currentClips.current.find(c=>c.slot===slot);
        if((plan || isolated) && !channels.some(ch=>ch.some(value=>Math.abs(value)>.0002))){
          reservedSlots.current.delete(slot);bridge?.stop();
          if(plan)setLayerState("Sin señal");else setMessage("La capa quedó sin señal.");
          if(!pending.current.size)setState("idle");
          return;
        }
        // The opening pulse and noise can be cut mid-wave on press or release.
        // Taper the recorded interval before rotating it onto the loop grid.
        if(tempoScene===1 || tempoScene===2){
          const first=Math.max(0,Math.round(start*ctx.sampleRate)-Math.round(base*ctx.sampleRate));
          const last=Math.min(length,Math.round(gestureEnd*ctx.sampleRate)-Math.round(base*ctx.sampleRate));
          const fade=Math.min(Math.round(.003*ctx.sampleRate),Math.floor((last-first)/2));
          for(const samples of channels){
            for(let i=0;i<fade;i++){
              const gain=i/fade;
              samples[first+i]*=gain;
              samples[last-1-i]*=gain;
            }
          }
        }
        const buffer=ctx.createBuffer(2,length,ctx.sampleRate);
        // Lay the take on the shared cycle, wrapping captured frames after the next downbeat.
        channels.forEach((samples,ch)=>{
          const channel=buffer.getChannelData(ch);
          const firstPart=length-offset;
          channel.set(samples.subarray(0,firstPart),offset);
          if(offset)channel.set(samples.subarray(firstPart));
        });
        const referenceBpm = playbackTempo.current;
        const playbackOrigin = loopClock(ctx, referenceBpm);
        // The ring buffer begins offset frames before the first captured sample.
        const alignStudy = takeScene !== null && takeScene >= NUMBER_STUDY_CUE && takeScene < NUMBER_STUDY_CUE + 9;
        const lag = alignStudy ? studyTakeLag(channels,ctx.sampleRate,beat,base-origin) : 0;
        const phaseBeat = (base - lag - offset / ctx.sampleRate - playbackOrigin) * referenceBpm / 60;
        const id=++serial.current;
        // Keep the original capture time when a take is replayed or restored.
        let starts=captureStarts.current.get(ctx);
        if(!starts)captureStarts.current.set(ctx,starts=new WeakMap());
        starts.set(buffer,Math.max(start,base));
        launchContext.current.set(buffer,ctx);
        const stopped=stopAtStart!==stopGeneration.current;
        if(bridge){if(stopped)bridge.stop();else firstPasses.current.set(id,bridge);}
        if(plan)setLayerState(stopped?"Detenido":"En loop");
        if(old){ previous.current.set(slot,old); halt(old.id); }
        reservedSlots.current.delete(slot);occupied.current.add(slot);
        if(batch.version===selectionVersion.current && order>batch.lastCompleted){
          // A later destination in the batch wins even if its take finishes first.
          batch.lastCompleted=order;
          showDestination((slot+1)%BANK_SIZE);
        }
        setClips(all=>[...all.filter(c=>c.slot!==slot),{
          id,slot,stopped,layer:plan?.scene ?? (isolated ? takeScene : undefined) ?? undefined,mode:kind,scene:label,buffer,meter,bars:takeBars,
          recordedBpm:60/beat, playbackReferenceBpm:referenceBpm, phaseBeat, wave:loopWave(buffer), gestures:recordedGestures,
          launchBeat:kind==="matrix" ? (base+captureCycle-loopClock(ctx,playbackTempo.current))*playbackTempo.current/60 : undefined,
          volume:latestBankVolumes.current.get(slot) ?? old?.volume ?? volume,muted:old?.muted ?? false,
        }]);
        if(!pending.current.size)setState("idle");
      };
      setLocked(true);
      setState("recording");
    } catch {
      if(attempt!==generation.current)return;
      reservedSlots.current.delete(slot);cancel();setMessage(room ? "Revisá el permiso de micrófono. Para grabar solo el instrumento, desactivá Sala." : "No se pudo iniciar la captura de audio.");
    }
  }
  function releaseLive(){
    queued.current=queued.current.filter(take=>take.kind!=="live");
    if(!manualTake.current)pending.current.get("live")?.silence();
  }
  const recordKeyHeld = useRef(false);
  const recordDisabled = paused || requesting || (!manualLayer && !matrix && !live);
  useEffect(()=>{
    const isRecord = (e:KeyboardEvent) => e.code==="KeyR" || (!e.code && e.key.toLowerCase()==="r");
    const down = (e:KeyboardEvent) => {
      if(!isRecord(e) || e.defaultPrevented || e.repeat || e.isComposing || e.altKey || e.ctrlKey ||
        e.metaKey || e.shiftKey || recordKeyHeld.current || recordDisabled) return;
      if(e.target instanceof HTMLElement && (e.target.isContentEditable ||
        e.target.closest("textarea,select,input:not([type=range]):not([type=checkbox]):not([type=radio]),[role=textbox]")))return;
      e.preventDefault();
      recordKeyHeld.current=true;
      pressRecord();
    };
    const up = (e:KeyboardEvent) => {
      if(!isRecord(e) || !recordKeyHeld.current)return;
      recordKeyHeld.current=false;
      releaseLive();
    };
    const blur = () => { recordKeyHeld.current=false; releaseLive(); };
    window.addEventListener("keydown",down);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",blur);
    return ()=>{
      window.removeEventListener("keydown",down);
      window.removeEventListener("keyup",up);
      window.removeEventListener("blur",blur);
    };
  });
  useEffect(()=>{
    if(ready)queued.current=[];
    else if(queued.current.length && scene && input && master){const takes=queued.current;queued.current=[];for(const take of takes)record(take);}
  },[ready,scene,input,master]);
  const pressed=useRef(new Set<string>());
  useEffect(() => {
    const clear = () => { pressed.current.clear(); downControls.current.clear(); releaseLive(); disarmClear(); };
    const otherLearn = (event: Event) => {
      if ((event as CustomEvent).detail !== "mixer") { setBankLearn(null); setMessage(""); }
    };
    window.addEventListener("860-midi-learn", otherLearn);
    window.addEventListener("860-midi-disconnect", clear);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("860-midi-learn", otherLearn);
      window.removeEventListener("860-midi-disconnect", clear);
      window.removeEventListener("blur", clear);
    };
  }, [disarmClear]);
  useEffect(()=>{
    const receive=(event:Event)=>{
      const e=event as CustomEvent<{id:string;alias?:string;on:boolean;pulse?:"play"|"stopScene"}>;
      const {id,alias,on,pulse}=e.detail;
      const action=transportMidi.match(id,alias);
      if (pulse && (transportMidi.learning ?? action) !== pulse) return;
      if (!transportMidi.learning && !action) return;
      e.preventDefault();
      if (!on) {
        if (pressed.current.delete(id) && action === "record") releaseLive();
        return;
      }
      if (pressed.current.has(id)) return;
      if (!pulse) pressed.current.add(id);
      if (transportMidi.learning) {
        transportMidi.bind(id,alias);
        return;
      }
      if (action === "play") playGeneral();
      else if (action === "pauseScene") pauseScene();
      else if (action === "stopScene" && !ready) stopScene();
      else if (action === "recordNextPulse") armAutoCapture("pulse");
      else if (action === "recordNextCycle") armAutoCapture("cycle");
      else if (action === "filterDestination") advanceDestination();
      else if (action === "toggleKick") toggleKick();
      else if (action === "record") pressRecord();
      else if (action === "playAll") playAll();
      else if (action === "stop") stopAll();
      else if (action === "clear") clearBank(id);
    };
    window.addEventListener("860-record-midi",receive);
    return ()=>window.removeEventListener("860-record-midi",receive);
  });
  useEffect(() => {
    const active = voices.current;
    const bridges=firstPasses.current;
    const outputs=slotOutputs.current;
    return () => { for (const v of active.values()) { v.dispose(); } active.clear();for(const v of bridges.values())v.stop();bridges.clear();for(const {node} of outputs.values())node.disconnect();outputs.clear(); };
  }, [master]);
  useEffect(() => {
    if (!master) {
      setClips(all => all.some(c => c.once && !c.stopped)
        ? all.map(c => c.once ? {...c, stopped:true} : c) : all);
      return;
    }
    const ctx = master.context;
    for (const [id,v] of voices.current) if (![...clips,...studyClips].some(c => c.id === id)) {
      v.dispose(); voices.current.delete(id);
    }
    const now=ctx.currentTime;
    const origin=loopClock(ctx,playbackBpm);
    const normalize=(clips:Clip[])=>1/Math.sqrt(Math.max(1,clips.reduce((sum,c)=>sum+(c.stopped||c.muted?0:(c.volume/100)**2),0)));
    const userGain=normalize(clips), studyGain=normalize(studyClips);
    for (const clip of [...clips,...studyClips]) {
      const destination=clip.studySlot===undefined ? master : studySamples;
      if (!destination) continue;
      const mixGain=clip.studySlot===undefined ? userGain : studyGain;
      if(clip.stopped)continue;
      const inContext=launchContext.current.get(clip.buffer)===ctx;
      if (clip.once && !inContext) { stopClip(clip.id); continue; }
      const launchBeat=inContext ? clip.launchBeat ?? 0 : 0;
      const clipBeats=clip.meter*clip.bars;
      const finalAt=clip.once && clip.finalGridBeat!==undefined ? clock(ctx)+clip.finalGridBeat*60/bpm : undefined;
      const launchAt=finalAt ?? origin+launchBeat*playbackBeat;
      const when=Math.max(now,launchAt);
      const cycleSeconds = clip.playbackReferenceBpm === undefined
        ? clipBeats * playbackBeat
        : clip.buffer.duration * (clip.playbackReferenceBpm / playbackBpm);
      const end=clip.once ? launchAt+cycleSeconds : undefined;
      if (end!==undefined && end<=when && !voices.current.has(clip.id)) { stopClip(clip.id); continue; }
      const rate=clip.buffer.duration/cycleSeconds;
      let voice = voices.current.get(clip.id);
      let previous:Voice|undefined;
      if(finalAt!==undefined && voice && voice.source.loop){
        previous=voice;voice=undefined;
      }
      if(voice && (voice.bpm!==playbackBpm || (finalAt!==undefined && voice.phaseTime>now && Math.abs(finalAt-voice.phaseTime)>.001))){
        if(voice.phaseTime>now){
          previous=voice.previous;
          voice.dispose(true);voices.current.delete(clip.id);voice=undefined;
        } else {
          voice.phaseOffset=phaseInCycle(voice.phaseOffset+(now-voice.phaseTime)*voice.rate,voice.duration);
          voice.phaseTime=now;
          voice.bpm=playbackBpm;
          voice.rate=rate;
          voice.source.playbackRate.setValueAtTime(rate,now);
          voice.shape.playbackRate.setValueAtTime(voice.shape.buffer!.duration/cycleSeconds,now);

        }
      }
      if (!voice) {
        const offset=phaseInCycle(finalAt===undefined ? when-origin-(clip.phaseBeat ?? 0)*playbackBeat : when-finalAt,cycleSeconds)*rate;
        const source = ctx.createBufferSource(), gain = ctx.createGain();
        gain.gain.value = 0;
        source.buffer = clip.buffer; source.loop = !clip.once;
        const shape=ctx.createBufferSource(),fadeDepth=ctx.createGain(),edge=ctx.createGain();
        shape.buffer=loopFadeShape(ctx);shape.loop=true;shape.playbackRate.value=shape.buffer.duration/cycleSeconds;
        fadeDepth.gain.value=clip.fade?1:0;shape.connect(fadeDepth).connect(edge.gain);
        shape.start(when,offset/clip.buffer.duration*shape.buffer.duration);
        source.playbackRate.value=rate;
        source.connect(edge).connect(gain).connect(clip.studySlot===undefined ? (inheritedFade.current?.ids.has(clip.id) ? inheritedFade.current.bus : slotOutput(clip.slot,master)) : destination);
        voice = {bpm:playbackBpm,rate,gain,source,fadeDepth,shape,previous,phaseTime:when,phaseOffset:offset,duration:clip.buffer.duration,
          dispose:(keepPrevious=false)=>{if(!keepPrevious)previous?.dispose();source.onended=null;source.stop();source.disconnect();shape.stop();shape.disconnect();fadeDepth.disconnect();edge.disconnect();gain.disconnect();}};
        voices.current.set(clip.id,voice);
        if (clip.once) source.onended = () => {
          if (voices.current.get(clip.id)?.source === source) stopClip(clip.id);
        };
        if(previous){const outgoing=previous;outgoing.source.onended=()=>{outgoing.dispose();previous=undefined;if(voice)voice.previous=undefined;};outgoing.source.stop(when);}
        source.start(when, offset);

        firstPasses.current.get(clip.id)?.handoff();firstPasses.current.delete(clip.id);
      }
      voice.fadeDepth.gain.setTargetAtTime(clip.fade?1:0,now,.008);
      const codaLevel = codaScene === null ? 1 : (111 - codaScene) / 22;
      if(voice.previous && now<voice.phaseTime){voice.previous.fadeDepth.gain.setTargetAtTime(clip.fade?1:0,now,.008);voice.previous.gain.gain.setTargetAtTime(clip.muted?0:codaLevel*mixGain*clip.volume/100,now,.012);}
      voice.gain.gain.setTargetAtTime(clip.muted ? 0 : codaLevel * mixGain * clip.volume / 100, ctx.currentTime, codaScene === null ? 0.012 : 0.45);
    }
  }, [master,studySamples,clips,studyClips,playbackBpm,playbackBeat,loopClock,codaScene,clock,bpm]);


  function halt(id:number){
    firstPasses.current.get(id)?.stop();
    firstPasses.current.delete(id);
    voices.current.get(id)?.dispose();
    voices.current.delete(id);
  }
  function playAll(){
    if (!master || paused || (!clips.length && !voice.hasTake)) return;
    const ctx=master.context;
    // Give every source the same audio-clock deadline without moving the grid.
    const when=ctx.currentTime + .04;
    const onset=(when - loopClock(ctx,playbackBpm))/playbackBeat;
    voice.replay(when);
    for (const clip of clips) {
      halt(clip.id);
      launchContext.current.set(clip.buffer,ctx);
    }
    setClips(all=>all.map(clip=>({...clip,stopped:false,once:false,launchBeat:onset})));
  }
  function stopAll(){
    voice.stop();
    stopBank();
  }
  function emptyBank() {
    cancel();
    stopBank();
    previous.current.clear();
    occupied.current.clear();
    reservedSlots.current.clear();
    selectSlot(null);
    setClips([]);
  }
  const clearAtTransition = useRef(emptyBank);
  useLayoutEffect(() => {
    clearAtTransition.current = () => {
      emptyBank();
      for (const clip of studyBank.current) halt(clip.id);
      studyBank.current = [];
      setStudyClips([]);
      drumCache.current = null;
    };
  });
  // Fade only the clips inherited by visible scene 17. New recordings use fresh slot outputs.
  const inheritedFade=useRef<{ids:Set<number>;bus:GainNode}|null>(null);
  useLayoutEffect(()=>{
    if(takeScene!==18 || !cue || !master)return;
    const ctx=master.context, bus=ctx.createGain();
    // Keep the rhythm captured in S1 playing through the transition.
    const ids=new Set(currentClips.current.filter(clip=>clip.slot!==0).map(clip=>clip.id));
    const oldOutputs=Array.from(slotOutputs.current.entries()).filter(([slot])=>slot!==0);
    bus.connect(master);
    for(const [slot,{node}] of oldOutputs){
      slotOutputs.current.delete(slot);
      node.disconnect();
      node.connect(bus);
    }
    const end=cue.beginsAt+seconds;
    bus.gain.setValueAtTime(Math.max(0,Math.min(1,(end-ctx.currentTime)/Math.max(.01,seconds))),ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0,Math.max(ctx.currentTime,end));
    inheritedFade.current={ids,bus};
    return ()=>{
      inheritedFade.current=null;
      for(const clip of currentClips.current){
        if(!ids.has(clip.id))continue;
        halt(clip.id);occupied.current.delete(clip.slot);
      }
      setClips(all=>all.filter(c=>!ids.has(c.id)));
      for(const [, {node}] of oldOutputs)node.disconnect();
      bus.disconnect();
    };
  },[takeScene,cue,master]);
  const preludeFade = useRef<{ cue: NonNullable<typeof cue>; output: GainNode; cancel: () => void } | null>(null);
  useLayoutEffect(() => {
    const running = preludeFade.current;
    const continues = takeScene === FUTURIST_CONTACT_CUE || takeScene === FUTURIST_FILM_CUE;
    if (running && running.output === sampleEnvelope &&
        (running.cue === cue || (continues && running.cue.context === cue?.context))) return;
    running?.cancel();
    preludeFade.current = null;
    if (takeScene !== FUTURIST_PRELUDE_CUE || !cue || !sampleEnvelope || !studySamples) return;

    const { context, beginsAt } = cue;
    const end = beginsAt + Math.min(seconds, LOOP_FADE_SECONDS);
    const now = context.currentTime, start = Math.max(beginsAt, now);
    const gates = [sampleEnvelope.gain, studySamples.gain].map(gain => ({ gain, level: gain.value }));
    const remainingFraction = (time: number) => start < end ? Math.max(0, Math.min(1, (end - time) / (end - start))) : 0;
    let timer: number | undefined;
    let done = false;
    const run = { cue, output: sampleEnvelope, cancel() {
      window.clearTimeout(timer);
      if (done || context.state === "closed") return;
      const now = context.currentTime;
      for (const { gain, level } of gates) {
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(level * remainingFraction(now), now);
        gain.linearRampToValueAtTime(1, now + .12);
      }
    } };
    preludeFade.current = run;
    for (const { gain, level } of gates) {
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(start < end ? level : 0, start);
      if (start < end) gain.linearRampToValueAtTime(0, end);
    }

    // Follow the audio clock so pausing the show also pauses the fade and clearing.
    function clearAfterFade() {
      if (preludeFade.current !== run || context.state === "closed") return;
      const now = context.currentTime, remaining = end - now;
      if (remaining > 0) {
        timer = window.setTimeout(clearAfterFade, Math.max(context.state === "running" ? 8 : 120, remaining * 1000));
        return;
      }
      done = true;
      clearAtTransition.current();
      for (const { gain } of gates) gain.setValueAtTime(1, now);
    }
    clearAfterFade();
  }, [takeScene, cue, sampleEnvelope, studySamples, seconds]);
  useLayoutEffect(() => () => {
    preludeFade.current?.cancel();
    preludeFade.current = null;
  }, []);
  function clearBank(button:string) {
    const previousPress=clearPress.current;
    disarmClear();
    if (!occupied.current.size && !pending.current.size && !queued.current.length) return;
    const now=performance.now();
    if (previousPress?.button===button && now<=previousPress.until) {
      emptyBank();
      setMessage("Lupera vacía · S1 a S9 libres");
      return;
    }
    clearPress.current={button,until:now+3000,timer:window.setTimeout(disarmClear,3000)};
    setClearArmed(true);
  }
  function stopBank(){
    if(countingTake.current)endLayerTake();
    manualTake.current?.finish();
    for(const pass of firstPasses.current.values())pass.stop();firstPasses.current.clear();
    stopGeneration.current++;
    queued.current=[];
    for(const clip of currentClips.current)halt(clip.id);
    setClips(all=>all.map(c=>({...c,stopped:true,launchBeat:undefined})));
  }
  function launch(id:number, mode:"play"|"once"|"next"){
    if(mode==="once"){
      setClips(all=>all.map(c=>c.id===id?{...c,fade:!c.fade}:c));
      return;
    }
    if(!master || paused)return;
    const ctx=master.context,clip=clips.find(c=>c.id===id);
    if(!clip)return;
    if(mode==="next" && clip.once && !clip.stopped)return;
    const finalGridBeat=mode==="next" ? 16*(1+Math.floor((ctx.currentTime-clock(ctx))/(16*beat))) : undefined;
    launchContext.current.set(clip.buffer,ctx);
    if(mode==="play")halt(id);
    const start=(ctx.currentTime-loopClock(ctx,playbackBpm))/playbackBeat;
    setClips(all=>all.map(c=>c.id===id?{...c,stopped:false,muted:false,once:mode==="next",finalGridBeat,launchBeat:start}:c));
  }
  function stopClip(id:number){
    halt(id);
    setClips(all=>all.map(c=>c.id===id?{...c,stopped:true}:c));
  }
  useEffect(()=>{
    function releaseBankSignal(event: Event) {
      const signal=(event as CustomEvent<MidiReassignment>).detail;
      if (signal.owner==="bank" || !Object.entries(bankMap).some(([key,item])=>sameMidiSignal(key,item.alias,signal))) return;
      setBankMap(current=>Object.fromEntries(Object.entries(current).filter(([key,item])=>!sameMidiSignal(key,item.alias,signal))));
    }
    function receive(event:Event){
      const e=event as CustomEvent<BankMessage>;
      const {id,alias,value,type,reserved,label}=e.detail;
      // Web MIDI port IDs can change between the published score and a local file.
      // The dispatcher supplies a name alias only for a uniquely identified input.
      const exact = bankMap[id];
      let assignment = exact && (!alias || !exact.alias || exact.alias === alias) ? exact : undefined;
      if (!assignment && alias) assignment = bankMap[alias] ?? Object.values(bankMap).find(item => item.alias === alias);
      if(transportMidi.learning) return;
      if(bankLearn){
        if(bankLearn==="volume"?type==="note":type==="bend" || value===0)return;
        e.preventDefault();
        const signal={id,alias,owner:"bank" as const};
        reassignMidi(signal);
        assignment={slot:bankSlot,action:bankLearn,label,alias};
        const selected=assignment;
        setBankMap(current=>{
          const next={...current};
          for(const [key,item] of Object.entries(next)){
            if((item.slot===selected.slot && item.action===selected.action) || sameMidiSignal(key,item.alias,signal))delete next[key];
          }
          next[id]=selected;
          return next;
        });
        setBankLearn(null);setMessage("");
        if(assignment.action!=="volume")downControls.current.add(id);
        return;
      }
      if(!assignment || reserved || transportMidi.match(id,e.detail.alias))return;
      e.preventDefault();
      const {slot,action}=assignment;
      const clip=clips.find(c=>c.slot===slot);
      if(action==="volume"){
        changeBankVolume(slot, value * 100);
        return;
      }
      if(!value){downControls.current.delete(id);return;}
      if(downControls.current.has(id))return;
      downControls.current.add(id);
      if(action==="select"){chooseDestination(slot,true);return;}
      if(!clip)return;
      if(action==="stop" || (action==="toggle" && !clip.stopped))stopClip(clip.id);
      else launch(clip.id,action==="toggle" ? "play" : action);
    }
    window.addEventListener("860-bank-midi",receive);
    window.addEventListener(MIDI_REASSIGNMENT,releaseBankSignal);
    return ()=>{
      window.removeEventListener("860-bank-midi",receive);
      window.removeEventListener(MIDI_REASSIGNMENT,releaseBankSignal);
    };
  });
  useEffect(()=>{
    if(liveSet===88 || liveSet===89){cancel();stopBank();}
  },[liveSet]);
  useLayoutEffect(()=>{
    if(manualTake.current && manualTake.current.cue!==cue)manualTake.current.finish();
  },[cue]);
  function endLayerTake(){
    if(!countingTake.current)return;
    countingTake.current=false;
    pending.current.get("matrix")?.cancel();pending.current.delete("matrix");
    setWaiting(false);setCountIn(null);setLayerState("Detenido");
    if(!pending.current.size)setState("idle");
  }
  useEffect(()=>() => {endLayerTake();armed.current=null;layer.current=null;},[cue,takeScene]);
  useEffect(()=>{
    if(takeScene===null || (!isEntryTake(takeScene) && !hasScoredTake(takeScene)) || !cue || !input || !master || paused || requesting || armed.current===cue)return;
    const entry=isEntryTake(takeScene);
    const slot=entry ? (takeScene===15 ? 0 : (takeScene-18)%BANK_SIZE) : takeSlot(takeScene);
    const duration=takeScene===15 ? HOUSE_TAKE_BEATS*beat : entry ? studyDuration*beat : takeBeats*beat;
    if(duration>180){
      setLayerState("La toma supera los 3 minutos. Reducí los golpes o subí el BPM general.");
      return;
    }
    armed.current=cue;
    const origin=clock(cue.context);
    const now=Math.max(cue.beginsAt,cue.context.currentTime);
    // Start the count on the shared downbeat so successive layers have the same beat one.
    const elapsedBeats=(now-origin)/beat;
    const entryBeat=Math.abs(now-cue.beginsAt)<.04 ? (cue.beginsAt-origin)/beat-1e-7 : elapsedBeats;
    const startOnGrid=takeScene===15 ? meter*Math.ceil((elapsedBeats+.025/beat)/meter) : nextTakeBeat(entryBeat,beatsPerCycle);
    const base=origin+startOnGrid*beat;
    const startBeat=(base-origin)/beat;
    // The scored layer owns its matrix take and its slot, even when the bank is full.
    for (const [mode,take] of pending.current) {
      if (mode!=="matrix" && take.slot!==slot) continue;
      take.cancel();
      pending.current.delete(mode);
    }
    const plan={scene:takeScene,slot,startBeat,base,beat,meter,bars:duration/(meter*beat)};
    layer.current=plan;chooseDestination(slot);setLayerState(entry ? "Esperando el tiempo 1" : "Esperando el tiempo 1");
    record({kind:"matrix",slot,batch:{version:selectionVersion.current,lastCompleted:-1},order:0},plan);
  });
  useEffect(() => {
    if (!voiceScene) return;
    return () => {
      if (sceneMic.current) {
        micRequest.current?.abort();
        setRequestKind(current => current === "room" ? null : current);
        mic.current?.getTracks().forEach(track => track.stop());
        mic.current = null;
        sceneMic.current = false;
        setRoom(false);
      }
    };
  }, [voiceScene]);
  const voiceStatus = {off:"Activá el micrófono", listening:"Escuchando", recording:"Grabando la voz",
    playing:voiceScene === 31 ? "Frase en loop · eco estéreo" : "Vocal en loop · coro grave",
    stopped:"Toma detenida", empty:"Toma sin señal", late:"Fin de la escena", error:"No se pudo grabar"};
  const currentTake=layer.current?.scene===takeScene && armed.current===cue ? layer.current : null;
  const activeCount=currentTake && countingTake.current ? countIn : null;
  const recordedLayer=currentTake && clips.find(c=>c.slot===currentTake.slot && c.layer===takeScene);
  let takeStatus=armed.current===cue ? layerState : "";
  if(currentTake && countingTake.current)takeStatus=activeCount!==null ? "Cuenta de entrada" : waiting ? "Esperando el tiempo 1" : "Grabando";
  else if(takeStatus==="En loop" && !recordedLayer)takeStatus="Sin sample";
  else if(takeStatus==="En loop" && recordedLayer){
    if(recordedLayer.stopped)takeStatus="Detenido";
    else if(recordedLayer.muted)takeStatus="Silenciado";
    else if(recordedLayer.once)takeStatus="Una vuelta";
  }
  const thoughtTreatment = thoughtTreatmentForScene(takeScene);
  return <>
  <div className="zero-stage" role="group" aria-label="Proyección del módulo cero" data-extended-dark={extendedDark || undefined}
    data-piano-notation={showPianoNotation || undefined} style={{background:stageBackground}}>
    {cue && showsRubikField(takeScene) &&
      <RubikField key={takeScene>=MIRROR_STUDY_CUE ? "crystal" : "classic"} crystal={takeScene>=MIRROR_STUDY_CUE} enchanted={takeScene>=MIRROR_STUDY_CUE+1}
        {...rubikNotes} cueNumber={takeScene} clock={cue.context} paused={paused} playback={replayCubeNotes} exiting={false} exit={null} onEnd={()=>{}}/>}
    {children}
    {cue && thoughtTreatment && analyser && <TrailerVisual treatment={thoughtTreatment}
      cue={cue} seconds={seconds} paused={paused} mix={analyser} sampleOutput={trailerSampleOutput} />}
    {cue && takeScene!==null && takeScene>=31 && takeScene<=40 && <ThoughtScore scene={takeScene} cue={cue} bpm={bpm} seconds={seconds} paused={paused}/>}
    {isClosingStudy(takeScene) && takeScene!==null && cue && studyOutput && <ClosingStudy key={takeScene+":"+cue.beginsAt}
      scene={takeScene} cue={cue} startBeat={threeEntry?.cue===cue ? threeEntry.beat : null} bpm={playbackBpm} clock={loopClock} output={studyOutput} paused={paused} audible={studyMetronome}/>}
    {isDiagonalStudy(takeScene) && cue && studyOutput && narrationOutput && <DiagonalStudy duration={studyDuration} narrationOutput={narrationOutput} key={takeScene + ":" + cue.beginsAt} inverse={takeScene===SEVEN_STUDY_CUE}
      cue={cue} startBeat={threeEntry?.cue === cue ? threeEntry.beat : null} bpm={playbackBpm} clock={loopClock} output={studyOutput} paused={paused} audible={studyMetronome}/>}
    {isVerticalStudy(takeScene) && cue && studyOutput && narrationOutput && <ThreeStudy narrationOutput={narrationOutput} key={takeScene + ":" + cue.beginsAt} inverse={takeScene === SIX_STUDY_CUE} startMetal={startThreeMetal} cue={cue} startBeat={threeEntry?.cue === cue ? threeEntry.beat : null}
      bpm={playbackBpm} clock={loopClock} output={studyOutput} audible={studyMetronome} paused={paused}/>}
    {isNumberStudy(takeScene) && !isVerticalStudy(takeScene) && !isDiagonalStudy(takeScene) && !isClosingStudy(takeScene) && cue && studyOutput && studyKick && <NumberStudy mirror={takeScene === MIRROR_STUDY_CUE} key={takeScene + ":" + cue.beginsAt} cue={cue} output={studyKick} clickOutput={studyOutput} audible={studyMetronome} bpm={bpm} clock={clock} cycle={beatsPerCycle} paused={paused}/>}
    {automatic && takeBeats*beat>180 && <output role="status">La toma supera los 3 minutos. Reducí los golpes o subí el BPM general.</output>}
    {takeScene===15 && cue && <output style={{position:"absolute",bottom:"5%",left:"4%",zIndex:7,pointerEvents:"none"}}>{`S1 · ${HOUSE_TAKE_BEATS} tiempos · ${bpm} BPM · ${takeStatus}`}</output>}
    {cue && takeScene===29 && <span style={{position:"absolute",right:"3%",bottom:"4%",zIndex:6,pointerEvents:"none",color:"#f1ebe6",background:"rgba(19,17,26,.72)",padding:".18em .5em",borderRadius:4,font:"500 clamp(12px,1.5cqw,20px)/1.25 system-ui"}}>+ percusión</span>}
    {automatic && currentTake && <output style={{position:"absolute",bottom:"5%",left:"4%",zIndex:7,color:"#282b35",background:"#f7f2e6cf",padding:"4px 9px",borderRadius:4,font:"500 clamp(11px,1.3vw,18px) system-ui",pointerEvents:"none"}}>
      S{currentTake.slot+1} · {LAYERS[currentTake.slot]?.name} · {takeStatus} {activeCount ?? (takeStatus==="Grabando" ? position%4+1 : "")}
    </output>}
    {!automatic && !liveSet && currentTake && <output data-take-status={takeStatus} style={{position:"absolute",top:"9%",right:"3%",zIndex:6,pointerEvents:"none",background:"#211c36",color:"#fff",padding:".4em .7em",borderRadius:6,textAlign:"center"}}>
      {activeCount!==null && <strong style={{display:"block",fontSize:"clamp(22px,3vw,44px)"}}>{activeCount}</strong>}
      S{currentTake.slot+1} · {takeStatus}
    </output>}
    {liveSet && liveSet>40 && liveSet!==41 && liveSet!==53 && analyser && <LiveSetProjection hand={hand} loopDrawing={automatic && cue && loopOrbits ? <LoopOrbits context={cue.context}
        clips={currentClips} voices={voices} notes={loopGestures} slot={takeSlot(takeScene)}
        paused={paused} audible={loopVolume > 0} /> : null} paper={paper} flower={flower} tunnel={tunnel} folds={folds} starPair={starPair} fourPoles={fourPoles} filmLayer={filmLayer} cue={cue} seconds={seconds} scene={liveSet} title={SCENE_INSTRUMENT_NAMES[liveSet]}
      analyser={analyser} trailerSampleOutput={trailerSampleOutput} studyOutput={studyOutput} pulseClock={clock} preludeSeconds={preludeSeconds} paused={paused} meter={meter} bars={bars} bpm={bpm}
      position={position} recording={state==="recording" && !waiting} waiting={waiting} countIn={activeCount}
      slot={currentTake?.slot ?? null} takeStatus={takeStatus}
      room={false}/>}
  </div>
  <div className="scene-mixer" role="region" aria-label="Lupera de objetos sonoros">
    {voiceScene && <div className="voice-loop-strip" role="group" aria-label="Loop de voz">
      <strong>{voiceScene === 31 ? "Voz en ondas" : "Coro de sala"}</strong>
      <output aria-live="polite">{paused ? "En pausa" : requestKind === "room" ? "Abriendo micrófono…" : voiceStatus[voice.phase]}</output>
      <span>{VOICE_CUES[voiceScene]}</span>
      <button type="button" disabled={requesting || state !== "idle"} aria-pressed={room}
        onClick={() => void chooseSource("room", !room)}>{room ? "Desactivar micrófono de sala" : "Activar micrófono de sala"}</button>
      {room && <><small>{mic.current?.getAudioTracks()[0]?.label}</small>
        {voice.phase === "listening"
          ? <button type="button" disabled={paused} onClick={voice.record}>Grabar ahora</button>
          : <button type="button" disabled={paused} onClick={voice.retake}>Nueva toma</button>}
      </>}
    </div>}
    <div className="scene-mixer-tools" style={{columnGap:4}}>
      <button className="scene-record" aria-label={manualLayer ? (state==="recording" ? "Terminar capa" : "Grabar capa") : "Grabar"} aria-keyshortcuts="R" title={manualLayer ? "R · Iniciar o terminar esta capa" : "R · Grabar. En vivo, mantené la tecla y soltá para terminar."} disabled={recordDisabled}
        onPointerDown={e=>{if(e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);pressRecord();}}
        onPointerUp={releaseLive} onPointerCancel={releaseLive} onLostPointerCapture={releaseLive}
        onKeyDown={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)pressRecord();}}}
        onKeyUp={e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();releaseLive();}}}>{manualLayer ? (state==="recording" ? "■ Terminar capa · R" : "● Grabar capa · R") : <>● <small>R</small></>}</button>
      <TransportMidiButton compact midi={transportMidi} action="record" />
      <button type="button" aria-label="Reproducir todos los loops" disabled={!master || paused || (!clips.length && !voice.hasTake)} onClick={playAll}>▶ Todos</button>
      <TransportMidiButton compact midi={transportMidi} action="playAll" />
      <button aria-label="Detener todos los clips" title="Detener todos los clips" onClick={stopAll}>■</button>
      <TransportMidiButton compact midi={transportMidi} action="stop" />
      <button type="button" aria-label="Vaciar lupera" aria-describedby={clearArmed ? "confirmar-vaciado-a9" : undefined}
        title="Dos pulsaciones para vaciar S1 a S9"
        disabled={!clips.length && state==="idle" && !queued.current.length}
        onClick={()=>clearBank("pantalla")}
        onKeyDown={e=>{if(e.repeat && (e.key==="Enter" || e.key===" "))e.preventDefault();}}>Vaciar</button>
      <TransportMidiButton compact midi={transportMidi} action="clear" />
      {clearArmed && <small id="confirmar-vaciado-a9" role="status">Pulsá el mismo botón otra vez para vaciar S1 a S9.</small>}
      {transportMidi.learning && !["play","pauseScene","stopScene","toggleKick","filterDestination"].includes(transportMidi.learning) && <small role="status">{transportMidi.hint}</small>}
      <button title="Volver a S1" aria-label="Destino automático" onClick={()=>selectSlot(null)}>{selected===null?"Auto":`Destino S${selected+1}`}</button>
      {!manualLayer && <><label title="Grabar los compases configurados desde el próximo tiempo 1"><input type="checkbox" checked={matrix} disabled={state!=="idle"} onChange={e=>setMatrix(e.target.checked)}/> Matriz</label>
      <label title="Grabar desde que apretás hasta que soltás, en su lugar dentro del compás"><input type="checkbox" checked={live} disabled={state!=="idle"} onChange={e=>setLive(e.target.checked)}/> En vivo</label></>}
      <output>{state==="recording" ? [pending.current.has("live")?"En vivo grabando":"",pending.current.has("matrix") && !matrixAutoStart.current?(waiting?"Espera el 1":"Matriz grabando"):""].filter(Boolean).join(" · ") : shared?"Audio compartido":"Estéreo de 860"}</output>
      <div className="tempo-lights" role="img" aria-label={input && position < 0 ? "Esperando el primer pulso de la escena" : input ? `Compás ${Math.floor(position/meter)+1} de ${bars}, pulso ${position%meter+1} de ${meter}` : `${bars} compases de ${meter} pulsos`}>
        {Array.from({length:bars},(_,bar)=><span className="tempo-bar" key={bar} aria-hidden="true">
          {Array.from({length:meter},(_,pulse)=><i key={pulse} data-current={Boolean(input) && (bar*meter+pulse)===position} />)}
        </span>)}
      </div>
      <label title="Sumar el micrófono predeterminado"><input type="checkbox" checked={room} disabled={requesting||state!=="idle"} onChange={e=>void chooseSource("room",e.target.checked)}/> Sala</label>
      <details><summary>Grabación {bpm} BPM · {automatic ? `${takeBeats} golpes` : `${bars} × ${meter}`}</summary>
      {takeScene!==32 && isPlayedPercussionScene(takeScene) && <span>{takeScene===15 ? "Patrón automático al BPM general" : takeScene===72 ? "Un golpe por pulsación" : "Mantener tecla · patrón al BPM general"}</span>}
      <button disabled={!canPlayNote} title="Mantené P o este botón para escuchar una nota del instrumento de la escena. Soltá para cortarla." aria-label="Probar el instrumento de la escena con P" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); play(); }}
        onPointerUp={stopTone} onLostPointerCapture={stopTone} onKeyDown={e => { if (e.key === " " || e.key === "Enter") play(); }}
        onKeyUp={stopTone}>Probar nota · P</button>
      <label>Pulsos <select aria-label="Pulsos" disabled={automatic || state!=="idle"} value={meter} onChange={e=>setMeter(Number(e.target.value))}>{[2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
      <label>Compases <select aria-label="Compases" disabled={automatic || state!=="idle"} value={bars} onChange={e=>setBars(Number(e.target.value))}>{[1,2,3,4,5,6,7,8,12,16].map(n=><option key={n}>{n}</option>)}</select></label>
      <label><input type="checkbox" checked={shared} disabled={requesting||state!=="idle"} onChange={e=>void chooseSource("computer",e.target.checked)}/> Compartir audio de la computadora</label>
      <small>Para todo lo que suena en la computadora, elegí Pantalla completa y activá Compartir audio del sistema.</small>
      </details>
      <details onToggle={e=>{if(!e.currentTarget.open)setBankLearn(null);}}><summary>MIDI · Samples</summary>
        <label>Sample <select aria-label="Sample para asignar MIDI" value={bankSlot} onChange={e=>{setBankSlot(Number(e.target.value));setBankLearn(null);}}>
          {Array.from({length:BANK_SIZE},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>
        {(Object.keys(BANK_ACTIONS) as BankAction[]).map(action=>{
          const entry=Object.entries(bankMap).find(([,v])=>v.slot===bankSlot && v.action===action);
          return <span key={action}><button aria-pressed={bankLearn===action} title={entry?.[1].label}
            aria-label={`Asignar ${BANK_ACTIONS[action]} al sample ${bankSlot+1}`}
            onClick={()=>{window.dispatchEvent(new CustomEvent("860-midi-learn",{detail:"mixer"}));setMessage("");if (bankLearn !== action) void connectMidi(true);setBankLearn(bankLearn===action?null:action);}}>
            {bankLearn===action?(action==="volume"?"Mové el fader":"Pulsá el botón"):BANK_ACTIONS[action]+(entry?" ✓":"")}</button>
            {entry && <button aria-label={`Quitar asignación de ${BANK_ACTIONS[action]}`} onClick={()=>{setBankLearn(null);setBankMap(current=>{const next={...current};delete next[entry[0]];return next;});}}>×</button>}</span>;
        })}
      </details>
      <span className="scene-play-tools">

       <button type="button" aria-label="Grabar consola DJ" aria-pressed={recordDj}
         title="Incluir la consola DJ en las próximas tomas" disabled={state !== "idle"}
         onClick={() => setRecordDj(enabled => !enabled)}>G·DJ</button>
       <label title="Cantidad de golpes que graban P y V">W <select aria-label="Golpes por toma de P y V"
         value={autoBeats===32?32:16} disabled={state!=="idle" || queued.current.length>0}
         onChange={event=>setAutoBeats(event.currentTarget.value==="32"?32:16)}>
         <option value={16}>16</option><option value={32}>32</option>
       </select></label>
       <AutoCaptureControls take={autoTake} disabled={paused || requesting || state!=="idle" || (!scene && !ready)}
         arm={armAutoCapture} transportMidi={transportMidi}/>
      </span>
      {message && <small role="status">{message}</small>}
    </div>
    <div className="sample-bank" data-layers={hasScoredTake(takeScene)||undefined} aria-label="Banco de nueve samples">
    {Array.from({length:BANK_SIZE},(_,slot)=>{
      const clip=clips.find(c=>c.slot===slot);
      const isTake=hasScoredTake(takeScene) && currentTake?.slot===slot;
      const recordedName=clip?.layer ? takeName(clip.layer) : clip?.scene;
      const padName=hasScoredTake(takeScene) ? (isTake ? takeName(takeScene) : recordedName ?? LAYERS[slot]?.name ?? "Libre") : "";
      const padStatus=isTake ? (activeCount!==null ? "Entrada "+activeCount+" / "+meter : takeStatus) : "";
      const savedVolume = bankVolumes.get(slot);
      if(!clip)return <button className="sample-empty" aria-label={`Espacio ${slot+1} libre`} aria-pressed={selected===slot}
        title={savedVolume === undefined ? undefined : `Volumen guardado ${savedVolume}%`}
        data-selected={selected===slot} data-take={isTake || undefined} onClick={()=>chooseDestination(slot)} key={slot}>S{slot+1}{savedVolume !== undefined && <small> · {savedVolume}%</small>}{padName && <span className="pad-title">{padName}</span>}{padStatus && <small>{padStatus}</small>}</button>;
      const waitingForPlay=master && launchContext.current.get(clip.buffer)===master.context && clip.launchBeat!==undefined
        && master.context.currentTime<loopClock(master.context,playbackBpm)+clip.launchBeat*playbackBeat;
      const status = clip.stopped ? "Detenido" : waitingForPlay ? "Espera del 1" : clip.once ? "Una vuelta" : "En marcha";
      const description = `${status} · ${clip.mode==="matrix"?"Matriz":"En vivo"} · ${clip.scene} · Toma ${clip.recordedBpm} BPM`;
      return <div className="scene-mixer-row" role="group" aria-label={`Sample ${slot+1}`} key={slot}
        data-selected={selected===slot} data-take={isTake || undefined}>
      <button className="sample-select" aria-label={`Seleccionar S${slot+1}`} aria-pressed={selected===slot} title={`Grabar la próxima toma sobre S${slot+1}`}
        aria-describedby={`sample-info-${slot}`} onClick={()=>chooseDestination(slot,true)}>S{slot+1}{padName && <span className="pad-title">{padName}</span>}{isTake && padStatus && <small>{padStatus}</small>}</button>
      <button title="Detener sample" aria-label="Detener sample" onClick={()=>stopClip(clip.id)}>■</button>
      <button title="Reproducir ahora en loop" aria-label="Reproducir ahora" disabled={!master||paused} onClick={()=>launch(clip.id,"play")}>▶</button>
      <button title="Fade de entrada y salida en cada vuelta" aria-label="Fade automático" aria-pressed={!!clip.fade}
        onClick={()=>launch(clip.id,"once")}>Fade</button>
      <button className="sample-mute" aria-pressed={clip.muted} title={clip.muted ? "Activar sonido" : "Mutear"}
        aria-label={clip.muted ? "Activar sonido" : "Mutear"} onClick={() => setClips(all => all.map(c => c.id === clip.id ? {...c,muted:!c.muted} : c))}>
        <svg viewBox="0 0 20 20" aria-hidden="true">{clip.muted
          ? <path d="M4 10h12" fill="none" stroke="currentColor" strokeWidth="2" />
          : <><path d="M2 8h3l5-4v12l-5-4H2z" fill="currentColor"/><path d="M12 7a5 5 0 0 1 0 6m2-8a8 8 0 0 1 0 10" fill="none" stroke="currentColor" strokeWidth="1.5"/></>}</svg>
      </button>
      <button title="Última vuelta desde el próximo circulito 1" aria-label="Una vuelta más desde el próximo tiempo 1" disabled={!master||paused} onClick={()=>launch(clip.id,"next")}>▶₁</button>
      <span className="sample-info" id={`sample-info-${slot}`} title={description}>{description}</span>
      <input aria-label={"Volumen del sonido " + clip.id} type="range" min="0" max="100" value={clip.volume}
        onChange={e => changeBankVolume(slot, Number(e.currentTarget.value))} />
      {previous.current.has(slot) && <button title="Recuperar la toma anterior" aria-label="Deshacer toma" disabled={reservedSlots.current.has(slot)} onClick={()=>{
        const old=previous.current.get(slot);if(!old)return;
        previous.current.delete(slot);halt(clip.id);
        setClips(all=>all.map(c=>c.id===clip.id?{...old,volume:latestBankVolumes.current.get(slot) ?? c.volume,stopped:true}:c));
      }}>⟲</button>}
      <button disabled={reservedSlots.current.has(slot)} title="Eliminar sample" aria-label={"Eliminar sonido " + clip.id} onClick={() => {halt(clip.id);previous.current.delete(slot);occupied.current.delete(slot);setMessage("");setClips(all => all.filter(c => c.id !== clip.id));}}>×</button>
      <SampleWaveform key={clip.id} id={clip.id} slot={slot} buffer={clip.buffer} cursors={waveCursors.current}
        meter={clip.meter} bars={clip.bars} stopped={clip.stopped || !master} muted={clip.muted || clip.volume===0} />
    </div>;})}</div>
  </div></>;
}
