/** The performance instruments feed the same scene bus as the score and sample recorder. */
import type { LoopGestureSource } from "./loop-gestures";
import type { WeaveGesture } from "./interlude-gesture";
import { cubeIndexForMidi } from "./extended-scenes";
import { harmonicFrequencyAt } from "./frequency-tuning";
import { SHOW_INTERLUDES, TONAL_FIRST_CUE } from "./show-score";
export const SCENE_INSTRUMENT_NAMES = {
  ...SHOW_INTERLUDES,
  15: "Pulso House", 16: "Armónicos de 111 Hz", 19: "Timbre al tacto",
  32: "Piano",
  33: "Sierra · sustain bajo",
  34: "Sierra · compresión multibanda",
  35: "Sierra · válvula y pasa bajos",
  36: "Difusor · espacio y clipper",
  37: "Granos · corte de resonancia",
  38: "Saw pad · shimmer, pasa banda y sidechain",
  39: "Bombo, hi-hat, clap, bongó y percusión",
  40: "Flute pad · ruido y subgrave",
  63: "Dub", 64: "House", 65: "Garage", 66: "Breakbeat", 67: "Electro", 68: "Techno", 69: "Trance",
  70: "Bombo psy", 71: "Bajo rodante", 72: "Contratiempo", 73: "Ácido", 74: "Solista Goa",
  75: "Percusión metálica", 76: "Atmósfera", 77: "Resonancia", 78: "Lead en octavas", 79: "Ensamble psy",
  80: "Contrabajo", 81: "Bandoneón", 82: "Marcato", 83: "Cuerdas", 84: "Milonga",
  85: "Arrastre", 86: "Bordoneo", 87: "Ensamble de tango", 88: "Antesala", 89: "El último café",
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
type Patch = { color: Color };

function kit(note: number): Color {
  return (["kick", "hat", "snare", "metal", "snare", "tom", "hat", "tom", "metal", "tom", "hat", "hat"] as const)[note % 12];
}
function orchestration(scene: InstrumentScene, note: number): Patch {
  switch (scene) {
    case 32: return {color:"piano"};
    case 40: return {color:"pad"};
    case 41: return {color:"pad"};
    case 43: return {color:"hollow"};
    case 44: return {color:"pluck"};
    case 46: return {color:"strings"};
    case 47: return {color:"stab"};
    case 48: return {color:"hollow"};
    case 49: return {color:note<54?"bass":"strings"};
    case 50: return {color:"doubleBass"};
    case 51: return note<60 ? {color:"metal"} : {color:"hollow"};
    case 52: return note<60 ? {color:kit(note)} : {color:"pluck"};
    case 53: return {color:"pad"};
    case 54: return {color:"acid"};
    case 55: return {color:"strings"};
    case 56: return note<56 ? {color:"kick"} : {color:"pad"};
    case 57: return {color:"bass"};
    case 58: return {color:"pluck"};
    case 59: return note<52 ? {color:"bass"} : {color:"lead"};
    case 16: return {color:faceColor(cubeIndexForMidi(note))};
    case 19: case 77: return {color:"hollow"};
    case 33: return {color:"bass"};
    case 34: case 76: return {color:"pad"};
    case 35: return {color:"lead"};
    case 36: return {color:"lead"};
    case 37: case 73: return {color:"acid"};
    case 38: return {color:"pad"};
    case 78: return {color:"lead"};
    case 39: return {color:"tom"};
    case 63: return {color:"pluck"};
    case 65: return {color:"bass"};
    case 68: return {color:note<52?"kick":"acid"};
    case 69: return {color:"lead"};
    case 70: return note<60 ? {color:"kick"} : {color:"pad"};
    case 71: return {color:"bass"};
    case 74: return {color:"acid"};
    case 75: return {color:note>=60?"hollow":note%2?"hat":"metal"};
    case 79: return note<42?{color:"kick"}:note<60?{color:"bass"}:{color:"acid"};
    case 80: return {color:"doubleBass"};
    case 81: return {color:"reed"};
    case 82: return {color:note<53?"doubleBass":"reed"};
    case 83: return {color:"strings"};
    case 84: return {color:"doubleBass"};
    case 85: return {color:"drag"};
    case 86: return {color:"pluck"};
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
  if(scene>=33 && scene<=36){
    osc("sawtooth",1,.76);
    sweep(hz*8,hz*3,.18);
    amp.setTargetAtTime(peak*.18,time+attack,.10);
  } else if(scene===37){
    // Overlapping Hann-windowed grains repeat at the played pitch.
    const size=Math.round(ctx.sampleRate*.32), buffer=ctx.createBuffer(1,size,ctx.sampleRate);
    const samples=buffer.getChannelData(0), grainSize=Math.floor(size/4);
    for(let grain=0;grain<8;grain++){
      const offset=Math.floor(grain*size/8), ratio=grain%3===0 ? 1.005 : 1;
      for(let i=0;i<grainSize;i++){
        const phase=i*hz*ratio/ctx.sampleRate;
        samples[(offset+i)%size]+=.55*Math.sin(Math.PI*i/grainSize)**2*(2*(phase%1)-1);
      }
    }
    const grains=ctx.createBufferSource();grains.buffer=buffer;grains.loop=true;
    grains.connect(filter);sources.push(grains);
    filter.type="notch";filter.frequency.value=Math.min(limit,hz*3);filter.Q.value=1.8;
  } else if(scene===38){
    osc("sawtooth",1,.48,-5);osc("sawtooth",1,.48,5);osc("sine",2,.27,3);
    filter.type="bandpass";filter.frequency.value=Math.min(limit,hz*3.5);filter.Q.value=.85;
  } else if(scene===40){
    osc("triangle",1,.60);osc("sine",2,.13);osc("sine",.5,.42);
    noise("bandpass",Math.min(limit,hz*4),.09);
    sweep(hz*3,hz*6,.3);
  } else if(color==="pluckedBass"){
    // A short finger attack and fast upper-partial decay leave the vibrating string.
    osc("triangle",1,.70); osc("sine",2,.40,0,.34);
    osc("sine",3,.23,2,.16); osc("sine",5,.11,-2,.075);
    noise("bandpass",1150,.19*velocity,.014);
    sweep(hz*(6+velocity*4),hz*2.3,.19);
    osc("triangle",.999,.15,0,.42);
  } else if(color==="bowedStrings"){
    const bow=osc("sawtooth",1,.44,-4);
    osc("sawtooth",1,.34,4); osc("triangle",2,.14);
    const vibrato=ctx.createOscillator(), depth=ctx.createGain();
    vibrato.frequency.value=5.1; depth.gain.setValueAtTime(0,time);
    depth.gain.setTargetAtTime(8,time+.065,.09);
    vibrato.connect(depth).connect(bow.detune); nodes.push(depth); sources.push(vibrato);
    noise("bandpass",1900,.075,.09);
    noise("bandpass",1450,.018);
    sweep(hz*2.4,hz*(3.7+velocity),.12);
  } else if(color==="airFlute"){
    const flute=osc("triangle",1,.72); osc("triangle",2,.12); osc("sine",3,.065,1);
    const breath=ctx.createOscillator(), depth=ctx.createGain();
    breath.frequency.value=4.7; depth.gain.setValueAtTime(0,time);
    depth.gain.setTargetAtTime(5,time+.09,.09);
    breath.connect(depth).connect(flute.detune); nodes.push(depth); sources.push(breath);
    noise("bandpass",Math.min(4300,hz*1.35),.075);
    noise("bandpass",2200,.08,.045);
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
// One harmonic spectrum per scene, shared by all notes and octaves.
const melodicWaves=new WeakMap<BaseAudioContext,Map<number,PeriodicWave>>();
export function playMelodicStudy(output:GainNode,hz:number,velocity:number,ended:()=>void,scene:number):Sound {
  const ctx=output.context, now=ctx.currentTime;
  const brightness=Math.min(1,Math.max(0,(scene-21)/8));
  let waves=melodicWaves.get(ctx);
  if(!waves){ waves=new Map(); melodicWaves.set(ctx,waves); }
  let wave=waves.get(scene);
  if(!wave){
    const harmonics=new Float32Array(17);
    for(let h=1;h<harmonics.length;h++) harmonics[h]=1/h**(2.25-1.35*brightness);
    wave=ctx.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
    waves.set(scene,wave);
  }
  const oscillator=ctx.createOscillator(), envelope=ctx.createGain();
  oscillator.setPeriodicWave(wave);
  oscillator.frequency.value=hz;
  const peak=.21*(.18+.82*velocity);
  envelope.gain.setValueAtTime(.00001,now);
  envelope.gain.linearRampToValueAtTime(peak,now+.004);
  envelope.gain.setTargetAtTime(peak*(.08+.57*brightness),now+.005,.095+.16*brightness);
  oscillator.connect(envelope).connect(output);
  oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();ended();};
  oscillator.start(now);
  let released=false;
  function release(at:number){
    if(released)return;
    released=true;
    if(typeof envelope.gain.cancelAndHoldAtTime==='function') envelope.gain.cancelAndHoldAtTime(at);
    else {const level=envelope.gain.value;envelope.gain.cancelScheduledValues(at);envelope.gain.setValueAtTime(level,at);}
    envelope.gain.setTargetAtTime(.00001,at,.023);
    oscillator.stop(at+.15);
  }
  return {release,mute:()=>release(ctx.currentTime)};
}

export function playOpeningStrings(output:GainNode,hz:number,velocity:number,ended:()=>void):Sound {
  const ctx=output.context, now=ctx.currentTime;
  const body=ctx.createBiquadFilter(), envelope=ctx.createGain();
  body.type="lowpass"; body.Q.value=.65;
  const ceiling=Math.min(7200,ctx.sampleRate*.42);
  body.frequency.setValueAtTime(Math.min(ceiling,900+hz*1.8),now);
  body.frequency.setTargetAtTime(Math.min(ceiling,1900+hz*2.4+velocity*1400),now,.22);
  body.connect(envelope).connect(output);
  const peak=.20*(.3+.7*velocity);
  envelope.gain.setValueAtTime(0,now);
  envelope.gain.linearRampToValueAtTime(peak*.72,now+.014);
  envelope.gain.linearRampToValueAtTime(peak,now+.085);
  const bow=ctx.createOscillator(), depth=ctx.createGain();
  bow.frequency.value=4.3+.45*velocity;depth.gain.setValueAtTime(0,now);
  depth.gain.setTargetAtTime(4,now+.10,.22);bow.connect(depth);bow.start(now);
  // Two detuned string sections flank the fundamental; a quiet octave supplies weight.
  const parts=[[0,-7,-.66,.32],[0,7,.66,.32],[0,0,0,.24],[-12,0,0,.23]] as const;
  let remaining=parts.length;
  const voices=parts.map(([octave,cents,pan,level])=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain(),seat=ctx.createStereoPanner();
    osc.type=octave<0?"triangle":"sawtooth";osc.frequency.value=hz*2**(octave/12);
    osc.detune.value=cents;depth.connect(osc.detune);gain.gain.value=octave<0 ? level*Math.min(1,(hz/180)**2) : level;seat.pan.value=pan;
    osc.connect(gain).connect(seat).connect(body);
    osc.onended=()=>{osc.disconnect();gain.disconnect();seat.disconnect();
      if(--remaining===0){bow.disconnect();depth.disconnect();body.disconnect();envelope.disconnect();ended();}};
    osc.start(now);return osc;
  });
  let stopAt=Infinity;
  function fade(at:number,tail:number){
    const end=at+tail;if(end>=stopAt)return;stopAt=end;
    envelope.gain.cancelAndHoldAtTime(at);envelope.gain.linearRampToValueAtTime(0,end);
    bow.stop(end);voices.forEach(voice=>voice.stop(end));
  }
  return {release:at=>fade(at,.095),mute:()=>fade(ctx.currentTime,.018)};
}

export function playStudyFace(output:GainNode,frequency:number,velocity:number,ended:()=>void,index:number,scene:number) {
  const step = scene === 16 ? 0 : scene - 17;
  const presence = scene === 24 || scene === 26 ? 1.24 : 1.12;
  return makeSound(output,16,faceColor(index),frequency,velocity,output.context.currentTime,ended,undefined,studyColors[step] ?? 0,presence);
}

export function playBassFace(output:GainNode, frequency:number, velocity:number, ended:()=>void) {
  return makeSound(output,16,"pluckedBass",frequency,velocity,output.context.currentTime,ended);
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
  const effects:AudioNode[]=[];
  let pump:AudioBufferSourceNode|undefined;
  function shaping(drive:number,tube:boolean){
    const shaper=ctx.createWaveShaper();
    shaper.curve=Float32Array.from({length:1025},(_,i)=>{
      const x=(i/512-1)*drive;
      return tube ? Math.tanh(x+.18)-Math.tanh(.18) : Math.max(-.72,Math.min(.72,x));
    });
    effects.push(shaper);return shaper;
  }
  if(scene===34){
    for(const [lo,hi] of [[0,260],[260,2200],[2200,0]]){
      let path:AudioNode=bus;
      for(const [type,hz] of [["highpass",lo],["lowpass",hi]] as const){
        if(!hz)continue;
        const split=ctx.createBiquadFilter();split.type=type;split.frequency.value=hz;
        path.connect(split);effects.push(split);path=split;
      }
      const comp=ctx.createDynamicsCompressor();comp.threshold.value=-26;comp.ratio.value=3;
      path.connect(comp).connect(output);effects.push(comp);
    }
  }else if(scene===35){
    const lp=ctx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=1900;
    bus.connect(shaping(2.4,true)).connect(lp).connect(output);effects.push(lp);
  }else if(scene===36){
    const clip=shaping(1.4,false);bus.connect(clip).connect(output);
    for(const seconds of [.019,.037,.059,.097,.149]){
      const tap=ctx.createDelay(.2),diffuse=ctx.createBiquadFilter(),level=ctx.createGain();
      tap.delayTime.value=seconds;diffuse.type="allpass";diffuse.frequency.value=310/seconds*.05;
      level.gain.value=.19;bus.connect(tap).connect(diffuse).connect(level).connect(clip);
      effects.push(tap,diffuse,level);
    }
  }else if(scene===38){
    const duck=ctx.createGain(), cycle=beat(), seconds=60/cycle.bpm;
    const curve=ctx.createBuffer(1,512,ctx.sampleRate);
    for(let i=0;i<512;i++)curve.getChannelData(0)[i]=.68*(1-Math.exp(-5*i/512));
    pump=ctx.createBufferSource();pump.buffer=curve;pump.loop=true;
    pump.playbackRate.value=curve.duration/seconds;duck.gain.value=.32;
    pump.connect(duck.gain);bus.connect(duck).connect(output);effects.push(duck);
    pump.start(ctx.currentTime,((ctx.currentTime-cycle.origin)%seconds+seconds)%seconds/seconds*curve.duration);
  }else bus.connect(output);
  const echo=[38,63,65,69,74,76,77,78].includes(scene);
  const delay=echo?ctx.createDelay(2):null, feedback=echo?ctx.createGain():null;
  if(delay && feedback){
    delay.delayTime.value=Math.min(1.9,45/beat().bpm);feedback.gain.value=scene===63?.44:.24;
    bus.connect(delay).connect(feedback);feedback.connect(delay);feedback.connect(output);
  }
  const voices=new Set<Sound>();
  type Held = { sound: Sound; meter?: AnalyserNode };
  const keys=new Map<string,Held>();
  function frequency(note:number,color:Color) {
    if (scene < TONAL_FIRST_CUE) return harmonicFrequencyAt(cubeIndexForMidi(note));
    // Bajo de pulso (visible scene 31) follows the full MIDI keyboard.
    if (scene >= 33 && scene <= 40) return Math.min(ctx.sampleRate * .46, tuning * 2 ** ((note - 69) / 12));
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
  function release(id:string) {
    const key=keys.get(id);if(!key)return;
    keys.delete(id);
    gestures?.release(ctx, id);
    if (key.meter) weave?.release(id);
    key.sound.release(ctx.currentTime);
  }
  return {
    press(id:string,note:number,velocity:number,pad?:number){
      release(id);
      if(ctx.state!=="running")return;
      if(scene===88 || scene===89)window.dispatchEvent(new CustomEvent("860-piano-drop",{detail:{scene,note,velocity}}));
      const {color}=orchestration(scene,scene===16 ? 36 + note - firstMidi : note);
      const now=ctx.currentTime;
      const hz=frequency(note,color);
      const meter=weave?.press(id,note,hz,velocity,pad);
      if(voices.size>=48)voices.values().next().value?.mute();
      const sound=makeSound(bus,scene,color,hz,velocity,now,s=>voices.delete(s),meter);
      voices.add(sound);
      keys.set(id,{sound,meter});
      gestures?.press(ctx, id, note, hz, velocity);
      onAttack(hz,velocity);
    },
    release,
    releaseFrom(prefix:string){for(const id of keys.keys())if(id.startsWith(prefix))release(id);},
    releaseAll(){for(const id of keys.keys())release(id);},
    close(){
      for (const [id,key] of keys) {
        gestures?.release(ctx, id);
        if (key.meter) weave?.release(id);
      }
      keys.clear();
      const dispose = () => {
        voices.forEach(voice=>voice.mute());
        bus.disconnect();delay?.disconnect();feedback?.disconnect();pump?.stop();pump?.disconnect();effects.forEach(node=>node.disconnect());
      };
      if (ctx.state !== "running") { dispose(); return; }
      const now = ctx.currentTime;
      bus.gain.setTargetAtTime(0,now,.043);
      feedback?.gain.setTargetAtTime(0,now,.061);
      window.setTimeout(dispose,260);
    },
  };
}
