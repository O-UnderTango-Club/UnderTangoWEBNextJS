import {useEffect,useState} from "react";
import {CLIP_HEIGHT,CLIP_MILLISECONDS,CLIP_WIDTH,frameAt} from "./audience-clips";

export function ClipPreview({frames,label,onReady,onError}:{frames:readonly string[];label:string;onReady?:()=>void;onError?:()=>void}) {
  const [elapsed,setElapsed] = useState(0);
  useEffect(() => {
    const begins = performance.now();
    const timer = window.setInterval(() => setElapsed((performance.now() - begins) % CLIP_MILLISECONDS),100);
    return () => clearInterval(timer);
  },[frames]);
  return <img src={"data:image/jpeg;base64," + frames[frameAt(elapsed,frames.length)]}
    alt={label} onLoad={onReady} onError={onError} width={CLIP_WIDTH} height={CLIP_HEIGHT}
    style={{display:"block",maxWidth:"100%",height:"auto",margin:".75rem 0",borderRadius:6}} />;
}
