import { useLayoutEffect, useRef, useState } from "react";
import { strikeMembrane } from "./opening-sound";

type Cue = { context: AudioContext; beginsAt: number };

export function NumberStudy({cue, output, bpm, clock, cycle, paused}: {
  cue: Cue; output: GainNode; bpm: number; clock: (ctx: BaseAudioContext) => number; cycle: number; paused: boolean;
}) {
  const [hit, setHit] = useState(0);
  const transport = useRef({bpm, clock, paused});
  transport.current = {bpm, clock, paused};
  const entryCycle = useRef(cycle);
  useLayoutEffect(() => {
    const ctx = cue.context;
    let first: number | undefined;
    let scheduled = -1;
    const tails = new Set<ReturnType<typeof strikeMembrane>>();
    function tick() {
      const {bpm, clock, paused} = transport.current;
      if (paused || ctx.state !== "running") return;
      const origin = clock(ctx), beat = 60 / bpm, now = ctx.currentTime;
      if (first === undefined) {
        const length = entryCycle.current;
        first = Math.max(0, Math.ceil(((cue.beginsAt - origin) / beat - .00001) / length)) * length;
      }
      const elapsed = (now - origin) / beat - first;
      setHit(elapsed < 0 ? 0 : 1 + Math.floor(elapsed / 8));
      const half = Math.floor((elapsed + .04 / beat) / 4);
      if (half < 0 || half <= scheduled) return;
      const at = origin + (first + 4 * half) * beat;
      scheduled = half;
      if (now - at > .12) return;
      for (const tail of tails) if (now - tail.time > 1.5) tails.delete(tail);
      tails.add(strikeMembrane(output, 42, half % 2 === 0 ? 1 : .16, true, Math.max(now, at)));
    }
    tick();
    const timer = window.setInterval(tick, 15);
    return () => { window.clearInterval(timer); for (const tail of tails) tail.close(); };
  }, [cue, output]);

  const count = hit ? (hit - 1) % 8 + 1 : 0;
  return <div className="number-study" data-count={count} aria-label="Ensayo numerológico de Cieslik">
    <style>{`
      .number-study { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none;
        color:#fff2d7; background:radial-gradient(ellipse at center,#241a2e,#100d19 72%);
        font:400 min(8cqw,19cqh)/1 Georgia,serif; font-variant-numeric:lining-nums tabular-nums; }
      .study-line { display:grid; grid-template-columns:repeat(8,1fr) 1.05em; width:88%; align-items:center; text-align:center; position:relative; }
      .study-digit { position:relative; }
      .study-digit[data-hidden=true] { visibility:hidden; }
      .study-digit small { position:absolute; bottom:115%; left:50%; transform:translateX(-50%); color:#e9b670; font-size:.4em; }
      .study-brace { position:absolute; left:1%; right:calc(1.05em + 1%); bottom:120%; height:.22em;
        border:solid #e8b77b; border-width:0 .025em .025em; border-radius:0 0 .18em .18em; }
      .study-brace::after { content:""; position:absolute; left:50%; bottom:0; width:.12em; height:.12em;
        border:solid #e8b77b; border-width:.025em .025em 0 0; transform:translate(-50%,50%) rotate(-45deg); background:#22192b; }
      .study-brace b { position:absolute; bottom:.09em; left:50%; transform:translateX(-50%); font-size:.62em; font-weight:400; color:#e8b77b; }
      .study-separator { position:relative; height:1em; color:#e8b77b; display:grid; place-items:center; }
      .study-separator i { position:absolute; height:.94em; width:.045em; background:currentColor; transition:transform .5s ease; }
      .study-separator span { font-size:.77em; transform:translateY(-1.15em); transition:transform .5s ease; }
      .study-separator[data-empty=true] i { transform:rotate(32deg); }
      .study-separator[data-empty=true] span { transform:translateY(0); }
      @media(prefers-reduced-motion:reduce){.study-separator i,.study-separator span {transition:none;}}
    `}</style>
    <div className="study-line">
      {Array.from({length:8}, (_, index) => <span className="study-digit" key={index} data-hidden={index >= count}>
        {index + 1}{index + 1 === count && count < 8 && <small>+1</small>}
      </span>)}
      {count === 8 && <div className="study-brace"><b>9</b></div>}
      {hit >= 8 && <div className="study-separator" data-empty={count !== 8} aria-label={count === 8 ? "Cero sobre la barra" : "Conjunto vacío"}><i/><span>0</span></div>}
    </div>
  </div>;
}
