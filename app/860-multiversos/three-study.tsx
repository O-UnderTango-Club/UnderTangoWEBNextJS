import { useEffect, useRef, useState } from "react";

const narration = "Tomemos el 3 y al sumarlo consigo mismo da una secuencia rápidamente infinita.";
const voiceCache = new WeakMap<AudioContext, Promise<AudioBuffer>>();

function voiceFor(ctx: AudioContext) {
  const cached = voiceCache.get(ctx);
  if (cached) return cached;
  const voice = fetch("/multiversos/estudio-del-tres.wav").then(async response => {
    if (!response.ok) throw new Error("Locución no disponible");
    return ctx.decodeAudioData(await response.arrayBuffer());
  }).catch(error => { voiceCache.delete(ctx); throw error; });
  voiceCache.set(ctx, voice);
  return voice;
}

// A short metallic skin with a noisy snare tail. Keep one take for identical attacks.
function metalTake(ctx: AudioContext) {
  const rate = ctx.sampleRate, take = ctx.createBuffer(1, Math.ceil(.24 * rate), rate);
  const data = take.getChannelData(0);
  let seed = 23, prior = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const wires = .22 * (noise - prior) * Math.exp(-24 * t);
    const ring = (.20 * Math.sin(2*Math.PI*1279*t) + .14 * Math.sin(2*Math.PI*2257*t)
      + .10 * Math.sin(2*Math.PI*3613*t)) * Math.exp(-29*t);
    const skin = .24 * Math.sin(2*Math.PI*218*t) * Math.exp(-52*t);
    data[i] = (wires + ring + skin) * Math.min(1, t/.002, (.24-t)/.014);
    prior = noise;
  }
  return take;
}

export function metalLoop(ctx: AudioContext, bpm: number, reverse: boolean) {
  const hit = metalTake(ctx).getChannelData(0), beatFrames = ctx.sampleRate * 60 / bpm;
  const buffer = ctx.createBuffer(1, Math.round(3 * beatFrames), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  if (!reverse) samples.set(hit);
  else {
    let peak = 0;
    for (let i = 1; i < hit.length; i++) if (Math.abs(hit[i]) > Math.abs(hit[peak])) peak = i;
    const grid = Math.round(2 * beatFrames);
    for (let i = 0; i < hit.length; i++) samples[(grid + peak - i + samples.length) % samples.length] = hit[i];
  }
  return buffer;
}

type Props = { cue:{context:AudioContext;beginsAt:number}; startBeat:number|null; bpm:number; inverse:boolean; startMetal:(beat:number)=>void;
  clock:(ctx:BaseAudioContext,bpm:number)=>number; output:GainNode; narrationOutput:GainNode; audible:boolean; paused:boolean };

export function ThreeStudy({narrationOutput, cue, startBeat, bpm, clock, output, audible, paused, inverse, startMetal}: Props) {
  const values = inverse ? [6,3,9] : [3,6,9];
  const equations = inverse ? ["6 + 6 = 12 → 3", "3 + 6 = 9", "9 + 6 = 15 → 6"] : ["3 + 3 = 6", "6 + 3 = 9", "9 + 3 = 12 → 3"];
  const [pulse, setPulse] = useState(-1);
  const [voiceFailed, setVoiceFailed] = useState(false);
  const live = useRef({bpm, audible, paused});
  live.current = {bpm, audible, paused};
  useEffect(() => {
    if (startBeat === null) return;
    const ctx = cue.context, bus = ctx.createGain();
    bus.connect(output);
    let active = true, voice: AudioBuffer | undefined, unavailable = false;
    let voiceEnd: number | undefined, vertical: number | undefined, scheduled = -Infinity;
    const playing = new Set<AudioBufferSourceNode>();
    function play(buffer: AudioBuffer, at: number) {
      const source = ctx.createBufferSource();
      source.buffer = buffer; source.connect(narrationOutput); playing.add(source);
      source.onended = () => { playing.delete(source); source.disconnect(); };
      source.start(at);
    }
    if (inverse) vertical = startBeat + 2;
    else void voiceFor(ctx).then(buffer => { voice = buffer; }).catch(() => {
      unavailable = true; if (active) setVoiceFailed(true);
    });
    const first = startBeat;
    function tick() {
      const {bpm, audible, paused} = live.current;
      if (paused || ctx.state !== "running") return;
      const beat = 60 / bpm, origin = clock(ctx,bpm), now = ctx.currentTime;
      const position = (now-origin)/beat, next = Math.floor(position + .04/beat);
      if (next < first) return;
      if (!inverse && voiceEnd === undefined && (voice || unavailable)) {
        const at = Math.max(now, origin + first*beat);
        if (voice) play(voice,at);
        voiceEnd = at + (voice?.duration ?? 8);
      }
      if (vertical === undefined && voiceEnd !== undefined && now + .10 >= voiceEnd) {
        vertical = Math.ceil(Math.max(first,(voiceEnd-origin)/beat)/8)*8;
        startMetal(vertical);
      }
      if (vertical !== undefined) setPulse(Math.max(-1,Math.floor(position)-vertical));
      if (next <= scheduled) return;
      scheduled = next;
      const at = Math.max(now, origin + next*beat);
      if (audible) {
        const click = ctx.createOscillator(), level = ctx.createGain();
        click.frequency.value = 1400; level.gain.setValueAtTime(.0001,at);
        level.gain.exponentialRampToValueAtTime(.14,at+.002);
        level.gain.exponentialRampToValueAtTime(.0001,at+.045);
        click.connect(level).connect(bus); click.start(at); click.stop(at+.05);
        click.onended = () => { click.disconnect(); level.disconnect(); };
      }
    }
    tick(); const timer = window.setInterval(tick,15);
    return () => { active=false; window.clearInterval(timer); bus.disconnect();
      for (const source of playing) { source.stop(); source.disconnect(); } };
  }, [cue,startBeat,narrationOutput,output,clock,inverse,startMetal]);
  const step = Math.floor(pulse/3), firstVisible = Math.max(0,step-3);
  const gold="#efba76", blue="#87d7ea", ink="#fff0d9";
  return <div role="group" className="three-study" data-inverse={inverse} aria-label={inverse ? "Ensayo numerológico de Cieslik · El seis" : "Ensayo numerológico de Cieslik · El tres"} data-step={step}>
    <style>{`
      .three-study { position:absolute; inset:0; display:grid; place-items:center; background:radial-gradient(ellipse,#291e30,#110e1c 73%); color:#fff0d9; pointer-events:none; }
      .three-study[data-inverse=false] { z-index:1; background:rgba(10,14,24,.32); text-shadow:0 1px 4px #080d17; }
      .three-study svg { width:96%; height:78%; overflow:visible; font-family:Georgia,serif; }
      .three-study p { position:absolute; left:6%; right:6%; bottom:6%; margin:0 auto; max-width:55ch; text-align:center; font:400 min(4.3cqw,5.5cqh,2.25rem)/1.2 Georgia,serif; }
      .three-study .three-node {transition:transform .22s ease-out;}
      @media(prefers-reduced-motion:reduce){.three-study .three-node {transition:none;}}
    `}</style>
    <svg viewBox="0 0 1100 460" role="img" aria-label={step < 0 ? "Del conjunto vacío al conjunto vacío. El 1 apunta a la derecha, el 8 a la izquierda y el 9 contiene la fila." : (inverse ? "Vector descendente del seis: " : "Vector ascendente del tres: ") + values[step%3]}>
      {step < 0 && !inverse ? <g textAnchor="middle">
        <path d="M960 126H140l14 -9m-14 9 14 9" fill="none" stroke={blue} strokeWidth="3"/>
        <path d="M140 234H960l-14 -9m14 9 -14 9" fill="none" stroke={gold} strokeWidth="3"/>
        {["∅","1","2","3","4","5","6","7","8","∅"].map((v,i)=><text key={i} x={64+i*108} y="209" fill={i===1?gold:i===8?blue:ink} fontSize={i===0||i===9?56:74}>{v}</text>)}
        <path d="M143 251q0 20 20 20h367q15 0 20 13 5-13 20-13h367q20 0 20-20" fill="none" stroke={ink} strokeWidth="2"/>
        <text x="550" y="339" fill={ink} fontSize="52">9</text>
      </g> : <g textAnchor="middle">
        <path d={inverse ? "M74 85H1026" : "M74 375H1026"} stroke="#806e60" strokeWidth="1.5"/>
        <path d={inverse ? "M550 44V425l-10-18m10 18 10-18" : "M550 416V35l-10 18m10-18 10 18"} stroke={inverse ? blue : gold} strokeWidth="2.5" fill="none"/>
        {(inverse ? ["…","3","4","5","6","7","8","1","2","3","…"] : ["…","8","1","2","3","4","5","6","7","8","…"]).map((v,i)=><text key={i} x={i<4?550-(4-i)*99:550+(i-4)*82} y={inverse ? 101 : 391} fill={i===4?(inverse ? blue : gold):"#c4b6aa"} stroke="#201927" strokeWidth="8" paintOrder="stroke" fontSize={i===4?55:38}>{v}</text>)}
        {Array.from({length:Math.min(4,step+1)},(_,i)=>{
          const index=firstVisible+i, y=inverse ? 142+i*81 : 318-i*81;
          return <g className="three-node" key={index} style={{transform:`translate(550px,${y}px)`}}>
            <circle r="24" fill="#211827" stroke={index===step?(inverse ? blue : gold):"#7a6758"}/>
            <text y="13" fontSize="38" fill={index===step?ink:"#c5b6a2"}>{values[index%3]}</text>
            {index>0 && <text x="53" y="8" textAnchor="start" fontSize="25" fill={index===step?gold:"#b5a292"}>{equations[(index-1)%3]}</text>}
          </g>;
        })}
      </g>}
    </svg>
    {inverse && step<0 && <p>El 6 recorre hacia abajo la vertical del 3.</p>}
    {!inverse && step<0 && <p>{narration}{voiceFailed && <small> · Voz no disponible</small>}</p>}
  </div>;
}
