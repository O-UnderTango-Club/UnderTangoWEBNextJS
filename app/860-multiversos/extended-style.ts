export const EXTENDED_STYLE = `
  .piano-voice-slots { position:absolute; z-index:5; left:50%; bottom:5%; transform:translateX(-50%); display:flex; gap:.4rem; margin:0; padding:0; list-style:none; pointer-events:none }
  .piano-voice-slots li { display:grid; place-items:center; box-sizing:border-box; width:clamp(2rem,6vw,3.5rem); height:2rem; background:#0b1523cc; color:#8af2c5; border-bottom:2px solid currentColor; border-radius:.25rem; font:600 1rem system-ui }
  .piano-voice-slots li:nth-child(2){color:#83afff} .piano-voice-slots li:nth-child(3){color:#ffbd76} .piano-voice-slots li:nth-child(4){color:#d5e2ef}
  .voice-loop-strip { display:flex; flex-wrap:wrap; align-items:center; gap:.3rem .65rem; padding:.4rem .65rem; border-bottom:1px solid #534b60; color:#f4f0f7; }
  .voice-loop-strip output { color:#d5c2ed; font-variant-numeric:tabular-nums; }
  .voice-loop-strip small { max-width:16rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .zero-stage[data-extended-dark] .zero-scene-number { color: #eee9fa; }
  .extended-instrument { width: min(95%, 1120px); padding-top: min(clamp(26px, 6dvh, 56px), 8cqh); }
  .extended-instrument:has(> .number-prologue) {
    width:92%; padding-top:min(9cqh,3.5rem); display:grid; align-content:center; gap:2.4cqh;
  }
  .number-prologue { margin:0 auto; width:min(100%,88ch); color:#f5efdf; }
  .number-prologue > div { display:grid; grid-template-columns:3.55em 1fr; align-items:baseline;
    gap:.65em; padding:.28em 0; border-top:1px solid #75665a;
    font:400 min(3.5cqw,4.9cqh,2.45rem)/1.18 Georgia,serif; }
  .number-prologue dt { text-align:right; font-variant-numeric:lining-nums tabular-nums; color:#e8bd88; }
  .number-prologue dd { margin:0; text-wrap:pretty; }
  .number-prologue > div:last-child dd { color:#ffdfaf; }
  .number-prologue + .extended-cubes { width:min(100%,78cqh); justify-self:center; }
  .number-prologue + .extended-cubes .extended-cube-space { height:15cqh; }
  .number-prologue + .extended-cubes .extended-cube { --cube-depth:min(53cqi,8cqh); }
  @container scene-display (max-width:34rem) {
    .number-prologue > div { font-size:min(4.25cqw,4.65cqh); }
  }
  .extended-cubes { position: relative; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(.4rem, 1.1vw, 1rem); }
  .extended-instrument:is([data-extended-scene="31"],[data-extended-scene="45"]) .extended-cubes { display:none; }
  .zero-stage:has(.voluntad-sequence,.type-projection) { background:#080810 !important; }
  .voluntad-sequence { position:absolute; inset:0; }
  .voluntad-sequence > .trailer-visual { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
  .voluntad-sequence > .trailer-visual[data-ready=false] { visibility:hidden; }
  .voluntad-sequence > .trailer-visual[data-ready=true] { animation:voluntad-reveal .45s ease-out both; }
  .zero-stage:has(.voluntad-sequence) .zero-scene-number { color:#efeff9; }
  @keyframes voluntad-reveal { from { opacity:0; } to { opacity:1; } }
  @media (prefers-reduced-motion:reduce) { .voluntad-sequence > .trailer-visual[data-ready=true] { animation:none; } }
  .type-projection { grid-row:1; display:block; width:100%; height:100%; min-width:0; min-height:0; background:#08090c; }
  .zero-stage > .type-projection[data-front-title=true] {position:absolute;inset:0;z-index:7;pointer-events:none;background:transparent;}
  .zero-stage:has(>.type-projection[data-midi-field]) { background:#050711 !important; }
  .voluntad-stage { position:relative; grid-row:1; width:100%; height:100%; display:grid; place-items:center; container-type:size; }
  .voluntad-poster { --pulse:0; --strike:0; --tone:0deg; display:block; position:relative; width:min(100cqw,89.17cqh); aspect-ratio:593 / 665; overflow:hidden; border:0; padding:0;
    background:linear-gradient(to right,#181818 0 2.1%,#000 2.1% 100%); cursor:crosshair; touch-action:none; }
  .voluntad-art { position:absolute; inset:0 0 auto; display:block;
    clip-path:polygon(0 0,100% 0,100% 100%,0 100%,0 29.9%,79.7% 29.9%,79.7% 27.35%,0 27.35%); }
  .voluntad-poster img { width:100%; height:auto; display:block; pointer-events:none; }
  .voluntad-poster .voluntad-resonance { position:absolute; inset:0; clip-path:polygon(0 88%, 0 69%, 8% 43%, 22% 33%, 72% 30%, 88% 4%, 100% 4%, 100% 64%, 90% 83%, 65% 87%);
    opacity:var(--pulse); mix-blend-mode:screen; filter:brightness(1.5) hue-rotate(var(--tone)); transform:translate(calc(var(--strike) * 1.2%),calc(var(--strike) * -0.8%)); }
  .voluntad-retry { position:absolute; z-index:3; top:.5rem; right:.5rem; }
  .audience-projection { position:absolute; inset:0; z-index:2; overflow:hidden; pointer-events:none; opacity:0; }
  .audience-projection[data-live=true] { opacity:.36; animation:cameraFade .45s ease both; }
  .audience-projection[data-interacting=true] { mix-blend-mode:screen; }
  .audience-projection:is([data-treatment=square],[data-treatment=hachi],[data-treatment=wind],[data-treatment=sequence])[data-live=true] { opacity:1; mix-blend-mode:normal; }
  .audience-projection:is([data-treatment=square],[data-treatment=hachi],[data-treatment=wind],[data-treatment=sequence]) video { opacity:0; }
  .audience-projection:is([data-treatment=square],[data-treatment=hachi],[data-treatment=wind],[data-treatment=sequence]) canvas { mix-blend-mode:normal; }
  .zero-stage:has(.audience-projection:is([data-treatment=hachi],[data-treatment=wind])[data-live=true]) .live-set-heading {
    top:auto;bottom:clamp(.7rem,3%,2rem);left:clamp(.7rem,3%,2rem);font-size:clamp(.86rem,1.55cqw,1.45rem);
    text-shadow:0 1px 5px #000,0 1px 12px #000;pointer-events:none;
  }
  @keyframes cameraFade { from { opacity:0; } }
  .audience-projection video,.audience-projection canvas { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }
  .audience-projection canvas { mix-blend-mode:screen; }
  .audience-projection[data-treatment=ascii][data-live=true] { opacity:.56; }
  .audience-projection[data-treatment=ascii] video { opacity:0; }
  .zero-stage:has(.coda-qr) > :is(.audience-projection,.av-layer) {
    mask-image:linear-gradient(to right,#000 38%,transparent 49%);
  }
  .camera-settings { margin:0 0 .55rem; font-size:.8rem; }
  .camera-settings summary { cursor:pointer; color:#dce6ff; }
  .camera-settings label { display:grid; gap:.28rem; margin:.45rem 0; }
  .camera-settings label > span { display:flex; justify-content:space-between; gap:.35rem; }
  .camera-settings label > span > span { color:#c0d7ff; font-variant-numeric:tabular-nums; }
  .camera-settings select { min-height:2rem; border:1px solid #59647a; border-radius:.32rem; background:#1e2638; color:#f2f5ff; }
  .camera-settings input { width:100%; accent-color:#adc4ff; margin:0; }
  .projection-whiteboard { position:absolute; inset:0; width:100%; height:100%; z-index:5; cursor:crosshair; touch-action:none; }
  .projection-whiteboard[hidden] { display:none; }
  .piano-notation {
    position:absolute; z-index:6; bottom:4%; right:3%; margin:0; padding:0; list-style:none; pointer-events:none;
    display:flex; flex-direction:column-reverse; align-items:flex-end; gap:.11em;
    font:750 min(10cqh,10cqw,5.5rem,calc(68cqh / var(--piano-note-count))) / 1 system-ui,sans-serif;
    font-variant-numeric:tabular-nums;
  }
  .piano-notation li {
    display:grid; justify-items:end; gap:.05em; padding:.045em .18em;
    border-radius:.1em; background:#111621ee; color:#fff;
  }
  .piano-notation span { white-space:nowrap; }
  .piano-notation li[data-bass=true] { color:#ffe7ae; background:#232220f5; }
  .piano-notation small { color:inherit; opacity:.85; margin-left:.16em; font-size:.37em; }
  .piano-notation em { font:650 .2em/1.1 system-ui,sans-serif; }
  .zero-stage[data-piano-notation=true] :is(.coda-copy,.coda-invite) { right:clamp(4.7rem,24cqw,11.5rem); }
  @media (prefers-reduced-motion:reduce) { .audience-projection[data-live=true] { animation:none; } }
  @media (prefers-reduced-motion:reduce) { .voluntad-poster .voluntad-resonance { transform:none; } }
  .extended-generative {display:block;width:100%;height:min(48dvh,460px,80cqh);background:#fff;}
  .extended-generative[data-overlap] {height:min(67dvh,590px,74cqh);background:#09091a;}
  .extended-track {
    container-type: inline-size; min-width: 0; display: grid; grid-template-rows: auto auto auto; justify-items: stretch;
    padding: .38rem; color: #332a45; border: 1px solid #dad4e3; border-radius: 6px;
  }
  .extended-track[data-selected=true] { border-color: #9982c6; }
  .extended-track-select {
    justify-self: center; min-height: 30px; padding: .25rem .6rem; border: 1px solid transparent; border-radius: 4px;
    background: transparent; color: inherit; font: 500 .75rem/1 system-ui, sans-serif; cursor: pointer;
  }
  .extended-track-select[aria-pressed=true] { background: #eae2f9; color: #473178; }
  .extended-cube-space { position: relative; min-width: 0; height: min(clamp(112px, 34dvh, 300px), 40cqh); }
  .extended-cube-space .extended-cube {
    --cube-depth: min(61cqi, 20dvh, 21cqh, 178px); --cube-color: 1;
    width: var(--cube-depth); height: var(--cube-depth); top: 50%; left: 50%;
    transform: rotateX(-35.26439deg) rotateY(-45deg);
  }
  .extended-cube .zero-note-hz { font-size: clamp(.48rem, 4.6cqi, .9rem); }
  .extended-cube[data-folding] .zero-cube-face { gap: clamp(1px, 1.4cqi, 4px); padding: clamp(1px, 1.8cqi, 5px); }
  .extended-instrument .extended-loop-timeline {
    --loop-beat-width: clamp(4.9rem, 8vw, 7.5rem); --loop-playhead: 25%; --loop-ruler-height: 1.25rem;
    grid-row: auto; width: 100%; height: min(clamp(92px, 17dvh, 146px), 30cqh); margin: 0;
  }
  .extended-instrument .zero-loop-readout { gap: .3rem; padding: .34rem .4rem; font-size: .68rem; }
  .extended-instrument .zero-loop-readout > div { gap: .21rem; }
  .extended-instrument .zero-loop-card { gap: .28rem; padding-inline: .35rem; font-size: .65rem; }
  .extended-instrument .zero-loop-pitches span { font-size: .58rem; }
  .extended-manual-strip {
    width: min(100%, 720px); height: min(clamp(92px, 17dvh, 146px), 30cqh); margin: min(.65rem, 2cqh) auto 0;
    display: grid; place-items: center; color: #e9dbfa; font: .85rem/1.25 system-ui, sans-serif; text-align: center;
  }
  .zero-stage[data-extended-dark] .extended-track { color: #e5daff; border-color: #4c395f; background: #1b142b; }
  .zero-stage[data-extended-dark] .extended-track[data-selected=true] { border-color: #9a76d3; }
  .zero-stage[data-extended-dark] .extended-track-select[aria-pressed=true] { background: #4b3468; color: #f4e9ff; }
  .extended-effect-caption { margin: min(.7rem, 2cqh) 0 0; color: #e9dbfa; font: 400 min(clamp(1.3rem, 3vw, 2.35rem), 8cqh)/1.15 Georgia, serif; text-align: center; }
  .extended-settings { margin: .65rem 0; color: #e5e9f9; font: .77rem/1.4 system-ui, sans-serif; }
  .extended-settings > label:not(.extended-midi-split) { display: flex; justify-content: space-between; gap: .35rem; }
  .extended-settings select {
    width: 100%; min-height: 35px; margin-top: .3rem; padding-inline: .35rem; border: 1px solid #626c83; border-radius: 5px;
    background: #202533; color: #f2f3f7; font: inherit; color-scheme: dark;
  }
  .extended-settings .zero-loop-options select { margin-top: 0; }
  .extended-midi-split { display: flex; align-items: flex-start; gap: .3rem; margin-top: .45rem; }
  .extended-keys { margin: .5rem 0; color: #ccd3e7; }
  .extended-fractal, .extended-tuning, .extended-timbre-cue { position: absolute; inset: 0; display: grid; place-items: center; }
  .extended-fractal, .extended-tuning { background: radial-gradient(ellipse at 50% 44%, #26173a, #11101b 69%); color: #f0e8fb; }
  .extended-fractal canvas { position: absolute; width: 100%; height: 100%; }
  .extended-condition { position: absolute; bottom: 6%; width: min(88%, 620px); text-align: center; opacity: var(--extended-reveal, 0); }
  .extended-condition p { margin: 0 0 .38rem; font: 500 clamp(.73rem, 1.5vw, 1.1rem)/1 system-ui, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: #d9b9fd; }
  .extended-condition h2 { margin: 0 0 .48rem; font: 400 clamp(1.62rem, 4.1vw, 3.8rem)/1.07 Georgia, serif; }
  .extended-condition span { color: #d9d0ec; font-size: clamp(.75rem, 1.58vw, 1.12rem); }
  .extended-tuning-orbit {
    position: absolute; width: clamp(105px, 26vw, 290px); aspect-ratio: 1; top: 50%; translate: -50% -50%; border: 1px solid #8870a3;
    border-radius: 50%; background: radial-gradient(circle, transparent 31%, #c393dc37 32% 32.7%, transparent 33% 63%, #c393dc45 64% 64.8%, transparent 65%);
    opacity: .55;
  }
  .extended-orbit-left { left: 24%; }
  .extended-orbit-right { left: 76%; border-color: #86bbc5; filter: hue-rotate(260deg); }
  .extended-bach {
    z-index: 1; position: absolute; top: 13%; left: 50%; translate: -50% 0; width: min(39%, 245px, 33dvh, 40cqh); margin: 0;
    text-align: center; opacity: var(--bach-visibility, 0); pointer-events: none;
  }
  .extended-bach img { width: 100%; max-height: 52cqh; object-fit: contain; border-radius: 2px; box-shadow: 0 0 35px #dfb4ff96; }
  .extended-bach figcaption { margin-top: .32rem; color: #eee4fb; font: .65rem/1.2 system-ui, sans-serif; }
  .extended-tuning-bridge {
    z-index: 2; position: relative; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
    width: min(91%, 840px); gap: clamp(.45rem, 2.4vw, 1.9rem); text-align: center;
  }
  .extended-tuning-bridge::before {
    content: ""; position: absolute; inset-inline: 14%; top: calc(100% + .68rem); height: 2px; background: #e4c0ff;
    box-shadow: 0 0 13px #e5c1ff; transform-origin: left; transform: scaleX(var(--extended-reveal, 0));
  }
  .extended-tuning-bridge > div { position: relative; padding: .5rem .4rem; background: #241735; }
  .extended-tuning-bridge h2 { margin: 0; font: 400 clamp(.95rem, 2.6vw, 2.6rem)/1.05 Georgia, serif; }
  .extended-tuning-bridge p { margin: .3rem 0 0; font: 400 clamp(.66rem, 1.35vw, .95rem)/1.2 system-ui, sans-serif; color: #dbcde9; }
  .extended-tuning-bridge .extended-a4 {
    display: grid; gap: .15rem; padding: .46rem .65rem; border: 1px solid #9574bc; border-radius: 4px;
    color: #f5e4ff; font: 500 clamp(.68rem, 1.42vw, .99rem)/1.1 system-ui, sans-serif;
  }
  .rubik-caption,.extended-timbre-cue { position:absolute; inset:0; z-index:1; display:grid; place-items:center; background:rgba(12,14,22,.67); pointer-events:none; }
  .rubik-caption { background:transparent; }
  .rubik-caption .number-prologue { box-sizing:border-box; width:fit-content; max-width:min(88%,88ch); padding:.65em 1em; background:rgba(12,14,22,.76); }
  .extended-timbre-cue { background: transparent; }
  .extended-timbre-cue p { margin: 0; padding: .18em .48em; background: rgba(12,14,22,.78); text-align: center; font: 400 clamp(1.65rem, 4.7vw, 4.3rem)/1.12 Georgia, serif; color: #fff5df; }
  @media (max-width: 760px) {
    .extended-cubes { grid-template-columns: none; grid-auto-columns: min(79%, 350px); grid-auto-flow: column; overflow-x: auto; scroll-snap-type: x mandatory; }
    .extended-track { scroll-snap-align: center; }
    .extended-instrument { padding-top: min(7dvh, 38px, 8cqh); }
    .extended-cube-space { height: min(clamp(96px, 28dvh, 229px), 40cqh); }
    .extended-cube-space .extended-cube { --cube-depth: min(61cqi, 16.2dvh, 21cqh, 154px); }
    .extended-instrument .extended-loop-timeline, .extended-manual-strip { height: min(clamp(77px, 13dvh, 112px), 30cqh); }
    .extended-condition { bottom: 5%; }
    .extended-bach { top: 11%; }
  }
`;
