import { useEffect, useRef } from "react";
import { useProjectionSignals } from "./projection-signals";

const scenes = {
  63: "texto-en-fuga",
  69: "mosaico-caleidoscopico",
  71: "trama-de-pulso",
  77: "camara-prismatica",
} as const;

type Study = typeof scenes[keyof typeof scenes];
export function studyForScene(scene: number | null): Study | undefined {
  return scenes[scene as keyof typeof scenes];
}

type Motion = { hit: number; pitch: number; impulse: number; loop: number; mix: number; travel: number; notes: number[]; calm: boolean };
type Painter = (g: CanvasRenderingContext2D, w: number, h: number, motion: Motion) => void;
const TAU = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

function atmosphere(g: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, core: string, edge: string) {
  const light = g.createRadialGradient(x, y, 1, x, y, Math.hypot(w, h) * .62);
  light.addColorStop(0,core);
  light.addColorStop(1,edge);
  g.fillStyle=light;
  g.fillRect(0,0,w,h);
}

function path(g: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], close = false) {
  g.beginPath();
  points.forEach(([x,y],i) => { if(i===0)g.moveTo(x,y); else g.lineTo(x,y); });
  if(close)g.closePath();
}

const glass = ["#1c123d","#4c1969","#77236f","#ad2f7d","#df548e","#ec744d","#f59e45","#ffc370","#40a69d","#216380"];

const paintMosaicTiles: Painter = (g,w,h,f) => {
  const x0=w*.5,y0=h*.5;
  atmosphere(g,w,h,x0,y0,"#3c1448","#0c081b");
  const nx=17;
  const stepX=w*.026,stepY=h*.037;
  const deform = f.calm ? .35 : 1;
  const flow=f.travel*2.4;
  for(const mirror of [-1,1]){
    for(let r=-12;r<=12;r++){
      const v=r/12;
      const bend=.17+.84*Math.pow(Math.abs(v),.72);
      for(let c=0;c<nx;c++){
        const u=(c+.7)/nx;
        const lateral=stepX*c*(.34+.72*bend)+stepX*(1.7*bend+u*2.24);
        const flare=(Math.sin(2.35*v+3.42*u)*4+2.2*Math.cos(3.8*u-3*v));
        const fold=deform*Math.sin(flow+u*4.2-v*2.4)*(f.loop*.046+f.mix*.012);
        const tilt=Math.sin((f.pitch-.5)*Math.PI)*f.impulse*deform;
        const x=x0+mirror*(lateral+fold*w*(.2+.75*u))+tilt*w*.036;
        const y=y0+r*stepY+Math.sin(u*3+v*2.64)*h*.037*(1+mirror*tilt);
        const jewel=Math.sin(c*.71+Math.abs(r)*.34-.62)+Math.cos(c*.34-r*.52);
        const ember=clamp(.47+jewel*.18+Math.sin(u*7-v*6+flow*.43)*f.loop*.16+flare*.024);
        const color=(c+Math.abs(r)*3)%17===0 ? glass[8+(c%2)] : glass[Math.floor(ember*7.9)];
        const stretch=1+f.impulse*.25*Math.exp(-4.6*Math.abs(u-f.pitch));
        const sx=stepX*(.60+.45*bend)*stretch,sy=stepY*(.76-.12*u);
        g.save();
        g.translate(x,y);
        g.rotate(mirror*v*(.33+u*.44)+tilt*.28);
        g.beginPath();g.roundRect(-sx/2,-sy/2,sx,sy,Math.max(1,sx*.19));
        g.fillStyle=color;g.fill();
        g.lineWidth=Math.max(1,sx*.08);g.strokeStyle="#100a21";g.stroke();
        g.globalAlpha=.20+.22*ember;
        g.strokeStyle=c%3===0?"#ffdfa7":"#fad3e6";
        g.lineWidth=Math.max(.55,sx*.046);
        g.beginPath();
        g.moveTo(-sx*.32,sy*.21);
        g.quadraticCurveTo(-sx*.26,-sy*.38,sx*.10,-sy*.27);
        g.quadraticCurveTo(sx*.37,-sy*.11,sx*.12,sy*.23);
        g.quadraticCurveTo(-sx*.06,sy*.31,-sx*.07,-sy*.04);
        g.stroke();
        if((r+c)%3===0){
          g.fillStyle="#ffd477";
          g.beginPath();g.arc(sx*.26,-sy*.16,Math.max(.7,sx*.073),0,TAU);g.fill();
        }
        g.restore();
      }
    }
  }
  g.save();
  const center=Math.min(w,h)*(.038+.023*f.impulse);
  for(let i=6;i>0;i--){
    g.beginPath();g.ellipse(x0,y0,center*(.36+i*.22),center*(.85+i*.36),0,0,TAU);
    g.strokeStyle=i%2===0?"#fac177":"#dcb8e7";g.globalAlpha=.17+.055*(6-i);g.lineWidth=.8;g.stroke();
  }
  g.restore();
};

const mosaicTiles = new WeakMap<CanvasRenderingContext2D, HTMLCanvasElement>();
const mosaic: Painter = (g,w,h,f) => {
  // Filigree is painted once; only the perspective of the bands moves with sound.
  let tiles = mosaicTiles.get(g);
  const width = Math.max(2,Math.round(w*1.25)), height = Math.max(2,Math.round(h*1.25));
  if (!tiles || tiles.width !== width || tiles.height !== height) {
    tiles = document.createElement("canvas");
    tiles.width = width; tiles.height = height;
    const ink = tiles.getContext("2d", {alpha:false});
    if (!ink) return;
    paintMosaicTiles(ink,width,height,{...f,pitch:.5,impulse:0,loop:0,mix:0,travel:0});
    mosaicTiles.set(g,tiles);
  }
  const strips=33, sensitivity=f.calm ? .32 : 1;
  g.fillStyle="#180d28";g.fillRect(0,0,w,h);
  for(let row=0;row<strips;row++){
    const position=(row+.5)/strips, distance=2*position-1;
    const swing=Math.sin(f.travel*3.9+distance*5.8)*f.loop;
    const contour=Math.exp(-5.3*Math.abs(position-(.3+.4*f.pitch)));
    const spread=sensitivity*(swing*.078+f.impulse*.115*contour+f.mix*.013);
    const sway=sensitivity*f.impulse*distance*(f.pitch-.5)*w*.075;
    g.drawImage(tiles,0,row*height/strips,width,height/strips,
      sway-spread*w/2,row*h/strips,w*(1+spread),h/strips+.55);
  }
  if(f.mix>.015){
    const light=g.createRadialGradient(w/2,h/2,1,w/2,h/2,h*.27);
    light.addColorStop(0,`rgba(242,137,95,${f.mix*.14})`);
    light.addColorStop(1,"#f2895f00");
    g.fillStyle=light;g.fillRect(0,0,w,h);
  }
};

const words = ["El pulso guarda la forma", "Lo tocado vuelve distinto", "La sala escribe en el aire"];
const syllables = ["pul·so", "forma", "trazo", "aire", "vuelve", "sala", "eco", "oído", "tiempo"];

const textInPerspective: Painter = (g,w,h,f) => {
  const x=w*(.5+(f.pitch-.5)*f.impulse*.12),y=h*.47;
  atmosphere(g,w,h,x,y,"#6f8798","#152231");
  g.save();
  const warp=(f.calm?.38:1)*(f.impulse*.18+f.mix*.026);
  for(const side of [-1,1]){
    path(g,[[side<0?0:w,h*.1],[x,y-h*.095],[x,y+h*.10],[side<0?0:w,h*.91]],true);
    g.fillStyle=side<0?"#b5c9d327":"#0a192d48";g.fill();
    for(let i=0;i<9;i++){
      const depth=(i+1)/10;
      path(g,[[x,y+(depth-.5)*h*.16],[x+side*w*.60,h*(.11+depth*.8)]]);
      g.strokeStyle="#c9d8de42";g.lineWidth=.8;g.stroke();
    }
    for(let i=12;i>0;i--){
      const z=((i*.075+f.travel*.21)%1);
      const depth=.085+z*z;
      const dx=side*depth*w*.54;
      const yShift=Math.sin(i*.78+f.pitch*3.4)*warp*h*depth;
      const span=(.14+.61*depth)*h;
      const left=x+dx;
      const right=left+side*w*(.023+depth*.16);
      path(g,[[left,y-span*.42+yShift],[right,y-span*.5+yShift],[right,y+span*.63+yShift],[left,y+span*.39+yShift]],true);
      g.strokeStyle=i%4===0?"#e4e0cb95":"#bdd1d884";g.lineWidth=Math.max(.7,1.8*depth);g.stroke();
      if(depth>.17){
        g.save();
        g.translate((left+right)/2,y+yShift);
        g.rotate(side*(.2+depth*.37));
        g.fillStyle=i%3===0?"#f2eddbba":"#142b43b9";
        g.font=`${Math.round(6+depth*h*.039)}px Georgia,serif`;
        g.textAlign="center";
        for(let line=-3;line<=3;line++){
          g.fillText(syllables[(i+line+syllables.length)%syllables.length],0,line*span*.113);
        }
        g.restore();
      }
    }
  }
  const sheetW=w*(.37+f.impulse*.04), sheetH=h*.275;
  g.fillStyle="#dce2dfd4";g.strokeStyle="#eef0e5";g.lineWidth=1;
  g.fillRect(x-sheetW/2,y-sheetH/2,sheetW,sheetH);
  g.strokeRect(x-sheetW/2+5,y-sheetH/2+5,sheetW-10,sheetH-10);
  g.textAlign="center";g.textBaseline="middle";g.fillStyle="#263d50";
  g.font=`${Math.max(12,Math.min(w*.029,h*.056))}px Georgia,serif`;
  for(const [line,text] of words.entries())g.fillText(text,x,y+(line-1)*sheetH*.24,sheetW*.91);
  g.restore();
};

const prism: Painter = (g,w,h,f) => {
  const x=w*(.51+(f.pitch-.5)*f.impulse*.12),y=h*.48;
  atmosphere(g,w,h,x,y,"#3b4650","#080d12");
  const breadth=w*.59,tall=h*.65;
  const shift=f.calm?.33:1;
  const seam=[-.52,-.25,-.04,.08,.295,.52];
  for(let i=23;i>=0;i--){
    const depth=((i+f.travel*3.06)%24)/24;
    const span=(1-depth)**2;
    const dx=w*.041*Math.sin(i*.34+f.pitch*4)*f.impulse*shift;
    const tilt=.018+shift*f.impulse*.1*Math.cos(i*.8+f.pitch*4);
    const l=x-breadth*span+dx,r=x+breadth*span+dx;
    const top=y-tall*span,bottom=y+tall*span;
    const stripe=.15+.71*(1-depth);
    const bend=(.23+f.mix*.66+f.loop*.63)*shift;
    g.lineJoin="round";
    for(let part=0;part<seam.length-1;part++){
      const lo=seam[part],hi=seam[part+1];
      const cut=(Math.sin(i*.71+part*1.32)*bend+Math.cos(f.pitch*6.28+part)*f.impulse)*w*.048*span;
      const ya=top+(lo+.52)*(bottom-top),yb=top+(hi+.52)*(bottom-top);
      path(g,[[l+cut,ya-tilt*tall*span],[l+cut,yb-tilt*tall*span]]);
      g.strokeStyle=`rgba(204,218,223,${stripe})`;g.lineWidth=Math.max(1,4.8*span);g.stroke();
      path(g,[[r+cut,ya+tilt*tall*span],[r+cut,yb+tilt*tall*span]]);
      g.strokeStyle=`rgba(120,139,155,${stripe})`;g.stroke();
      if(i%3===1 && part>0 && part<4){
        path(g,[[l+cut,ya],[r+cut,ya]]);
        g.strokeStyle=["#8fcaca83","#c6a9d291","#ddbb7f88"][part-1];g.lineWidth=Math.max(.65,span*1.95);g.stroke();
      }
    }
    path(g,[[l,top-tilt*tall*span],[r,top+tilt*tall*span]]);
    g.strokeStyle=i%4===0?"#b2bbcb96":"#f1eee670";g.lineWidth=Math.max(.7,3.8*span);g.stroke();
    path(g,[[l,bottom-tilt*tall*span],[r,bottom+tilt*tall*span]]);
    g.strokeStyle=i%3===0?"#93d4cb8a":"#697480a0";g.stroke();
  }
};

const stair = [[0,1],[1,1],[1,0],[2,0],[2,1],[3,1],[3,2],[2,2],[2,3],[1,3],[1,2],[0,2]] as const;
const woven: Painter = (g,w,h,f) => {
  const cell=Math.max(5,Math.min(w/63,h/39));
  const cols=Math.ceil(w/(cell*5.5))+2,rows=Math.ceil(h/(cell*4.5))+2;
  const x0=(w-cols*5.5*cell)/2,y0=(h-rows*4.5*cell)/2;
  g.fillStyle="#251b31";g.fillRect(0,0,w,h);
  g.strokeStyle="#bca8d520";g.lineWidth=.75;
  g.beginPath();
  for(let x=x0;x<w;x+=cell){g.moveTo(x,0);g.lineTo(x,h);}
  for(let y=y0;y<h;y+=cell){g.moveTo(0,y);g.lineTo(w,y);}
  g.stroke();
  const ripple=f.travel*2.8;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const pattern=(i+2*j)%5;
    const note=f.notes.includes((i*5+j*3)%12) ? f.impulse*.46 : 0;
    const offset=(f.calm?.34:1)*(note*1.6+f.loop*.46*Math.sin(ripple+pattern+j*.32));
    const x=x0+(i*5.5+(j%2)*1.5+offset)*cell;
    const y=y0+(j*4.5+Math.sin(i*.6+pattern)*offset*.42)*cell;
    const shade=(i+j)%2===0;
    g.save();
    g.translate(x,y);
    if(shade){g.translate(cell*3.6,0);g.scale(-1,1);}
    const scale=cell*(1.19+note*.22+f.mix*.06);
    g.translate(scale*.08,scale*.12);
    path(g,stair.map(([a,b])=>[a*scale,b*scale] as const),true);
    g.fillStyle="#100e1b";g.fill();
    g.translate(-scale*.08,-scale*.12);
    path(g,stair.map(([a,b])=>[a*scale,b*scale] as const),true);
    g.fillStyle=shade?(pattern===4?"#a477cc":"#c99be6"):(pattern===1?"#cf693e":"#f29352");g.fill();
    g.lineWidth=Math.max(.8,cell*.095);g.strokeStyle=shade?"#ead2f3":"#ffc386";g.stroke();
    g.strokeStyle=shade?"#563471a1":"#9d452ea1";
    path(g,[[scale*.2,scale*1.76],[scale*1.22,scale*1.76],[scale*1.22,scale*2.76],[scale*1.78,scale*2.76]]);g.stroke();
    g.restore();
  }
};

const painters: Record<Study, Painter> = {
  "texto-en-fuga": textInPerspective,
  "mosaico-caleidoscopico": mosaic,
  "trama-de-pulso": woven,
  "camara-prismatica": prism,
};

export function ReactiveStudy({ study, paused }: { study: Study; paused: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  useEffect(() => {
    const bitmap = canvas.current, context = bitmap?.getContext("2d",{alpha:false});
    if(!bitmap || !context) return;
    const motion: Motion = {hit:signals.current.noteCount,pitch:.5,impulse:0,loop:0,mix:0,travel:0,notes:[],
      calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches};
    let previous = performance.now() - 100, request = 0;
    let pitch = motion.pitch;
    const draw = (now: number) => {
      if(!paused)request=requestAnimationFrame(draw);
      if(now-previous<(motion.calm?62:32))return;
      const dt=Math.min(.12,(now-previous)/1000);
      previous=now;
      const w=bitmap.clientWidth,h=bitmap.clientHeight;
      if(!w||!h)return;
      const ratio=Math.min(devicePixelRatio||1,1.5,1400/w);
      const px=Math.round(w*ratio),py=Math.round(h*ratio);
      if(bitmap.width!==px || bitmap.height!==py){bitmap.width=px;bitmap.height=py;}
      context.setTransform(px/w,0,0,py/h,0,0);
      const audio=signals.current;
      if(audio.noteCount!==motion.hit){
        motion.hit=audio.noteCount;
        motion.impulse=Math.max(.36,audio.attack);
        if(audio.frequency>0){
          const midi=Math.round(69+12*Math.log2(audio.frequency/440));
          const degree=((midi%12)+12)%12;
          pitch=degree/11;
          motion.notes=[degree,...motion.notes.filter(n=>n!==degree)].slice(0,4);
        }
      }
      const smoothing=1-Math.exp(-dt*10);
      motion.pitch+=(pitch-motion.pitch)*smoothing;
      motion.loop+=(clamp((audio.sampleRms-.002)*12)-motion.loop)*smoothing;
      motion.mix+=(clamp(audio.rms*5)-motion.mix)*smoothing;
      motion.impulse*=Math.exp(-dt*3.35);
      motion.travel+=motion.loop*dt*(motion.calm ? .38 : .83);
      painters[study](context,w,h,motion);
    };
    draw(performance.now());
    return () => cancelAnimationFrame(request);
  },[paused,signals,study]);
  return <canvas ref={canvas} className="live-set-study" data-reactive-study={study} aria-hidden="true" />;
}
