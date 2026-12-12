import { useLayoutEffect, useRef } from "react";
import { recentMidiStrikes, type ProjectionMidiSource } from "./midi-projection";
import { drawThoughtField } from "./thought-field";

// Pablo Cieslik, Ø - Ensayo sobre las 10 dimensiones de la consciencia, §§10, 11 y 14.
const passages = [
  ["El punto es el", "primer elemento", "mayor que la nada."],
  ["nada separa", "al punto", "de sí mismo"],
  ["El punto existe", "únicamente", "cuando es pensado."],
];
const refrain = ["Seguimos", "de", "pie"];

// Five rows cut from solid square strokes. Narrow glyphs retain their own advance.
const alphabet: Record<string, string> = {
  A:"1111/1001/1111/1001/1001", C:"1111/1000/1000/1000/1111",
  D:"1110/1001/1001/1001/1110", E:"1111/1000/1110/1000/1111",
  G:"1111/1000/1011/1001/1111", I:"1/0/1/1/1",
  L:"100/100/100/100/111", M:"11111/10101/10101/10101/10101",
  N:"1111/1001/1001/1001/1001", O:"1111/1001/1001/1001/1111",
  P:"1111/1001/1111/1000/1000", Q:"11110/10010/10010/11110/00011",
  R:"1111/1001/1111/1010/1001", S:"1111/1000/1111/0001/1111",
  T:"11111/00100/00100/00100/00100", U:"1001/1001/1001/1001/1111",
  X:"10001/01010/00100/01010/10001", Y:"10001/01010/00100/00100/00100", ".":"0/0/0/0/1", " ":"00/00/00/00/00",
};
function buildLine(line: string) {
  let width = 0;
  const path = new Path2D();
  for (const char of line.toUpperCase()) {
    const [base, accent] = char.normalize("NFD");
    const rows = alphabet[base].split("/");
    rows.forEach((row, y) => {
      for (const run of row.matchAll(/1+/g)) path.rect(width + run.index!, y, run[0].length, 1.007);
    });
    if (accent) {
      path.moveTo(width, -.22); path.lineTo(width + .72, -1.25);
      path.lineTo(width + 1.6, -1.25); path.lineTo(width + .78, -.22); path.closePath();
    }
    width += rows[0].length + .72;
  }
  return { path, width: width - .72 };
}

type Props = {
  scene: 53 | 62;
  clock: AudioContext;
  analyser: { current: AnalyserNode | null };
  attack: { current: { count: number; velocity: number; frequency: number } };
  beginsAt: number;
  paused: boolean;
  midi?: ProjectionMidiSource;
};

export function TypeProjection({scene, clock, analyser, attack, beginsAt, paused, midi}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const quiet = scene === 53;

  useLayoutEffect(() => {
    const el = canvas.current;
    const ink = el?.getContext("2d", {alpha:!quiet});
    if (!el || !ink) return;
    const words = quiet ? passages : [refrain];
    const plates = words.map(lines => lines.map(buildLine));
    const bins = new Uint8Array(512);
    const waveData=new Uint8Array(512);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const travel = reduced ? .13 : 1;
    const dwell = quiet ? 14 : 5.5;
    let frame = 0, previous = -1, previousPlate = -1, low = 0, high = 0, onset = 0, pitch = 0, shine=0;
    let seen=attack.current.count,hadNotes=false,paintedAt=-Infinity;
    const draw = () => {
      if (!paused || quiet) frame = requestAnimationFrame(draw);
      const stamp=performance.now();
      if(!quiet&&!paused&&stamp-paintedAt<28)return;
      paintedAt=stamp;
      const now=stamp/1000;
      const notes = quiet ? recentMidiStrikes(midi, 53, clock, beginsAt, now, 1.38) : [];
      const time = Math.max(0, clock.currentTime - beginsAt);
      const dt = Math.min(.1, Math.max(0, time - previous));
      previous = time;
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio, 1.7);
      const resized = el.width !== Math.round(w*dpr) || el.height !== Math.round(h*dpr);
      if (paused && previousPlate !== -1 && !resized && !notes.length && !hadNotes) return;
      hadNotes = notes.length > 0;
      if (resized) {
        el.width = Math.round(w*dpr); el.height = Math.round(h*dpr);
      }
      ink.setTransform(dpr,0,0,dpr,0,0);
      if(quiet){ink.fillStyle="#08090c";ink.fillRect(0,0,w,h);}
      else ink.clearRect(0,0,w,h);
      analyser.current?.getByteFrequencyData(bins);
      const bass = ((bins[1]+bins[2]+bins[3]+bins[4])/1020)**2;
      let sheen = 0;
      for (let i=30; i<160; i++) sheen += bins[i];
      low += (bass-low)*(1-Math.exp(-dt*(quiet ? 3 : 14)));
      high += (Math.min(1,sheen/(130*130))-high)*(1-Math.exp(-dt*8));
      if (seen !== attack.current.count) {
        seen = attack.current.count; onset = attack.current.velocity;
        pitch = Math.log2(Math.max(1,attack.current.frequency)/111);
      }
      onset *= Math.exp(-dt*(quiet ? 1.7 : 3.8));
      const force = Math.min(1, low + high*.45 + onset*.7);
      if(!quiet&&analyser.current){
        analyser.current.getByteTimeDomainData(waveData);
        let power=0;
        for(const sample of waveData)power+=((sample-128)/128)**2;
        const intensity=Math.min(1,Math.sqrt(power/waveData.length)*4.9+force*.50);
        shine+=(intensity-shine)*(1-Math.exp(-dt*(intensity>shine?11:3.6)));
      }
      const hue = quiet ? 172 + high*34 + onset*14 : 204 + 103*high + 36*onset + 11*pitch;
      const phase = time*(quiet ? .42 : 1.7);
      if (quiet) {
        el.style.opacity = String(Math.min(1, time / 5));
        drawThoughtField(ink, w, h, time, now, reduced, notes);
      } else {
        const spacing=Math.max(6,Math.min(16,w/94));
        const rows=Math.ceil(h/spacing);
        const wash=ink.createRadialGradient(w*.5,h*.49,0,w*.5,h*.49,Math.min(w,h)*.58);
        wash.addColorStop(0,"rgba(3,8,19,.55)");
        wash.addColorStop(.64,"rgba(3,8,19,.28)");
        wash.addColorStop(1,"rgba(3,8,19,0)");
        ink.fillStyle=wash;ink.fillRect(0,0,w,h);

        const bloom=ink.createRadialGradient(w*.5,h*.49,0,w*.5,h*.49,Math.min(w,h)*.42);
        bloom.addColorStop(0,"hsla("+hue+",92%,68%,"+(.065+.30*shine)+")");
        bloom.addColorStop(.63,"hsla("+(hue+12)+",89%,56%,"+(.025+.12*shine)+")");
        bloom.addColorStop(1,"transparent");
        ink.fillStyle=bloom;ink.fillRect(0,0,w,h);

        for(let row=0;row<=rows;row++){
          const depth=row/rows,y=h*(.64*depth+.36*depth*depth);
          const step=spacing*(.75+.53*depth);
          const ripple=Math.sin(depth*11-phase);
          const shift=travel*ripple*(3+shine*8);
          const band=bins[Math.min(bins.length-1,2+Math.floor(depth*48))]/255;
          const near=Math.exp(-Math.pow((y-h*.49)/Math.max(1,h*.32),2));
          for(let group=0;group<2;group++){
            ink.beginPath();
            for(let x=w/2-Math.ceil(w/(2*step)+2)*step;x<w+step;x+=step){
              const across=2*(x-w*.5)/w;
              const center=near*Math.max(0,1-across*across);
              if((center>.48)!==(group===1))continue;
              const crest=Math.sin(across*8+phase-depth*5);
              const yOffset=travel*crest*step*(.13+shine*.44);
              const size=Math.max(1,step*(.105+.075*band+.10*shine+.10*center*shine));
              ink.rect(x+shift,y+yOffset,size,size);
            }
            const level=group===1?.23+shine*.54+band*.16:.16+shine*.34+band*.10;
            ink.fillStyle="hsla("+(hue+group*20+depth*36)+",93%,72%,"+Math.min(.94,level)+")";
            ink.fill();
          }
        }
      }
      const plateIndex = Math.floor(time/dwell)%plates.length;
      const lines = plates[plateIndex];
      if (previousPlate !== plateIndex) {
        el.setAttribute("aria-label",words[plateIndex].join(" ")); previousPlate = plateIndex;
      }
      const maxWidth = Math.max(...lines.map(line=>line.width));
      const cellX = Math.min(w*(quiet ? .76 : .85)/maxWidth, h*.060);
      const cellY = Math.min(h*(quiet ? .46 : .66)/20,cellX*1.85);
      const beatSize = 1+travel*(quiet ? .027 : .055)*low;
      ink.globalAlpha = 1;
      lines.forEach((line,index) => {
        const wave = Math.sin(phase+index*1.3);
        const sway = travel*wave*cellX*(quiet ? .06+.23*force : .16+1.7*force);
        ink.save();
        ink.translate(w/2+sway,h/2+(index-1)*cellY*7.4);
        ink.transform(1,0,travel*wave*(quiet ? .013+.016*force : .025+.12*force),1,0,0);
        ink.scale(cellX*beatSize,cellY*(1+(beatSize-1)*1.6));
        ink.translate(-line.width/2,-2.5);
        ink.fillStyle = `hsl(${hue+index*6} 79% ${35+force*21}%)`;
        ink.save(); ink.translate(.11+force*(quiet ? .14 : .56),.14+high*.19); ink.fill(line.path); ink.restore();
        if(!quiet){
          ink.lineJoin="round";ink.lineWidth=.14;ink.strokeStyle="rgba(2,5,18,.85)";ink.stroke(line.path);
          ink.shadowColor="hsla("+(hue+index*6)+",96%,68%,"+(.24+shine*.69)+")";
          ink.shadowBlur=4+shine*.92*cellX;
        }
        ink.fillStyle = quiet ? `hsl(${hue+index*6} ${16+high*26}% ${96-force*8}%)` : "#fff7ea";
        ink.fill(line.path);
        ink.restore();
      });
      ink.globalAlpha = 1;
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [analyser, attack, beginsAt, clock, midi, paused, quiet]);
  return <canvas className="type-projection" data-midi-field={quiet || undefined} data-front-title={!quiet || undefined} style={quiet ? { opacity: 0 } : undefined}
    ref={canvas} role="img" aria-label={(quiet ? passages[0] : refrain).join(" ")} />;
}
