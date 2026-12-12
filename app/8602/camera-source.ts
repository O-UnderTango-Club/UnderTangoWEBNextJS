import type { CameraStatus } from "./audience-projection";

export type CameraMode = "auto" | "webcam" | "phone" | "files";
export type Inputs = {
  mode:CameraMode;
  phone?:MediaStream;
  files:File[];
  next:number;
  pause:boolean;
};

// One video drives every existing shader and canvas, regardless of the source.
// Keep the webcam open across score, pause, playlist and pairing updates.
export function mountCamera(video:HTMLVideoElement, status:(s:CameraStatus)=>void, label:(s:string)=>void) {
  let inputs:Inputs = {mode:"auto", files:[], next:0, pause:false};
  let generation=0, attempt=0, disposed=false, opening=false;
  let local:MediaStream|undefined, rejectedPhone:MediaStream|undefined;
  let cameraError:CameraStatus="unavailable";
  let permissionTimer:number|undefined, muteTimer:number|undefined, mediaTimer:number|undefined;
  let fallback=false, index=0, failures=0;
  let current:File|MediaStream|undefined;
  let objectURL:string|undefined;
  video.muted=true;

  function detach() {
    generation++;
    clearTimeout(mediaTimer);
    video.onended=video.onerror=video.onplaying=null;
    video.pause();
    video.srcObject=null;
    video.removeAttribute("src");
    video.load();
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL=undefined;
    current=undefined;
  }
  function releaseWebcam() {
    attempt++;
    clearTimeout(permissionTimer);
    clearTimeout(muteTimer);
    opening=false;
    local?.getTracks().forEach(track=>{
      track.onended=track.onmute=track.onunmute=null;
      track.stop();
    });
    local=undefined;
  }
  function lostWebcam(error:CameraStatus) {
    releaseWebcam();
    cameraError=error;
    fallback=true;
    choose();
  }
  async function open() {
    const request=++attempt;
    opening=true;
    fallback=false;
    // An unanswered browser permission prompt must not hold up a prepared backup.
    permissionTimer=window.setTimeout(()=>{
      if (request!==attempt || disposed) return;
      fallback=true;
      choose();
    },4000);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video:{width:{ideal:1280},height:{ideal:720}}, audio:false
      });
      if (request!==attempt || disposed) {
        stream.getTracks().forEach(track=>track.stop());
        return;
      }
      clearTimeout(permissionTimer);
      local=stream;
      opening=false;
      const track=stream.getVideoTracks()[0];
      if (!track || track.readyState!=="live") { lostWebcam("unavailable"); return; }
      track.onended=()=>lostWebcam("disconnected");
      track.onmute=()=>{clearTimeout(muteTimer);muteTimer=window.setTimeout(()=>lostWebcam("disconnected"),3500);};
      track.onunmute=()=>clearTimeout(muteTimer);
      choose();
    } catch (error) {
      if (request===attempt && !disposed)
        lostWebcam(error instanceof DOMException && error.name==="NotAllowedError" ? "permission" : "unavailable");
    }
  }

  function advance(failed=false) {
    if (disposed) return;
    if (failed && ++failures>=inputs.files.length) {
      detach();
      label("Los videos no se pudieron leer. Probá con MP4 H.264.");
      status("unavailable");
      return;
    }
    index=(index+1)%inputs.files.length;
    detach();
    choose();
  }

  function choose() {
    if (disposed) return;
    const {mode,phone,files,pause}=inputs;
    const waiting=opening && (!fallback || mode==="webcam");
    const remote = mode!=="files" && mode!=="webcam" && phone!==rejectedPhone &&
      phone?.getVideoTracks()[0]?.readyState==="live" ? phone : undefined;
    const source=local || (waiting ? undefined : remote || (mode!=="webcam" ? files[index] : undefined));
    if (!source) {
      if (current) detach();
      if (opening) { label("Buscando webcam…"); status("opening"); return; }
      label(mode==="files" ? "Cargá una toma en Ajustes de cámara." : mode==="phone" ?
        "Conectá el celular o cargá videos." : "Revisá la webcam o prepará otra fuente.");
      status(mode==="files" || mode==="phone" ? "unavailable" : cameraError);
      return;
    }
    if (current===source) return;
    if (current) detach();
    current=source;
    const id=++generation;
    const isFile=source instanceof File;
    const name=isFile ? "Video "+(index+1)+"/"+files.length+" · "+source.name :
      source===local ? "Webcam" : "Celular por Wi-Fi";
    const failed=()=>{
      if (disposed || generation!==id) return;
      if (isFile) advance(true);
      else if (source===local) lostWebcam("disconnected");
      else {rejectedPhone=remote; choose();}
    };
    label(name);
    video.onerror=failed;
    video.onplaying=()=>{
      if (generation!==id || disposed) return;
      clearTimeout(mediaTimer);
      failures=0;
      status("live");
    };
    if (isFile) {
      video.onended=()=>{if (generation===id) advance();};
      objectURL=URL.createObjectURL(source);
      video.src=objectURL;
      if (pause) return;
    } else video.srcObject=source;
    mediaTimer=window.setTimeout(failed,7500);
    void video.play().catch(()=>{if (!isFile || !inputs.pause) failed();});
  }
  function update(value:Inputs) {
    if (disposed) return;
    const prev=inputs;
    inputs=value;
    if (value.files!==prev.files) {index=0; failures=0;}
    if (value.phone!==prev.phone) rejectedPhone=undefined;
    if (value.mode!==prev.mode || !attempt) {
      if (value.mode==="auto" || value.mode==="webcam") {
        if (!local && !opening) void open();
      } else releaseWebcam();
    }
    if (value.next!==prev.next && current instanceof File && value.files.length) {advance();return;}
    const old=current;
    choose();
    if (old===current && current instanceof File && prev.pause!==value.pause) {
      if (value.pause) {clearTimeout(mediaTimer); video.pause();}
      else {
        const id=generation;
        void video.play().catch(()=>{if (id===generation && !inputs.pause) advance(true);});
      }
    }
  }
  return {update, close() {disposed=true; releaseWebcam(); detach();}};
}
