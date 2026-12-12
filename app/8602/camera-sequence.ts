import {asciiGrid,configureAscii,portraitGlyphs} from "../860-multiversos/ascii-grid";
import {drawVideoFrame,projectionLight,type CameraEnvironment,type FilmEdges,type ReadCameraEnvironment} from "./camera-interaction";
import {animateCamera,createCameraSampler,unit} from "./camera-visuals";

export const CAMERA_FIRST_SCENE=60;
type Optic="scan"|"prism"|"pleats"|"echo"|"ribbons"|"panels"|"contour"|"portrait";
type Profile={name:string;optic:Optic;ascii:number;hues:readonly number[]};
const portrait:Profile={name:"retrato ASCII",optic:"portrait",ascii:1,hues:[190,216,273,38]};
const photo:Profile={name:"retrato",optic:"portrait",ascii:0,hues:[192,225,271]};
const looks:Partial<Record<number,readonly [string,Optic,number,number,number,number]>>={
  60:["barrido","scan",0,178,202,263],
  61:["prisma","prism",0,180,251,318],
  62:["pliegues","pleats",.24,190,248,345],
  63:["teselas","panels",.55,202,280,351],
  64:["cintas","ribbons",0,169,209,293],
  66:["trenza","ribbons",.68,286,201,43],
  67:["retícula","panels",.86,126,179,258],
  68:["paneles","panels",.24,317,235,178],
  69:["estela","echo",0,183,239,284],
  70:["surco","contour",0,204,264,325],
  71:["doble exposición","echo",0,201,274,345],
  72:["vidrio","prism",.24,195,241,312],
  73:["grabado","contour",0,154,216,268],
  74:["retrato de signos","portrait",.94,211,278,321],
  75:["contraluz","scan",0,220,265,36],
  77:["espejos","prism",0,195,259,324],
  81:["filigrana ASCII","portrait",1,18,182,228],
  84:["mareas","ribbons",0,197,232,277],
  85:["contorno de luz","contour",0,187,241,319],
  87:["doble retrato","echo",.18,228,282,35],
  88:["reflejo azul","echo",0,185,209,254],
  89:["signos en el agua","ribbons",.54,187,215,269],
  91:["vitrales","prism",0,181,263,320],
  92:["bajorrelieve","contour",0,189,243,312],
  93:["retrato tipográfico","portrait",1,201,254,320],
  94:["doble reflejo","echo",0,194,245,316],
  96:["bordes de tinta","contour",0,169,210,271],
  97:["pliegue de cristal","pleats",.19,179,234,300],
  98:["destellos de agua","ribbons",0,190,230,276],
  99:["retrato prisma","prism",0,200,270,338],
  100:["trama de signos","ribbons",.69,194,230,294],
  102:["eco de luz","echo",0,203,258,303],
  103:["cristal en reposo","contour",0,183,215,262],
};

export function scoreCameraProfile(visible:number|null,forceAscii=false):Profile {
  if(forceAscii || visible===65)return portrait;
  const look=visible===null ? null : looks[visible];
  if(!look)return photo;
  const [name,optic,ascii,...hues]=look;
  return {name,optic,ascii,hues};
}

type Ink=CanvasRenderingContext2D;
const columns=6, rows=4;

function drawPanels(g:Ink,w:number,h:number,env:CameraEnvironment,profile:Profile) {
  const dx=w/columns,dy=h/rows;
  g.lineWidth=Math.max(1,Math.min(dx,dy)*.012);
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++) {
    const band=env.audio.spectrum[(col*5+row*7)%env.audio.spectrum.length];
    const level=unit(env.audio.rms*1.4+band*.74+env.key.strength*.24)*env.strength;
    const hue=profile.hues[(row+col)%profile.hues.length], inset=Math.min(dx,dy)*(.10-.075*level);
    g.fillStyle="hsla("+hue+",84%,51%,"+(.035+.13*level)+")";
    g.fillRect(col*dx+inset,row*dy+inset,dx-2*inset,dy-2*inset);
    g.strokeStyle="hsla("+hue+",91%,72%,"+(.22+.59*level)+")";
    g.strokeRect(col*dx+inset,row*dy+inset,dx-2*inset,dy-2*inset);
  }
}

function drawOptics(g:Ink,source:HTMLCanvasElement,trail:HTMLCanvasElement,w:number,h:number,t:number,profile:Profile,drive:number,ink:number) {
  g.save();
  g.globalAlpha=.96-profile.ascii*.65;
  g.drawImage(source,0,0,w,h);
  if(profile.optic==="echo") {
    g.globalCompositeOperation="screen";
    g.globalAlpha=.13+.18*drive;
    g.drawImage(trail,Math.sin(t*1.1)*w*.035,h*(.008+drive*.035),w,h);
    const glow=g.createLinearGradient(0,0,w,h);
    glow.addColorStop(0,"hsla("+ink+",86%,55%,.62)");
    glow.addColorStop(.5,"transparent");
    glow.addColorStop(1,"hsla("+profile.hues.at(-1)+",85%,60%,.49)");
    g.fillStyle=glow;g.fillRect(0,0,w,h);
  }
  if(profile.optic==="pleats" || profile.optic==="scan"){
    const strips=profile.optic==="pleats" ? 16 : 9;
    g.globalAlpha=(profile.optic==="pleats" ? .49 : .23)*(1-.65*profile.ascii);
    for(let i=0;i<strips;i++){
      const v=(i+.5)/strips,offset=w*drive*(.008+.034*Math.abs(2*v-1))*Math.sin(v*18-t*1.4);
      g.drawImage(source,0,i*source.height/strips,source.width,source.height/strips,offset,i*h/strips,w,h/strips+1);
    }
    if(profile.optic==="scan"){
      const y=(.5+.5*Math.sin(t*.78))*h,light=g.createLinearGradient(0,y-h*.19,0,y+h*.19);
      light.addColorStop(0,"transparent");light.addColorStop(.5,"hsla("+ink+",92%,65%,.55)");light.addColorStop(1,"transparent");
      g.fillStyle=light;g.fillRect(0,0,w,h);
    }
  }
  if(profile.optic==="prism")for(let i=0;i<3;i++){
    const x=w*(i-.3)/3,y=h*(.46+Math.sin(t*.8+i)*.12);
    g.save();g.beginPath();g.moveTo(x,0);g.lineTo(x+w/3,0);g.lineTo(x+w*.37,y);
    g.lineTo(x+w*.40,h);g.lineTo(x+w*.06,h);g.lineTo(x+w*.035,y);g.closePath();g.clip();
    g.globalAlpha=(.23+.24*drive)*(1-.58*profile.ascii);
    g.drawImage(source,(i-1)*w*(.015+.018*drive),0,w,h);
    g.fillStyle="hsla("+(profile.hues[i]+ink-profile.hues[0])+",87%,60%,.49)";g.fillRect(0,0,w,h);
    g.restore();
  }
  g.restore();
}

function drawTraces(g:Ink,light:Float32Array,motion:Float32Array,grid:ReturnType<typeof asciiGrid>,
  t:number,profile:Profile,drive:number,ink:number) {
  const {cols,rows,dx,dy}=grid,contour=profile.optic==="contour";
  g.save();g.globalCompositeOperation="screen";g.lineCap="round";
  for(let band=0;band<profile.hues.length;band++){
    g.beginPath();
    for(let row=1+band;row<rows-1;row+=profile.hues.length)for(let col=1;col<cols-1;col++){
      const i=row*cols+col,sx=light[i+1]-light[i-1],sy=light[i+cols]-light[i-cols],edge=Math.abs(sx)+Math.abs(sy);
      if(edge+motion[i]*.55<(contour?.13:.08))continue;
      const x=(col+.5)*dx,y=(row+.5)*dy,wave=Math.sin(row*.24-col*.11+t);
      const span=(.53+edge+motion[i]+drive*.85)*dx;
      g.moveTo(x,y);g.quadraticCurveTo(x+span*.4,y+wave*dy*.20,x+span*(contour?sy*2:.92),y+span*(contour?-sx*2:wave*.52));
    }
    g.strokeStyle="hsla("+(profile.hues[band]+ink-profile.hues[0])+",96%,72%,"+(.35+.36*drive)+")";
    g.lineWidth=Math.max(.7,dx*.105);g.stroke();
  }
  g.restore();
}


function drawWings(g:Ink,source:HTMLCanvasElement,w:number,h:number,edges:FilmEdges,strength:number,drive:number) {
  const center=Math.min(w*.42,h*.92*edges.aspect);
  const wing=(w-center)/2;
  const sourceWidth=source.width*wing/w;
  g.clearRect(0,0,w,h);
  g.fillStyle="#070b13";g.fillRect(0,0,w,h);
  for(const [index,side] of ["left","right"].entries()){
    const x=index===0?0:w-wing;
    g.save();
    g.beginPath();g.rect(x,0,wing,h);g.clip();
    if(index===1){g.translate(x+wing,0);g.scale(-1,1);}
    g.drawImage(source,(source.width-sourceWidth)/2,0,sourceWidth,source.height,index===0?x:0,0,wing,h);
    g.restore();
    if(strength<=0)continue;
    const light=g.createLinearGradient(x,0,x+wing*.19,h);
    const colors=edges[side as "left"|"right"];
    light.addColorStop(0,"rgb("+colors[0].join(",")+")");
    light.addColorStop(1,"rgb("+colors[1].join(",")+")");
    g.save();
    g.fillStyle=light;
    g.globalCompositeOperation="color";g.globalAlpha=strength*(.73+drive*.20);
    g.fillRect(x,0,wing,h);
    g.globalCompositeOperation="screen";g.globalAlpha=strength*(.24+.17*drive);
    g.fillRect(x,0,wing,h);
    g.restore();
  }
}

export function drawScoreCamera(video:HTMLVideoElement,canvas:HTMLCanvasElement,read:ReadCameraEnvironment,look:Profile,windowed:boolean) {
  const profile=windowed&&look.ascii<.58?{...look,ascii:.58}:look;
  const output=canvas.getContext("2d"),sample=createCameraSampler(video);
  const wingFrame=document.createElement("canvas"),wingInk=wingFrame.getContext("2d");
  const optical=document.createElement("canvas"),trail=document.createElement("canvas");
  const opt=optical.getContext("2d"),history=trail.getContext("2d");
  if(!output||!sample||!opt||!history)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let music=0,exposure=1,trailAt=-Infinity,detail=1,smoothFrame=.04;

  return animateCamera(video,canvas,read,(w,h,time,dt,env)=>{
    const edges=env.image?.filmEdges;
    const g=edges&&wingInk?wingInk:output;
    if(edges&&wingInk&&(wingFrame.width!==w||wingFrame.height!==h)){wingFrame.width=w;wingFrame.height=h;}
    const {low,high,rms,spectrum}=env.audio;
    const strength=env.strength,strike=env.key.strength*strength,register=unit((env.key.note-36)/66);
    const tint=(env.key.note%12)*7*strike+(env.image?.tint??0)*strength*.19;
    music+=(unit(rms*2.8+low*.44)-music)*(1-Math.exp(-dt*7.5));
    const drive=reduced?.25:window.b860?unit(.29+.72*music*strength+.78*strike):unit(.24+.51*music*strength+.55*strike),t=reduced?.6:time;
    // Reduce only glyph density on a slow projector. Keep the optical portrait at its native aspect.
    smoothFrame+=(dt-smoothFrame)*.055;
    if(smoothFrame>.064)detail=1.36;
    else if(smoothFrame<.045)detail=1;
    const grid=asciiGrid(w,h,(profile.ascii>.7?8.6:12.5)*detail);
    const {cols,rows,dx,dy}=grid;
    g.clearRect(0,0,w,h);
    g.fillStyle="rgba(5,10,23,"+(.28+profile.ascii*.53)+")";g.fillRect(0,0,w,h);

    {
      const ow=Math.max(1,Math.min(1280,Math.round(w))),oh=Math.max(1,Math.round(ow*h/w));
      if(optical.width!==ow||optical.height!==oh){
        optical.width=ow;optical.height=oh;trail.width=Math.min(480,ow);trail.height=Math.min(360,oh);trailAt=-Infinity;
      }
      opt.setTransform(-1,0,0,1,ow,0);
      drawVideoFrame(opt,video,w,h,ow,oh);
      drawOptics(g,optical,trail,w,h,t,profile,drive,profile.hues[0]+tint);
      if(profile.optic==="echo"&&time-trailAt>.25){history.drawImage(optical,0,0,trail.width,trail.height);trailAt=time;}
    }
    const traces=profile.optic==="ribbons"||profile.optic==="contour";
    if(profile.ascii>0||traces){
      const {light,motion}=sample(w,h,cols,rows,dt);
      if(traces)drawTraces(g,light,motion,grid,t,profile,drive,profile.hues[0]+tint);
      if(profile.ascii>0){
        let power=0,count=0;
        for(let i=0;i<light.length;i+=5){power+=light[i]*light[i];count++;}
        const goal=Math.min(1.95,Math.max(.91,.55/Math.max(.23,Math.sqrt(power/count))));
        exposure+=(goal-exposure)*(1-Math.exp(-dt*4.8));
        const inset=Math.min(w,h)*.48,centerY=.82-register*.64;
        const hues=windowed?[...profile.hues,4,135]:profile.hues;
        const inks=hues.map(hue=>Array.from({length:8},(_,n)=>"hsl("+(hue+tint)+","+(70+n*3)+"%,"+(32+n*8.2)+"%)"));
        g.save();g.globalAlpha=Math.min(.91,profile.ascii*1.3);configureAscii(g,dx,dy);
        for(let row=0;row<rows;row++){
          const v=(row+.5)/rows,wave=Math.exp(-Math.abs(v-centerY)*9)*strike;
          for(let col=0;col<cols;col++){
            const u=(col+.5)/cols,i=row*cols+col,edge=Math.abs(light[i]-light[row*cols+Math.min(cols-1,col+1)]);
            const luma=unit(light[i]*exposure*.92+edge*.13+motion[i]*.056);
            const grain=((col*37+row*67+col*row*3)%101)/101;
            if(luma<.073||grain>profile.ascii+luma*(1-profile.ascii)*.31+wave*.1)continue;
            const band=spectrum[Math.floor(u*spectrum.length)]*strength;
            const level=unit(luma+band*.045+wave*.085+projectionLight(env.image,u,v)*strength*.03);
            const x=u*w,y=v*h,center=windowed&&Math.abs(x-w/2)<inset/2&&Math.abs(y-h/2)<inset/2;
            const palette=center?profile.hues.length+(luma>.53?1:0):(Math.floor(u*3+v*2+luma*1.4))%profile.hues.length;
            g.fillStyle=inks[palette][Math.min(7,Math.floor(unit(level*.95+high*strength*.08)*8))];
            const sway=reduced?0:(.06+wave*.32+music*strength*.14)*(.45+Math.abs(u-.5));
            g.fillText(portraitGlyphs[Math.round(level*(portraitGlyphs.length-1))],
              x+Math.sin(v*19+t*1.8+u*3)*dx*sway,y+Math.cos(u*15-t)*dy*sway*.76);
          }
        }
        g.restore();
        if(windowed){g.strokeStyle="rgba(159,225,178,.76)";g.lineWidth=Math.max(1,dx*.12);
          g.strokeRect((w-inset)/2,(h-inset)/2,inset,inset);}
      }
    }
    if(profile.optic==="panels")drawPanels(g,w,h,env,profile);
    if(edges&&wingInk)drawWings(output,wingFrame,w,h,edges,strength,drive);
  });
}

export {drawOptics,drawPanels,drawTraces};
