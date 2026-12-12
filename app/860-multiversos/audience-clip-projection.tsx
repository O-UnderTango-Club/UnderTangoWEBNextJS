import {useEffect,useRef} from "react";
import {CLIP_MILLISECONDS,decodeClip,frameAt,type ClipEffect,type StageClip} from "./audience-clips";
import {keyboardGesture} from "./midi-projection";
import {useProjectionSignals} from "./projection-signals";

const width = 640, height = 480;
const turns = ["prism","echo","fragments"] as const;
type Effect = Exclude<ClipEffect,"sequence">;
type Ink = CanvasRenderingContext2D;
type Frame = {back:HTMLImageElement;far:HTMLImageElement;now:HTMLImageElement;t:number;bass:number;strike:number;hue:number};

function prism(g:Ink,f:Frame) {
  const drift = (15 + 26 * f.bass + 20 * f.strike) * Math.sin(f.t * 2);
  const vertex = height * .43 + drift;
  for (let i = 0; i < 3; i++) {
    g.save();
    const left = (i - .33) * width / 3;
    const right = (i + 1.03) * width / 3;
    g.beginPath();
    g.moveTo(left,-1);
    g.lineTo(right,-1);
    g.lineTo(right + drift,vertex);
    g.lineTo(right + 12,height);
    g.lineTo(left + 12,height);
    g.lineTo(left + drift,vertex);
    g.closePath();
    g.clip();
    g.filter = "saturate(1.5) contrast(1.14) hue-rotate(" + (f.hue + (i - 1) * 65) + "deg)";
    g.drawImage(f.now,(i - 1) * (15 + drift * .65) - 24,-19,width + 48,height + 38);
    g.restore();
    if (i > 0) {
      g.strokeStyle = i === 1 ? "#70d8eb91" : "#f5b0e896";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(left,0);g.lineTo(left + drift,vertex);g.lineTo(left + 12,height);g.stroke();
    }
  }
}

function echo(g:Ink,f:Frame) {
  const root = g.globalAlpha;
  const sway = Math.sin(f.t * 3) * (24 + f.bass * 39);
  g.filter = "hue-rotate(" + (305 + f.hue) + "deg) saturate(1.65)";
  g.globalAlpha = root * (.51 + f.bass * .17);
  g.drawImage(f.far,-18 + sway,-12,width,height);
  g.filter = "hue-rotate(" + (94 + f.hue) + "deg) saturate(1.45)";
  g.globalAlpha = root * .60;
  g.drawImage(f.back,16 - sway,12,width,height);
  g.filter = "contrast(1.24) saturate(1.18) hue-rotate(" + f.hue + "deg)";
  g.globalAlpha = root * .88;
  const inset = 35 - f.strike * 14;
  g.drawImage(f.now,inset,inset,width - 2 * inset,height - 2 * inset);
}

function fragments(g:Ink,f:Frame) {
  const columns = 5, rows = 6;
  const dw = width / columns, dh = height / rows;
  const sw = f.now.width / columns, sh = f.now.height / rows;
  const root = g.globalAlpha;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const phase = f.t * 2.5 + row * .56 + col * 1.4;
      const dx = Math.sin(phase) * (5 + 23 * f.bass + 17 * f.strike);
      const dy = Math.cos(phase * .72) * (7 + f.bass * 16);
      const hue = f.hue + ((row + col) % 3) * 39;
      const source = Math.sin(phase) > .5 ? f.back : f.now;
      g.globalAlpha = root * (.72 + .25 * (.5 + .5 * Math.sin(phase + .6)));
      const x = col * dw + dx, y = row * dh + dy;
      g.drawImage(source,col * sw,row * sh,sw,sh,x,y,dw - 4,dh - 4);
      g.fillStyle = "hsla(" + hue + ",90%,56%,.30)";
      g.fillRect(x,y,dw - 4,dh - 4);
    }
  }
}

const draw:Record<Effect,(g:Ink,frame:Frame)=>void> = {prism,echo,fragments};

export function AudienceClipProjection({clip,onFinish}:{clip:StageClip;onFinish:(id:string)=>void}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  const live = useRef(signals);
  live.current = signals;

  useEffect(() => {
    const canvas = ref.current, g = canvas?.getContext("2d",{alpha:false});
    if (!canvas || !g) {onFinish(clip.id);return;}
    const context = g;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, timer = 0, disposed = false;
    void decodeClip(clip.frames).then(images => {
      if (disposed || !images.length) return;
      const start = performance.now();
      let last = -Infinity;
      function paint(stamp:number) {
        const at = stamp - start;
        if (at >= CLIP_MILLISECONDS) {onFinish(clip.id);return;}
        frame = requestAnimationFrame(paint);
        if (stamp - last < (reduced ? 98 : 38)) return;
        last = stamp;
        const index = frameAt(at,images.length);
        const key = keyboardGesture(live.current.midi,stamp);
        const audio = live.current.current;
        const bass = Math.min(1,audio.low * .65 + audio.rms * 3);
        const f:Frame = {
          t:at / 1000 * (reduced ? .45 : 1),bass,strike:key.strength,
          now:images[index],back:images[Math.max(0,index - 2)],far:images[Math.max(0,index - 5)],
          hue:18 + audio.high * 63 + (key.note % 12) * key.strength * 7,
        };
        const part = Math.min(2,Math.floor(at / 1700));
        const effect = clip.effect === "sequence" ? turns[part] : clip.effect;
        canvas!.dataset.clipEffect = effect;
        context.fillStyle = "#080817";
        context.fillRect(0,0,width,height);
        const envelope = Math.max(0,Math.min(1,at / 160,(CLIP_MILLISECONDS - at) / 250));
        const blend = clip.effect === "sequence" && part > 0 ? Math.min(1,(at - part * 1700) / 320) : 1;
        if (blend < 1) {
          context.save();
          context.globalAlpha = (1 - blend) * envelope;
          draw[turns[part - 1]](context,f);
          context.restore();
        }
        context.save();
        context.globalAlpha = blend * envelope;
        draw[effect](context,f);
        context.restore();
      }
      frame = requestAnimationFrame(paint);
      timer = window.setTimeout(() => onFinish(clip.id),CLIP_MILLISECONDS);
    }).catch(() => {if (!disposed) onFinish(clip.id);});
    return () => {disposed = true;cancelAnimationFrame(frame);clearTimeout(timer);};
  },[clip,onFinish]);

  return <div className="audience-clip-stage" aria-hidden="true" style={{
    position:"absolute",inset:0,zIndex:3,background:"radial-gradient(ellipse, #161024, #060710 72%)",pointerEvents:"none",
  }}>
    <canvas ref={ref} data-audience-clip="true" width={width} height={height}
      style={{width:"100%",height:"100%",objectFit:"contain",display:"block"}} />
  </div>;
}
