import { readLink, readShortLink } from "./plan-link.js?v=2";
import {readPlan} from "./backup.js";
import {emojis} from "./emojis.js";

const $ = id => document.getElementById(id);
const pending = "ut2027-pending";
const api = "/api/moneda360";
async function request(body, path = api+"/planes") {
  const res = await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  if (res.status===401) return {login:true};
  if (!res.ok) throw Error();
  return res.json();
}

export function setupAccount(restore) {
  const dialog=$("account27"), info=$("accountInfo"), login=$("google27"),
    save=$("confirm27"), logout=$("logout27"), list=$("versions27");
  let current, seq=0;
  function clear() {
    list.replaceChildren();
    save.hidden=login.hidden=logout.hidden=true;
  }
  async function load(note="") {
    const n=++seq;
    clear();
    info.textContent="Consultando tu cuenta…";
    try {
      const data=await request({op:"list"});
      if(n!==seq)return;
      if(data.login) {
        login.hidden=false;
        info.textContent=note || "Entrá con la misma cuenta de Google para guardar o recuperar tu año.";
        return;
      }
      info.textContent=note || ("Hola, "+data.name+". "+(data.versions.length?"Tus versiones guardadas":"Todavía no guardaste ninguna versión."));
      logout.hidden=false;
      save.hidden=!current.saving;
      for(const {id,created_at,plan} of data.versions){
        const row=document.createElement("div");
        const open=document.createElement("button"), remove=document.createElement("button");
        open.className="outline";
        open.textContent="Abrir · "+plan.alias+" · "+new Date(created_at).toLocaleString("es-AR");
        open.onclick=()=>recover(plan);
        remove.className="link";
        remove.textContent="Eliminar";
        remove.onclick=async()=>{
          if (!confirm("¿Eliminar esta versión de tu cuenta?")) return;
          try {
            const result=await request({op:"delete",id});
            await load(result.ok?"Versión eliminada.":"Volvé a entrar con Google.");
          } catch {info.textContent="No se pudo eliminar. Volvé a intentar."}
        };
        row.append(open,remove);
        list.append(row);
      }
    } catch { info.textContent="No pudimos consultar tu cuenta. Probá actualizarla o abrí tu GIF de respaldo."; }
  }
  const input=$("local27"), feedback=$("importStatus");
  function fileNotice(text) {
    feedback.textContent=text;
    feedback.focus({preventScroll:true});
    feedback.scrollIntoView({block:"nearest"});
  }
  async function recover(plan,returning=false,fromFile=false) {
    if (current.saving && !returning && !confirm("¿Reemplazar lo que estás editando por esta versión?")) { if(fromFile) fileNotice("Conservaste tus propósitos actuales."); return; }
    try {
      if (!Array.isArray(plan.symbols)||plan.symbols.length!==4||!plan.symbols.every(s=>emojis.includes(s))||
          typeof plan.alias!=="string"||!plan.alias.trim()||plan.alias.length>28||
          typeof plan.meaning!=="string"||!plan.meaning.trim()||plan.meaning.length>160||
          !Array.isArray(plan.goals)||plan.goals.length>12||plan.goals.some(g=>typeof g.text!=="string"||g.text.length>64||(g.icon!==""&&!emojis.includes(g.icon)))) throw Error();
      await restore(plan);
      $("restored27").hidden=!fromFile;
      if(fromFile) {
        const n=plan.goals.length;
        $("restored27").querySelector("p").textContent="✓ Respaldo abierto. "+n+(n===1?" propósito recuperado.":" propósitos recuperados.")+" Todavía no se guardó en tu cuenta.";
      }
      dialog.close();
      current.restoreGoals(plan.goals);
      $("planStatus").textContent="Recuperaste tu 2027. Podés editarlo y volver a descargarlo.";
    } catch {
      if(fromFile==="link") throw Error();
      if(fromFile) fileNotice("No pudimos abrir este respaldo. Verificá que sea un archivo de Tu 2027 en emojis.");
      else info.textContent="No pudimos abrir esa versión. Volvé a intentar.";
    }
  }
  login.onclick=async()=>{
    login.disabled=true;
    try {
      if(current.saving) sessionStorage.setItem(pending,JSON.stringify(current.snapshot()));
      else sessionStorage.removeItem(pending);
      const data=await request({op:"profileLogin",game2027:true},api);
      if(new URL(data.url).origin!=="https://lqsnrqnmmeyzcnurfpos.supabase.co")throw Error();
      location.assign(data.url);
    } catch {info.textContent="No pudimos abrir Google. Descargá tu GIF para conservar tus datos.";login.disabled=false}
  };
  save.onclick=async()=>{
    save.disabled=true;
    try {
      const res=await request({op:"save",plan:current.snapshot()});
      if(res.ok) $("restored27").hidden=true;
      await load(res.ok?"✓ Versión privada guardada. Entrá con la misma cuenta para recuperarla.":"Volvé a entrar para guardar.");
    } catch { info.textContent="No se guardó. Descargá tu GIF como respaldo y probá de nuevo." }
    finally {save.disabled=false}
  };
  logout.onclick=async()=>{
    try {
      await request({op:"logout"},api);
      location.replace("/2027");
    }catch{info.textContent="No se pudo cerrar la sesión."}
  };
  $("refresh27").onclick=()=>load();
  input.onclick=()=>{input.value=""; feedback.textContent=""};
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    if(file.size>16000000)return fileNotice("El archivo supera los 16 MB. Elegí un respaldo más chico.");
    input.disabled=true;
    fileNotice("Abriendo "+file.name+"…");
    try {
      const bytes=new Uint8Array(await file.arrayBuffer());
      let plan;
      if (String.fromCharCode(...bytes.subarray(0,3))==="GIF") {
        try { plan=readPlan(bytes); }
        catch { return fileNotice("Este GIF solo contiene la animación. Para recuperar los textos elegí el GIF con respaldo o el archivo .json. Si lo recibiste por WhatsApp, usá el archivo sin convertir."); }
      } else {
        try { plan=JSON.parse(new TextDecoder().decode(bytes)); }
        catch { return fileNotice("Elegí un GIF con respaldo o el archivo .json. Si descargaste un ZIP, extraé primero los archivos."); }
      }
      if(dialog.open) await recover(plan,false,true);
    } catch {fileNotice("No se pudo leer el archivo. Descargalo en este dispositivo y volvé a seleccionarlo.");}
    finally {input.disabled=false}
  };
  dialog.addEventListener("close",()=>{if(!dialog.open){seq++;clear()}});
  return async options=>{
    current=options;
    input.value="";
    feedback.textContent="";
    if(options.start){
      if(location.hash.startsWith("#plan=")||location.hash.startsWith("#p=")){
        try {
          await recover(location.hash.startsWith("#p=")?await readShortLink(location.hash):readLink(location.hash),true,"link");
          $("restored27").querySelector("p").textContent="Abriste tus deseos del calendario. Si los editás, copiá el nuevo enlace para actualizar el evento.";
        } catch {
          dialog.showModal();
          fileNotice("No pudimos recuperar el enlace. Revisá que esté completo, reintentá con conexión o abrí un respaldo.");
          load();
        }
        return;
      }
      const result=new URLSearchParams(location.search).get("sesion");
      if(!["retry","return"].includes(result))return;
      history.replaceState(null,"","/2027");
      let draft;
      try {draft=JSON.parse(sessionStorage.getItem(pending));}catch{}
      if(draft){
        await recover(draft,true);
        if(!$("planner").hidden){
          current.saving=true;
          sessionStorage.removeItem(pending);
        }
      }
    }
    dialog.showModal();
    load();
  };
}
