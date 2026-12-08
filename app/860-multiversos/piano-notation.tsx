import { useSyncExternalStore, type CSSProperties } from "react";

const pitchNames = ["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"];
const empty: readonly number[] = [];

export function pianoNoteName(note:number) {
  return { name:pitchNames[note%12], octave:Math.floor(note/12)-1 };
}

export function createPianoNotation() {
  type Channel = {device:string; channel:number; pedal:boolean; keys:Map<number,"down"|"sustained">};
  const midi = new Map<string,Channel>();
  const computer = new Map<string,number>();
  const listeners = new Set<()=>void>();
  let snapshot = empty;
  const channelKey = (device:string,channel:number) => JSON.stringify([device,channel]);

  function publish() {
    const sounding = new Set(computer.values());
    for (const track of midi.values()) for (const note of track.keys.keys()) sounding.add(note);
    const next = [...sounding].sort((a,b)=>a-b);
    if (next.length===snapshot.length && next.every((note,i)=>note===snapshot[i])) return;
    snapshot=next.length ? next : empty;
    listeners.forEach(listener=>listener());
  }

  function trackFor(device:string,channel:number) {
    const key=channelKey(device,channel);
    let track=midi.get(key);
    if (!track) { track={device,channel,pedal:false,keys:new Map()}; midi.set(key,track); }
    return track;
  }

  return {
    subscribe(listener:()=>void) { listeners.add(listener); return ()=>{listeners.delete(listener);}; },
    getSnapshot:()=>snapshot,
    midiNote(device:string,channel:number,note:number,down:boolean) {
      if (!Number.isInteger(note) || note<0 || note>127) return;
      if (down) {
        trackFor(device,channel).keys.set(note,"down");
      } else {
        const key=channelKey(device,channel), track=midi.get(key);
        if (track?.keys.get(note)!=="down") return;
        if (track.pedal) track.keys.set(note,"sustained");
        else {
          track.keys.delete(note);
          if (!track.keys.size) midi.delete(key);
        }
      }
      publish();
    },
    sustain(device:string,channel:number,down:boolean) {
      const key=channelKey(device,channel);
      const track=down ? trackFor(device,channel) : midi.get(key);
      if (!track || track.pedal===down) return;
      track.pedal=down;
      if (down) return;
      for (const [note,state] of track.keys) if (state==="sustained") track.keys.delete(note);
      if (!track.keys.size) midi.delete(key);
      publish();
    },
    releaseMidi(device:string,channel?:number) {
      for (const [key,track] of midi) {
        if (track.device===device && (channel===undefined || track.channel===channel)) midi.delete(key);
      }
      publish();
    },
    computerNote(key:string,note:number,down:boolean) {
      if (down) computer.set(key,note);
      else if (!computer.delete(key)) return;
      publish();
    },
    releaseComputer() {
      if (!computer.size) return;
      computer.clear();
      publish();
    },
    clear() {
      midi.clear();
      computer.clear();
      publish();
    },
  };
}

export type PianoNotation = ReturnType<typeof createPianoNotation>;

export function PianoVoiceSlots({source}:{source:PianoNotation}) {
  const notes=useSyncExternalStore(source.subscribe,source.getSnapshot,()=>empty);
  return <ol className="piano-voice-slots" aria-label="Cuatro voces del piano">
    {["Menta","Azul","Ámbar","Plata"].map((color,index)=>{
      const midi=notes[index===3 ? Math.max(3,notes.length-1) : index];
      const pitch=midi===undefined ? null : pianoNoteName(midi);
      const label=pitch ? pitch.name+pitch.octave : "";
      return <li key={color} aria-label={color+" "+label} data-midi={midi}>{label}</li>;
    })}
  </ol>;
}

export function PianoNotes({source}:{source:PianoNotation}) {
  const notes=useSyncExternalStore(source.subscribe,source.getSnapshot,()=>empty);
  if (!notes.length) return null;
  return <ol className="piano-notation" aria-label="Notas del piano" style={{"--piano-note-count":notes.length} as CSSProperties}>
    {notes.map((note,index)=>{
      const {name,octave}=pianoNoteName(note);
      return <li key={note} data-bass={index===0 || undefined} aria-label={(index===0 ? "Bajo " : "")+name+octave}>
        <span>{name}<small>{octave}</small></span>
        {index===0 && <em>Bajo</em>}
      </li>;
    })}
  </ol>;
}

export function KeyLights({source}:{source:PianoNotation}){
  const notes=useSyncExternalStore(source.subscribe,source.getSnapshot,()=>empty);
  return <div aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:3,mixBlendMode:"screen",overflow:"hidden"}}>
    {notes.map(note=>{
      const x=8+84*Math.min(1,Math.max(0,(note-21)/87)), hue=(note%12)*30;
      return <div key={note} style={{position:"absolute",inset:0,background:`radial-gradient(ellipse 30% 70% at ${x}% 52%,hsla(${hue},100%,72%,.9),hsla(${hue},95%,55%,.36) 43%,transparent 100%)`}}/>;
    })}
  </div>;
}
