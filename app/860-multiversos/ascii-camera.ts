import { drawVideoFrame, projectionLight, soundDisplacement, type ReadCameraEnvironment } from "./camera-interaction";

export function drawAsciiCamera(video: HTMLVideoElement, canvas: HTMLCanvasElement, readEnvironment: ReadCameraEnvironment, square = false) {
  const ink = canvas.getContext("2d");
  const sampler = document.createElement("canvas");
  const pixels = sampler.getContext("2d", {willReadFrequently:true});
  if (!ink || !pixels) return;
  const glyphs = " .,:;+=x#%@";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const panel = document.createElement("canvas");
  panel.width = panel.height = 144;
  const panelInk = square ? panel.getContext("2d",{willReadFrequently:true}) : null;
  const trails=panelInk ? Array.from({length:2},()=>{
    const layer=document.createElement("canvas");
    layer.width=layer.height=panel.width;
    return {layer,ink:layer.getContext("2d"),valid:false};
  }) : [];
  const contour=panelInk?.createImageData(panel.width,panel.height);
  let trailIndex=0;
  let envelope = 0;
  let frame = 0, previous = 0;
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (now - previous < 65 || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    const dt = Math.min(.15,(now-previous)/1000);
    previous = now;
    const width = Math.round(canvas.clientWidth), height = Math.round(canvas.clientHeight);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {canvas.width = width; canvas.height = height;}
    const cols = Math.min(140, Math.max(30, Math.floor(width / 8)));
    const step = width / cols, font = step / .6, rows = Math.max(1, Math.ceil(height / font));
    if (sampler.width !== cols || sampler.height !== rows) {sampler.width = cols; sampler.height = rows;}
    drawVideoFrame(pixels,video,width,height,cols,rows);
    const rgba = pixels.getImageData(0, 0, cols, rows).data;
    const { strength, audio, image, key }=readEnvironment(now,width,height);
    const bass=audio.low*strength, air=audio.high*strength, tint=(image?.tint ?? 0)*strength;
    ink.clearRect(0, 0, width, height);
    if (square) {
      envelope += (Math.min(1, audio.rms*4 + audio.low*.6)*strength-envelope)*(1-Math.exp(-dt*3));
      ink.fillStyle = image ? "rgba(0,0,0,.87)" : "#030303";
      ink.fillRect(0,0,width,height);
    }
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
      const accent=key.strength*strength;
      const offset=reduceMotion ? 0 : (soundDisplacement(audio.wave,y/rows)*.6+Math.sin(y*.74-now*.004)*accent*1.5)*strength*font;
      ink.fillStyle = `hsl(${163 + 155*y/rows + air*110 + tint + (key.note%12)*accent*8},83%,${66+bass*13}%)`;
      ink.fillText(line, offset, y*font);
    }
    if (panelInk) {
      const n = panel.width;
      drawVideoFrame(panelInk,video,1,1,n,n);
      const frameData=panelInk.getImageData(0,0,n,n), p=frameData.data;
      const side=Math.round(Math.min(width,height)*(.48+(reduceMotion ? 0 : .045*envelope)));
      const left=Math.round((width-side)/2), top=Math.round((height-side)/2);
      const echo=Boolean(image && strength>0 && !reduceMotion);
      for(let y=0;y<n;y++) {
        let last=0;
        for(let x=0;x<n;x++) {
          const i=(y*n+x)*4;
          const luma=(p[i]*.30+p[i+1]*.58+p[i+2]*.12)/255;
          const light=projectionLight(image,(left+x*side/n)/width,(top+y*side/n)/height)*strength;
          const grain=((x*37+y*17+(x*y)%31)%23)/23-.5;
          const tone=luma+grain*.055+light*.13;
          const edge=x>0 && Math.abs(luma-last)>.13;
          last=luma;
          const green=tone>.52-envelope*.055;
          if (echo && contour) {
            const pixels=contour.data;
            pixels[i]=trailIndex ? 252 : 24; pixels[i+1]=trailIndex ? 67 : 215; pixels[i+2]=245;
            pixels[i+3]=edge ? 255 : 0;
          }
          const shade=edge || tone<.13 ? 0 : Math.min(1,.48+Math.floor(tone*5)*.12+grain*.12);
          p[i]=shade*(green?40:251); p[i+1]=shade*(green?255:25); p[i+2]=shade*(green?30:37);
        }
      }
      panelInk.putImageData(frameData,0,0);
      ink.imageSmoothingEnabled=false;
      ink.drawImage(panel,left,top,side,side);
      if (echo && contour) {
        ink.save();
        ink.beginPath(); ink.rect(left,top,side,side); ink.clip();
        for (let age=1;age<=2;age++) {
          const past=trails[(trailIndex+age)%2];
          if (!past.valid) continue;
          ink.globalAlpha=(.06+.22*envelope)*strength/age;
          ink.drawImage(past.layer,left+side*.014*age,top,side,side);
        }
        ink.restore();
        trails[trailIndex].ink?.putImageData(contour,0,0);
        trails[trailIndex].valid=true;
        trailIndex=1-trailIndex;
      } else {
        for (const past of trails) past.valid=false;
      }
      ink.strokeStyle="#90ec9b";
      ink.lineWidth=1;
      ink.strokeRect(left+.5,top+.5,side-1,side-1);
    }
  };
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
