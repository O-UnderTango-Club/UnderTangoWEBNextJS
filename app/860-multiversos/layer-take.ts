import { TIMBRE_NAMES, type TimbreScene } from "./extended-scenes";

import {ritualLayer} from "./ritual-patterns";
import {TEMPERAMENT_SCENE} from "./show-score";

import { FIRST_LAYER_SCENE, LAST_LAYER_SCENE, LAYERS, LAYER_SCENE_NAMES } from "./loop-layers";
export { LAYERS } from "./loop-layers";

type LayerScene = keyof typeof LAYER_SCENE_NAMES;
export function isLayer(scene: number | null): scene is LayerScene {
  return scene !== null && scene >= FIRST_LAYER_SCENE && scene <= LAST_LAYER_SCENE;
}
export function isManualLayer(scene:number|null): scene is number {return scene!==null && scene>=18 && scene<=TEMPERAMENT_SCENE;}
export function hasScoredTake(scene:number|null): scene is LayerScene { return isLayer(scene); }
export function takeSlot(scene: number) { return isLayer(scene) ? scene - FIRST_LAYER_SCENE : (scene - 19 + 9) % 9; }
export function takeName(scene: number, slot = takeSlot(scene)) {
  return isLayer(scene) ? LAYERS[slot].name : ritualLayer(scene)?.name ??
    (scene === 18 ? "Cubos · 111 Hz" : TIMBRE_NAMES[scene as TimbreScene] ?? "El timbre");
}
export function nextTakeBeat(elapsed:number) {
  // The complete count starts at beat 12 and the take at beat 16 (zero-based).
  return 16 * Math.max(1, Math.ceil((elapsed + 4) / 16));
}
export type LayerPlan = {scene:number;slot:number;startBeat:number;base:number;beat:number;meter:number;bars:number};

export function countLayer(ctx:AudioContext, speakers:AudioNode, plan:LayerPlan) {
  const layer=LAYERS[plan.slot], notes:OscillatorNode[]=[];
  for(let i=0;i<plan.meter;i++){
    const when=plan.base-(plan.meter-i)*plan.beat;
    const at=Math.max(ctx.currentTime,when), end=when+Math.min(plan.beat*.34,.15);
    if(end<=at+.004)continue;
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=layer.wave;
    const interval=i===0 ? 1.5 : 1;
    if (plan.scene<TEMPERAMENT_SCENE) osc.frequency.setValueAtTime(i===0?333:222,at);
    else {
      osc.frequency.setValueAtTime(layer.pitch*interval,at);
      osc.frequency.exponentialRampToValueAtTime(layer.pitch*interval*(plan.slot===0?.42:.94),end);
    }
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(i===0?.115:.075,at+.003);
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(gain).connect(speakers);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    osc.start(at);osc.stop(end);notes.push(osc);
  }
  return ()=>{for(const osc of notes)try{osc.stop();}catch{/* already ended */}};
}

// Play the first recorded frame on the downbeat, while the recorder delivers its buffer to the UI.
export function firstRepeat(ctx:AudioContext, take:AudioNode, master:AudioNode, base:number, cycle:number, volume:number) {
  const window=ctx.createGain(), delay=ctx.createDelay(cycle), level=ctx.createGain();
  window.gain.value=0;window.gain.setValueAtTime(1,base);window.gain.setValueAtTime(0,base+cycle);
  delay.delayTime.value=cycle;level.gain.value=volume;
  take.connect(window).connect(delay).connect(level).connect(master);
  let disposed=false;
  function stop(){if(disposed)return;disposed=true;window.disconnect();delay.disconnect();level.disconnect();}
  return {stop, handoff(){
    level.gain.setTargetAtTime(0,ctx.currentTime,.006);
    globalThis.setTimeout(stop,45);
  }};
}
