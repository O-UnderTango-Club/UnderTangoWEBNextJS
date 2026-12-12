import {HOSTED_BALLOT} from "./coda-ballot";
import type {useHostedBallot} from "./coda-host";
import {StimulusBar} from "./stimulus-bar";
import {useCodaInstrument} from "./coda-audio";
import {SHOW_SCORE,displaySceneNumber} from "./show-score";
import type {PerformanceInput} from "./performance-notes";
import {ShowReprise} from "./show-reprise";

const credits:Partial<Record<number,readonly [string,string]>>={
  105:["Dirección e interpretación","Pablo Cieslik"],
  106:["Producción","Ø UnderTango Club"],
  107:["Gracias por recibirnos","Silicon Misiones / Festival Multiversos"],
  108:["A quienes escucharon y eligieron","Gracias"],
};
const css=[
  ".coda-stage{position:relative;grid-row:1;width:100%;height:100%;min-height:0;overflow:hidden;isolation:isolate;background:#050813;}",
  ".zero-stage:has(>.coda-stage) .zero-scene-number{color:#f2f5fc;}",
  ".coda-local-ballot{position:absolute;right:5%;bottom:8%;z-index:6;background:#f1eee7;color:#161f2d;padding:.7rem .9rem;border-radius:4px;font:600 1rem system-ui,sans-serif;}",
  ".coda-credit-front{position:absolute;inset:auto 6% 10%;z-index:24;display:grid;justify-items:center;gap:.7rem;text-align:center;color:#fff8eb;pointer-events:none;text-shadow:0 2px 4px #01040c,0 0 18px #01040c,0 5px 27px #01040c;}",
  ".coda-credit-front::before{content:'';position:absolute;inset:-40% -8%;z-index:-1;background:radial-gradient(ellipse,#040915eb,#0409159e 51%,transparent 77%);}",
  ".coda-credit-front h2{margin:0;max-width:21ch;line-height:1.05;font-size:clamp(1.65rem,5.5vw,5.8rem);font-weight:450;text-wrap:balance;}",
  ".coda-credit-front small{color:#a9ddfb;font:600 clamp(.8rem,1.65vw,1.5rem)/1.25 system-ui,sans-serif;}",
].join("");

export function CodaCredits({scene}:{scene:number}) {
  if(displaySceneNumber(scene)<104)return null;
  const credit=credits[scene];
  return <div className="coda-credit-front" data-coda-credit={displaySceneNumber(scene)}>
    {credit && <small>{credit[0]}</small>}
    <h2>{credit?.[1]??SHOW_SCORE.find(cue=>cue.number===scene)?.title}</h2>
  </div>;
}

type Props={ballot:ReturnType<typeof useHostedBallot>;scene:number;clock:AudioContext;beginsAt:number;duration:number;
  output:GainNode|null;scoreOutput:GainNode|null;paused:boolean;routing:{current:PerformanceInput|null};};
export function CodaProjection({ballot,scene,clock,beginsAt,duration,output,scoreOutput,paused,routing}:Props) {
  useCodaInstrument(scene,ballot.atmosphere,output,scoreOutput,paused,routing);
  const localVote=!HOSTED_BALLOT && (scene===92||scene===96) && ballot.session;
  return <div className="coda-stage" data-scene={scene} data-color={ballot.atmosphere.color}
    data-sound={ballot.atmosphere.sound} data-groove={ballot.atmosphere.groove}>
    <style>{css}</style>
    <ShowReprise scene={displaySceneNumber(scene)} clock={clock} beginsAt={beginsAt} duration={duration} paused={paused}/>
    <StimulusBar scene={scene} paused={paused}/>
    {localVote && <a href={"#votar?s="+encodeURIComponent(localVote)+"&rondas=2"} className="coda-local-ballot" target="_blank"
      rel="noopener" data-qr-kind="vote">Votar en esta PC ↗</a>}
  </div>;
}
