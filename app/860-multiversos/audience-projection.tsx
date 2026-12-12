import { useEffect, useRef } from "react";
import { drawAsciiCamera } from "./ascii-camera";
import { drawHachiCamera } from "./camera-visuals";
import { drawWindCamera } from "./camera-wind";
import { drawVideoFrame, projectionLight, sampleStageVideo, soundDisplacement, type ReadCameraEnvironment } from "./camera-interaction";
import { useProjectionSignals } from "./projection-signals";
import { keyboardGesture } from "./midi-projection";
import { drawScoreCamera, scoreCameraProfile } from "./camera-sequence";

export type CameraStatus = "off" | "opening" | "live" | "permission" | "unavailable" | "disconnected";
export type CameraTreatment = "contour" | "ascii" | "square";

type Props = {
  treatment: CameraTreatment | "hachi" | "wind" | "sequence";
  scene: number | null;
  visible: boolean;
  windowed: boolean;
  interaction: number;
  side?:boolean;
  live: boolean;
  onStatus: (status: CameraStatus) => void;
};

const columns = 112;
const rows = 64;

export function AudienceProjection({ interaction, live, onStatus, treatment, scene, visible, windowed, side=false }: Props) {
  const camera = useRef<HTMLVideoElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const signals = useProjectionSignals();
  const strength = useRef(interaction/100);
  strength.current = interaction/100;
  const profile = treatment === "sequence" || treatment === "ascii" ? scoreCameraProfile(scene,treatment==="ascii").name
    : treatment === "hachi" ? "hachi" : treatment === "wind" ? scene===83?"viento":"viento de luz" : undefined;

  useEffect(() => {
    const video = camera.current!;
    let active = true;
    let stream: MediaStream | undefined;
    const interrupted = () => { if (active) onStatus("disconnected"); };

    async function openCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
        });
        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        const track=stream.getVideoTracks()[0];
        if (!track || track.readyState !== "live") throw new Error("Cámara sin imagen");
        track.addEventListener("ended", interrupted);
        video.srcObject = stream;
        await video.play();
        if (active) onStatus("live");
      } catch (error) {
        if (!active) return;
        onStatus(error instanceof DOMException && error.name === "NotAllowedError" ? "permission" : "unavailable");
      }
    }
    void openCamera();
    return () => {
      active = false;
      stream?.getVideoTracks().forEach(track => track.removeEventListener("ended", interrupted));
      stream?.getTracks().forEach(track => track.stop());
      video.srcObject = null;
    };
  }, [onStatus]);

  useEffect(() => {
    const video = camera.current, surface = overlay.current;
    const ink = surface?.getContext("2d");
    if (!video || !surface || !ink || !live || !visible) return;
    ink.clearRect(0, 0, surface.width, surface.height);
    const readStage=sampleStageVideo(surface.closest<HTMLElement>(".zero-stage"));
    const readEnvironment:ReadCameraEnvironment = (time,width,height) => ({
      strength:strength.current,
      key:keyboardGesture(signals.midi, time, 3.7),
      audio:signals.current,
      image:strength.current>0 || scene===60 ? readStage(time,width,height) : null,
    });
    if (treatment === "hachi") return drawHachiCamera(video, surface, readEnvironment);
    if (treatment === "wind") return drawWindCamera(video, surface, readEnvironment, scene!==83);
    if (treatment === "square") return drawAsciiCamera(video, surface, readEnvironment, true);
    if (treatment === "sequence" || treatment === "ascii") return drawScoreCamera(video, surface, readEnvironment, scoreCameraProfile(scene,treatment==="ascii"), windowed);
    const sampler = document.createElement("canvas");
    sampler.width = columns; sampler.height = rows;
    const pixels = sampler.getContext("2d", { willReadFrequently: true });
    if (!pixels) return;
    const previous = new Uint8Array(columns * rows);
    let raf = 0, last = 0, bass = 0, treble = 0, tint = 0;
    let filter = "";
    const waveOffsets = new Float32Array(columns);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 32 || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
      const dt = Math.min(.1, (now - last) / 1000);
      last = now;
      const width = surface.clientWidth, height = surface.clientHeight;
      if (!width || !height) return;
      drawVideoFrame(pixels,video,width,height,columns,rows);
      const rgb = pixels.getImageData(0, 0, columns, rows).data;
      if (surface.width !== width || surface.height !== height) { surface.width = width; surface.height = height; }
      const { strength: amount, audio, image, key }=readEnvironment(now,width,height);
      const smoothing=1-Math.exp(-dt*9);
      bass+=(audio.low*amount-bass)*smoothing;
      treble+=(audio.high*amount-treble)*smoothing;
      tint+=((image?.tint ?? 0)*amount-tint)*smoothing;
      const impulse=Math.max(audio.attack,key.strength)*amount;
      const force = Math.min(1, bass + treble + impulse);
      const nextFilter = `saturate(${(.9 + force * .78).toFixed(2)}) contrast(${(1 + bass * .12).toFixed(2)}) hue-rotate(${Math.round(tint)}deg)`;
      if (nextFilter!==filter) video.style.filter=filter=nextFilter;
      const dx = width / columns, dy = height / rows;
      if (!reduceMotion) for (let x=0;x<columns;x++) waveOffsets[x]=soundDisplacement(audio.wave,x/columns)*amount*dy*4;
      ink.clearRect(0, 0, width, height);
      ink.lineWidth = Math.max(1, dx * .25);
      for (let band = 0; band < 3; band++) {
        ink.beginPath();
        const hue = 185 + band * 52 + treble * 120 + impulse * 65 + tint;
        ink.strokeStyle = `hsla(${hue},100%,68%,${.12 + force * .7})`;
        for (let y = 1 + band; y < rows; y += 3) {
          for (let x = 1; x < columns; x++) {
            const index = y * columns + x, p = index * 4;
            const luminance = (rgb[p] + 2 * rgb[p + 1] + rgb[p + 2]) / 4;
            const motion = Math.abs(luminance - previous[index]);
            previous[index] = luminance;
            const gradientX = (rgb[p + 1] - rgb[p - 3]);
            const gradientY = (rgb[p + 1] - rgb[p - columns * 4 + 1]);
            const lit=projectionLight(image,x/columns,y/rows)*amount;
            if (Math.abs(gradientX) + Math.abs(gradientY) + motion * force < 48-lit*34) continue;
            const length = (reduceMotion ? .6 : .75 + force * 2.8 + lit*1.6) * dx;
            const magnitude = Math.max(1, Math.hypot(gradientX, gradientY));
            const baseline = y*dy+waveOffsets[x];
            ink.moveTo(x * dx, baseline);
            ink.lineTo(x * dx - gradientY / magnitude * length, baseline + gradientX / magnitude * length);
          }
        }
        ink.stroke();
      }
      // Color keeps the live image, with sparse glyphs drawn along its brightest folds.
      ink.font = Math.max(8,dx*1.13) + 'px ui-monospace, monospace';
      for (let y=2;y<rows;y+=4) {
        for (let x=2;x<columns;x+=5) {
          const i=(y*columns+x)*4;
          const value=(rgb[i]+rgb[i+1]+rgb[i+2])/765;
          const edge=Math.abs(rgb[i+1]-rgb[i-3])/255;
          if (edge<.085 || value<.23) continue;
          const hue=162+x/columns*185+impulse*(key.note%12)*9;
          ink.fillStyle='hsla('+hue+',91%,76%,'+(.36+edge*.48)+')';
          ink.fillText('.:+#%'[Math.min(4,Math.floor(value*5+edge))],x*dx,y*dy+waveOffsets[x]);
        }
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [live, scene, signals, treatment, visible, windowed]);

  return <div className="audience-projection" hidden={!visible} data-live={live} data-treatment={treatment}
    data-camera-profile={profile} data-camera-side={side || undefined}
    data-camera-window={windowed || undefined}
    data-interacting={interaction>0} aria-hidden="true">
    <video ref={camera} muted playsInline />
    <canvas ref={overlay} />
  </div>;
}
