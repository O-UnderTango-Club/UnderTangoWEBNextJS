const hues=[49,69,108,156,206,252];
type Point=[number,number];

export function drawPaper(g:CanvasRenderingContext2D,w:number,h:number,elapsed:number,level:number,key:{note:number;strength:number},reduced:boolean){
  const time=reduced?2:elapsed;
  g.fillStyle="#18191c";g.fillRect(0,0,w,h);
  const hold=window.b860&&!reduced ? Math.min(1,elapsed/9):0;
  const quiet=hold*hold*(3-2*hold);
  const scale=Math.min(w*.68,h*.96)*(1-.46*quiet+.07*level*quiet);
  g.save();
  g.translate(w*.46,h*.49);g.scale(scale,scale);
  const angle=-.09+.045*Math.sin(time*.19);
  g.transform(1,angle,.14+.035*Math.sin(time*.16),.94,0,0);
  const ground=g.createLinearGradient(-.45,-.36,.45,.38);
  ground.addColorStop(0,"#e5dfcd");ground.addColorStop(.53,"#cfbca9");ground.addColorStop(1,"#a59891");
  g.beginPath();g.rect(-.49,-.4,.98,.8);g.clip();
  g.fillStyle=ground;g.fillRect(-.49,-.4,.98,.8);
  for(let col=0;col<hues.length;col++){
    const x=-.39+.143*col;
    const breath=(1+Math.sin(time*.75-col*.83))*.5;
    const selected = key.note % hues.length;
    const accent = key.strength * Math.exp(-Math.abs(selected-col)*1.65);
    const lift=.016+(.024*breath+.052*level)*(1-(Math.abs(col-2.5)>1?quiet:0))+(reduced ? .017 : .059)*accent;
    const pitch=.046+.006*breath+.007*level;
    const top=-pitch*5.5+.018*Math.sin(col*1.6);
    const width=.084+.008*Math.cos(col);
    const lip=(row:number):Point=>{
      const z=(row%2)*lift;
      return [x-z*.78,top+row*pitch-z*.67];
    };
    // Each valley casts a separate pool on the backing sheet. A lifted fold
    // broadens the bounce without changing the hue of the incident light.
    for(let row=1;row<12;row+=2){
      g.save();g.translate(x+width*.86+lift*.65,top+row*pitch+.009);
      g.scale(.085+lift*.6,.033+lift*.46);
      const pool=g.createRadialGradient(0,0,0,0,0,1);
      pool.addColorStop(0,`rgba(180,26,39,${.52+lift*2})`);pool.addColorStop(.48,"rgba(216,50,54,.32)");pool.addColorStop(1,"rgba(208,48,49,0)");
      g.fillStyle=pool;g.fillRect(-1,-1,2,2);g.restore();
    }
    for(let row=0;row<11;row++){
      const [ax,ay]=lip(row),[bx,by]=lip(row+1);
      const lit=row%2===0;
      const face=g.createLinearGradient(ax,ay,bx+width*.24,by);
      const l=(lit?60+breath*6:30+breath*4)+23*accent;
      const hue=hues[col]+accent*(17+(key.note%12)*4);
      face.addColorStop(0,`hsl(${hue+row*.6},54%,${l+9}%)`);
      face.addColorStop(.78,`hsl(${hue},62%,${l}%)`);
      face.addColorStop(1,`hsl(${hue+(lit?0:-8)},49%,${l+(lit?4:-5)}%)`);
      g.beginPath();g.moveTo(ax,ay);g.lineTo(ax+width,ay+.012);
      g.lineTo(bx+width,by+.012);g.lineTo(bx,by);g.closePath();g.fillStyle=face;g.fill();
      g.beginPath();g.moveTo(ax,ay);g.lineTo(ax+width,ay+.012);
      g.strokeStyle=lit?"rgba(71,39,44,.35)":"rgba(255,243,208,.59)";
      g.lineWidth=.0018+accent*.003;
      if (accent>.10 && (row+key.note)%3===0) g.strokeStyle=`rgba(255,247,210,${.59+accent*.37})`;
      g.stroke();
    }
  }
  g.restore();
}
