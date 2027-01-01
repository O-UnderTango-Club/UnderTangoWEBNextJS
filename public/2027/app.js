import { setupAccount } from "./account.js?import=4";
import {setupPlan} from "./plan.js?calendar=3";
import { makePoster } from "./poster.js";
import { draw, emojis } from "./emojis.js";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const lights = $("#lights");
function lamp(x, y) {
  const bulb = document.createElement("i");
  bulb.style.cssText =
    "left:" + x / 6.4 + "%;top:" + y / 3 + "%;--i:" + lights.children.length;
  lights.append(bulb);
}
for (let i = 0; i < 14; i++) lamp(34 + i * 44, 21);
for (let i = 0; i < 5; i++) lamp(617, 62 + i * 41);
for (let i = 13; i >= 0; i--) lamp(34 + i * 44, 261);
for (let i = 4; i >= 0; i--) lamp(21, 62 + i * 41);

const preference = matchMedia("(prefers-reduced-motion: reduce)");
const reduced = { matches: preference.matches };
const motion = $("#motion");
function setMotion(off) {
  reduced.matches = off;
  document.documentElement.classList.toggle("still", off);
  motion.setAttribute("aria-pressed", String(off));
  motion.title = off ? "Activar movimiento" : "Reducir movimiento";
  if (off) document.getAnimations().forEach(a => a.cancel());
}
function syncMotion() {
  let off = preference.matches;
  try { off ||= localStorage.getItem("still2027") === "true"; } catch {}
  setMotion(off);
}
syncMotion();
preference.addEventListener("change", syncMotion);
motion.onclick = () => {
  setMotion(!reduced.matches);
  try { localStorage.setItem("still2027", String(reduced.matches)); } catch {}
};
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const lever = $("#lever"),
  spin = $("#spin"),
  main = $("main"),
  reels = all(".reels>div"),
  sound = $("#sound");
let busy = false,
  result = [],
  prediction,
  audio,
  downloadURL;
let muted = false;
try {
  muted = localStorage.getItem("silent2027") === "true";
} catch {}
const music = $("#luna");
const gift = $("#gift");
let opened = false;
gift.addEventListener("playing", () => {
  opened = true;
  const title = $("h1 span");
  if (!title.offsetWidth || document.hidden || muted) return;
  const box = title.getBoundingClientRect();
  animate(title, [{scale:1},{scale:1.12},{scale:1}], 680);
  burst(box.left + box.width / 2, box.top + box.height / 2, 36, true);
}, {once:true});
function pauseSound() {
  music.pause();
  gift.pause();
}
function soundLabel() {
  const on = !muted && (!music.paused || !!music.error);
  sound.setAttribute("aria-pressed", String(on));
  sound.title = on ? "Silenciar música y efectos" : "Activar música y efectos";
  $("#soundText").textContent = on ? (music.error ? "Efectos" : "Viaje a la Luna") : muted ? "Activar" : "Sonido";
  sound.classList.toggle("playing", on && !music.error);
}
function startMusic() {
  if (muted || document.hidden) return;
  if (!opened && gift.paused && !gift.error) gift.play().catch(() => {});
  if (music.paused && !music.error) music.play().catch(soundLabel);
}
music.addEventListener("playing", () => {
  soundLabel();
  animate(sound, [{scale:1},{scale:1.08},{scale:1}], 520);
});
music.addEventListener("pause", soundLabel);
music.addEventListener("error", soundLabel);
function firstTouch(event) {
  if (!sound.contains(event.target)) startMusic();
}
for (const type of ["pointerdown", "touchend", "keydown", "click"]) {
  document.addEventListener(type, firstTouch, {capture:true, passive:true});
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseSound();
  else startMusic();
});
window.addEventListener("pagehide", pauseSound);
window.addEventListener("pageshow", startMusic);
soundLabel();
startMusic();
function clickSound(freq = 740, duration = 0.055, gain = 0.04) {
  if (muted || document.hidden) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const tick = audio.createOscillator(),
      env = audio.createGain(),
      now = audio.currentTime;
    tick.type = "triangle";
    tick.frequency.setValueAtTime(freq, now);
    tick.frequency.exponentialRampToValueAtTime(freq * 0.44, now + duration);
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    tick.connect(env).connect(audio.destination);
    tick.start();
    tick.stop(now + duration);
  } catch {}
}
// Short non-musical cues share the game's mute switch and audio context.
function effect(kind) {
  if (muted || document.hidden) return;
  try {
    audio ||= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const now = audio.currentTime;
    if (kind === "lever" || kind === "card") {
      const duration = kind === "lever" ? 0.19 : 0.32;
      const noise = audio.createBuffer(
        1,
        Math.ceil(audio.sampleRate * duration),
        audio.sampleRate,
      );
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] =
          (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / samples.length);
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain();
      source.buffer = noise;
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(kind === "lever" ? 1800 : 360, now);
      filter.frequency.exponentialRampToValueAtTime(
        kind === "lever" ? 250 : 3200,
        now + duration,
      );
      gain.gain.value = 0.12;
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start(now);
      return;
    }
    const reveal = kind === "reveal";
    const tone = audio.createOscillator(),
      volume = audio.createGain();
    tone.type = "sine";
    tone.frequency.setValueAtTime(reveal ? 420 : 335, now);
    tone.frequency.exponentialRampToValueAtTime(
      reveal ? 1570 : 760,
      now + (reveal ? 0.14 : 0.065),
    );
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.072, now + 0.012);
    volume.gain.exponentialRampToValueAtTime(
      0.0001,
      now + (reveal ? 0.52 : 0.23),
    );
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 0.54);
  } catch {
    /* Keep the game playable without Web Audio. */
  }
}
sound.onclick = () => {
  muted = !muted && (!music.paused || !!music.error);
  if (muted) pauseSound();
  else startMusic();
  soundLabel();
  try {
    localStorage.setItem("silent2027", String(muted));
  } catch {}
  clickSound(1200, 0.15);
};

function animate(node, frames, duration, easing = "cubic-bezier(.2,.85,.3,1)") {
  if (reduced.matches) return Promise.resolve();
  return node.animate(frames, { duration, easing }).finished.catch(() => {});
}
function burst(x, y, n, large = false) {
  if (reduced.matches) return;
  const colors = ["#ffe037", "#ff87ab", "#fff8e4", "#77ffce"];
  for (let i = 0; i < n; i++) {
    const el = document.createElement("div");
    el.className = "burst";
    const angle = Math.random() * Math.PI * 2;
    const distance = large
      ? Math.min(innerWidth, 950) * (0.2 + Math.random() * 0.55)
      : 24 + Math.random() * 36;
    const dx = Math.sin(angle) * distance,
      dy = Math.cos(angle) * distance * (large ? 0.66 : 1);
    const size = large ? 7 + Math.random() * 7 : 4;
    el.style.cssText =
      "left:" +
      x +
      "px;top:" +
      y +
      "px;background:" +
      colors[i % 4] +
      ";width:" +
      size +
      "px;height:" +
      size * 1.6 +
      "px;border-radius:" +
      (i % 4 ? "2px" : "100%");
    (document.querySelector("dialog[open]") || document.body).append(el);
    animate(
      el,
      [
        { transform: "scale(.4)" },
        {
          transform:
            "translate(" +
            dx * 0.75 +
            "px," +
            (dy * 0.75 - (large ? 110 : 0)) +
            "px) rotate(220deg)",
          opacity: 1,
          offset: 0.45,
        },
        {
          transform:
            "translate(" +
            dx +
            "px," +
            (dy + (large ? 210 : 0)) +
            "px) rotate(580deg)",
          opacity: 0,
        },
      ],
      large ? 1100 + Math.random() * 900 : 380 + Math.random() * 210,
      "ease-out",
    ).then(() => el.remove());
  }
}
document.addEventListener("click", (e) => {
  const target = e.target.closest("button,a");
  if (target && ![lever, spin, sound].includes(target)) clickSound();
  if (e.detail && !e.target.closest("input,textarea,dialog"))
    burst(e.clientX, e.clientY, 8);
});
function celebrate(el) {
  const box = el.getBoundingClientRect();
  burst(box.left + box.width * 0.5, box.top + box.height * 0.5, 64, true);
}
function emojiNode(symbol) {
  const node = document.createElement("b");
  node.className = "emoji";
  node.textContent = symbol;
  return node;
}
async function roll(reel, i) {
  const final = emojiNode(result[i]);
  if (reduced.matches) {
    reel.replaceChildren(final);
    return;
  }
  const strip = document.createElement("div");
  strip.className = "strip";
  const count = 17 + i * 6;
  strip.append(final);
  for (let j = 1; j < count; j++)
    strip.append(emojiNode(emojis[Math.floor(Math.random() * emojis.length)]));
  strip.append(reel.firstElementChild);
  reel.replaceChildren(strip);
  await animate(
    strip,
    [
      { transform: "translateY(-" + count * 100 + "%)" },
      { transform: "translateY(0)" },
    ],
    1540 + i * 520,
    "cubic-bezier(.28,.14,.34,1)",
  );
  reel.replaceChildren(final);
  clickSound(390 + 80 * i, 0.19, 0.17);
  animate(
    reel,
    [{ translate: "0 4%" }, { translate: "0 -2%" }, { translate: "0 0" }],
    300,
  );
  await animate(
    final,
    [{ scale: 1 }, { scale: 1.18, offset: 0.36 }, { scale: 1 }],
    410,
  );
}
let drag;
lever.onpointerdown = (e) => {
  if (busy || !e.isPrimary || e.button !== 0) return;
  lever.setPointerCapture(e.pointerId);
  drag = { start: e.clientY, fraction: 0, id: e.pointerId };
  lever.classList.add("pulling");
  lever.style.setProperty("--pull", "0%");
};
lever.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  drag.fraction = Math.max(
    0,
    Math.min(0.4, (e.clientY - drag.start) / lever.offsetHeight),
  );
  lever.style.setProperty("--pull", drag.fraction * 100 + "%");
  if (drag.fraction >= 0.4) play();
};
lever.onpointerup = (e) => {
  if (drag?.id === e.pointerId) play();
};
lever.onpointercancel = () => {
  drag = null;
  lever.classList.remove("pulling");
};
lever.onclick = () => play();
let skip;
spin.onclick = () => {
  if (!busy) return play();
  if (skip) skip();
};

async function play() {
  if (busy) return;
  busy = true;
  const initial = (drag?.fraction || 0) * 100;
  if (drag)
    burst(
      lever.getBoundingClientRect().left + lever.offsetWidth / 2,
      lever.getBoundingClientRect().top +
        lever.offsetHeight * (0.18 + initial / 100),
      12,
    );
  drag = null;
  lever.classList.remove("pulling");
  $("#resume").hidden = true;
  lever.disabled = true;
  let fast = false;
  let proceed;
  const next = new Promise(resolve => proceed = resolve);
  skip = () => {
    fast = true;
    all(".strip").forEach(el => el.getAnimations().forEach(a => a.finish()));
    proceed();
  };
  main.classList.add("spinning");
  $("#spin span").textContent = "Ver resultado →";
  effect("lever");
  clickSound(280, 0.25, 0.18);
  animate(
    $("#lever img"),
    [initial, 42, 42, 0, 2, 0].map((v) => ({
      transform: "translateY(" + v + "%)",
      clipPath: "inset(0 0 " + (25 + v) + "% 0)",
    })),
    690,
  );
  result = draw();
  if (!reduced.matches) await Promise.race([delay(210), next]);
  animate(
    $(".unit"),
    [
      { scale: "1" },
      { scale: "1.04 .94" },
      { scale: ".985 1.04" },
      { scale: "1" },
    ],
    540,
  );
  const ticking = reduced.matches
    ? null
    : setInterval(() => clickSound(870 + Math.random() * 140, 0.04, 0.042), 91);
  if (fast) reels.forEach((el,i) => el.replaceChildren(emojiNode(result[i])));
  else await Promise.all(reels.map(roll));
  clearInterval(ticking);
  $("#status").textContent = "Te salieron " + result.join(" ");
  $("#spin span").textContent = "¡Este es tu 2027!";
  effect("reveal");
  celebrate($(".unit"));
  animate($(".unit"), [{ scale: 1 }, { scale: 1.065 }, { scale: 1 }], 640);
  await Promise.race([delay(reduced.matches ? 0 : 950), next]);
  skip = null;
  showStory();
}
// Track each emoji in viewport coordinates across layout and scroll changes.
function points() {
  if (reduced.matches) return [];
  if (!$("#result").hidden) {
    const r = $("#poster").getBoundingClientRect();
    return result.map((_,i) => ({
      x:r.left+r.width*(239+i*200)/1080, y:r.top+r.height*641/1350, size:r.width*133/1080
    }));
  }
  return ($("#draft").hidden ? reels : all("#symbols span")).map(el => {
    const r = el.getBoundingClientRect();
    return {x:r.left+r.width/2, y:r.top+r.height/2, size:r.width*.76};
  });
}
function fly(from) {
  all(".traveller").forEach(el => el.remove());
  if (!from.length || reduced.matches) return;
  points().forEach((to,i) => {
    const start = from[i], dx = start.x-to.x, dy = start.y-to.y;
    const node = document.createElement("span");
    node.className = "traveller";
    node.setAttribute("aria-hidden","true");
    node.textContent = result[i];
    Object.assign(node.style,{left:to.x+"px",top:to.y+"px",fontSize:to.size+"px"});
    document.body.append(node);
    animate(node,[
      {transform:`translate(${dx}px,${dy}px) scale(${start.size/to.size})`},
      {transform:`translate(${dx*.46}px,${dy*.5-48}px) rotate(${i%2?14:-14}deg) scale(1.18)`,offset:.48},
      {transform:"none"}
    ],500+i*62,"cubic-bezier(.32,.05,.24,1)").finally(()=>node.remove());
  });
}
function draft() {
  $("#quote").textContent = $("#meaning").value.trim() || "¿Qué me espera este año?";
  if ($("#cardAlias").value !== $("#alias").value) $("#cardAlias").value = $("#alias").value;
}
function showStory() {
  const from = points();
  $("#planner").hidden = true;
  main.classList.remove("spinning");
  main.dataset.view = "story";
  $("#play").hidden = $("#result").hidden = true;
  $("#story").hidden = $("#game").hidden = $("#draft").hidden = false;
  all("#symbols span").forEach((el,i) => el.textContent = result[i]);
  draft();
  window.scrollTo(0,0);
  fly(from);
  $("#story h2").focus({preventScroll:true});
}
function machine() {
  const from = points();
  busy = false;
  $("#draft").hidden = $("#story").hidden = true;
  $("#play").hidden = $("#resume").hidden = false;
  $("#spin span").textContent = "Volver a tirar";
  main.dataset.view = "game";
  spin.disabled = lever.disabled = false;
  window.scrollTo(0,0);
  fly(from);
  $("#resume").focus({preventScroll:true});
}
$("#machineBack").onclick = machine;
$("#resume").onclick = () => { busy = true; lever.disabled = true; showStory(); };
$("#reroll").onclick = () => { machine(); play(); };
$("#edit").onclick = showStory;
$("#cardAlias").oninput = () => {
  $("#alias").value = $("#cardAlias").value;
  $("#alias").dispatchEvent(new Event("input", { bubbles: true }));
};
for (const el of [$("#meaning"), $("#alias")]) {
  el.oninput = () => {
    draft();
    el.setCustomValidity(el.value.trim() ? "" : "Escribí algo para continuar.");
    $("#count").textContent = $("#meaning").value.length + "/160";
  };
}
function choice(id, scroll = true) {
  all(".choices>*").forEach((el) => (el.hidden = el.id !== id));
  if (scroll && innerWidth <= 700)
    $(".choices").scrollIntoView({
      block: "nearest",
      behavior: reduced.matches ? "instant" : "smooth",
    });
}
$("#story").onsubmit = async (e) => {
  e.preventDefault();
  const submit = $("#story button[type=submit]");
  submit.disabled = true;
  prediction = {
    symbols: result,
    meaning: $("#meaning").value.trim(),
    alias: $("#alias").value.trim(),
  };
  try {
    const blob = await makePoster($("#poster"), prediction);
    if (downloadURL) URL.revokeObjectURL(downloadURL);
    downloadURL = URL.createObjectURL(blob);
    $("#save").href = downloadURL;
    const from = points();
    $("#draft").hidden = true;
    main.dataset.view = "result";
    $("#game").hidden = true;
    $("#result").hidden = false;
    choice("ask", false);
    window.scrollTo(0, 0);
    $("#save").focus({ preventScroll: true });
    fly(from);
    effect("card");
    celebrate($("#poster"));
  } catch {
    alert("No pudimos crear la imagen. Probá de nuevo.");
  } finally {
    submit.disabled = false;
  }
};
$("#yes").onclick = () => choice("publish");
$("#back").onclick = () => choice("ask");
function finish(published) {
  $("#planner").hidden = true;
  $(".choices").hidden = true;
  const decision = $("#decision");
  decision.textContent = published
    ? "✓ ¡Tu predicción ya está en el muro!"
    : "Tu predicción quedó en privado.";
  $("#nextPlan").hidden = false;
  $("#returnPlan").textContent = "← Volver al muro";
  $("#planDone").textContent = "Volver al muro →";
  openWall(true);
}
$("#no").onclick = () => finish(false);
$("#publish").onsubmit = async (e) => {
  e.preventDefault();
  const btn = $("#publish button[type=submit]"),
    error = $("#publish [role=alert]");
  error.textContent = "";
  btn.disabled = $("#back").disabled = true;
  btn.textContent = "Publicando…";
  try {
    const res = await fetch("/2027/wall", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...prediction,
        message: $("#message").value.trim(),
      }),
    });
    if (res.status === 429) {
      error.textContent = "Muchas publicaciones seguidas. Probá en un minuto.";
      return;
    }
    if (!res.ok) throw Error();
    currentPost = (await res.json()).id;
    effect("sent");
    finish(true);
  } catch {
    error.textContent = "No se pudo publicar. Probá de nuevo.";
  } finally {
    btn.disabled = $("#back").disabled = false;
    btn.textContent = "Publicar en el muro";
  }
};
let currentPost, editingPost;
function renderPost(article, post) {
  article.replaceChildren();
  for (const [tag, value] of [
    ["b", post.symbols.join("")], ["p", post.meaning],
    ["strong", post.alias], ["aside", post.message],
  ]) {
    if (!value) continue;
    const el = document.createElement(tag);
    el.textContent = value;
    article.append(el);
  }
  if (!post.editable) return;
  const edit = document.createElement("button");
  edit.className = "outline editMine";
  edit.textContent = "✎ Editar mi publicación";
  edit.onclick = () => {
    editingPost = {article, post};
    $("#editAlias").value = post.alias;
    $("#editMeaning").value = post.meaning;
    $("#editMessage").value = post.message;
    $("#editPostForm [role=alert]").textContent = "";
    $("#editNotice").textContent = "";
    $("#editPost").showModal();
    $("#editMeaning").focus();
  };
  article.append(edit);
}

$("#editPostForm").onsubmit = async event => {
  event.preventDefault();
  const {article, post} = editingPost;
  const changes = {
    id: post.id, alias: $("#editAlias").value.trim(),
    meaning: $("#editMeaning").value.trim(), message: $("#editMessage").value.trim()
  };
  const error = $("#editPostForm [role=alert]");
  const button = $("#editPostForm button");
  if (!changes.alias || !changes.meaning) {
    error.textContent = "Completá tu alias y la interpretación.";
    return;
  }
  if (button.disabled) return;
  button.disabled = true;
  error.textContent = "Guardando…";
  try {
    const res = await fetch("/2027/wall", {
      method:"PATCH", headers:{"Content-Type":"application/json"}, body:JSON.stringify(changes)
    });
    if (res.status === 403) {
      error.textContent = "Este navegador ya no tiene permiso para editar la publicación.";
      return;
    }
    if (!res.ok || !(await res.json()).ok) throw Error();
    Object.assign(post, changes);
    renderPost(article, post);
    $("#editPost").close();
    article.querySelector("button").focus({preventScroll:true});
    $("#editNotice").textContent = "✓ Cambios guardados en el muro.";
    animate(article, [{scale:.96},{scale:1}], 350);
    if (currentPost === post.id) {
      prediction = {symbols:post.symbols, alias:post.alias, meaning:post.meaning};
      $("#alias").value = post.alias;
      $("#meaning").value = post.meaning;
      $("#message").value = post.message;
      try {
        const blob = await makePoster($("#poster"), prediction);
        URL.revokeObjectURL(downloadURL);
        downloadURL = URL.createObjectURL(blob);
        $("#save").href = downloadURL;
      } catch {
        $("#editNotice").textContent = "Cambios guardados. No se pudo actualizar la imagen.";
      }
    }
  } catch {
    error.textContent = "No pudimos guardar los cambios. Volvé a intentar.";
  } finally {
    button.disabled = false;
  }
};
const entries = $("#entries"),
  more = $("#more");
let cursor = "",
  request;
async function loadWall() {
  request?.abort();
  request = new AbortController();
  more.disabled = true;
  more.textContent = "Cargando…";
  more.hidden = false;
  try {
    const res = await fetch("/2027/wall?before=" + cursor, {
      signal: request.signal,
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    data.posts.forEach((post, i) => {
      const article = document.createElement("article");
      article.style.animationDelay = i * 42 + "ms";
      renderPost(article, post);
      entries.append(article);
      cursor = post.id;
    });
    if (!entries.children.length) {
      entries.textContent = "Todavía no hay predicciones públicas.";
    }
    more.hidden = !data.more;
    more.textContent = "Ver más";
  } catch (err) {
    if (err.name === "AbortError") return;
    more.textContent = "No se pudo cargar. Reintentar";
  }
  more.disabled = false;
}
more.onclick = loadWall;
function openWall(afterDecision = false) {
  entries.replaceChildren();
  cursor = "";
  loadWall();
  if (afterDecision === true) {
    $("#nextTitle").focus({ preventScroll: true });
    $("#wall").scrollIntoView({ behavior: "instant" });
    return;
  }
  $("#wallTitle").focus({ preventScroll: true });
  $("#wall").scrollIntoView({
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
$("#wallOpen").onclick = () => openWall();
$("#toTop").onclick = () => {
  $("#wallOpen").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: reduced.matches ? "instant" : "smooth" });
};
loadWall();

for (const dialog of all("dialog")) {
  const close = async () => {
    await animate(
      dialog,
      [
        { opacity: 1, scale: 1 },
        { opacity: 0, scale: 0.94 },
      ],
      160,
    );
    dialog.close();
  };
  dialog.querySelector(".close").onclick = close;
  dialog.onclick = (e) => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      close();
  };
}
$("#showPix").onclick = () => {
  $("#copy").textContent = "Copiar código Pix";
  $("#pix").showModal();
};
$("#copy").onclick = async () => {
  const code = $("#pix textarea");
  try {
    await navigator.clipboard.writeText(code.value);
    $("#copy").textContent = "¡Código copiado!";
  } catch {
    code.focus();
    code.select();
    $("#copy").textContent = "Copiá el texto seleccionado";
  }
};

const communityURL = "/2027/community";
const send = (data) =>
  fetch(communityURL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
  });
function showVisits({ total, countries }) {
  const fmt = new Intl.NumberFormat("es-AR");
  const visits = fmt.format(total) + (total === 1 ? " visita" : " visitas");
  const list = Object.entries(countries).sort((a, b) => b[1] - a[1]);
  const count = list.filter(([code]) => code !== "ZZ").length;
  $("#visitTotal").textContent = visits;
  $("#visitLink").hidden = false;
  $("#summary").textContent =
    visits + (count ? " · " + count + (count === 1 ? " país" : " países") : "");
  const names =
    typeof Intl.DisplayNames === "function" &&
    new Intl.DisplayNames(["es-AR"], { type: "region" });
  $("#countries").replaceChildren();
  for (const [code, number] of list) {
    const li = document.createElement("li");
    const amount = document.createElement("b");
    li.textContent =
      code === "ZZ" ? "Sin ubicación" : names ? names.of(code) : code;
    amount.textContent = fmt.format(number);
    li.append(amount);
    $("#countries").append(li);
  }
  $("#expandCountries").hidden = list.length <= 6;
}
async function loadVisits() {
  try {
    const res = await send({ kind: "visit" }).catch(() => null);
    const response = res?.ok ? res : await fetch(communityURL);
    if (!response.ok) throw Error();
    showVisits(await response.json());
  } catch {
    $("#summary").textContent = "Por ahora no pudimos consultar las visitas.";
  }
}
if (document.visibilityState === "visible") loadVisits();
else document.addEventListener("visibilitychange", loadVisits, { once: true });
$("#expandCountries").onclick = () => {
  const expanded = $("#countries").classList.toggle("expanded");
  $("#expandCountries").textContent = expanded
    ? "Ver menos"
    : "Ver todos los países";
  $("#expandCountries").setAttribute("aria-expanded", String(expanded));
};
$("#visitLink").onclick = (event) => {
  event.preventDefault();
  $("#originsTitle").focus({ preventScroll: true });
  $("#origins").scrollIntoView({
    behavior: reduced.matches ? "instant" : "smooth",
  });
};
for (const [kind, selector, field, thanks] of [
  [
    "idea",
    "#ideaForm",
    "#ideaText",
    "¡Gracias! Recibimos tu sugerencia anónima.",
  ],
  [
    "subscribe",
    "#newsForm",
    "#newsAddress",
    "¡Listo! Te vamos a avisar cuando haya novedades.",
  ],
]) {
  const form = $(selector),
    input = $(field),
    status = form.querySelector("[role=status]"),
    button = form.querySelector("button");
  form.onsubmit = async (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) {
      status.textContent = "Completá el campo antes de enviar.";
      input.focus();
      return;
    }
    input.readOnly = button.disabled = true;
    status.textContent = "Enviando…";
    try {
      const res = await send({
        kind,
        value,
        website: form.elements.namedItem("website").value,
      });
      if (res.status === 429) {
        status.textContent = "Muchos envíos seguidos. Probá en diez minutos.";
        return;
      }
      if (res.status === 400) {
        status.textContent = "Revisá lo que escribiste y volvé a intentar.";
        return;
      }
      if (!res.ok || !(await res.json()).ok) throw Error();
      form.reset();
      status.textContent = thanks;
      effect("sent");
      celebrate(button);
    } catch {
      status.textContent =
        "No pudimos confirmar el envío. Probá de nuevo en un ratito.";
    } finally {
      input.readOnly = button.disabled = false;
    }
  };
}
const account = setupAccount(async ({symbols,alias,meaning}) => {
  prediction = {symbols,alias,meaning};
  result = symbols;
  busy = true;
  currentPost = undefined;
  $("#alias").value = alias;
  $("#meaning").value = meaning;
  $("#count").textContent = meaning.length + "/160";
  reels.forEach((el,i)=>el.replaceChildren(emojiNode(symbols[i])));
  const blob = await makePoster($("#poster"),prediction);
  if(downloadURL) URL.revokeObjectURL(downloadURL);
  downloadURL = URL.createObjectURL(blob);
  $("#save").href = downloadURL;
  main.dataset.view = "result";
  $("#game").hidden = true;
  $("#result").hidden = false;
  $(".choices").hidden = false;
  $("#nextPlan").hidden = true;
  $("#returnPlan").textContent = "← Volver a mi predicción";
  $("#planDone").textContent = "Seguir con mi predicción →";
  $("#message").value = "";
  choice("ask",false);
});
setupPlan(() => prediction, celebrate, animate, reduced, account);

const memberForm = $("#memberForm");
const memberStatus = $("#memberStatus");
let requestId;
for (const invite of all(".memberInvite")) {
  invite.onclick = () => {
    $("#membership").showModal();
    if (!memberForm.hidden) $("#memberEmail").focus();
  };
}
memberForm.oninput = () => {
  requestId = undefined;
  memberStatus.textContent = "";
};
memberForm.onsubmit = async (event) => {
  event.preventDefault();
  const button = memberForm.querySelector("button");
  if (button.disabled) return;
  const name = $("#memberName").value.trim();
  if (name.length < 2) {
    memberStatus.textContent = "Escribí al menos dos caracteres para tu nombre o alias.";
    $("#memberName").focus();
    return;
  }
  button.disabled = true;
  $("#memberEmail").readOnly = $("#memberName").readOnly = true;
  memberStatus.textContent = "Enviando tu solicitud…";
  try {
    requestId ??= crypto.randomUUID();
    const response = await fetch("/api/membership-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: requestId,
        name,
        contact: $("#memberEmail").value.trim(),
        location: "",
        discipline: "2027 · Membresía de $1.000 ARS por mes",
        language: "es",
        consent: true,
        website: memberForm.elements.namedItem("website").value,
      }),
    });
    if (!response.ok || !(await response.json()).ok) throw new Error();
    memberForm.reset();
    memberForm.hidden = true;
    memberStatus.textContent = "¡Recibimos tu solicitud! Para completar el alta, revisá que figure $1.000 ARS por mes y confirmá la suscripción en Mercado Pago.";
    $("#memberCheckout").hidden = false;
    if ($("#membership").open) memberStatus.focus();
  } catch {
    memberStatus.textContent = "No pudimos registrar tu solicitud. Volvé a intentar.";
    button.disabled = false;
    $("#memberEmail").readOnly = $("#memberName").readOnly = false;
  }
};

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      animate(entry.target, [
        { opacity: 0, translate: "0 32px" },
        { opacity: 1, translate: "0 0" }
      ], 520);
    }
  });
  all("#wallTitle, .club-form, #excluded h2, #sponsor h2, #planner h2, .planEnd").forEach(el => reveal.observe(el));
}

const ageInput = $("#age2027");
function palette() {
  const age = Number(ageInput.value);
  const root = document.documentElement;
  if (!/^\d{1,3}$/.test(ageInput.value) || age < 1 || age > 125) {
    delete root.dataset.palette;
    return;
  }
  root.dataset.palette = age < 13 ? "sky" : age < 18 ? "violet" : age < 30 ? "indigo" : "night";
}
ageInput.addEventListener("input", palette);
ageInput.addEventListener("keydown", event => { if (event.key === "Enter") ageInput.blur(); });
palette();
