const tau=2*Math.PI;
const color=(h:number,s:number,l:number)=>`hsl(${h},${s}%,${l}%)`;
const petals=Array.from({length:23},(_,i)=>{
  const inner=i>=13, n=inner?10:13;
  return {inner,angle:(i%n)*tau/n+(inner?.31:0),length:(inner?.66:.97)*(1+.048*Math.sin(i*3.7)),seed:i*1.23};
});

export function drawFlower(g:CanvasRenderingContext2D,w:number,h:number,elapsed:number,energy:number,reduced:boolean){
  const t=reduced?3:elapsed;
  const sunset=(1-Math.cos(t*.17))*.5;
  const backdrop=g.createLinearGradient(0,h*.82,w,h*(.16+.1*Math.sin(t*.08)));
  backdrop.addColorStop(0,color(301+sunset*76,51,20));
  backdrop.addColorStop(.48,color(324+sunset*65,65,36));
  backdrop.addColorStop(1,color(262+sunset*143,51,16));
  g.fillStyle=backdrop;g.fillRect(0,0,w,h);
  const cx=w*.45,cy=h*.425,unit=Math.min(w*.36,h*.41);
  const haze=g.createRadialGradient(w*(.34+.12*Math.sin(t*.105)),h*.53,0,w*.38,h*.51,Math.max(w,h)*.66);
  haze.addColorStop(0,"rgba(255,140,106,.27)");haze.addColorStop(1,"rgba(29,10,40,0)");
  g.fillStyle=haze;g.fillRect(0,0,w,h);
  g.save();g.translate(cx,cy);g.scale(unit,unit);
  const lean=.058*Math.sin(t*.25);
  g.rotate(lean);
  const stem=g.createLinearGradient(-.25,0,.18,1.4);
  stem.addColorStop(0,"#567569");stem.addColorStop(.38,"#acc28a");stem.addColorStop(.53,"#39595e");stem.addColorStop(1,"#18293b");
  g.fillStyle=stem;g.beginPath();g.moveTo(-.07,.02);g.bezierCurveTo(-.17,.56,.55,.86,.08,1.72);
  g.bezierCurveTo(.66,1.02,.08,.53,.07,.02);g.closePath();g.fill();
  for(const [x,y,side] of [[.12,.59,1],[.21,.85,-1],[.25,1.05,1]]){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+side*.07,y+.02,x+side*.14,y-.10);
    g.quadraticCurveTo(x+side*.09,y+.07,x,y+.08);g.fill();
  }
  const rotation=.14*Math.sin(t*.22)+t*.065;
  const opening=.72+.24*(1-Math.exp(-t*.21))+.035*energy;
  const tilt=.63+.09*Math.sin(t*.21);
  const ordered=petals.map(p=>({...p,a:p.angle+rotation})).sort((a,b)=>Math.sin(a.a)*a.length-Math.sin(b.a)*b.length);
  for(const p of ordered){
    const ca=Math.cos(p.a),sa=Math.sin(p.a);
    const point=(s:number,v:number)=>{
      const breadth=(p.inner?.18:.245)*Math.pow(Math.max(0,Math.sin(Math.PI*s)),.53)*v;
      const r=.125+s*p.length*opening;
      const z=(p.inner?.46:.31)*Math.sin(s*Math.PI*.88)+.17*s*s+.105*(1-v*v)*Math.sin(s*Math.PI)
        +.025*Math.sin(p.seed+4*s)*s;
      return [ca*r-sa*breadth,tilt*(sa*r+ca*breadth)-z*.87];
    };
    for(let k=0;k<12;k++){
      const s=k/12,next=(k+1)/12;
      const hue=196+149*Math.sin(t*.31-3*s+.25*Math.sin(p.seed));
      const light=36+19*s+9*Math.cos(p.a+1.4);
      const [lx,ly]=point((s+next)/2,-1),[rx,ry]=point((s+next)/2,1);
      const gradient=g.createLinearGradient(lx,ly,rx,ry);
      gradient.addColorStop(0,color(hue+17,65,Math.max(16,light-22)));
      gradient.addColorStop(.46,color(hue,89,light+10));
      gradient.addColorStop(.76,color(hue-12,77,light+3));
      gradient.addColorStop(1,color(hue+12,62,light-11));
      g.fillStyle=gradient;g.strokeStyle=gradient;g.lineWidth=.003;
      g.beginPath();for(const [j,[u,v]] of [[s,-1],[next,-1],[next,1],[s,1]].entries()){
        const [x,y]=point(u,v);if(j)g.lineTo(x,y);else g.moveTo(x,y);
      }g.closePath();g.fill();g.stroke();
    }
  }
  const heart=g.createRadialGradient(-.015,-.03,.015,0,0,.14);
  heart.addColorStop(0,"#100d25");heart.addColorStop(.62,"#29172f");heart.addColorStop(.88,"#79524d");heart.addColorStop(1,"#d2ad77");
  g.save();g.scale(1,tilt);g.fillStyle=heart;g.beginPath();g.arc(0,0,.135,0,tau);g.fill();g.restore();g.restore();
}
