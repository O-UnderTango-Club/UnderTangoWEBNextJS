import {SHOW_SCORE,displaySceneNumber} from "../860-multiversos/show-score";
import {ShowReprise} from "./show-reprise";

const credits:Partial<Record<number,readonly [string,string]>>={
  105:["Dirección e interpretación","Pablo Cieslik"],
  106:["Producción","Ø UnderTango Club"],
  107:["Gracias por recibirnos","Silicon Misiones / Festival Multiversos"],
  108:["A quienes hicieron esta obra con nosotros","Gracias"],
};
const css=[
  ".coda-stage{position:relative;grid-row:1;width:100%;height:100%;min-height:0;overflow:hidden;isolation:isolate;background:#050813;}",
  ".zero-stage:has(>.coda-stage) .zero-scene-number{color:#f2f5fc;}",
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

type Props={scene:number;clock:AudioContext;beginsAt:number;duration:number;paused:boolean};
export function CodaProjection({scene,clock,beginsAt,duration,paused}:Props) {
  return <div className="coda-stage" data-scene={scene}>
    <style>{css}</style>
    <ShowReprise scene={displaySceneNumber(scene)} clock={clock} beginsAt={beginsAt} duration={duration} paused={paused}/>
  </div>;
}
