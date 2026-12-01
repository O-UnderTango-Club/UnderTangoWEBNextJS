import type {ProjectionSignals} from "./projection-signals";

const tau=2*Math.PI;
const hues=[164,31,259,199];
const bands=[[1,5],[5,13],[13,32],[32,96]];

// All lengths are fractions of the disk radius. Motion follows the score clock.
export function drawFourPoles(g:CanvasRenderingContext2D,width:number,height:number,
    signal:ProjectionSignals["current"],bins:Uint8Array,openings:number[],dt:number,reduced:boolean) {
  const radius=Math.min(width*.36,height*.39);
  const turn=reduced ? 0 : signal.beats*tau/112;
  const pitch=signal.frequency>0 ? Math.round(69+12*Math.log2(signal.frequency/440)) : -1;
  g.save();
  g.translate(width*.47,height*.49);
  g.scale(radius,radius);
  g.fillStyle="#03070d";
  g.beginPath();g.arc(0,0,1.04,0,tau);g.fill();
  g.rotate(turn);
  g.lineWidth=1/radius;
  for(let ring=1;ring<=9;ring++){
    const r=.16+ring*.09;
    g.strokeStyle=ring%3===0 ? "#436773" : "#27424d";
    g.setLineDash([(.009+ring*.002)*r,.032*r]);
    g.lineDashOffset=(ring%2 ? turn : -turn)*r;
    g.beginPath();g.arc(0,0,r,0,tau);g.stroke();
  }
  g.setLineDash([]);
  for(let pole=0;pole<4;pole++){
    const [lo,hi]=bands[pole];
    let sum=0;for(let i=lo;i<hi;i++)sum+=bins[i];
    const target=Math.min(1,sum/(255*(hi-lo))+.8*(pitch>=0 && pitch%4===pole ? signal.attack : 0));
    openings[pole]+=(target-openings[pole])*(1-Math.exp(-dt*(target>openings[pole]?7:2)));
    const open=openings[pole], hue=hues[pole];
    g.save();g.rotate(pole*tau/4+.32);
    g.translate(.44+.09*open,0);
    for(let line=0;line<8;line++){
      g.strokeStyle="hsla("+((hue+line*2)%360)+",77%,65%,"+(.3+.045*line)+")";
      g.lineWidth=(line===7?1.5:.8)/radius;
      g.beginPath();
      for(let j=0;j<=55;j++){
        const u=j/55, angle=u*tau*(1.04+.09*open)+line*.072+turn*.27;
        const r=.018+u*(.23+.105*open)+line*.008;
        const x=Math.cos(angle)*r-.13*u*u, y=Math.sin(angle)*r*.72;
        if(j===0)g.moveTo(x,y);else if(j%14!==0)g.lineTo(x,y);else g.moveTo(x,y);
      }
      g.stroke();
    }
    g.fillStyle="hsl("+hue+",84%,76%)";
    for(let i=0;i<22;i++){
      const a=i*2.39996+turn*.43,r=.085+((i*13)%23)/23*(.24+.1*open);
      const size=(i%5===0?2.2:1.2)/radius;
      g.fillRect(Math.cos(a)*r,Math.sin(a)*r*.75,size,size);
    }
    g.beginPath();g.arc(0,0,.012+.018*open,0,tau);g.fill();g.restore();
  }
  g.restore();
}
