import { useLayoutEffect, useRef, useState } from "react";
import { strikeMembrane } from "./opening-sound";

import { mirrorPhrase } from "./mirror-membrane";

// Render the original 1400 Hz wooden tick once, with its original attack and decay.
function woodenTick(ctx: AudioContext, reverse: boolean) {
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * .05), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    const gain = t < .002 ? .0001 * 1400 ** (t / .002)
      : .14 * (1 / 1400) ** Math.min(1, (t - .002) / .043);
    samples[i] = Math.sin(2 * Math.PI * 1400 * t) * gain;
  }
  if (reverse) samples.reverse();
  return buffer;
}

type Cue = { context: AudioContext; beginsAt: number };

export function NumberStudy({mirror, cue, output, clickOutput, audible, bpm, clock, cycle, paused, onFirstBeat}: {
  onFirstBeat?:(cue:Cue,at:number,duration:number)=>void;
  mirror: boolean; cue: Cue; output: GainNode; clickOutput: GainNode; audible: boolean; bpm: number; clock: (ctx: BaseAudioContext) => number; cycle: number; paused: boolean;
}) {
  const [hit, setHit] = useState(0);
  const transport = useRef({bpm, clock, paused, audible});
  transport.current = {bpm, clock, paused, audible};
  const entryCycle = useRef(cycle);
  useLayoutEffect(() => {
    const ctx = cue.context;
    const clickBus = ctx.createGain();
    clickBus.connect(clickOutput);
    const wood = woodenTick(ctx, mirror);
    let first: number | undefined;
    let scheduled = -1;
    const reversed = mirror ? mirrorPhrase(output) : null;
    const tails = new Set<ReturnType<typeof strikeMembrane>>();
    function tick() {
      const {bpm, clock, paused, audible} = transport.current;
      if (paused || ctx.state !== "running") return;
      const origin = clock(ctx), beat = 60 / bpm, now = ctx.currentTime;
      if (first === undefined) {
        const length = entryCycle.current;
        first = Math.max(0, Math.ceil(((cue.beginsAt - origin) / beat - .00001) / length)) * length;
      }
      if(!mirror && scheduled < 0 && now >= origin + first * beat - .04) onFirstBeat?.(cue,origin+first*beat,beat);
      const elapsed = (now - origin) / beat - first;
      setHit(elapsed < 0 ? 0 : 1 + Math.floor(elapsed));
      const reverseReady = reversed?.schedule(now, origin + first * beat, beat);
      const pulse = Math.floor(elapsed + (mirror ? wood.duration + .025 : .04) / beat);
      if (pulse < 0 || pulse <= scheduled) return;
      scheduled = pulse;
      const at = origin + (first + pulse) * beat;
      if (now - at > .12) return;
      const onset = Math.max(now, at);
      if (audible) {
        const tone = ctx.createBufferSource();
        tone.buffer = wood;
        tone.connect(clickBus);
        tone.onended = () => tone.disconnect();
        // Place the reversed attack on the number change, including late entry.
        const start = mirror ? at - wood.duration + .002 : onset;
        const offset = Math.max(0, now - start);
        if (offset < wood.duration) tone.start(Math.max(start, now), offset);
        else tone.disconnect();
      }
      for (const tail of tails) if (now - tail.time > 1.5) tails.delete(tail);
      if (mirror && (first + pulse) % 16 === 0) {
        tails.add(strikeMembrane(output, 42, 1, true, onset));
      }
      if (reverseReady) return;
      const position = (pulse + (mirror ? 13 : 0)) % 16 + 1;
      const strong = position === 1 || position === 9;
      if (!strong && position !== 5 && position !== 13) return;
      tails.add(strikeMembrane(output, 42, strong ? 1 : .16, true, onset));
    }
    tick();
    const timer = window.setInterval(tick, 15);
    return () => { window.clearInterval(timer); clickBus.disconnect(); reversed?.stop(); for (const tail of tails) tail.close(); };
  }, [cue, output, clickOutput, mirror, onFirstBeat]);

  const count = hit ? (hit - 1) % 8 + 1 : 0;
  return <div className="number-study" data-mirror={mirror} data-count={count} data-pulse={hit} aria-label="Ensayo numerológico de Cieslik">
    <style>{`
      .number-study { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none;
        color:#fff2d7; background:radial-gradient(ellipse at center,#241a2e,#100d19 72%);
        font:400 min(8cqw,19cqh)/1 Georgia,serif; font-variant-numeric:lining-nums tabular-nums; }
      .number-study[data-mirror=true] { z-index:1; background:transparent; text-shadow:0 1px 5px #071420; }
      .number-study[data-mirror=true] .study-line { background:#0c1a2bd9; border-radius:.12em; }
      .number-study[data-mirror=true] .study-direction { background:#0c1a2be6; }
      .study-line { display:grid; grid-template-columns:repeat(8,1fr) 1.05em; width:88%; align-items:center; text-align:center; position:relative; }
      .study-track { grid-column:1/9; position:relative; height:1em; overflow:clip; overflow-clip-margin:.045em; padding-top:.65em; margin-top:-.65em; box-sizing:content-box; }
      .study-digit { position:absolute; left:0; bottom:0; width:12.5%; transition:transform .15s ease-out; }
      @starting-style { .study-digit[data-rolling=true] { transform:translateX(800%) !important; } }
      .study-direction { position:absolute; left:0; right:1.05em; top:145%; }
      .study-arrow { display:block; position:relative; border-top:2px solid #e8b77b; }
      .study-arrow::after { content:""; position:absolute; right:0; top:-1px; width:.11em; height:.11em; border:solid #e8b77b; border-width:2px 2px 0 0; transform:translateY(-50%) rotate(45deg); }
      .study-direction p { margin:.7em auto 0; max-width:56ch; font:400 min(3.7cqw,4.8cqh,2rem)/1.22 Georgia,serif; }
      .study-digit small { position:absolute; bottom:115%; left:50%; transform:translateX(-50%); color:#e9b670; font-size:.4em; }
      .study-brace { position:absolute; left:1%; right:calc(1.05em + 1%); bottom:120%; height:.22em;
        border:solid #e8b77b; border-width:.025em .025em 0; border-radius:.18em .18em 0 0; }
      .study-brace::after { content:""; position:absolute; left:50%; top:0; width:.12em; height:.12em;
        border:solid #e8b77b; border-width:.025em .025em 0 0; transform:translate(-50%,-50%) rotate(135deg); background:#22192b; }
      .study-brace b { position:absolute; bottom:.4em; left:50%; transform:translateX(-50%); font-size:.62em; font-weight:400; color:#e8b77b; }
      .study-separator { position:relative; height:1em; color:#e8b77b; display:grid; place-items:center; }
      .study-separator i { position:absolute; height:.94em; width:.045em; background:currentColor; transition:transform .5s ease; }
      .study-separator span { font-size:.77em; transform:translateY(-1.15em); transition:transform .5s ease; }
      .study-separator[data-empty=true] i { transform:rotate(32deg); }
      .study-separator[data-empty=true] span { transform:translateY(0); }
      .number-study[data-mirror=true] .study-line { direction:rtl; }
      .number-study[data-mirror=true] .study-digit,.number-study[data-mirror=true] .study-direction p { direction:ltr; }
      .number-study[data-mirror=true] .study-brace { left:calc(1.05em + 1%); right:1%; }
      .number-study[data-mirror=true] .study-direction { left:1.05em; right:0; }
      .number-study[data-mirror=true] .study-arrow { transform:scaleX(-1); }
      @starting-style { .number-study[data-mirror=true] .study-digit[data-rolling=true] {transform:translateX(-100%) !important;} }
      @media(prefers-reduced-motion:reduce){.study-digit,.study-separator i,.study-separator span {transition:none;}}
    `}</style>
    <div className="study-line">
      <div className="study-track">
        {Array.from({length:Math.min(hit, 9)}, (_, index) => {
          const serial = Math.max(1, hit - 8) + index;
          const slot = serial - Math.max(1, hit - 7);
          return <span key={serial} className="study-digit" data-rolling={serial > 8}
            aria-hidden={slot < 0} style={{transform:`translateX(${(mirror ? 7 - slot : slot) * 100}%)`}}>
            {mirror ? 8 - (serial - 1) % 8 : (serial - 1) % 8 + 1}{serial === hit && count < 8 && <small>{mirror ? "+8" : "+1"}</small>}
          </span>;
        })}
      </div>
      {count === 8 && <div className="study-brace"><b>9</b></div>}
      {mirror && hit > 0 && hit <= 8 && <div className="study-direction"><p>{count === 8 ? "2 + 8 = 10 → 1 · 1 + 8 = 9" : `${10 - count} + 8 = ${18 - count} → ${9 - count}`}</p></div>}
      {hit > 8 && <div className="study-direction"><span className="study-arrow"/><p>{mirror ? "El 8 indica la dirección exactamente contraria a la del 1. Al sumar 8 y reducir la suma a una cifra, llegamos al número anterior." : "El número 1 indica una direccionalidad precisa, que es aquella a la cual se dirige el siguiente número al sumarse 1."}</p></div>}
      {hit >= 8 && <div className="study-separator" data-empty={count !== 8} aria-label={count === 8 ? "Cero sobre la barra" : "Conjunto vacío"}><i/><span>0</span></div>}
    </div>
  </div>;
}
