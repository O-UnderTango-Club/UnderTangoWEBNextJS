import type { ProjectionSignals } from "./projection-signals";

// Coordinates in stitches, with the wrist at the bottom of the loom.
const fingers = [
  [-5,  5, -10,  2, -14, -4, 2.2],
  [-5, -2,  -6, -10, -7, -16, 1.75],
  [-1, -4,  -1, -13, -1, -20, 1.9],
  [ 3, -3,   4, -11,  5, -17, 1.65],
  [ 6,  0,   8,  -6,  9, -11, 1.4],
];

function insideSegment(x:number,y:number,ax:number,ay:number,bx:number,by:number,r:number) {
  const dx=bx-ax, dy=by-ay;
  const t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return (x-ax-t*dx)**2+(y-ay-t*dy)**2 < r*r;
}

export function drawStitchedHand(ctx:CanvasRenderingContext2D,w:number,h:number,
    frame:ProjectionSignals["current"],energy:number,quiet:boolean) {
  const unit=Math.min(w/43,h/59), t=quiet?0:frame.time;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.translate(w*.51,h*.50);
  ctx.rotate(-.10+.016*Math.sin(t*.6));
  ctx.scale(unit,unit);
  const fabric=ctx.createRadialGradient(0,1,2,0,1,28);
  fabric.addColorStop(0,"rgba(101,101,112,.58)");
  fabric.addColorStop(1,"rgba(80,80,89,0)");
  ctx.fillStyle=fabric;ctx.fillRect(-28,-28,56,57);
  const selected=Math.max(0,Math.round(12*Math.log2(Math.max(55,frame.frequency)/55)))%5;
  const tips=fingers.map(([ax,ay,bx,by,cx,cy,r],i)=>{
    const bend=quiet?0:Math.sin(t*.8+i)*.33+energy*(i===selected?2.4:.55);
    return [ax,ay,bx,by,cx+bend,cy+Math.abs(bend)*.6,r];
  });
  for(let y=-22;y<=23;y++)for(let x=-17;x<=12;x++){
    const palm=((x-.2)/7.6)**2+((y-4.5)/10.2)**2<1;
    const wrist=y>10 && y<23 && Math.abs(x+(y-10)*.15)<4.2+(y-10)*.035;
    if(!palm && !wrist && !tips.some(([ax,ay,bx,by,cx,cy,r])=>
      insideSegment(x,y,ax,ay,bx,by,r)||insideSegment(x,y,bx,by,cx,cy,r*.90)))continue;
    const noise=Math.sin(x*33.17+y*79.13)*437.53;
    const grain=noise-Math.floor(noise);
    const wave=Math.sin(y*.33+x*.51+t*.93+energy*1.4);
    const accent=(wave+1)*.5;
    const hue=accent>.56?264:146;
    const light=39+grain*15+accent*9+energy*8;
    ctx.fillStyle=grain>.82?"hsl(53 19% "+(light+16)+"%)":"hsl("+hue+" 34% "+light+"%)";
    ctx.fillRect(x-.40,y-.39,.80,.78);
    ctx.strokeStyle="rgba(244,241,223,.59)";ctx.lineWidth=.12;ctx.beginPath();
    const slant=(x+y)%2===0?.26:-.26;
    ctx.moveTo(x-slant,y+.24);ctx.lineTo(x+slant,y-.24);ctx.stroke();
  }
  ctx.restore();
}
