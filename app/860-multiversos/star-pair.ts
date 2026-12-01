// Each outline is stationary. Mirroring the horizontal colour travel on the
// second star sends corresponding bands towards the gap from opposite sides.
export function drawStarPair(g:CanvasRenderingContext2D,w:number,h:number,cycles:number) {
  g.fillStyle="#77797b";
  g.fillRect(0,0,w,h);
  const r=Math.min(w*.211,h*.34);
  const dy=h*.49;
  for (const direction of [1,-1]) {
    const cx=w*.5-direction*r*1.06;
    const gradient=g.createLinearGradient(cx-direction*r,dy-r*.24,cx+direction*r,dy+r*.24);
    for (let i=0;i<=24;i++) {
      const hue=360*(i/24-cycles+1);
      gradient.addColorStop(i/24,`oklch(79% 0.19 ${hue})`);
    }
    g.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5-Math.PI/2;
      const radius=i%2===0 ? r : r*.43;
      const x=cx+Math.cos(a)*radius, y=dy+Math.sin(a)*radius;
      if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
    }
    g.closePath();
    g.lineJoin="round";
    g.lineWidth=Math.max(3,r*.115);
    g.strokeStyle=gradient;
    g.stroke();
  }
}
