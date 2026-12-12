import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clips from "./scene-videos.json";

type Film = typeof clips[number] & {
  syncDeckTrack?: string;
  syncFromSceneStart?: boolean;
  dateCard?: { text: string; start: number; end: number };
};
type Placement = Film["uses"][number] & {layout?:string};
export type SceneFilm = { clip: Film; use: Placement };
export const sceneFilms = new Map<number, SceneFilm>();
for (const clip of clips) {
  for (const use of clip.uses) sceneFilms.set(use.scene, { clip, use });
}

type Props = {
  film: SceneFilm;
  cue: { context: AudioContext; beginsAt: number };
  paused: boolean;
  continueAfterClock?: boolean;
  output: GainNode;
  controls: HTMLDivElement | null;
};

export function SceneVideo({ film, cue, paused, output, controls, continueAfterClock = false }: Props) {
  const { clip, use } = film;
  const media = useRef<HTMLVideoElement>(null);
  const dateLayer = useRef<HTMLDivElement>(null);
  const deckClock = useRef<{ deck: HTMLAudioElement; origin: number } | null>(null);
  const firstFrameAt = useRef<number | null>(null);
  const {dateCard, syncFromSceneStart}=clip;
  const graph = useRef<{ source: MediaElementAudioSourceNode; gain: GainNode } | null>(null);
  const hold = useRef<{ frame: number | null; skipped: number }>({ frame: null, skipped: 0 });
  const [frozen, setFrozen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [audible, setAudible] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [audioError, setAudioError] = useState(false);

  useLayoutEffect(() => {
    const video = media.current!;
    return () => {
      video.muted = true;
      video.pause();
      graph.current?.source.disconnect();
      graph.current?.gain.disconnect();
      graph.current = null;
    };
  }, []);

  useEffect(() => {
    const video=media.current, layer=dateLayer.current;
    if (!video || !layer || !dateCard) return;
    const {start,end}=dateCard;
    const fade=(value:number)=>Math.max(0,Math.min(1,value));
    function paint(time:number) {
      layer!.style.opacity=String(Math.min(fade((time-start+.18)/.18),fade((end+.22-time)/.22)));
    }
    const onFrame=video.requestVideoFrameCallback?.bind(video);
    let frame=0;
    function present(_now:number, metadata:VideoFrameCallbackMetadata) {
      paint(metadata.mediaTime);
      if(onFrame)frame=onFrame(present);
    }
    const refresh=()=>paint(video.currentTime);
    video.addEventListener("loadeddata",refresh);
    video.addEventListener("seeked",refresh);
    if(onFrame)frame=onFrame(present);
    else video.addEventListener("timeupdate",refresh);
    refresh();
    return ()=>{
      if (frame)video.cancelVideoFrameCallback(frame);
      video.removeEventListener("loadeddata",refresh);
      video.removeEventListener("seeked",refresh);
      video.removeEventListener("timeupdate",refresh);
    };
  },[dateCard]);

  useEffect(() => {
    const video = media.current!;
    const { context, beginsAt } = cue;
    let active = true, starting = false;
    function sync() {
      if (!Number.isFinite(video.duration) || !video.duration || video.error) return;
      if (hold.current.frame !== null) {
        if (!video.paused) video.pause();
        return;
      }
      if (syncFromSceneStart && firstFrameAt.current === null) {
        if (paused || context.state !== "running" || context.currentTime < beginsAt || video.readyState < 2) return;
        // A slow decode must not discard the opening frames of a new cue.
        firstFrameAt.current = context.currentTime;
      }
      const deck = clip.syncDeckTrack
        ? Array.from(document.querySelectorAll<HTMLAudioElement>(".dj-deck audio[data-dj-track]"))
          .find(el=>el.dataset.djTrack===clip.syncDeckTrack && !el.ended && (!el.paused || deckClock.current?.deck===el))
        : undefined;
      const cueElapsed=context.currentTime-(firstFrameAt.current ?? beginsAt);
      let movieTime=deck?.currentTime;
      if (deck && syncFromSceneStart) {
        if (deckClock.current?.deck!==deck) {
          deckClock.current={deck,origin:Math.max(0,deck.currentTime-Math.max(0,cueElapsed)*deck.playbackRate)};
        }
        movieTime=deck.currentTime-deckClock.current.origin;
        if (video.playbackRate!==deck.playbackRate)video.playbackRate=deck.playbackRate;
      }
      const detached = continueAfterClock && context.state === "closed";
      const time = detached ? video.currentTime : movieTime ?? cueElapsed-hold.current.skipped;
      const elapsed = Math.max(0, time);
      const position = use.loop ? elapsed % video.duration : Math.min(elapsed, video.duration);
      if (clip.syncDeckTrack) setCompleted(!use.loop && elapsed >= video.duration);
      if (Math.abs(video.currentTime - position) > (deck ? .10 : .18) && !video.seeking) video.currentTime = position;
      if (paused || deck?.paused || time < 0 || (!detached && context.state !== "running") || (!use.loop && elapsed >= video.duration)) {
        if (!video.paused) video.pause();
      } else if (video.paused && !starting && !blocked) {
        starting = true;
        void video.play().catch((error: DOMException) => {
          if (!active || error.name === "AbortError") return;
          if (error.name === "NotAllowedError") setBlocked(true);
          else setUnavailable(true);
        }).finally(() => { starting = false; });
      }
    }
    video.addEventListener("loadedmetadata", sync);
    video.addEventListener("canplay", sync);
    context.addEventListener("statechange", sync);
    sync();
    const timer = paused || frozen || blocked || unavailable ? undefined : window.setInterval(sync, clip.syncDeckTrack ? 80 : 400);
    return () => {
      active = false;
      window.clearInterval(timer);
      context.removeEventListener("statechange", sync);
      video.removeEventListener("loadedmetadata", sync);
      video.removeEventListener("canplay", sync);
    };
  }, [cue, paused, frozen, blocked, unavailable, use.loop, clip.syncDeckTrack, syncFromSceneStart, continueAfterClock]);

  function toggleFreeze() {
    const now = cue.context.currentTime;
    if (hold.current.frame === null) {
      hold.current.frame = media.current?.currentTime ?? 0;
      media.current?.pause();
      setFrozen(true);
    } else {
      hold.current.skipped = now - (firstFrameAt.current ?? cue.beginsAt) - hold.current.frame;
      hold.current.frame = null;
      setFrozen(false);
    }
  }

  function toggleSound() {
    const video = media.current;
    if (!video || !clip.audio || output.context !== cue.context) return;
    try {
      if (!graph.current) {
        const gain = cue.context.createGain();
        gain.gain.value = 0;
        const source = cue.context.createMediaElementSource(video);
        source.connect(gain).connect(output);
        graph.current = { source, gain };
      }
      const enable = !audible;
      graph.current.gain.gain.setTargetAtTime(enable ? .40 : 0, cue.context.currentTime, .015);
      video.muted = !enable;
      setAudible(enable);
      setAudioError(false);
    } catch {
      video.muted = true;
      setAudible(false);
      setAudioError(true);
    }
  }

  return <>
    <video ref={media} className="scene-film" data-portrait-film={use.layout==="portrait" || undefined} src={clip.src} hidden={hidden || unavailable || completed} muted={!audible}
      loop={use.loop} playsInline preload="auto" aria-hidden="true" disablePictureInPicture
      style={{ objectFit: use.fit === "contain" ? "contain" : "cover", opacity: use.opacity }}
      onError={() => setUnavailable(true)} />
    {dateCard && <div ref={dateLayer} className="scene-film" hidden={hidden || unavailable || completed} aria-hidden="true" style={{opacity:0}}>
      <div style={{position:"absolute",left:"50%",top:"50%",translate:"-50% -50%",
        aspectRatio:`${clip.width} / ${clip.height}`,width:`min(100%, ${100*clip.width/clip.height}cqh)`}}>
        <div style={{position:"absolute",left:"17.5%",right:"17.5%",top:"66%",height:"15.5%",
          background:"linear-gradient(90deg, transparent, #090b12 13%, #090b12 87%, transparent)",
          maskImage:"linear-gradient(180deg, transparent, #000 13%, #000 83%, transparent)"}} />
        <span style={{position:"absolute",left:0,right:0,top:"71%",textAlign:"center",color:"#f6eee1",
          fontFamily:"system-ui,sans-serif",fontSize:"min(6.75cqw,4.6cqh)",fontWeight:620,letterSpacing:".14em"}}>{dateCard.text}</span>
      </div>
    </div>}
    {controls && createPortal(<div className="scene-film-controls" role="group" aria-label="Controles del video de fondo">
      {unavailable ? <>
        <span role="status">No se pudo cargar el video.</span>
        <button type="button" onClick={() => { setUnavailable(false); setBlocked(false); media.current?.load(); }}>Reintentar video</button>
      </> : <>
        {blocked && <button type="button" onClick={() => { void media.current?.play().then(() => setBlocked(false)).catch(() => setBlocked(true)); }}>Habilitar reproducción del video</button>}
        <button type="button" onClick={toggleFreeze}>{frozen ? "Reanudar imagen" : "Pausar imagen"}</button>
        <button type="button" onClick={() => setHidden(value => !value)}>{hidden ? "Mostrar imagen" : "Ocultar imagen"}</button>
        {clip.audio ? <button type="button" onClick={toggleSound}>{audible ? "Silenciar audio del clip" : "Activar audio del clip"}</button> : <small>{clip.syncDeckTrack ? "Audio desde la consola DJ" : "Sin pista de audio"}</small>}
        {audioError && <small role="status">No se pudo conectar el audio del video al máster.</small>}
      </>}
    </div>, controls)}
  </>;
}
