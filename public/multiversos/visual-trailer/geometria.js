const PI=Math.PI,TAU=2*PI,COUNT=860;
const sin=Math.sin,cos=Math.cos;
const swirl=[.86,.99,1.10],reachByLayer=[1.73,1.29,.89],breadth=[.83,.65,.45],baseZ=[-.28,-.03,.19],riseZ=[.43,.65,.79];
export const clip=(x,a,b)=>Math.max(a,Math.min(b,x));
export function smooth(a,b,x){const t=clip((x-a)/(b-a),0,1);return t*t*(3-2*t);}
export function stages(p){
  return [smooth(.055,.29,p),smooth(.37,.51,p),smooth(.55,.68,p),smooth(.845,.973,p)];
}
function flower(j,u,v,t,art,d,out){
  const g=j<9?0:j<16?1:2,a=d.phi[j],s=d.seed[j],pe=art[j],mid=Math.max(sin(PI*u),0)**.70;
  const ang=a+swirl[g]*u+.18*sin(PI*u)+.066*sin(t*.38+a)+pe*(.18+.45*u);
  const reach=reachByLayer[g]*(.91+.18*s),rad=.045+u**.87*reach-.092*v*v*mid;
  const width=breadth[g]*(.015+.95*mid+.1*u)*(1+.045*sin(7*u+3*s));
  const side=v*width+.13*sin(2.8*u+.38)*u;
  let z=baseZ[g]+riseZ[g]*sin(PI*u*.87)+(.35+.13*s)*u**3;
  z+=(-.31+.71*v*v+.19*v)*mid+.08*sin(7.5*v+3.1*u+.6*s)*mid*u+.082*sin(t*.55+a+v)*u*u;
  z+=pe*(.1+.47*u**1.4)+.05*sin(17*v+2*u)*u*u;
  out[0]=cos(ang)*rad-sin(ang)*side;out[1]=sin(ang)*rad+cos(ang)*side;out[2]=z;
}
function fabricAt(id,corner,time,out){
  const x=corner&1,y=(corner>>1)&1,z=(corner>>2)&1;
  const v=((Math.floor(id/20)+.09+y*.82)/43-.5)*1.12;
  const a=(id%20+.004+x*.992)/20*TAU,p=time*.26;
  const aa=a+.4*v+.09*sin(3*a+p);
  const rr=1.03+.3*cos(3*aa+.4+p)+v*(.76*cos(1.5*aa+.22)+.22);
  out[0]=rr*cos(aa)*1.12;out[1]=rr*sin(aa);out[2]=.48*sin(3*aa+.4+p)+v*sin(1.5*aa+.22)*1.28+(z-.5)*.013;
}
const rates={pressure:5.5,shear:9,fold:7.8,cut:11,trace:13.5};
export class Geometria860{
 constructor(data){
  this.d=data;this.pack=new Float32Array(COUNT*36);this.center=new Float32Array(COUNT*3);
  this.em=new Float32Array(COUNT);this.art=new Float32Array(20);this.lines=new Float32Array(70000);
  for(let i=0;i<COUNT;i++)this.pack.set([0,data.gphase[i],data.source_layer[i],data.phase2[i]],i*36+32);
 }
 update(p,time,now,input){
  const d=this.d,w=stages(p),full=[d.R,d.C,d.F,d.P,d.R2];
  let seg=0;while(seg<4 && w[seg]>=1)seg++;
  const blend=seg<4?w[seg]:0,A=full[seg],B=full[Math.min(4,seg+1)],fl=w[2]*(1-w[3]);
  const fol=w[1]*(1-w[2]),grid=w[0]*(1-w[1]);
  const petals=smooth(.573,.67,p)*(1-smooth(.849,.935,p));
  const dissolve=smooth(.602,.674,p)*(1-smooth(.842,.920,p));
  const active=input.events.filter(e=>e.at<=now && now-e.at<=1.1).map(e=>({...e,age:now-e.at,a:e.amp*Math.exp(-(now-e.at)*rates[e.kind])})).filter(e=>e.a>=.006);
  this.art.fill(0);
  for(let j=0;j<20;j++){
    let pe=0;const phi=d.phi[j],group=j<9?0:j<16?1:2;
    for(const e of active){
      const k=e.kind,a=e.a,s=e.polarity,n=e.phase,m=cos(phi*1.7+n+group*.43);
      if(k==='pressure')pe+=a*(.38+.30*m);
      else if(k==='fold')pe+=s*a*(.62*m+.18);
      else if(k==='trace')pe+=a*s*.34*m;
      else pe+=a*s*(.37*m+.13);
      if(e.structural)pe+=s*a*.18*sin(phi+n);
    }
    const held=input.bands;this.art[j]=pe+(.055*held[0]+.042*held[2])*sin(phi+.4)+.036*held[1]*cos(2*phi-.25);
  }
  this.grid=grid;this.folio=fol;this.flower=fl;this.petals=petals;this.drawCells=dissolve<.99999;
  if(!this.drawCells){this.lineCount=0;return;}
  const raw=new Float64Array(24),tmp=new Float64Array(3);
  for(let i=0;i<COUNT;i++){
    const st=i*24,loc=smooth(0,1,blend+(d.source_layer[i]-.5)*.23*sin(PI*blend));
    let x=0,y=0,z=0;
    for(let v=0;v<24;v+=3){
      for(let k=0;k<3;k++)raw[v+k]=A[st+v+k]+(B[st+v+k]-A[st+v+k])*loc;
      x+=raw[v];y+=raw[v+1];z+=raw[v+2];
    }
    x/=8;y/=8;z/=8;
    const arc=sin(PI*loc),stage=seg+1;
    const ax=arc*.22*sin(y*2.6+stage),ay=arc*.16*sin(x*2.1-stage),az=arc*.42*sin(x*1.4+y*.55+stage);
    x+=ax;y+=ay;z+=az;
    let tx=0,ty=0,tz=0,rx=0,ry=0,rz=0,emit=0;
    for(const e of active){
      const v=sin(x*1.45+y*.98+z*.59+e.phase),axis=Math.tanh(v*3.4),a=e.a,s=e.polarity;
      if(e.kind==='pressure'){
        const r=Math.sqrt(x*x+y*y+.26*z*z+.035),wave=Math.exp(-(((r-.30-e.age*4.5)/.19)**2));
        tx+=a*(.16+.26*wave)*x/r;ty+=a*(.16+.26*wave)*y/r;tz+=a*(z*.42+s*axis*.10);ry+=a*s*axis*.19;emit+=a*wave*.56;
      }else if(e.kind==='fold'){
        tz+=a*s*axis*.28;ty+=a*s*axis*.11;rz+=a*s*axis*.42;ry+=a*s*(.11+.30*axis);emit+=a*.22*(.5+.5*axis);
      }else if(e.kind==='trace'){
        const strip=Math.max(0,1-Math.abs(v+.31-e.age*2.1)*3.4);
        tz+=strip*a*(e.structural?.14:.07);tx+=strip*a*s*.14;ry+=strip*a*s*.54;rz+=strip*a*.22;emit+=a*strip*(e.structural?1.5:1.15);
      }else{
        tx+=a*s*axis*(e.kind==='shear'?.235:.19);ty-=a*s*axis*.12;rz+=a*s*axis*.34;rx+=a*axis*.21;emit+=a*.20*Math.max(0,v);
      }
      if(e.structural){tx+=s*a*.123*axis;ty+=a*.072*axis;tz+=s*a*.066*axis;rz+=s*a*.17*axis;}
    }
    x=0;y=0;z=0;
    for(let corner=0;corner<8;corner++){
      const k=3*corner;
      raw[k]+=ax;raw[k+1]+=ay;raw[k+2]+=az;
      if(fl>.0001){
        const id=d.pp[i],j=Math.floor(id/43),q=id%43,edge=q<19?-1:q<38?1:0,count=q<38?19:5;
        const u=((q<19?q:q<38?q-19:q-38)+.02+(corner&1)*.96)/count;
        const v=edge===0?.22+.02*(((corner>>1)&1)-.5):edge*(.991-.039*((corner>>1)&1));
        flower(j,u,v,time,this.art,d,tmp);tmp[2]+=(((corner>>2)&1)-.5)*.010;
        for(let n=0;n<3;n++)raw[k+n]+=(tmp[n]-d.P[st+k+n])*fl;
      }
      x+=raw[k];y+=raw[k+1];z+=raw[k+2];
    }
    x/=8;y/=8;z/=8;const move=1-.95*fl;
    const cx=x+tx*move,cy=y+ty*move,cz=z+tz*move,base=i*36;
    const sx=sin(rx),sy=sin(ry),sz=sin(rz),coX=cos(rx),coY=cos(ry),coZ=cos(rz);
    let mx=0,my=0,mz=0;
    for(let corner=0;corner<8;corner++){
      const k=corner*3,b=base+corner*4;
      let xx=raw[k]-x,yy=raw[k+1]-y,zz=raw[k+2]-z;
      let h=yy*coX-zz*sx;zz=yy*sx+zz*coX;yy=h;h=xx*coY+zz*sy;zz=-xx*sy+zz*coY;xx=h;
      h=xx*coZ-yy*sz;yy=xx*sz+yy*coZ;xx=h;
      this.pack[b]=cx+xx*(1-dissolve);this.pack[b+1]=cy+yy*(1-dissolve);this.pack[b+2]=cz+zz*(1-dissolve);
      if(fol>0){fabricAt(d.fp[i],corner,time,tmp);for(let n=0;n<3;n++)this.pack[b+n]+=(tmp[n]-d.F[st+k+n])*fol*.58;}
      mx+=this.pack[b];my+=this.pack[b+1];mz+=this.pack[b+2];
    }
    this.center[i*3]=mx/8;this.center[i*3+1]=my/8;this.center[i*3+2]=mz/8;
    this.em[i]=Math.min(2,emit);this.pack[base+32]=this.em[i];
  }
  this.writeLines(time,input.bands,active);
 }
 writeLines(t,held,cues){
   const d=this.d,grid=this.grid,arr=this.lines;let n=0;
   const append=(x,y,z,e,c)=>{arr[n++]=x;arr[n++]=y;arr[n++]=z;arr[n++]=e;arr[n++]=c;};
   if(grid>.02){
    for(let i=0;i<d.connections.length;i+=2){
      const a=d.connections[i],b=d.connections[i+1],power=grid*(.13+.24*d.gphase[a]+.135*(this.em[a]+this.em[b])),color=.17+.55*d.phase2[a];
      for(const j of [a,b])append(this.center[3*j],this.center[3*j+1],this.center[3*j+2],power,color);
    }
    for(let j=0;j<32;j++){
      const lane=j/31-.5;let prev=null;
      for(let s=0;s<63;s++){
        const u=-1+s/31,ph=lane*4.4+u*4+t*.39;let pulse=0,bend=0;
        for(const e of cues){
          if(e.age>.733)continue;
          const center=e.polarity>0?-.87+e.age*4.05:.87-e.age*4.05;
          const b=Math.exp(-(((u-center)/(.17+.11*e.age))**2));
          pulse+=e.amp*b*Math.exp(-e.age*2.65);bend+=e.polarity*e.amp*b*.095;
        }
        const point=[1.62*u+.075*cos(ph),.53*u+.205*sin(3.1*u+t*.42)+lane*(.24+.15*sin(ph))+.11*cos(ph)+bend*.74,-.15+.35*sin(2.7*u+t*.27)+.21*sin(ph)+.15*held[1]*cos(3*u)+bend];
        const power=grid*(.12+.16*cos(lane*6.2)**2+.60*pulse)*(.75+.25*sin(ph)**2),color=.18+.65*j/31;
        if(prev){append(...prev,power,color);append(...point,power,color);}prev=point;
      }
    }
   }
   for(let i=0;i<COUNT;i++)if(this.em[i]>.09){
     const b=i*36,at=b+28,to=b+24,v=this.pack,power=Math.min(.95,.15+.64*this.em[i]),color=.1+.75*d.phase2[i];
     append(v[at],v[at+1],v[at+2],power,color);append(v[to]+.18*(v[to]-v[at]),v[to+1]+.18*(v[to+1]-v[at+1]),v[to+2]+.18*(v[to+2]-v[at+2]),power,color);
   }
   this.lineCount=n/5;
 }
}
