import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {hasReferenceVisual, ReferenceVisual} from "./reference-visuals";
import { useTempo } from "./tempo";
import { hasInterludeCharge, InterludeCharge } from "./interlude-charge";
import { InterludeWeave } from "./interlude-weave";
import { PreludeSphere } from "../860-multiversos/prelude-sphere";
import { FilmCubeGrid } from "./film-cube-grid";
import { TrailerVisual, TRAILER_VISUAL_CUE, treatmentForScene } from "./trailer-visual";
import { keyboardGesture } from "../860-multiversos/midi-projection";
import { FUTURIST_CONTACT_CUE, FUTURIST_FILM_CUE, FUTURIST_PRELUDE_CUE, FUTURIST_TRANSITION_SECONDS, isAnimationOnlyCue } from "../860-multiversos/show-score";
import { ResonantVisuals } from "../860-multiversos/resonant-visuals";
import { BlueLightThreads } from "./blue-light-threads";
import { useProjectionSignals } from "./projection-signals";
import { FoldProjection } from "./fold-projection";
import { drawStitchedHand } from "./stitched-hand";
import { ReactiveStudy, studyForScene } from "./reactive-studies";
import { drawPaper } from "./bandoneon-paper";
import { drawFlower } from "../860-multiversos/strings-flower";
import { createCobaltProjection } from "./cobalt-projection";
import { drawStarPair } from "../860-multiversos/star-pair";
import { drawFourPoles } from "./four-poles";
import { StimulusBar } from "./stimulus-bar";
import { LAYERS } from "../860-multiversos/layer-take";
import {isPlayedPercussionScene,percussionStep} from "../860-multiversos/score-percussion";

type MeterRef = {current: AnalyserNode | null};
type LiveSetProps = {
  hand?:boolean;
  paper?:boolean;
  flower?:boolean;
  tunnel?:boolean;
  folds?:boolean;
  starPair?:boolean;
  fourPoles?:boolean;
  filmLayer: ReactNode;
  trailerSampleOutput: AudioNode | null;
  loopDrawing: ReactNode;
  cue: {context:AudioContext;beginsAt:number}|null;
  seconds: number;
  scene: number;
  title: string;
  analyser: MeterRef;
  studyOutput: AudioNode | null;
  preludeSeconds: number;
  pulseClock: (context: AudioContext) => number;
  paused: boolean;
  meter: number;
  bars: number;
  bpm: number;
  position: number;
  recording: boolean;
  waiting: boolean;
  countIn: number | null;
  slot: number | null;
  takeStatus: string;
  room: boolean;
};

const COBALT_SCENE = 79; // Ensamble psy, escena 78 visible.
const METAL_RELIEF_SCENE = 75; // Percusión metálica, escena 73 visible.
const reliefTurn = 2*Math.PI;
type ReliefFrame = {time:number; rms:number; attack:number; frequency:number};

function drawMetalRelief(ctx:CanvasRenderingContext2D,w:number,h:number,f:ReliefFrame,energy:number,reduced:boolean) {
  const motion = reduced ? 0 : f.time;
  const span = Math.hypot(w,h)*.81;
  const cast = Math.min(1,w/h);
  const focalX = w*.5 + Math.sin(motion*.31)*w*.045;
  const focalY = h*.49 + Math.sin(motion*.27)*h*.045;
  const hit = Math.max(0,Math.min(1,f.attack));
  const pitch = f.frequency>0 ? Math.max(-2,Math.min(2,Math.log2(f.frequency/220))) : 0;
  const cycles = motion*.63;
  const travel = cycles % 1;
  const sectors = 19, levels = 12, slice = reliefTurn/sectors;
  ctx.clearRect(0,0,w,h);
  const shade = ctx.createRadialGradient(focalX,focalY,0,focalX,focalY,span*.95);
  shade.addColorStop(0,"#030408f5");
  shade.addColorStop(.48,"#070a13e8");
  shade.addColorStop(1,"#10121be0");
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.translate(focalX,focalY);
  ctx.lineJoin="round";
  const ry=(r:number)=>r*(.86+.36*(1-cast));
  const point=(r:number,a:number)=>[r*Math.cos(a),ry(r)*Math.sin(a)] as const;
  for(let ring=0;ring<levels;ring++){
    const index=ring+travel;
    const radius=span*.045*Math.exp(index*.305);
    if(radius>span*1.6) continue;
    const outside=radius*1.167, inside=radius*.865;
    const drift=motion*.11 + index*.165 + (reduced?0:hit*pitch*.036);
    const mist=Math.min(1,index*.34)*Math.min(1,(levels-index)*.9);
    const contrast=mist*(.45+.25*energy);
    ctx.lineWidth=.65+Math.min(1,radius/span)*.95;
    ctx.strokeStyle=`rgba(198,220,241,${contrast*.65})`;
    ctx.beginPath();
    for(let cell=0;cell<sectors;cell++){
      const a=cell*slice+drift, gap=slice*.042;
      const lo=a-slice*.5+gap, hi=a+slice*.5-gap;
      const corners=[point(inside,lo+.07),point(outside,lo-.045),point(outside,hi-.045),point(inside,hi+.07)];
      const first=corners[0], last=corners[3];
      ctx.moveTo((first[0]+last[0])*.5,(first[1]+last[1])*.5);
      for(let i=0;i<4;i++){
        const c=corners[i],next=corners[(i+1)%4];
        ctx.quadraticCurveTo(c[0],c[1],(c[0]+next[0])*.5,(c[1]+next[1])*.5);
      }
      ctx.closePath();
    }
    ctx.stroke();

    for(let cell=0;cell<sectors;cell++){
      const a=cell*slice+drift;
      const [x,y]=point(radius,a);
      if(Math.abs(x)>w*.81 || Math.abs(y)>h*.78) continue;
      const wave=.5+.5*Math.sin(a*3.02-index*.73+motion*2.1);
      const swell=.5+.5*Math.sin(a*2.86+motion*1.35+index*.55);
      const depth=radius*(.064+.07*wave+energy*(.031+.048*swell)+(reduced?0:hit*.043*wave));
      const body=Math.max(1.25,radius*(.049+.013*swell));
      const layers=radius<span*.15 ? 3 : 5;
      const tangentX=-Math.sin(a),tangentY=Math.cos(a);
      const tilt=(swell-.48)*depth*.56;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(a+.12*Math.sin(a+motion*.53));
      for(let level=0;level<layers;level++){
        const t=level/(layers-1);
        const inset=t*depth;
        const width=body*(.79+.45*t),height=body*(.70+.19*t);
        const marker=(cell+(ring-Math.floor(cycles))*3)%11===0 && level===layers-1;
        ctx.globalAlpha=Math.min(.92,contrast*(.64+.59*t)+hit*.12*wave*mist);
        ctx.strokeStyle=marker ? "#c1e5ff" : t>.65 ? "#f4f6ff" : "#a1adbf";
        ctx.lineWidth=.55+Math.min(1.35,radius/span*1.6);
        ctx.beginPath();
        ctx.roundRect(-inset-width*.5,(t*t*tilt)*(tangentX+tangentY*.35)-height*.5,width,height,Math.min(width,height)*.19);
        ctx.stroke();
        if(marker && radius>span*.26){
          ctx.globalAlpha*=.54;
          ctx.beginPath();
          ctx.roundRect(-inset-width*.23,(t*t*tilt)*(tangentX+tangentY*.35)-height*.23,width*.46,height*.46,width*.09);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

const PRISM_DISC_SCENE = 72; // 71 visible · Contratiempo.

function drawPrismDisc(
  ctx:CanvasRenderingContext2D,w:number,h:number,f:ReliefFrame,body:number,impulse:number,reduced:boolean,
) {
  const t=reduced ? 0 : f.time;
  const size=Math.min(w,h), radius=size*(.385+.021*body);
  const turn=Math.PI*2, tilt=.14+.25*(.5+.5*Math.sin(t*.39));
  const pitch=Number.isFinite(f.frequency) && f.frequency>0 ? Math.log2(f.frequency/220) : 0;
  const angle=-.1+.14*Math.sin(t*.30);
  const cx=w*.5, cy=h*.47;
  const project=(r:number,a:number)=>{
    const wave=Math.sin(r*20-t*3.6)*impulse*.043*(reduced ? 0 : 1);
    const bend=1+.095*Math.cos(4*a)*Math.pow(1-r,1.2);
    const x=Math.cos(a)*(r+wave)*bend, y=Math.sin(a)*(r+wave);
    const depth=.17*(1-r*r);
    return [radius*(x*Math.cos(tilt)+depth*Math.sin(tilt)),radius*y] as const;
  };
  ctx.clearRect(0,0,w,h);
  ctx.save();
  const glow=ctx.createRadialGradient(cx,cy,size*.035,cx,cy,size*.66);
  glow.addColorStop(0,"rgba(29,20,100,.55)");
  glow.addColorStop(.55,"rgba(8,16,57,.57)");
  glow.addColorStop(1,"rgba(2,5,18,.12)");
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.translate(cx,cy);ctx.rotate(angle);
  const rings=9;
  for(let ring=0;ring<rings;ring++){
    const r0=.09+ring*.10,r1=r0+.093;
    const count=ring<2 ? 12 : ring<5 ? 16 : 20;
    for(let cell=0;cell<count;cell++){
      const step=turn/count, center=cell*step+Math.sin(t*.43+ring*.58)*.08+ring*.027;
      const a=center-step*.49,b=center+step*.49;
      const tip=center+step*(ring%2 ? -.14 : .14);
      const p0=project(r0,a),p1=project(r1,a),p2=project(r1,b),p3=project(r0,b);
      const ridge=project(r0+(r1-r0)*.27,tip);
      const rim=project(r1,tip);
      const progress=.5+.5*Math.cos(ring*.68-t*2.4);
      const highlight=.66+.17*body+.14*impulse*progress;
      const colorShift=Math.max(-25,Math.min(25,pitch*8))+15*Math.sin(t*.38+ring*.23);
      const gradient=ctx.createLinearGradient(ridge[0],ridge[1],rim[0],rim[1]);
      const spectrum=[[0,52,66],[.21,28,58],[.39,344,58],[.59,287,63],[.78,207,63],[1,166,48]];
      for(const [stop,hue,light] of spectrum) {
        gradient.addColorStop(stop,`hsla(${(hue+colorShift+360)%360},91%,${light}%,${highlight})`);
      }
      ctx.beginPath();ctx.moveTo(...p0);ctx.quadraticCurveTo(...rim,...p2);
      ctx.lineTo(...p3);ctx.quadraticCurveTo(...ridge,...p0);ctx.closePath();
      ctx.fillStyle=gradient;ctx.fill();
      ctx.beginPath();ctx.moveTo(...p1);ctx.quadraticCurveTo(...ridge,...p2);
      ctx.lineWidth=Math.max(.45,size*.0012);
      ctx.strokeStyle="rgba(124,209,255,.29)";ctx.stroke();
    }
  }
  for(let layer=0;layer<4;layer++){
    const r=radius*(.093-layer*.017), shift=layer*.18;
    ctx.beginPath();
    for(let n=0;n<4;n++){
      const a=n*Math.PI*.5+shift;const x=r*Math.cos(a),y=r*Math.sin(a);
      if(n)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    ctx.closePath();ctx.lineWidth=Math.max(.75,size*.002);
    ctx.strokeStyle=["#9e75f2","#56d9f0","#ffd57a","#f67cad"][layer];ctx.stroke();
  }
  ctx.restore();
}

const CRYSTAL_BASS_SCENE = 80; // Escena 79 visible · Contrabajo.
const crystalAngles = Array.from({length:6},(_,i)=>[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)] as const);
const crystalCells = [-2,-1,0,1,2].flatMap(q => [-2,-1,0,1,2]
  .filter(r => Math.abs(q+r)<=2).map(r => [q,r] as const));
const crystalPalette = ["#2852b5","#326cc4","#3f9fd8","#84cffa","#4b7cdb","#2d427c"];
const crystalEdges = ["#687cf0","#69ceff","#a0eaed","#a6adfb","#7c53df","#3d68c5"];
type CrystalFrame = ReliefFrame & {low:number;mid:number;high:number};

function drawCrystalBass(
  ctx:CanvasRenderingContext2D,w:number,h:number,f:CrystalFrame,bass:number,key:{note:number;strength:number},reduced:boolean,
) {
  const size=Math.min(w,h), unit=size*(.119+.013*bass);
  const t=reduced ? 0 : f.time;
  const cx=w*.5,cy=h*.48;
  ctx.clearRect(0,0,w,h);ctx.save();
  const light=ctx.createRadialGradient(cx,cy,size*.06,cx,cy,size*.67);
  light.addColorStop(0,"rgba(8,36,87,.85)");
  light.addColorStop(.59,"rgba(5,14,46,.88)");
  light.addColorStop(1,"rgba(3,6,18,.96)");
  ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
  ctx.translate(cx,cy);ctx.rotate(-.14+Math.sin(t*.35)*.19);
  const [qx,rx]=crystalCells[key.note%crystalCells.length];
  for(const [q,r] of crystalCells){
    const ring=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
    const response=key.strength*Math.exp(-1.24*Math.hypot(q-qx,r-rx));
    const x=unit*1.53*q,y=unit*Math.sqrt(3)*(r+q*.5);
    const sweep=.5+.5*Math.cos(t*1.2-ring*.88+q*.1);
    const spread=reduced ? .64+bass*.14 : .36+sweep*.46+bass*.16+response*.13;
    const u=trailClamp((t-(ring===2?1.1:6.2))/(ring===2?5.1:6));
    const sustain=window.b860 && ring && !reduced ? Math.max(response,1-u*u*(3-2*u)):1;
    if(sustain<.008)continue;
    const rad=sustain*unit*(.96+.045*Math.sin(t*.64+ring)+bass*.07);
    const peak=(.70-ring*.10)*(.76+.21*sweep+ .22*response);
    const shape=crystalAngles.map(([u,v])=>[x+u*rad,y+v*rad] as const);
    const inner=crystalAngles.map(([u,v])=>[x+u*rad*.21,y+v*rad*.21] as const);
    ctx.beginPath();
    shape.forEach(([px,py],i)=>i ? ctx.lineTo(px,py) : ctx.moveTo(px,py));
    ctx.closePath();ctx.globalAlpha=.40+peak*.25;
    ctx.lineWidth=Math.max(.65,size*.00145);ctx.strokeStyle="#5499d1";ctx.stroke();
    for(let face=0;face<6;face++){
      const a=shape[face],b=shape[(face+1)%6],start=inner[face],end=inner[(face+1)%6];
      const ox=(a[0]+b[0])*.5,oy=(a[1]+b[1])*.5;
      const noteEdge=(face+key.note)%6===0 ? response : 0;
      const tipX=x+(ox-x)*spread,tipY=y+(oy-y)*spread-size*noteEdge*.08;
      const tint=(face*(ring%2 ? 5 : 1)+3+ring)%6;
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(tipX,tipY);ctx.lineTo(...end);ctx.closePath();
      ctx.globalAlpha=peak*.72;ctx.fillStyle=crystalPalette[tint];ctx.fill();
      ctx.beginPath();ctx.moveTo(...b);ctx.lineTo(tipX,tipY);ctx.lineTo(...start);ctx.closePath();
      ctx.globalAlpha=peak*.46;ctx.fillStyle=crystalPalette[(tint+2)%6];ctx.fill();
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(tipX,tipY);ctx.lineTo(...b);
      ctx.globalAlpha=peak*(.56+f.mid*.30);
      ctx.lineWidth=Math.max(.7,size*(.002+.004*noteEdge));ctx.strokeStyle=noteEdge>.14 ? "#ddfbff" : crystalEdges[tint];ctx.stroke();
      // A narrow spectral seam, not a flash across the projection.
      const seam=(face+ring+12+q-r)%6;
      ctx.beginPath();ctx.moveTo(tipX,tipY);
      ctx.lineTo(a[0]+(b[0]-a[0])*.29,a[1]+(b[1]-a[1])*.29);
      ctx.globalAlpha=(.21+f.high*.32+response*.14)*peak;
      ctx.lineWidth=Math.max(.55,size*.0014);
      ctx.strokeStyle=["#a37aff","#e89ab8","#f6c58c","#7ff6d8","#73bcff","#9281ff"][seam];ctx.stroke();
    }
  }
  ctx.restore();
}

const TRAIL_NETWORK_SCENE = 85; // Escena 84 visible · Arrastre.
const trailNodes = [3,13,11,8,5,1];
const trailClamp=(x:number)=>Math.min(1,Math.max(0,x));
const trailNoise=(i:number)=>{const z=Math.sin(i*91.71+14.317)*43758.5453;return z-Math.floor(z);};

function drawTrailNetwork(
  ctx:CanvasRenderingContext2D,w:number,h:number,f:ReliefFrame,swell:number,age:number,key:number,reduced:boolean,
) {
  const horizon=h*.475, width=w*.86, height=h*.62;
  const size=Math.min(w,h), motion=reduced ? 0 : f.time;
  const morph=Math.sin(motion*.8)*.065;
  ctx.clearRect(0,0,w,h);ctx.save();
  const wash=ctx.createRadialGradient(w*.46,horizon,0,w*.46,horizon,w*.58);
  wash.addColorStop(0,"rgba(46,15,39,.86)");
  wash.addColorStop(.63,"rgba(14,5,20,.82)");
  wash.addColorStop(1,"rgba(5,3,12,.82)");
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  const layers=trailNodes.map((count,layer)=>Array.from({length:count},(_,i)=>{
    const u=count===1 ? .5 : i/(count-1), envelope=layer===0 ? .14 : 1-(layer-1)*.19;
    const breath=1+morph+swell*.085;
    const skew=layer===0 ? 0 : Math.sin(u*Math.PI)*size*.011;
    const sway=Math.sin(motion*.62+layer*.8)*size*.016;
    return {x:w*.065+layer*width/5+skew,y:horizon+(u-.5)*height*envelope*breath+sway};
  }));
  const link=(a:{x:number;y:number},b:{x:number;y:number})=>{ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);};
  ctx.beginPath();
  for(let layer=0;layer<layers.length-1;layer++){
    layers[layer].forEach((a,i)=>layers[layer+1].forEach((b,j)=>{
      if(layer===0 || trailNoise(layer*379+i*43+j*11)<.70)link(a,b);
    }));
  }
  ctx.lineWidth=Math.max(.45,size*.0009);ctx.strokeStyle="rgba(171,127,170,.34)";ctx.stroke();
  const traveling=age>=0&&age<1.7;
  const progress=reduced ? .52 : traveling ? trailClamp(age/1.12) : (motion*.27)%1;
  const base=reduced ? .22+swell*.32 : traveling ? .34+.53*Math.exp(-age*.55) : .23+swell*.44;
  for(let route=0;route<4;route++){
    const nodes=layers.map((group,layer)=>group[(key*(2*layer+1)+route*(layer+3)+layer*layer)%group.length]);
    for(let layer=0;layer<nodes.length-1;layer++){
      const a=nodes[layer],b=nodes[layer+1];
      const glow=Math.exp(-Math.pow((layer+.5-progress*5)*.86,2));
      const alpha=base*(.25+.72*glow)*(route===0 ? 1 : .74);
      ctx.beginPath();link(a,b);ctx.lineWidth=Math.max(2,size*.008);
      ctx.strokeStyle=`rgba(243,64,150,${alpha*.20})`;ctx.stroke();
      ctx.lineWidth=Math.max(1,size*.0022);
      ctx.strokeStyle=`rgba(255,${route===0 ? 184 : 103},205,${alpha})`;ctx.stroke();
      if(glow>.45){
        const p=trailClamp(progress*5-layer);
        ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*p,a.y+(b.y-a.y)*p,Math.max(1,size*.0034),0,Math.PI*2);
        ctx.fillStyle=`rgba(255,230,246,${alpha*.91})`;ctx.fill();
      }
    }
  }
  for(const row of layers){
    for(const p of row){
      ctx.beginPath();ctx.arc(p.x,p.y,Math.max(1.4,size*.004),0,Math.PI*2);
      ctx.fillStyle="#19101d";ctx.fill();ctx.lineWidth=Math.max(.55,size*.0012);
      ctx.strokeStyle="rgba(231,197,223,.65)";ctx.stroke();
    }
  }
  ctx.restore();
}

function SoundDrawing({scene, analyser, paused, bpm, fourPoles, starPair, flower, paper, hand}: Pick<LiveSetProps,"scene"|"analyser"|"paused"|"bpm"|"fourPoles"|"starPair"|"flower"|"paper"|"hand">) {
  const surface = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  useEffect(() => {
    const canvas = surface.current, ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || paused) return;
    const bins = new Uint8Array(512), wave = new Uint8Array(1024);
    wave.fill(128);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, previous = -100, low = 0;
    let breath=0, prismImpulse=0;
    let trailTime=-10, trailStrike=0, trailKey=3;
    const openings=[0,0,0,0];
    const cobalt = scene===COBALT_SCENE ? createCobaltProjection() : null;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - previous < (reduceMotion ? 95 : 32)) return;
      const dt=Math.min(.15,(now-previous)/1000);
      previous = now;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1600/w);
      const pixelsW = Math.max(1, Math.round(w*scale)), pixelsH = Math.max(1, Math.round(h*scale));
      if (canvas.width !== pixelsW || canvas.height !== pixelsH) {canvas.width = pixelsW; canvas.height = pixelsH;}
      ctx.setTransform(pixelsW/w,0,0,pixelsH/h,0,0);
      if (cobalt) {
        const f=signals.current;
        const target=Math.min(1,f.rms*4.1+f.low*.64+f.mid*.2);
        breath+=(target-breath)*(1-Math.exp(-dt*6));
        cobalt(ctx,w,h,f.beats,breath,keyboardGesture(signals.midi,now,2.8),reduceMotion);
        return;
      }
      if (scene===TRAIL_NETWORK_SCENE) {
        const f=signals.current;
        const target=trailClamp(f.rms*5);
        breath+=(target-breath)*(1-Math.exp(-dt*4));
        if(f.attack>.045 && (f.attack>trailStrike+.045 || (f.frequency>0 && trailKey!==Math.abs(Math.round(69+12*Math.log2(f.frequency/440)))))) {
          trailTime=f.time;
          if(Number.isFinite(f.frequency) && f.frequency>0) trailKey=Math.abs(Math.round(69+12*Math.log2(f.frequency/440)));
        }
        trailStrike=f.attack;
        drawTrailNetwork(ctx,w,h,f,breath,f.time-trailTime,trailKey,reduceMotion);
        return;
      }
      if (scene===CRYSTAL_BASS_SCENE) {
        const f=signals.current;
        const target=Math.min(1,Math.max(0,f.low*.76+f.rms*2));
        breath+=(target-breath)*(1-Math.exp(-dt*5));
        drawCrystalBass(ctx,w,h,f,breath,keyboardGesture(signals.midi,now,3.5),reduceMotion);
        return;
      }
      if (scene===PRISM_DISC_SCENE) {
        const f=signals.current;
        const target=Math.min(1,Math.max(0,f.rms*4.5));
        breath+=(target-breath)*(1-Math.exp(-dt*4));
        prismImpulse+=(Math.min(1,Math.max(0,f.attack))-prismImpulse)*(1-Math.exp(-dt*(f.attack>prismImpulse ? 14 : 4)));
        drawPrismDisc(ctx,w,h,f,breath,prismImpulse,reduceMotion);
        return;
      }
      if (scene===METAL_RELIEF_SCENE) {
        const f=signals.current;
        const target=Math.min(1,Math.max(0,f.rms*5));
        breath+=(target-breath)*(1-Math.exp(-dt*4.5));
        drawMetalRelief(ctx,w,h,f,breath,reduceMotion);
        return;
      }
      if (hand && scene===86) {
        const f=signals.current;
        const energy=Math.min(1,f.rms*4+f.attack*.55);
        breath+=(energy-breath)*(1-Math.exp(-dt*5));
        drawStitchedHand(ctx,w,h,f,breath,reduceMotion);
        return;
      }
      if (paper && scene===81) {
        const target=Math.min(1,signals.current.rms*6);
        breath+=(target-breath)*(1-Math.exp(-dt*3));
        drawPaper(ctx,w,h,signals.current.time,breath,keyboardGesture(signals.midi,now,3),reduceMotion);
        return;
      }
      if (flower && scene===83) {
        const f=signals.current;
        const target=Math.min(1,f.rms*4.1+f.low*.46);
        breath+=(target-breath)*(1-Math.exp(-dt*4));
        drawFlower(ctx,w,h,f.time,breath,keyboardGesture(signals.midi,now,3),reduceMotion);
        return;
      }
      if (starPair && scene===65) {
        drawStarPair(ctx,w,h,reduceMotion ? 0 : signals.current.time/5);
        return;
      }
      const node = analyser.current;
      if (node) {node.getByteFrequencyData(bins);node.getByteTimeDomainData(wave);}
      else {bins.fill(0);wave.fill(128);}
      low += (((bins[1]+bins[2]+bins[3]+bins[4])/1020)-low)*.32;
      const phase = signals.percussion ? (percussionStep(signals.percussion) ?? 0)/4
        : node && !reduceMotion ? node.context.currentTime*bpm/60 : 0;
      ctx.clearRect(0,0,w,h);
      const cyan = scene < 40, tango = scene >= 80;
      const hue = cyan ? 151 + (scene-32)*7 : tango ? 30 : 177 + ((scene-63)*17)%110;
      const color = (alpha: number, shift=0) => "hsla("+((hue+shift)%360)+",78%,68%,"+alpha+")";
      if (fourPoles && scene===76) {
        drawFourPoles(ctx,w,h,signals.current,bins,openings,dt,reduceMotion);
      } else if (scene >= 70 && scene <= 79) {
        const centerY = h*.52, span = Math.hypot(w,h)*.57;
        const points = 6 + (scene-70)%4;
        const rotation = phase*.032;
        for(let ring=0; ring<24; ring++){
          const depth = ((ring + (phase*.38)%1)/24);
          const radius = span*depth*depth;
          ctx.beginPath();
          for(let point=0;point<=points;point++) {
            const angle = 2*Math.PI*(point%points)/points + rotation + depth*(1.4+low*.3);
            const v = bins[2 + (point%points)*5 + ring]/255;
            const reach = radius*(1+.18*v);
            const x = w*.5 + Math.cos(angle)*reach, y = centerY + Math.sin(angle)*reach*.83;
            if (point===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
          }
          ctx.strokeStyle = color(.17+depth*.45+low*.16,ring*2.5);
          ctx.lineWidth = .7 + depth*1.5;
          ctx.stroke();
        }
      } else if(tango && scene < 88) {
        // The paired diagonals open like the bellows of a bandoneon.
        const retire=window.b860 && !reduceMotion && scene===87 ? trailClamp((signals.current.time-2)/13):0;
        const folds = 19, width = w*(.61+.19*low)*(1-.86*retire*retire*(3-2*retire));
        for(let k=0; k<=folds; k++){
          const x = w/2-width/2+width*k/folds;
          const band = bins[2+k*3]/255, inset = Math.sin(k/folds*Math.PI)*h*.11;
          const top = h*.28-inset-band*h*.08, bottom=h*.83+inset*.5;
          ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);
          if(k<folds)ctx.lineTo(x+width/folds,top);
          ctx.lineWidth = k%2===0?1.7:.8; ctx.strokeStyle=color(.25+band*.65,k*.7);ctx.stroke();
        }
      } else {
        const quiet = scene >= 88;
        const release=window.b860 && scene===88 && !reduceMotion ? trailClamp(signals.current.time/26):0;
        const baseY = quiet ? h*.64 : cyan ? h*.67 : h*.53;
        const bands = quiet ? 1 : cyan ? 7 : 20;
        for(let band=0; band<bands; band++){
          const y = baseY+(band-(bands-1)/2)*(cyan ? h*.026 : h*.032);
          ctx.beginPath();
          for(let i=0;i<=180;i++){
            const fraction=i/180, x=w*(.5+(fraction-.5)*(1-.90*release));
            const sample=(wave[Math.min(wave.length-1,Math.floor((i*4+band*13)%wave.length))]-128)/128;
            const bin=bins[1+Math.min(199,Math.floor(fraction*fraction*199))]/255;
            const arc=Math.sin(fraction*Math.PI);
            const offset= quiet ? sample*h*.32 : cyan
              ? (sample*.36 - bin*(1-band/bands))*h*.21*arc
              : (sample*.2+bin*Math.sin(fraction*Math.PI*4+band*.35+phase*.13))*h*.22*arc;
            if(i===0)ctx.moveTo(x,y+offset);else ctx.lineTo(x,y+offset);
          }
          ctx.lineWidth = quiet ? 1.4 : .9;
          ctx.strokeStyle = quiet ? (scene===88 ? "#c9b8a0" : "#9fabae") : color(.21+.46*(1-band/bands),band*1.9);
          ctx.stroke();
        }
      }
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  },[analyser,bpm,paused,scene,signals,fourPoles,starPair,flower,paper,hand]);
  return <canvas ref={surface} className="live-set-drawing" data-trail-network={scene===TRAIL_NETWORK_SCENE || undefined} data-crystal-bass={scene===CRYSTAL_BASS_SCENE || undefined} data-prism-disc={scene===PRISM_DISC_SCENE || undefined} data-metal-relief={scene===METAL_RELIEF_SCENE || undefined} aria-hidden="true" />;
}

function LayerMark({index,pulse,meter}: {index:number;pulse:number;meter:number}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const g=canvas.current?.getContext("2d");if(!g)return;
    const w=340,h=82;g.clearRect(0,0,w,h);g.lineCap="round";g.lineJoin="round";
    g.strokeStyle=g.fillStyle=LAYERS[index].color;
    for(let i=0;i<meter;i++){
      const x=(i+.5)*w/meter,active=i===pulse-1,s=active?1:.68;
      g.globalAlpha=active?1:.38;g.lineWidth=active?3:1.5;g.beginPath();
      switch(index){
        case 0: g.ellipse(x,45,24*s,11*s,0,0,2*Math.PI);g.stroke();g.beginPath();g.ellipse(x,45,11*s,5*s,0,0,2*Math.PI);g.fill();break;
        case 1: for(let j=0;j<3;j++){g.beginPath();g.ellipse(x,43,(13+j*7)*s,(10+j*5)*s,0,0,2*Math.PI);g.stroke();}break;
        case 2: for(let j=0;j<8;j++){const a=j*Math.PI/4;g.moveTo(x+Math.cos(a)*9,42+Math.sin(a)*9);g.lineTo(x+Math.cos(a)*27*s,42+Math.sin(a)*27*s);}g.stroke();break;
        case 3: g.moveTo(x-21,63-i*6);for(let j=0;j<3;j++){g.lineTo(x-9+j*13,63-i*6-j*8);g.lineTo(x-9+j*13,55-i*6-j*8);}g.stroke();break;
        case 4: for(let j=0;j<3;j++)g.fillRect(x-18,29+9*j,(28+4*j)*s,4);break;
        case 5: for(let j=0;j<=46;j++){const y=44+(19-j*.28)*Math.sin(j*.22+i);if(j)g.lineTo(x-23+j,y);else g.moveTo(x-23,y);}g.stroke();break;
        case 6: g.moveTo(x-22,56);for(let j=0;j<3;j++){g.lineTo(x-10+j*12,56-29*s);g.lineTo(x-10+j*12,56);}g.stroke();break;
        default: for(let j=0;j<4;j++){const y=64-(10+((i+j)%4)*9)*s;g.moveTo(x-15+j*10,64);g.lineTo(x-15+j*10,y);}g.stroke();
      }
    }
  },[index,pulse,meter]);
  return <canvas className="layer-mark" aria-hidden="true" ref={canvas} width={340} height={82}/>;
}

const style = `
.layer-mark{width:min(43%,20rem);height:clamp(20px,11cqh,64px);}
.live-set .layer-caption{font:600 clamp(.85rem,2.4cqw,1.65rem)/1.1 system-ui;}
.sample-bank[data-layers=true] .sample-empty,.sample-bank[data-layers=true] .sample-select{color:#f0f3f5;text-align:left;background:#1e2631;}
.sample-bank[data-layers=true] button.sample-empty,.sample-bank[data-layers=true] .sample-select{display:flex;align-items:baseline;flex-wrap:wrap;gap:.3rem;min-height:clamp(36px,5.5dvh,58px);height:auto;font:700 clamp(.85rem,1.4vw,1.25rem)/1.12 system-ui;padding:.4rem;}
.sample-bank[data-layers=true] .sample-select{flex:1 0 100%;}
.sample-bank .pad-title{font:550 clamp(.72rem,1.24vw,1.05rem)/1.15 system-ui;overflow-wrap:anywhere;}
.sample-bank[data-layers=true] small{flex-basis:100%;font:500 .71rem system-ui;color:#d5e7da;}
.sample-bank[data-layers=true] [data-take=true]{box-shadow:inset 0 0 0 2px #8cdec3;background:#1b332f;}
.zero-stage:has(>.live-set) {background:#080a11 !important;}
.zero-stage:has(>.live-set[data-projection-fade]) {background:#000 !important;}
.zero-stage:has(>.live-set) .zero-scene-number {color:#e6e7e9;}
.zero-stage:has(>.live-set[data-flower]) .zero-scene-number {color:#243452;text-shadow:0 1px 4px #dce2f6;}
.live-set {position:relative;grid-row:1;width:100%;height:100%;min-height:0;overflow:hidden;isolation:isolate;container-type:size;color:#e3eceb;background:radial-gradient(ellipse at 58% 67%,#142025 0,#0b1116 52%,#06080b 95%);font-family:inherit;}
.live-set[data-tunnel-active] > .interlude-weave {visibility:hidden;}
.live-set[data-weave] {background:radial-gradient(ellipse at 50% 51%,#10212c 0,#09131f 52%,#040913 100%);}
.live-set[data-family=psy] {background:radial-gradient(ellipse at 50% 52%,#1d1029 0,#0c101b 47%,#06070c 95%);}
.live-set[data-family=tango] {color:#f0dfcb;background:radial-gradient(ellipse at 50% 53%,#2c1d1a,#0e0b0c 72%);}
.live-set[data-family=cierre] {color:#e0d6c5;background:#0e0e10;}
.live-set:is([data-crystal-bass],[data-trail-network]) .live-set-drawing {opacity:.92;}
.live-set .live-set-study,.live-set .live-set-drawing {position:absolute;inset:0;width:100%;height:100%;pointer-events:none;}
.live-set-heading {position:absolute;left:clamp(1.5rem,7%,7rem);top:clamp(2.6rem,12%,6.5rem);max-width:85%;color:inherit;font-size:clamp(1.7rem,5.6cqw,5.4rem);line-height:1.02;letter-spacing:-.035em;}
.live-set[data-scene="68"] .live-set-heading {top:auto;bottom:4%;font-size:clamp(1rem,2.4cqw,2rem);background:#070b10d9;padding:.18em .35em;}
.live-set:is([data-sphere],[data-resonant],[data-weave],[data-four-poles],[data-star-pair],[data-folds],[data-flower],[data-paper],[data-study],[data-metal-relief],[data-prism-disc],[data-crystal-bass],[data-trail-network],[data-cobalt],[data-interlude-charge]) .live-set-heading {top:auto;bottom:clamp(.7rem,3%,2rem);left:clamp(.7rem,3%,2rem);max-width:52%;font-size:clamp(.86rem,1.55cqw,1.45rem);text-shadow:0 1px 5px #000,0 1px 12px #000;pointer-events:none;}
.trailer-visual[data-ready=false] {visibility:hidden;}
.live-set:has(>.trailer-visual[data-ready=true]) .live-set-heading {top:auto;bottom:3%;left:3%;font-size:clamp(.86rem,1.55cqw,1.45rem);text-shadow:0 1px 6px #000;}
.live-set[data-flower] .live-set-heading {color:#243452;text-shadow:0 1px 4px #dce2f6;}
.live-set-center {position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:clamp(.2rem,1.25cqh,1rem);text-align:center;pointer-events:none;}
.live-set-center strong {font-family:system-ui,sans-serif;font-size:clamp(3rem,min(30cqh,24cqw),12rem);line-height:.94;letter-spacing:-.06em;font-weight:650;font-variant-numeric:tabular-nums;color:#eefff9;}
.live-set-center small,.live-set-count {font:500 clamp(.72rem,1.8cqw,1rem)/1.3 system-ui,sans-serif;}
.live-set-count {border:1px solid #909f9a;background:#0b1315d9;color:#e7f2ed;border-radius:3px;padding:.4em .85em;pointer-events:auto;cursor:pointer;}
.live-set-count:disabled {opacity:.6;cursor:default;}
.live-beats {display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.42rem;max-width:85%;}
.live-beats span {display:flex;gap:3px;padding-right:.36rem;border-right:1px solid #637070;}
.live-beats span:last-child {padding:0;border:0;}
.live-beats i {width:clamp(4px,.62cqw,9px);height:4px;background:#647372;}
.live-beats i[data-active=true] {background:#b5ffdc;box-shadow:0 0 7px #77ffc4;}
.live-set-note {position:absolute;left:clamp(1.5rem,7%,7rem);top:clamp(5.5rem,30%,15rem);font:400 clamp(.85rem,2.1cqw,1.4rem)/1.3 system-ui,sans-serif;}
.live-set-tempo {position:absolute;bottom:clamp(.55rem,3%,1.5rem);right:clamp(.65rem,3%,2rem);display:flex;align-items:center;gap:.5rem;font:500 .78rem/1.15 system-ui,sans-serif;font-variant-numeric:tabular-nums;}
.live-set-tempo .live-set-count {font-size:inherit;}
.live-set-record-bpm {padding:.38rem .55rem;border:1px solid #aebfb856;border-radius:4px;color:#e3eceb;background:#080c12db;z-index:2;pointer-events:none;}
@container(max-height:250px){.live-set-heading{top:1.5rem;font-size:1.45rem;}.live-set-center{gap:.22rem;}.live-set-center strong{font-size:3rem;}}
`;

export function LiveSetProjection(props: LiveSetProps) {
  const {scene,title,analyser,paused,meter,bars,bpm,position,countIn} = props;
  const {setBpm,locked} = useTempo(scene);
  const playedPercussion=isPlayedPercussionScene(scene);
  const signals=useProjectionSignals();
  const contact = scene === FUTURIST_CONTACT_CUE;
  const sphere = scene === FUTURIST_PRELUDE_CUE || contact;
  const sphereCue = sphere ? props.cue : null;
  const film = scene === FUTURIST_FILM_CUE;
  const animationOnly = isAnimationOnlyCue(scene);
  const weaveActive = !sphere && !film && signals.weave !== null;
  const fade = contact ? "out" : scene === FUTURIST_FILM_CUE ? "in" : null;
  const projection = useRef<HTMLDivElement>(null);
  const context = props.cue?.context, beginsAt = props.cue?.beginsAt, seconds = props.seconds;
  useLayoutEffect(() => {
    const layer = projection.current;
    if (!layer) return;
    if (!fade || !context || beginsAt === undefined) {
      layer.style.removeProperty("opacity");
      return;
    }

    let frame = 0;
    const paint = () => {
      const elapsed = Math.max(0, context.currentTime - beginsAt);
      const remaining = fade === "out" ? seconds - elapsed : elapsed;
      const opacity = Math.max(0, Math.min(1, remaining / FUTURIST_TRANSITION_SECONDS));
      layer.style.opacity = String(opacity);
      const finished = fade === "out" ? opacity === 0 : opacity === 1;
      if (!paused && !finished) frame = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(frame);
  }, [beginsAt, context, fade, paused, seconds]);
  const tunnel=scene===54 && props.tunnel;
  const study = studyForScene(scene);
  const resonant=!weaveActive && (scene===44 || scene===54 || scene===78);
  const suggestedBpm = scene>=70 && scene<=79 ? 144 : scene>=80 && scene<=87 ? 112 : null;
  const layers = scene >= 32 && scene <= 39;
  const family = scene >= 88 ? "cierre" : scene >= 80 ? "tango" : scene >= 70 ? "psy" : layers ? "capas" : "estilos";
  const pulse = position%meter+1, bar = Math.floor(position/meter)+1;
  const drawing = <SoundDrawing hand={props.hand} paper={props.paper} flower={props.flower} starPair={props.starPair}
    fourPoles={props.fourPoles} scene={scene} analyser={analyser} paused={paused} bpm={bpm} />;
  const treatment = treatmentForScene(scene);
  const charge = props.cue && hasInterludeCharge(scene);
  const weave = weaveActive && props.cue
    ? <InterludeWeave scene={scene} cue={props.cue} seconds={seconds} paused={paused} />
    : null;
  return <div ref={projection} className="live-set" data-scene={scene} data-projection-fade={fade ?? undefined} data-sphere={!!sphereCue || undefined} data-family={family} data-cobalt={scene===COBALT_SCENE || undefined} data-trail-network={scene===TRAIL_NETWORK_SCENE || undefined} data-crystal-bass={scene===CRYSTAL_BASS_SCENE || undefined} data-prism-disc={scene===PRISM_DISC_SCENE || undefined} data-metal-relief={scene===METAL_RELIEF_SCENE || undefined} data-study={study} data-hand={scene===86 && props.hand || undefined} data-paper={scene===81 && props.paper || undefined} data-flower={scene===83 && props.flower || undefined} data-tunnel-active={tunnel || undefined} data-folds={scene===74 && props.folds || undefined} data-star-pair={scene===65 && props.starPair || undefined} data-four-poles={scene===76 && props.fourPoles || undefined} data-interlude-charge={charge || undefined} data-weave={weaveActive || undefined} data-resonant={resonant || undefined} role="group" aria-label={title}>
    <style>{style}</style>
    {props.filmLayer}
    {tunnel && <ResonantVisuals scene={54} signals={signals} paused={paused} tunnelSeconds={props.seconds} />}
    {sphereCue ? <PreludeSphere cue={sphereCue} seconds={props.seconds} paused={paused} bpm={bpm}
        clock={props.pulseClock} output={contact ? props.studyOutput : null} previousSeconds={contact ? props.preludeSeconds : 0} />
      : film && props.cue ? <FilmCubeGrid key={props.cue.beginsAt} paused={paused} />
      : treatment && props.cue ? <TrailerVisual key={scene + ':' + beginsAt} treatment={treatment}
        cue={props.cue} seconds={seconds} paused={paused} mix={analyser} sampleOutput={props.trailerSampleOutput}
        fallback={weave ?? drawing} />
      : weave ? weave
      : scene===74 && props.folds ? <FoldProjection key={beginsAt} paused={paused} meter={meter} />
      : tunnel ? null : resonant ? <ResonantVisuals scene={scene} signals={signals} paused={paused} />
      : study ? <ReactiveStudy key={study} study={study} paused={paused} />
      : scene === TRAILER_VISUAL_CUE && props.cue ? <TrailerVisual key={beginsAt} cue={props.cue} seconds={seconds} paused={paused}
        mix={analyser} sampleOutput={props.trailerSampleOutput} fallback={drawing} /> : drawing}
    {scene===44 && <BlueLightThreads paused={paused} />}
    {layers && props.loopDrawing}
    {!sphereCue && !tunnel && !weaveActive && props.cue && hasReferenceVisual(scene) &&
      <ReferenceVisual scene={scene} clock={props.cue.context} beginsAt={props.cue.beginsAt} duration={props.seconds} paused={paused}/>}
    {charge && props.cue && <InterludeCharge key={scene} scene={scene} clock={props.cue.context}
      beginsAt={props.cue.beginsAt} duration={seconds} paused={paused} />}
    {!animationOnly && scene!==68 && <StimulusBar scene={scene} weave={weaveActive} paused={paused} room={scene===89 && props.room} />}
    {!animationOnly && <div className="live-set-heading">{scene===88 ? "Antesala" : scene===89 ? "El último café" : title}</div>}
    {layers && <div className="live-set-center" data-take-status={props.takeStatus} data-slot={props.slot===null?undefined:props.slot+1}>
      {props.takeStatus==="Próximo compás" && props.slot!==null
        ? <strong aria-label={"Preparar sample "+(props.slot+1)}>S{props.slot+1}</strong>
        : <strong aria-label={countIn!==null ? "Cuenta de entrada "+countIn : "Pulso "+pulse}>{countIn ?? pulse}</strong>}
      <div className="layer-caption">{props.slot!==null && "S"+(props.slot+1)+" · "}{props.takeStatus}</div>
      <LayerMark index={scene-32} pulse={countIn??pulse} meter={meter}/>
      <small>{props.recording && countIn===null ? "Compás "+bar+" / "+bars+" · " : ""}{meter} pulsos · {bpm} BPM</small>
      <div className="live-beats" aria-hidden="true">{Array.from({length:bars},(_,b)=><span key={b}>{Array.from({length:meter},(_,p)=><i key={p} data-active={b*meter+p===position}/>)}</span>)}</div>
    </div>}
    
    {playedPercussion && <output className="live-set-tempo live-set-record-bpm" aria-label="BPM de grabación de la escena">
      {bpm} BPM · grabación
    </output>}
    {!playedPercussion && suggestedBpm!==null && <div className="live-set-tempo">
      <span>{bpm} BPM</span>
      {bpm!==suggestedBpm && <button type="button" className="live-set-count" disabled={locked}
        onClick={()=>setBpm(suggestedBpm)}>Usar {suggestedBpm} BPM</button>}
    </div>}
  </div>;
}
