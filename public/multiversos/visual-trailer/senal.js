const ranges = [[35,160],[160,600],[600,2400],[2400,5800],[5800,16000]];
const families = ['pressure','shear','fold','cut','trace'];
const signs=[1,-1,-1,1,1,-1,1,-1];
const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
const nowClock=()=>performance.now()/1000;
const bandOf=hz=>{const i=ranges.findIndex(r=>hz<r[1]);return i<0?4:i;};

export class Senal860 {
  constructor(clock=nowClock) {
    this.clock=clock; this.bands=new Float32Array(5); this.events=[]; this.serial=0;
    this.memory=null; this.analyser=null; this.tap=null; this.energy=0;
  }
  prune(time) {this.events=this.events.filter(e=>time-e.at<=1.2);}
  pulse({source='host',kind='fold',strength=.75,at=this.clock(),id=null,structural=null}={}) {
    const now=this.clock();
    if(!Number.isFinite(at)||at<now-1.2||!Number.isFinite(strength)||strength<=0||!families.includes(kind))return null;
    this.prune(now);
    const a=clip(strength,0,1),same=this.events.find(e=>id!=null && e.id===id);
    if(same)return same;
    // Only coalesce the audio echo of an explicit event; distinct attacks from the same source survive.
    const twin=this.events.find(e=>e.kind===kind && Math.abs(at-e.at)<.021 && (e.source==='audio')!==(source==='audio'));
    if(twin){
      if(a>twin.strength){twin.strength=a;twin.amp=.28+.79*a;}
      twin.structural ||= structural ?? a>=.57;
      if(source!=='audio'){twin.source=source;twin.id=id;twin.at=Math.min(twin.at,at);}
      return twin;
    }
    const j=this.serial++;
    const cue={at,source,id,kind,strength:a,amp:.28+.79*a,structural:structural??a>=.57,
      phase:(j*2.39996+.5)%(2*Math.PI),polarity:signs[j%8],consumed:false};
    this.events.push(cue);return cue;
  }
  advance(time){
    this.prune(time);
    for(const e of this.events)if(!e.consumed && e.at<=time){
      this.energy=Math.min(1.8,this.energy+.16+.43*e.strength);e.consumed=true;
    }
  }
  noteOn(note,velocity=1,at=this.clock(),id=null) {
    if(!Number.isFinite(note)||note<0||note>127)return null;
    const strength=velocity>1?velocity/127:velocity;
    const hit=this.pulse({source:'teclado',kind:families[bandOf(440*2**((note-69)/12))],strength,at,id});
    if(hit)hit.note=note;
    return hit;
  }
  loopAttack({strength=.8,hz=120,kind=null,at=this.clock(),id=null}={}) {
    return this.pulse({source:'lupera',kind:kind??families[bandOf(hz)],strength,at,id});
  }
  useAnalyser(analyser) {
    this.disconnectTap();this.analyser=analyser;this.memory=null;this.db=null;this.bands.fill(0);return this;
  }
  tapAudio(node) {
    if(!node?.context?.createAnalyser)throw new Error('Se necesita un AudioNode del grafo activo');
    this.disconnectTap();const ana=node.context.createAnalyser();ana.fftSize=2048;ana.smoothingTimeConstant=0;
    node.connect(ana);this.tap={node,ana};this.analyser=ana;this.memory=null;this.db=null;this.bands.fill(0);return this;
  }
  disconnectTap() {
    if(this.tap){try{this.tap.node.disconnect(this.tap.ana);}catch{}this.tap=null;}
    this.analyser=null;this.db=null;this.memory=null;this.bands.fill(0);
  }
  sample(time=this.clock()) {
    if(!this.analyser)return;
    const a=this.analyser;
    if(!this.db || this.db.length!==a.frequencyBinCount)this.db=new Float32Array(a.frequencyBinCount);
    a.getFloatFrequencyData(this.db);this.spectrum(this.db,a.context.sampleRate,a.fftSize,time);
  }
  spectrum(db,sampleRate,fftSize,time=this.clock()) {
    if(!db||db.length!==fftSize/2||!(sampleRate>0)||!Number.isFinite(time))return;
    let m=this.memory;
    if(m && time<=m.last)return;
    if(!m||m.prev.length!==db.length||m.sr!==sampleRate||time-m.last>.35){
      m=this.memory={prev:new Float32Array(db.length),ceil:new Float32Array(5).fill(.025),
        power:new Float64Array(5),floor:new Float32Array(5).fill(.055),average:.09,prevScore:0,prevPrev:0,valley:0,lastAudio:-10,peak:null,last:time-.016,sr:sampleRate,first:true};
    }
    const dt=clip(time-m.last,.002,.15),ratio=clip(.016/dt,.35,2.2);m.last=time;
    const levels=[],novel=[],flux=[];let gain=0,loss=0,total=0,previous=0;
    for(let b=0;b<5;b++) {
      const start=Math.max(1,Math.ceil(ranges[b][0]*fftSize/sampleRate)),end=Math.min(db.length,Math.ceil(ranges[b][1]*fftSize/sampleRate));
      let power=0,fluxSum=0;
      for(let k=start;k<end;k++){
        const x=Number.isFinite(db[k]) ? 10**(clip(db[k],-120,0)/20) : 0;
        power+=x*x;const v=Math.log1p(x/(.0014+.028*m.ceil[b]));
        fluxSum+=Math.max(0,v-m.prev[k]);m.prev[k]=v;
      }
      const change=power-m.power[b];gain+=Math.max(0,change);loss+=Math.max(0,-change);
      total+=power;previous+=m.power[b];m.power[b]=power;
      const count=Math.max(1,end-start),rms=Math.sqrt(power/count),rise=fluxSum/count*ratio;
      m.ceil[b]=Math.max(.006,rms,m.ceil[b]*Math.exp(-dt/3.2));
      const level=clip(rms/m.ceil[b],0,1.6);this.bands[b]+=(level-this.bands[b])*(1-Math.exp(-dt*(level>this.bands[b]?43:9)));
      levels[b]=level;flux[b]=Math.max(0,rise-.72*m.floor[b])*[.70,.86,1.,1.08,1.48][b];
      novel[b]=rise/(m.floor[b]+.045);
      m.floor[b]+=(Math.min(rise,.55)-m.floor[b])*(1-Math.exp(-dt*(rise<m.floor[b]?4.3:.85)));
    }
    // An isolated note release redistributes energy into neighbouring FFT bins while
    // total power falls. Leave the release to the material's decay envelope.
    const release=total<.97*previous && gain<.32*loss;
    const order=[0,1,2,3,4].sort((a,b)=>flux[b]-flux[a]);
    const lead=order[0],score=flux[lead]+.35*flux[order[1]]+.14*flux[order[2]];
    const base=lead===4?.115:lead===0?.255:.202;
    const threshold=Math.max(base,m.average*.90+(lead===4?.073:.122));
    const candidate={score,threshold,lead,time,eligible:!release && levels[lead]>.075 && novel[lead]>1.22};
    const peak=m.peak;
    if(peak && peak.eligible && peak.score>=m.prevPrev && peak.score>score &&
       peak.score>=peak.threshold && peak.score-m.valley>peak.threshold*.46 && peak.time-m.lastAudio>=.036){
      const strength=clip(.29+(peak.score-.13)*1.14,.28,1);
      // The transform describes a window ending at peak.time. Use its centre on the host clock.
      this.pulse({source:'audio',kind:families[peak.lead],strength,at:peak.time-Math.min(.022,fftSize/(2*sampleRate))});
      m.lastAudio=peak.time;m.valley=peak.score;
    }
    if(!m.first){m.prevPrev=m.prevScore;m.prevScore=score;m.peak=candidate;}
    else {m.prevPrev=0;m.prevScore=0;m.peak=null;}
    m.valley=Math.min(m.valley,score);
    m.average+=(Math.min(score,.65)-m.average)*(1-Math.exp(-dt*(score<m.average?2.5:.95)));
    m.first=false;
  }
  dispose(){this.disconnectTap();this.events.length=0;this.bands.fill(0);}
}
