import { drawVideoFrame, projectionLight, soundDisplacement, type ReadCameraEnvironment } from "./camera-interaction";

export function drawAsciiCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, readEnvironment: ReadCameraEnvironment) {
  const ink = canvas.getContext("2d");
  const sampler = document.createElement("canvas");
  const pixels = sampler.getContext("2d", {willReadFrequently:true});
  if (!ink || !pixels) return;
  const glyphs = " .,:;+=x#%@";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frame = 0, previous = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - previous < 65 || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    previous = now;
    const width = Math.round(canvas.clientWidth), height = Math.round(canvas.clientHeight);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {canvas.width = width; canvas.height = height;}
    const cols = Math.min(140, Math.max(30, Math.floor(width / 8)));
    const step = width / cols, font = step / .6, rows = Math.max(1, Math.ceil(height / font));
    if (sampler.width !== cols || sampler.height !== rows) {sampler.width = cols; sampler.height = rows;}
    drawVideoFrame(pixels,video,width,height,cols,rows);
    const rgba = pixels.getImageData(0, 0, cols, rows).data;
    const { strength, audio, image }=readEnvironment(now,width,height);
    const bass=audio.low*strength, air=audio.high*strength, tint=(image?.tint ?? 0)*strength;
    ink.clearRect(0, 0, width, height);
    ink.font = font + 'px "Courier New", monospace';
    ink.textBaseline = "top";
    for(let y=0; y<rows; y++){
      let line = "";
      for(let x=0; x<cols; x++){
        const i = (y*cols+x)*4;
        const luma = (.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2])/255;
        const overlay=projectionLight(image,x/cols,y/rows)*strength;
        const density = Math.min(1, Math.max(0, (luma-.45)*(1+bass*.45)+.45+overlay*.34));
        line += glyphs[Math.round(density*(glyphs.length-1))];
      }
      const offset=reduceMotion ? 0 : soundDisplacement(audio.wave,y/rows)*strength*font*.6;
      ink.fillStyle = `hsl(${163 + 36*y/rows + air*110 + tint},76%,${68+bass*13}%)`;
      ink.fillText(line, offset, y*font);
    }
  };
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
