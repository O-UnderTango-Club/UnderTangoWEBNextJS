/** The performance instruments feed the same scene bus as the score and sample recorder. */
import type { LoopGestureSource } from "./loop-gestures";
import type { WeaveGesture } from "./interlude-gesture";
import { cubeIndexForMidi } from "./extended-scenes";
import { harmonicFrequencyAt } from "./frequency-tuning";
import { SHOW_INTERLUDES, TONAL_FIRST_CUE } from "./show-score";
export const SCENE_INSTRUMENT_NAMES = {
  ...SHOW_INTERLUDES,
  16: "Armónicos de 111 Hz", 19: "Timbre al tacto",
  32: "Bajo de pulso", 33: "Pads abiertos", 34: "Batería electrónica", 35: "Arpegio",
  36: "Acordes cortos", 37: "Bajo ácido", 38: "Melodía de sierra", 39: "Ensamble por registros",
  63: "Dub", 64: "House", 65: "Garage", 66: "Breakbeat", 67: "Electro", 68: "Techno", 69: "Trance",
  70: "Bombo psy", 71: "Bajo rodante", 72: "Contratiempo", 73: "Ácido", 74: "Arpegio Goa",
  75: "Percusión metálica", 76: "Atmósfera", 77: "Resonancia", 78: "Lead en octavas", 79: "Ensamble psy",
  80: "Contrabajo", 81: "Bandoneón", 82: "Marcato", 83: "Cuerdas", 84: "Milonga",
  85: "Arrastre", 86: "Bordoneo", 87: "Ensamble de tango", 88: "Piano solo", 89: "Sintetizador de sala",
} as const;

type InstrumentScene = keyof typeof SCENE_INSTRUMENT_NAMES;
export function usesSceneKeyboard(scene: number | null): scene is InstrumentScene {
  return scene !== null && Object.prototype.hasOwnProperty.call(SCENE_INSTRUMENT_NAMES, scene);
}

const faceColors = ["pluckedBass","bowedStrings","airFlute"] as const;
function faceColor(index: number) {
  return faceColors[Math.floor(Math.max(0,index) / 9) % 3];
}
type Color = typeof faceColors[number] | "bass" | "pad" | "stab" | "acid" | "lead" | "hollow" | "piano" | "pluck" |
  "reed" | "strings" | "doubleBass" | "drag" | "kick" | "snare" | "clap" | "hat" | "metal" | "tom";
type Patch = { color: Color; rhythm?: Rhythm; settlesTo?: Color };
type Rhythm = { divisions: number; steps: readonly (number | null)[]; gate: number };
// Steps are semitone offsets. Resting the first sixteenth leaves room for the kick.
const roll: Rhythm = { divisions: 4, steps: [null, 0, 0, 0], gate: .73 };
const offbeat: Rhythm = { divisions: 2, steps: [null, 0], gate: .8 };
const arpeggio: Rhythm = { divisions: 2, steps: [0, 7, 12, 7], gate: .8 };
const goa: Rhythm = { divisions: 4, steps: [0, 1, 7, 12, 0, 10, 7, 1], gate: .76 };
const garage: Rhythm = { divisions: 4, steps: [0, null, null, 7, null, null, 0, null], gate: 1.15 };
const breakHat: Rhythm = { divisions: 4, steps: [0,null,0,0,0,null,0,null], gate: .57 };
const milonga: Rhythm = { divisions: 2, steps: [0, null, null, 7, null, null, 0, null], gate: 1.35 };
const downbeats: Rhythm = { divisions: 1, steps: [0], gate: .66 };

function kit(note: number): Color {
  return (["kick", "hat", "snare", "metal", "snare", "tom", "hat", "tom", "metal", "tom", "hat", "hat"] as const)[note % 12];
}
function orchestration(scene: InstrumentScene, note: number): Patch {
  switch (scene) {
    case 40: return {color:"pluck",rhythm:offbeat};
    case 41: return {color:"pad"};
    case 43: return {color:"hollow",rhythm:arpeggio};
    case 44: return {color:"pluck",rhythm:goa};
    case 46: return {color:"strings"};
    case 47: return {color:"stab",rhythm:garage};
    case 48: return {color:"hollow",rhythm:offbeat};
    case 49: return {color:note<54?"bass":"strings"};
    case 50: return {color:"doubleBass"};
    case 51: return note<60 ? {color:"metal",rhythm:breakHat,settlesTo:"hollow"} : {color:"hollow"};
    case 52: return note<60 ? {color:kit(note),rhythm:downbeats,settlesTo:"pluck"} : {color:"pluck"};
    case 53: return {color:"pad",rhythm:arpeggio};
    case 54: return {color:"acid",rhythm:garage};
    case 55: return {color:"strings",rhythm:offbeat};
    case 56: return note<56 ? {color:"kick",rhythm:downbeats,settlesTo:"bass"} : {color:"pad"};
    case 57: return {color:"bass",rhythm:roll};
    case 58: return {color:"pluck",rhythm:arpeggio};
    case 59: return note<52 ? {color:"bass",rhythm:offbeat} : {color:"lead",rhythm:arpeggio};
    case 16: return {color:faceColor(cubeIndexForMidi(note))};
    case 19: case 77: case 89: return {color:"hollow"};
    case 32: return {color:"bass"};
    case 33: case 76: return {color:"pad"};
    case 34: return {color:kit(note)};
    case 35: return {color:"pluck",rhythm:arpeggio};
    case 36: return {color:"stab"};
    case 37: case 73: return {color:"acid"};
    case 38: case 78: return {color:"lead"};
    case 39: return {color:note<48?"bass":note<68?"stab":"lead"};
    case 63: return {color:"pluck"};
    case 65: return {color:"bass",rhythm:garage};
    case 68: return {color:note<52?"kick":"acid",rhythm:note<52?downbeats:roll};
    case 69: return {color:"lead",rhythm:arpeggio};
    case 70: return note<60 ? {color:"kick",rhythm:downbeats,settlesTo:"bass"} : {color:"pad"};
    case 71: return {color:"bass",rhythm:roll};
    case 74: return {color:"acid",rhythm:goa};
    case 75: return {color:note>=60?"hollow":note%2?"hat":"metal"};
    case 79: return note<42?{color:"kick",rhythm:downbeats}:note<60?{color:"bass",rhythm:roll}:{color:"acid",rhythm:goa};
    case 80: return {color:"doubleBass"};
    case 81: return {color:"reed"};
    case 82: return {color:note<53?"doubleBass":"reed",rhythm:downbeats};
    case 83: return {color:"strings"};
    case 84: return {color:"doubleBass",rhythm:milonga};
    case 85: return {color:"drag"};
    case 86: return {color:"pluck",rhythm:milonga};
    case 87: return {color:note<48?"doubleBass":note<71?"reed":"strings"};
    default: return {color:"piano"};
  }
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext) {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    noiseBuffers.set(ctx,buffer);
  }
  return buffer;
}

type Sound = {release:(time:number)=>void; mute:()=>void};
function makeSound(bus: GainNode, scene: InstrumentScene, color: Color, hz: number, velocity: number, time: number, done: (s:Sound)=>void, meter?: AnalyserNode, colorShift = 0, presence = 1): Sound {
  const ctx=bus.context;
  const envelope=ctx.createGain();
  const filter=ctx.createBiquadFilter();
  filter.type="lowpass";
  const limit=ctx.sampleRate*.46;
  filter.frequency.value=limit;
  filter.Q.value=.7;
  filter.connect(envelope).connect(bus);
  // The analyser only listens. The sounding path and its gain stay the same.
  if (meter) envelope.connect(meter);
  const sources: AudioScheduledSourceNode[]=[];
  const nodes: AudioNode[]=[filter,envelope];
  const piano=color==="piano", pad=color==="pad" || color==="strings";
  const bass=color==="bass" || color==="doubleBass";
  const drums=["kick","snare","clap","hat","metal","tom"].includes(color);
  const struck=color==="pluckedBass" || drums || ["pluck","stab","doubleBass"].includes(color);
  const attack=scene===16?.004:pad?(scene===76?.22:.11):drums?.003:color==="reed" || color==="drag"?.034:.012;
  const releaseTime=pad?.42:piano?.15:color==="reed"?.16:.09;
  const peak=presence*(drums?.26:pad?.15:.19)*(.14+.86*velocity**1.35);
  const amp=envelope.gain;
  amp.setValueAtTime(.00001,time);
  if (pad || color === "reed" || color === "drag") {
    // The key speaks first. The rest of the swell keeps its original duration.
    amp.linearRampToValueAtTime(peak * .36, time + .005);
  }
  amp.exponentialRampToValueAtTime(peak,time+attack);
  const natural=color==="pluckedBass"?1.55:color==="kick"?.36:color==="tom"?.26:(color==="snare" || color==="clap")?.2:color==="hat"?.075:color==="metal"?.3:
    color==="doubleBass"?.9:color==="pluck"?1.1:color==="stab"?.28:0;
  if(natural) amp.exponentialRampToValueAtTime(.00001,time+natural);
  else if(piano) amp.setTargetAtTime(.00001,time+attack,1.1);
  else amp.setTargetAtTime(peak*(pad?.87:.63),time+attack,.12);

  function osc(wave: OscillatorType, ratio: number, gain: number, cents=0, decay=0) {
    const oscillator=ctx.createOscillator(), level=ctx.createGain();
    oscillator.type=wave;
    oscillator.frequency.value=Math.min(limit,hz*ratio);
    oscillator.detune.value=cents;
    level.gain.setValueAtTime(gain,time);
    if(decay)level.gain.setTargetAtTime(.00001,time+.004,decay);
    oscillator.connect(level).connect(filter);nodes.push(level);sources.push(oscillator);
    return oscillator;
  }
  function noise(type:BiquadFilterType,cut:number,gain:number,decay=0) {
    const src=ctx.createBufferSource(), band=ctx.createBiquadFilter(), level=ctx.createGain();
    src.buffer=noiseBuffer(ctx);src.loop=true;band.type=type;band.frequency.value=Math.min(limit,cut);
    level.gain.value=gain;
    if(decay)level.gain.setTargetAtTime(.00001,time+.002,decay);
    src.connect(band).connect(level).connect(filter);
    nodes.push(band,level);sources.push(src);
  }
  function sweep(from:number,to:number,decay:number,q=.8) {
    filter.frequency.setValueAtTime(Math.min(limit,from*(1+colorShift)),time);
    filter.frequency.exponentialRampToValueAtTime(Math.min(limit,to*(1+colorShift)),time+decay);
    filter.Q.value=q;
  }
  if(color==="pluckedBass"){
    // A short finger attack and fast upper-partial decay leave the vibrating string.
    osc("triangle",1,.70); osc("sine",2,.40,0,.34);
    osc("sine",3,.23,2,.16); osc("sine",5,.11,-2,.075);
    noise("bandpass",1150,.19*velocity,.014);
    sweep(hz*(6+velocity*4),hz*2.3,.19);
  } else if(color==="bowedStrings"){
    const bow=osc("sawtooth",1,.44,-4);
    osc("sawtooth",1,.34,4); osc("triangle",2,.14);
    const vibrato=ctx.createOscillator(), depth=ctx.createGain();
    vibrato.frequency.value=5.1; depth.gain.setValueAtTime(0,time);
    depth.gain.setTargetAtTime(8,time+.065,.09);
    vibrato.connect(depth).connect(bow.detune); nodes.push(depth); sources.push(vibrato);
    noise("bandpass",2350,.045,.055);
    sweep(hz*2.4,hz*(3.7+velocity),.12);
  } else if(color==="airFlute"){
    osc("triangle",1,.72); osc("sine",2,.20); osc("sine",3,.12,1);
    noise("bandpass",Math.min(5200,hz*1.7),.14);
    sweep(hz*4.5,hz*2.8,.14);
  } else if(bass || color==="acid"){
    osc(color==="doubleBass"?"triangle":"sawtooth",1,.45);osc("sine",1,.62);
    if(color==="doubleBass")osc("sawtooth",2,.22,0,.075);
    sweep(Math.min(4300,hz*(color==="acid"?12:7)*(1+velocity)),hz*(color==="acid"?2.5:1.7),color==="acid"?.24:.15,color==="acid"?2.45:1.05);
  } else if(piano || color==="pluck"){
    // Piano strings lose their upper partials faster than their fundamental.
    osc(piano?"triangle":"sawtooth",1,.73);
    const pure=scene < TONAL_FIRST_CUE;
    osc("sine",pure?2:2.002,.28*velocity,0,.65);
    osc("sine",pure?3:3.006,.2*velocity**2,0,.28);
    osc("sine",pure?5:5.014,.12*velocity**2,0,.08);
    sweep(hz*(4+velocity*12),hz*2.2,.42);
  } else if(color==="kick" || color==="tom") {
    const fundamental=osc("sine",1,1), end=color==="kick"?Math.min(85,Math.max(39,hz)):Math.min(440,Math.max(72,hz));
    fundamental.frequency.setValueAtTime(end*(color==="kick"?4.1:1.8),time);
    fundamental.frequency.exponentialRampToValueAtTime(end,time+(color==="kick"?.047:.11));
    osc("triangle",2,.16,0,.016);
  } else if(drums){
    if(color==="snare"){noise("highpass",950,.9);osc("triangle",1,.26,0,.052);}
    else if(color==="clap"){
      noise("bandpass",1220,1.05);
      for (const offset of [.015,.030]) {
        amp.setValueAtTime(.025*velocity,time+offset);
        amp.linearRampToValueAtTime(peak*.82,time+offset+.003);
      }
      amp.exponentialRampToValueAtTime(.00001,time+.155);
    }
    else if(color==="hat"){noise("bandpass",4320,.74);sweep(5100,3900,.07,.68);}
    else {osc("sine",1,.36);osc("triangle",1.48,.29);osc("triangle",2.71,.2);noise("bandpass",3100,.19);sweep(5200,2550,.16,.72);}
  } else if(pad || color==="reed" || color==="drag" || color==="lead" || color==="stab"){
    const reed=color==="reed" || color==="drag";
    const main=osc(reed?"square":"sawtooth",1,.49);
    osc("sawtooth",1,.29,pad?8:reed?3:-7);
    osc("sine",1,.23);
    if(scene===78 || pad || reed) osc("triangle",2,.24);
    if(scene===76)osc("sine",1.498,.3,-3);
    if(scene===64){osc("sawtooth",2**(3/12),.22);osc("triangle",2**(10/12),.22);}
    if(color==="drag"){main.detune.setValueAtTime(-180,time);main.detune.linearRampToValueAtTime(0,time+.145);}
    if(pad || reed)sweep(hz*2.7,Math.min(4100,hz*(5+velocity*3.5)),pad?.32:.16);
    else sweep(Math.min(4400,hz*(5+velocity*5)),hz*(color==="stab"?2.2:3.8),.22,1.02);
  } else {
    const carrier=osc("sine",1,.95);
    const mod=ctx.createOscillator(), depth=ctx.createGain();
    mod.frequency.value=hz*(scene===77?1.498:2);
    depth.gain.setValueAtTime(Math.min(850,hz*(.24+1.26*velocity)),time);
    depth.gain.setTargetAtTime(hz*.16,time+.02,.26);
    mod.connect(depth).connect(carrier.frequency);sources.push(mod);nodes.push(depth);
  }
  let releaseAt=Infinity, disposed=false;
  const sound:Sound={
    release(at) {
      if(disposed || at>=releaseAt)return;
      releaseAt=at;
      if(at<=time){sound.mute();return;}
      // Drum hits ring out. Releasing a pitched key damps its strings or oscillator.
      if(drums)return;
      if(typeof amp.cancelAndHoldAtTime==="function")amp.cancelAndHoldAtTime(at);
      else {const level=amp.value;amp.cancelScheduledValues(at);amp.setValueAtTime(Math.max(.00001,level),at);}
      amp.setTargetAtTime(.00001,at,releaseTime/4);
      const stopAt=natural?Math.min(time+natural+.015,at+releaseTime):at+releaseTime;
      sources.forEach(src=>src.stop(stopAt));
    },
    mute() {
      if(disposed)return;
      disposed=true;
      sources.forEach(src=>{src.onended=null;src.stop();src.disconnect();});
      nodes.forEach(node=>node.disconnect());done(sound);
    },
  };
  let remaining=sources.length;
  sources.forEach(src=>{
    src.onended=()=>{if(--remaining===0 && !disposed){disposed=true;sources.forEach(s=>s.disconnect());nodes.forEach(n=>n.disconnect());done(sound);}};
    src.start(time);
    if(struck || piano)src.stop(time+(natural || 9)+.015);
  });
  return sound;
}

// Small brightness changes follow the ascending and reflected number studies.
const studyColors = [0, .02, .035, .045, .06, .085, .05, .08, .055, .075, .045, .07, .085, .065, .05];
export function playStudyFace(output:GainNode,frequency:number,velocity:number,ended:()=>void,index:number,scene:number) {
  const step = scene === 16 ? 0 : scene - 17;
  const presence = scene === 24 || scene === 26 ? 1.24 : 1.12;
  return makeSound(output,16,faceColor(index),frequency,velocity,output.context.currentTime,ended,undefined,studyColors[step] ?? 0,presence);
}

export function playCubeFace(output:GainNode, frequency:number, velocity:number, ended:()=>void) {
  const index=Math.round(frequency/111)-1;
  return makeSound(output,16,faceColor(index),frequency,velocity,output.context.currentTime,ended);
}

export type PercussionVoice = "kick" | "snare" | "clap" | "hat" | "tom" | "metal";
export function schedulePercussionHit(output:GainNode,scene:InstrumentScene,voice:PercussionVoice,at:number,velocityScale=1) {
  const pitch={kick:52,snare:175,clap:250,hat:6200,tom:166.5,metal:444}[voice];
  const velocity={kick:.73,snare:.59,clap:.63,hat:.48,tom:.67,metal:.56}[voice]*velocityScale;
  return makeSound(output,scene,voice,pitch,velocity,at,()=>{});
}

type Beat = {bpm:number; origin:number};
export function createSceneInstrument(scene: InstrumentScene, output: GainNode, tuning:number, beat:()=>Beat,
  onAttack:(frequency:number,velocity:number)=>void, weave?: WeaveGesture, gestures?: LoopGestureSource, firstMidi=36) {
  const ctx=output.context;
  const bus=ctx.createGain();
  bus.gain.value=.82;
  bus.connect(output);
  const echo=[35,38,63,65,69,74,76,77,78].includes(scene);
  const delay=echo?ctx.createDelay(2):null, feedback=echo?ctx.createGain():null;
  if(delay && feedback){
    delay.delayTime.value=Math.min(1.9,45/beat().bpm);feedback.gain.value=scene===63?.44:.24;
    bus.connect(delay).connect(feedback);feedback.connect(delay);feedback.connect(output);
  }
  const voices=new Set<Sound>();
  type Held = { note: number; velocity: number; color: Color; rhythm?: Rhythm; next: number;
    origin: number; interval: number; settles?: { color: Color; at: number }; notes: Set<Sound>; meter?: AnalyserNode };
  const keys=new Map<string,Held>();
  let timer:number|undefined;
  function frequency(note:number,color:Color) {
    if (scene < TONAL_FIRST_CUE) return harmonicFrequencyAt(cubeIndexForMidi(note));
    // Bajo de pulso (visible scene 31) follows the full MIDI keyboard.
    if (scene === 32) return Math.min(ctx.sampleRate * .46, tuning * 2 ** ((note - 69) / 12));
    let midi=note;
    if(color==="bass" || color==="doubleBass" || color==="kick" || (color==="acid" && scene!==74 && scene!==79)) {
      while(midi>51)midi-=12;
      while(midi<26)midi+=12;
    } else {
      while(midi<21)midi+=12;
      while(midi>108)midi-=12;
    }
    return Math.max(18, Math.min(ctx.sampleRate*.21,tuning*2**((midi-69)/12)));
  }
  function hit(key:Held, at:number, step:number, duration?:number) {
    const hz=frequency(key.note+step,key.color);
    if(voices.size>=48)voices.values().next().value?.mute();
    const sound=makeSound(bus,scene,key.color,hz,key.velocity,at,s=>{voices.delete(s);key.notes.delete(s);},key.meter);
    voices.add(sound);key.notes.add(sound);
    if(duration!==undefined)sound.release(at+duration);
  }
  function schedule() {
    if(ctx.state!=="running")return;
    const now=ctx.currentTime, {bpm,origin}=beat();
    if(delay)delay.delayTime.setTargetAtTime(Math.min(1.9,45/bpm),now,.025);
    for(const key of keys.values()){
      const pattern=key.rhythm;if(!pattern)continue;
      const interval=60/bpm/pattern.divisions;
      const earliest=Math.ceil((now-origin-.012)/interval);
      if (key.origin !== origin || key.interval !== interval) {
        key.origin = origin;
        key.interval = interval;
        key.next = earliest;
      }
      key.next=Math.max(key.next,earliest);
      while(origin+key.next*interval<now+.075){
        const at=Math.max(now,origin+key.next*interval);
        if (key.settles && at >= key.settles.at) {
          key.color = key.settles.color;
          delete key.rhythm;
          delete key.settles;
          onAttack(frequency(key.note,key.color),key.velocity);
          hit(key,at,0);
          break;
        }
        const offset=pattern.steps[((key.next%pattern.steps.length)+pattern.steps.length)%pattern.steps.length];
        if(offset!==null)hit(key,at,offset,interval*pattern.gate);
        key.next++;
      }
    }
    stopIdleTimer();
  }
  function stopIdleTimer() {
    if(timer!==undefined && !Array.from(keys.values()).some(k=>k.rhythm)){
      window.clearInterval(timer);timer=undefined;
    }
  }
  function release(id:string) {
    const key=keys.get(id);if(!key)return;
    keys.delete(id);
    gestures?.release(ctx, id);
    if (key.meter) weave?.release(id);
    // Remove scheduled attacks on the next subdivision as soon as the hand lifts.
    key.notes.forEach(s=>s.release(ctx.currentTime));
    stopIdleTimer();
  }
  return {
    press(id:string,note:number,velocity:number,pad?:number){
      release(id);
      if(ctx.state!=="running")return;
      if(scene===89)window.dispatchEvent(new CustomEvent("860-room-accent",{detail:{velocity}}));
      const {color,rhythm,settlesTo}=orchestration(scene,scene===16 ? 36 + note - firstMidi : note);
      const {bpm,origin}=beat(), interval=60/bpm/(rhythm?.divisions ?? 1);
      const now=ctx.currentTime;
      const next=Math.floor((now-origin)/interval)+1;
      const hz=frequency(note,color);
      const meter=weave?.press(id,note,hz,velocity,pad);
      const settles = settlesTo ? { color: settlesTo, at: now + 240 / bpm } : undefined;
      const key:Held={color,rhythm,note,velocity,next,origin,interval,settles,notes:new Set(),meter};keys.set(id,key);
      gestures?.press(ctx, id, note, hz, velocity);
      onAttack(hz,velocity);
      hit(key,now,0,rhythm?Math.min(interval*rhythm.gate,Math.max(.022,origin+next*interval-now)):undefined);
      if(rhythm && timer===undefined){schedule();timer=window.setInterval(schedule,25);}
    },
    release,
    releaseFrom(prefix:string){for(const id of keys.keys())if(id.startsWith(prefix))release(id);},
    releaseAll(){for(const id of keys.keys())release(id);},
    close(){
      window.clearInterval(timer);
      for (const [id,key] of keys) {
        gestures?.release(ctx, id);
        if (key.meter) weave?.release(id);
      }
      keys.clear();
      const dispose = () => {
        voices.forEach(voice=>voice.mute());
        bus.disconnect();delay?.disconnect();feedback?.disconnect();
      };
      if (ctx.state !== "running") { dispose(); return; }
      const now = ctx.currentTime;
      bus.gain.setTargetAtTime(0,now,.043);
      feedback?.gain.setTargetAtTime(0,now,.061);
      window.setTimeout(dispose,260);
    },
  };
}
