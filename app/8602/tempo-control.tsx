import {GENERAL_TEMPO,TEMPO_FADER_LABELS, type CcBinding, type FaderTarget, type TempoFader} from "./control-map";
import {fitBpm,MAX_BPM,MIN_BPM} from "./tempo";

export type TempoMidi = {
  bindings:Record<string,CcBinding>;
  learning:FaderTarget|null;
  learn:(target:FaderTarget)=>void;
};

export function TempoControl({target,bpm,onChange,midi,locked=false,original=false,pending}:{
  target:TempoFader; bpm:number; onChange:(bpm:number)=>void; midi:TempoMidi;
  locked?:boolean; original?:boolean; pending?:number;
}) {
  const label=TEMPO_FADER_LABELS[target], binding=midi.bindings[target];
  const action=(binding ? "Reasignar MIDI a " : "Asignar MIDI a ")+label;
  const signal=binding && (binding.inputName || binding.inputId)+" · "+
    (binding.cc<0 ? "Pitch Bend" : "CC "+binding.cc)+" · canal "+((binding.bendChannel ?? binding.ccChannel ?? 0)+1);

  return <div className="tempo-control">
    <label>{label}
      <input type="number" aria-label={label} key={bpm} defaultValue={original && bpm===0 ? "" : bpm}
        placeholder={original ? "Original" : undefined} min={MIN_BPM} max={MAX_BPM} step={1} disabled={locked}
        onBlur={({currentTarget:field})=>{
          const value=field.valueAsNumber;
          const next=Number.isFinite(value) ? fitBpm(value) : original ? 0 : bpm;
          field.value=next===0 ? "" : String(next);
          if(next!==bpm)onChange(next);
        }}
        onKeyDown={event=>{
          if(event.key!=="Enter")return;
          event.preventDefault();
          if(target===GENERAL_TEMPO && event.currentTarget.valueAsNumber===bpm)onChange(bpm);
          event.currentTarget.blur();
        }}/>
    </label>
    <button type="button" aria-label={action} aria-pressed={midi.learning===target} data-assigned={Boolean(binding)}
      title={signal ? action+" · "+signal : action} onClick={()=>midi.learn(target)}>MIDI{binding ? " ✓" : ""}</button>
    {pending!==undefined && <small>En uso: {pending} BPM</small>}
  </div>;
}
