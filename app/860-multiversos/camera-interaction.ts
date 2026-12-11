import type { ProjectionSignals } from "./projection-signals";

const width = 28;
const height = 16;
type ProjectionImage = { pixels:Uint8ClampedArray; tint:number };
export type CameraEnvironment = {
  strength:number;
  key: { note:number; strength:number };
  audio:ProjectionSignals["current"];
  image:ProjectionImage|null;
};
export type ReadCameraEnvironment = (time:number,viewWidth:number,viewHeight:number)=>CameraEnvironment;

export function drawVideoFrame(ink:CanvasRenderingContext2D,video:HTMLVideoElement,
    viewWidth:number,viewHeight:number,drawWidth:number,drawHeight:number,fit:"cover"|"contain"="cover") {
  const w=video.videoWidth, h=video.videoHeight;
  if (fit==="contain") {
    const scale=Math.min(viewWidth/w,viewHeight/h);
    const targetWidth=w*scale/viewWidth*drawWidth, targetHeight=h*scale/viewHeight*drawHeight;
    ink.drawImage(video,(drawWidth-targetWidth)/2,(drawHeight-targetHeight)/2,targetWidth,targetHeight);
    return;
  }
  const scale=Math.max(viewWidth/w,viewHeight/h);
  const cropWidth=viewWidth/scale, cropHeight=viewHeight/scale;
  ink.drawImage(video,(w-cropWidth)/2,(h-cropHeight)/2,cropWidth,cropHeight,0,0,drawWidth,drawHeight);
}

export function projectionLight(image:ProjectionImage|null,x:number,y:number) {
  if (!image) return 0;
  const column=Math.min(width-1,Math.max(0,Math.floor(x*width)));
  const row=Math.min(height-1,Math.max(0,Math.floor(y*height)));
  const i=(row*width+column)*4, p=image.pixels;
  return (p[i]+2*p[i+1]+p[i+2])*p[i+3]/(4*255*255);
}

export function soundDisplacement(wave:Uint8Array,x:number) {
  return (wave[Math.min(wave.length-1,Math.floor(x*wave.length))]-128)/128;
}

function canSample(video:HTMLVideoElement) {
  if (video.hidden || video.readyState<2 || !video.videoWidth || !video.videoHeight || !video.currentSrc) return false;
  const source=new URL(video.currentSrc,document.baseURI);
  return source.origin===window.location.origin || source.protocol==="data:" ||
    (window.location.protocol==="file:" && source.protocol==="file:");
}

export function sampleStageVideo(stage:HTMLElement|null) {
  const surface=document.createElement("canvas");
  surface.width=width; surface.height=height;
  const ink=surface.getContext("2d",{willReadFrequently:true});
  let latest:ProjectionImage|null=null, previous=-Infinity;
  let lastWidth=0,lastHeight=0;
  return (time:number,viewWidth:number,viewHeight:number)=>{
    if (!stage || !ink) return null;
    if (time-previous<130 && viewWidth===lastWidth && viewHeight===lastHeight) return latest;
    previous=time;lastWidth=viewWidth;lastHeight=viewHeight;
    const layers=Array.from(stage.querySelectorAll<HTMLVideoElement>("video.av-layer, video.scene-film"))
      .filter(canSample)
      .map(video=>({video,opacity:Number(video.style.opacity || 1)}))
      .filter(layer=>layer.opacity>0)
      .sort((a,b)=>b.opacity-a.opacity).slice(0,3).reverse();
    if (!layers.length) { latest=null; return latest; }
    ink.clearRect(0,0,width,height);
    try {
      for (const {video,opacity} of layers) {
        ink.globalAlpha=opacity;
        const fit=video.classList.contains("av-layer") || video.style.objectFit==="contain" ? "contain" : "cover";
        drawVideoFrame(ink,video,viewWidth,viewHeight,width,height,fit);
      }
      const pixels=ink.getImageData(0,0,width,height).data;
      let tint=0;
      for (let i=0;i<pixels.length;i+=4) {
        tint+=(pixels[i]-.4*pixels[i+1]-.6*pixels[i+2])*pixels[i+3]/(255*255);
      }
      latest={pixels,tint:Math.max(-1,Math.min(1,3*tint/(width*height)))*95};
    } catch {
      // A video that cannot be sampled should never interrupt the live camera.
      surface.width=width;
      latest=null;
    }
    return latest;
  };
}
