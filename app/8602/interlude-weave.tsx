import { useLayoutEffect, useRef } from "react";
import { WEAVE_STARTS, type WeaveVoice } from "../860-multiversos/interlude-gesture";
import { useProjectionSignals } from "./projection-signals";

const turn = 2 * Math.PI;
const inks = ["#8af2c5", "#699fff", "#f6b875", "#d5e2ef"] as const;
const radii = [.36, .70, .83, .94];
const depths = [.56, .43, .40, .45];
const tilts = [-.16, -.36, .41, -.04];
const direction = [1, 1, -1, -1];
const sampleCount = 48;
const partialCount = 5;
const sin = Array.from({length:partialCount}, (_, k) =>
  Float32Array.from({length:sampleCount}, (_, j) => Math.sin(turn * j * (k + 1) / sampleCount)));
const cos = Array.from({length:partialCount}, (_, k) =>
  Float32Array.from({length:sampleCount}, (_, j) => Math.cos(turn * j * (k + 1) / sampleCount)));

type Point = {x:number; y:number};
type Ink = CanvasRenderingContext2D;
type Props = {scene:number; seconds:number; cue:{context:AudioContext; beginsAt:number}; paused:boolean};

function rise(from:number, to:number, value:number) {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x*x*(3-2*x);
}

function follow(value:number, target:number, rate:number, dt:number) {
  return value + (target-value)*(1-Math.exp(-rate*dt));
}

function makeOrbit(i:number) {
  return {
    angle:[-.5,2.45,.45,1.8][i], opening:0, energy:0, played:false, speed:0, rest:null as number|null,
    partials:Float32Array.of(.62,.16,.11,.07,.04),
  };
}
type Orbit = ReturnType<typeof makeOrbit>;

// Five harmonic magnitudes from one period of this particular key. Discarding phase
// makes the contour periodic and smooth even for a hard saw, a drum or noisy input.
function readNote(motion:Orbit, voice:WeaveVoice | undefined, data:Float32Array<ArrayBuffer>,
    samples:Float32Array<ArrayBuffer>, strengths:Float32Array<ArrayBuffer>, now:number, dt:number) {
  const note=voice?.note;
  if (!voice || !note) return 0;
  const gate=Math.exp(-3.1*Math.max(0,now-voice.released));
  if (gate<.004) return 0;
  motion.played=true;
  note.meter.getFloatTimeDomainData(data);
  const period=Math.min(data.length-2,Math.max(5,note.meter.context.sampleRate/note.frequency));
  let power=0;
  for (let j=0; j<sampleCount; j++) {
    const pos=j*period/sampleCount, base=Math.floor(pos);
    const v=data[base]+(data[base+1]-data[base])*(pos-base);
    samples[j]=v;
    power+=v*v;
  }
  const rms=Math.sqrt(power/sampleCount);
  if (rms>.0005) {
    let total=0;
    for (let k=0; k<partialCount; k++) {
      let real=0, imaginary=0;
      for (let j=0; j<sampleCount; j++) {
        real+=cos[k][j]*samples[j]; imaginary+=sin[k][j]*samples[j];
      }
      const strength=Math.hypot(real,imaginary)/Math.sqrt(k+1);
      total+=(strengths[k]=strength);
    }
    if (total>.001) for (let k=0; k<partialCount; k++) {
      motion.partials[k]=follow(motion.partials[k],strengths[k]/total,8,dt);
    }
  }
  const attack=Math.exp(-3.7*Math.max(0,now-note.started));
  return gate*Math.min(1,note.velocity*(.57+.43*attack)+Math.min(.28,rms*2.3));
}

function point(orbit:Orbit, i:number, a:number, span:number, weave:number, bloom:number, breath:number):Point {
  const e=orbit.energy, drift=orbit.angle*.64;
  // The same contour carries the bead, the main line and the woven threads.
  let contour=0;
  for (let k=0; k<partialCount; k++) {
    contour+=orbit.partials[k]*Math.sin((k+2)*a-drift+(i+1)*(k+1)*.64);
  }
  const texture=.14*Math.sin((i+3)*a+drift)+contour;
  const radius=span*radii[i]*(1+(.025+.18*e+.035*bloom)*texture);
  const tilt=tilts[i]+.044*e*Math.sin(drift)+bloom*.026*Math.sin(drift+breath);
  const x=radius*Math.cos(a);
  const y=radius*((depths[i]+.078*e)*Math.sin(a)+(.012+.048*weave+.046*e)*Math.sin(3*a+drift+i));
  return {x:x*Math.cos(tilt)-y*Math.sin(tilt),y:x*Math.sin(tilt)+y*Math.cos(tilt)};
}

function trace(g:Ink, color:string|CanvasGradient, alpha:number, width:number) {
  g.strokeStyle=color;
  g.globalAlpha=alpha*.15; g.lineWidth=width*4; g.stroke();
  g.globalAlpha=alpha; g.lineWidth=width; g.stroke();
}

function dot(g:Ink, p:Point, r:number, color:string, alpha:number) {
  g.fillStyle=color; g.globalAlpha=alpha;
  g.beginPath(); g.arc(p.x,p.y,r,0,turn); g.fill();
}

function bead(g:Ink, p:Point, size:number, color:string, center:string, alpha:number) {
  dot(g,p,size*3.2,color,alpha*.065);
  dot(g,p,size*1.65,color,alpha*.23);
  dot(g,p,size,color,alpha);
  dot(g,p,size*.68,center,alpha);
}

export function InterludeWeave({scene,seconds,cue,paused}:Props) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const signals=useProjectionSignals();
  const memory=useRef({scene,position:scene,orbits:inks.map((_,i)=>makeOrbit(i)),breath:0,silver:0});
  useLayoutEffect(()=>{
    const surface=canvasRef.current;
    const ink=surface?.getContext("2d");
    if(!surface || !ink) return;
    const state=memory.current;
    const entry=scene+Math.max(0,Math.min(1,(cue.context.currentTime-cue.beginsAt)/seconds));
    if(entry<state.position-.02 || scene>state.scene+1) {
      state.orbits=inks.map((_,i)=>makeOrbit(i)); state.breath=0; state.silver=0;
    }
    state.scene=scene;
    const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    const data=new Float32Array(2048), samples=new Float32Array(sampleCount), strengths=new Float32Array(partialCount);
    let lastPaint=-Infinity, pending=0;

    function paint(stamp:number, resize=false) {
      const w=surface!.clientWidth, h=surface!.clientHeight;
      if(!w || !h || (!resize && stamp-lastPaint<(motion.matches?95:31))) return;
      const dt=Number.isFinite(lastPaint)?Math.min(.16,(stamp-lastPaint)/1000):1/30;
      lastPaint=stamp;
      const advance=!paused && !resize;
      const scale=Math.min(devicePixelRatio||1,1.5,1600/w);
      const pw=Math.max(1,Math.round(w*scale)), ph=Math.max(1,Math.round(h*scale));
      if(surface!.width!==pw || surface!.height!==ph) {surface!.width=pw;surface!.height=ph;}
      const g=ink!;
      g.setTransform(pw/w,0,0,ph/h,0,0);g.clearRect(0,0,w,h);
      g.translate(w/2,h*.51);g.lineCap="round";g.lineJoin="round";
      const now=cue.context.currentTime, signal=signals.current;
      const pos=scene+Math.max(0,Math.min(1,(now-cue.beginsAt)/seconds));
      state.position=pos;
      const weave=rise(53,55.6,pos), bloom=rise(55.5,59.5,pos);
      const span=Math.min(w*.40,h*.67), pen=Math.max(1,Math.min(2.5,span/168));
      const orbits=state.orbits;
      const tempo=Math.max(.5,Math.min(2,(signal.bpm||111)/111));
      for(let i=0;i<4;i++) {
        const s=orbits[i];
        if(advance) {
          const voice=signals.weave?.voices[i];
          const drive=readNote(s,voice,data,samples,strengths,now,dt);
          // Recorded material gives the scored lines a little motion between live notes.
          const backing=i<3 && pos>=WEAVE_STARTS[i] ? .10*signal.harmonics[i] : 0;
          const target=Math.max(drive,backing);
          s.energy=follow(s.energy,target,target>s.energy?16:3.6,dt);
          const pace=.15+i*.027+bloom*.12+s.energy*(2.75+i*.43)*tempo;
          if (voice?.note && (voice.released===Infinity || now-voice.note.started<.10)) {
            s.speed=follow(s.speed,direction[i]*pace*(motion.matches ? .20 : 1),12,dt);
            s.angle+=s.speed*dt;
            s.rest=null;
          } else if (s.speed!==0 || s.rest!==null) {
            // A damped return preserves the tangent at release and settles just behind it.
            s.rest ??= s.angle-s.speed*.09;
            const offset=s.angle-s.rest, slope=s.speed+3*offset, decay=Math.exp(-3*dt);
            s.angle=s.rest+(offset+slope*dt)*decay;
            s.speed=(s.speed-3*slope*dt)*decay;
            if (Math.abs(s.speed)+Math.abs(s.angle-s.rest)<.001) {
              s.angle=s.rest; s.speed=0; s.rest=null;
            }
          }
          if(s.played && i<3) s.opening=follow(s.opening,1,7.5,dt);
        }
        if(i<3)s.opening=Math.max(s.opening,rise(WEAVE_STARTS[i],WEAVE_STARTS[i]+2.5,pos));
      }
      if(advance) {
        const offbeat=(1-Math.cos(turn*signal.beat))*.5;
        state.breath=follow(state.breath,offbeat*Math.min(1,signal.rms*5+signal.attack*.32),5,dt);
        const target=rise(.025,.44,orbits[3].energy);
        state.silver=follow(state.silver,target,target>state.silver?4:2.4,dt);
      }
      const silver=state.silver, pace=orbits[0].angle;
      const at=(i:number,a:number)=>point(orbits[i],i,a,span,weave,bloom,state.breath);
      const step=Math.max(24,Math.min(w,h)/12);
      g.beginPath();
      for(let x=0;x<w/2;x+=step){g.moveTo(x,-h);g.lineTo(x,h);if(x){g.moveTo(-x,-h);g.lineTo(-x,h);}}
      for(let y=0;y<h*.52;y+=step){g.moveTo(-w/2,y);g.lineTo(w/2,y);if(y){g.moveTo(-w/2,-y);g.lineTo(w/2,-y);}}
      g.strokeStyle="#58778c";g.lineWidth=.65;g.globalAlpha=.27;g.stroke();

      const light=g.createRadialGradient(0,0,0,0,0,span*1.1);
      light.addColorStop(0,silver>.01?`rgb(${48+silver*101},${100+silver*57},${105+silver*66})`:"#306469");
      light.addColorStop(.55,"#294562");light.addColorStop(1,"transparent");
      g.fillStyle=light;g.globalAlpha=.14+.10*bloom+.16*silver;g.fillRect(-span*1.1,-span*1.1,2.2*span,2.2*span);
      for(let i=1;i<=45;i++){
        const a=i*2.39996+pace*.055, r=Math.sqrt(i/45)*span*(.12+.42*(1-orbits[0].opening)+bloom*.74);
        const p={x:Math.cos(a)*r,y:Math.sin(a)*r*.56};
        dot(g,p,pen*(.46+(i%4)*.12),silver>.25?inks[3]:inks[0],.16+.12*bloom);
      }

      // When the fourth voice arrives, fine silver threads travel over the coloured weave.
      const threads=Math.max(weave,silver);
      if(threads>.005){
        for(let j=0;j<26;j++){
          const coverage=rise(j/26-.07,(j+1)/26,threads);
          if(!coverage)continue;
          const a=turn*j/26+pace*.16, b=at(1,a), c=at(2,a+.7+.22*Math.sin(orbits[2].angle*.52));
          const mid={x:(b.x+c.x)*.34,y:(b.y+c.y)*.60+Math.sin(a*3+pace)*span*(.06+.03*state.breath)};
          g.beginPath();g.moveTo(b.x,b.y);g.quadraticCurveTo(mid.x,mid.y,c.x,c.y);
          trace(g,inks[j%3===0?2:1],coverage*(.18+.17*bloom),pen*.65);
          if(silver>.005){
            // A band of moving specular highlights rather than a change in screen brightness.
            const glint=.5+.5*Math.cos(a*2-orbits[3].angle);
            trace(g,inks[3],coverage*silver*(.19+.53*glint),pen*(.55+.32*glint));
          }
        }
      }

      for(let i=0;i<4;i++){
        const s=orbits[i], strength=s.energy, head=s.angle;
        const amount=i===3?1:s.opening, alpha=i===3?silver:Math.min(1,amount*6);
        if(alpha<.004 || amount<.002)continue;
        // Grow out of the initial point, then close around it. Drawing the tail up to
        // the moving head keeps each bead on its own wave, including during its attack.
        const toPoint=(a:number)=>{
          const p=at(i,a);
          const unfold=i===0?rise(0,.78,amount):.82+.18*amount;
          return {x:p.x*unfold,y:p.y*unfold};
        };
        const subdivisions=100, start=head-direction[i]*turn*amount;
        g.beginPath();
        for(let j=0;j<=subdivisions;j++){
          const p=toPoint(start+(head-start)*j/subdivisions);
          if(j)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y);
        }
        trace(g,inks[i],alpha*(.69+strength*.26),pen*(1.02+strength*.65));
        const tail=Math.min(amount*turn,.24+.98*strength);
        for(let j=0;j<8;j++){
          const a=head-direction[i]*tail*(1-j/8), b=head-direction[i]*tail*(1-(j+1)/8);
          const p=toPoint(a), q=toPoint(b);
          g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);
          trace(g,inks[i],alpha*(.13+.079*j),pen*(1.05+.14*j+strength));
        }
        const p=toPoint(head), size=pen*((i===0?2.85:2.6)+strength*1.9);
        bead(g,p,size,inks[i],["#f6fff9","#add4ff","#ffdb9b","#f9fbff"][i],alpha);
      }
      if(orbits[0].opening<.35) {
        bead(g,{x:0,y:0},pen*2.65,inks[0],"#f6fff9",1-rise(.08,.35,orbits[0].opening));
      }
      g.globalAlpha=1;
    }
    function loop(stamp:number){paint(stamp);pending=requestAnimationFrame(loop);}
    paint(performance.now(),true);
    if(!paused) pending=requestAnimationFrame(loop);
    const observer=new ResizeObserver(()=>paint(performance.now(),true));
    observer.observe(surface);
    return ()=>{cancelAnimationFrame(pending);observer.disconnect();};
  },[scene,seconds,cue,paused,signals]);
  return <canvas className="live-set-drawing interlude-weave" ref={canvasRef} role="img"
    aria-label="Ondas circulares del piano. Grave en menta con punto blanco, segunda azul, tercera ámbar y cuarta plateada." />;
}
