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

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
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
function soundLabel() {
  sound.setAttribute("aria-pressed", String(!muted));
  sound.title = muted ? "Activar sonido" : "Desactivar sonido";
}
soundLabel();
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
sound.onclick = () => {
  muted = !muted;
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
spin.onclick = () => play();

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
  spin.disabled = lever.disabled = true;
  main.classList.add("spinning");
  $("#spin span").textContent = "Girando…";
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
  if (!reduced.matches) await delay(210);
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
  await Promise.all(reels.map(roll));
  clearInterval(ticking);
  $("#status").textContent = "Te salieron " + result.join(" ");
  $("#spin span").textContent = "¡Este es tu 2027!";
  celebrate($(".unit"));
  animate($(".unit"), [{ scale: 1 }, { scale: 1.065 }, { scale: 1 }], 640);
  await delay(reduced.matches ? 120 : 1850);
  showStory();
}
function showStory() {
  const before = $(".unit").getBoundingClientRect();
  main.classList.remove("spinning");
  main.dataset.view = "story";
  $("#play").hidden = true;
  $("#story").hidden = false;
  $("#result").hidden = true;
  $("#game").hidden = false;
  window.scrollTo(0, 0);
  const after = $(".unit").getBoundingClientRect();
  if (before.width) {
    const dx = before.left + before.width / 2 - after.left - after.width / 2;
    const dy = before.top + before.height / 2 - after.top - after.height / 2;
    animate(
      $(".unit"),
      [
        {
          transform:
            "translate(" +
            dx +
            "px," +
            dy +
            "px) scale(" +
            before.width / after.width +
            ")",
        },
        { transform: "none" },
      ],
      660,
    );
  }
  if (!document.querySelector("dialog[open]"))
    $("#story h2").focus({ preventScroll: true });
}
function reset() {
  busy = false;
  $("#game").hidden = false;
  $("#result").hidden = $("#story").hidden = true;
  $("#play").hidden = false;
  $("#spin span").textContent = "¡Probar mi suerte!";
  main.dataset.view = "game";
  spin.disabled = lever.disabled = false;
  $("#publish [role=alert]").textContent = "";
  $("#story").reset();
  $("#publish").reset();
  $("#count").textContent = "0/160";
  if (downloadURL) URL.revokeObjectURL(downloadURL);
  reels.forEach((reel, i) => {
    const b = document.createElement("b");
    b.textContent = "2027"[i];
    reel.replaceChildren(b);
  });
  window.scrollTo(0, 0);
}

$("#reroll").onclick = () => {
  reset();
  play();
};
$("#edit").onclick = showStory;
for (const el of [$("#meaning"), $("#alias")]) {
  el.oninput = () => {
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
    main.dataset.view = "result";
    $("#game").hidden = true;
    $("#result").hidden = false;
    choice("ask", false);
    window.scrollTo(0, 0);
    $("#save").focus({ preventScroll: true });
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
  $(".choices").hidden = true;
  const decision = $("#decision");
  decision.textContent = published
    ? "✓ ¡Tu predicción ya está en el muro!"
    : "Tu predicción quedó en privado.";
  decision.hidden = false;
  openWall();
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
    finish(true);
  } catch {
    error.textContent = "No se pudo publicar. Probá de nuevo.";
  } finally {
    btn.disabled = $("#back").disabled = false;
    btn.textContent = "Publicar en el muro";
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
    data.posts.forEach(({ symbols, alias, meaning, message, id }, i) => {
      const article = document.createElement("article");
      article.style.animationDelay = i * 42 + "ms";
      for (const [tag, value] of [
        ["b", symbols.join("")],
        ["p", meaning],
        ["strong", alias],
        ["aside", message],
      ]) {
        if (value) {
          const el = document.createElement(tag);
          el.textContent = value;
          article.append(el);
        }
      }
      entries.append(article);
      cursor = id;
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
function openWall() {
  entries.replaceChildren();
  cursor = "";
  loadWall();
  $("#wallTitle").focus({ preventScroll: true });
  $("#wall").scrollIntoView({
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
$("#wallOpen").onclick = openWall;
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
