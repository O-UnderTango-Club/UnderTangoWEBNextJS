import { planLink, shortLink } from "./plan-link.js?v=2";
import { withPlan } from "./backup.js";
import { draw } from "./emojis.js";
import { wrap } from "./poster.js";

const $ = (id) => document.getElementById(id);
const months =
  "Enero Febrero Marzo Abril Mayo Junio Julio Agosto Septiembre Octubre Noviembre Diciembre".split(
    " ",
  );
function period(i, n) {
  const a = Math.round((i * 12) / n),
    b = Math.round(((i + 1) * 12) / n) - 1;
  return n === 1
    ? "Todo el año"
    : a === b
      ? months[a]
      : months[a] + " – " + months[b];
}

function eventDetails(url) {
  return "Abrir mi 2027 para ver mis deseos y descargar el GIF\n" + url;
}

function calendar(url) {
  const description = eventDetails(url)
    .replace(/[\\,;]/g, "\\$&")
    .replace(/\r?\n/g, "\\n");
  const stamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Under Tango Club//2027//ES",
    "BEGIN:VEVENT",
    "UID:" + crypto.randomUUID() + "@undertangoclub.com",
    "DTSTAMP:" + stamp,
    "DTSTART:20271231T100000",
    "DTEND:20271231T101500",
    "SUMMARY:Mi 2027 en emojis ¿qué se cumplió?",
    "URL:" + url,
    "DESCRIPTION:" + description,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:¡Abrí tu predicción de 2027!",
    "TRIGGER:PT0M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const enc = new TextEncoder();
  let out = "";
  for (const line of lines) {
    let size = 0;
    for (const c of line) {
      const bytes = enc.encode(c).length;
      if (size + bytes > 75) {
        out += "\r\n ";
        size = 1;
      }
      size += bytes;
      out += c;
    }
    out += "\r\n";
  }
  return new Blob([out], { type: "text/calendar;charset=utf-8" });
}

async function artwork(p, goals, animated) {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = animated ? 480 : 1080),
    h = (canvas.height = w * 1.25);
  const ctx = canvas.getContext("2d", { willReadFrequently: animated });
  ctx.scale(w / 1080, w / 1080);
  const cream = "#fff9e7",
    ink = "#14131b",
    yellow = "#ffdf35";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function label(
    text,
    y,
    size,
    color = cream,
    x = 540,
    width = 960,
    font = "Display",
  ) {
    ctx.fillStyle = color;
    ctx.font = size + "px " + font + ", sans-serif";
    ctx.fillText(text, x, y, width);
  }
  function base() {
    ctx.fillStyle = "#213be9";
    ctx.fillRect(0, 0, 1080, 1350);
    label("★   UNDER TANGO CLUB   ★", 66, 36, yellow);
    label(p.alias + "   •   2027", 1288, 42);
  }
  function card(g, x, y, width, height) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 26);
    ctx.fillStyle = cream;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.stroke();
    const mid = x + width / 2;
    label(
      g.icon + " " + g.period,
      y + height * 0.2,
      Math.min(56, height * 0.21),
      "#213be9",
      mid,
      width - 30,
    );
    let size = Math.min(80, Math.floor(height * 0.29)),
      lines;
    do {
      ctx.font = "800 " + size + "px DM,sans-serif";
      lines = wrap(ctx, g.text, width - 40);
      if (lines.length * size * 1.14 <= height * 0.59) break;
      size--;
    } while (size > 9);
    ctx.fillStyle = ink;
    lines.forEach((line, i) =>
      ctx.fillText(
        line,
        mid,
        y + height * 0.62 + (i - (lines.length - 1) / 2) * size * 1.14,
        width - 36,
      ),
    );
  }
  let gif, frame;
  if (animated) {
    const { GIFEncoder, quantize, applyPalette } = await import("./gifenc.js");
    gif = GIFEncoder();
    frame = async function (delay) {
      const data = ctx.getImageData(0, 0, w, h).data,
        palette = quantize(data, 256);
      gif.writeFrame(applyPalette(data, palette), w, h, {
        palette,
        delay,
        repeat: 0,
      });
      await new Promise((resolve) => setTimeout(resolve, 10));
    };
    base();
    label("2027", 610, 350, yellow);
    await frame(850);
    for (let i = 1; i <= 4; i++) {
      base();
      label("2027", 460, 260, yellow);
      label(p.symbols.slice(0, i).join(" "), 800, 165);
      await frame(i === 4 ? 1000 : 230);
    }
    ctx.drawImage($("poster"), 0, 0, 1080, 1350);
    await frame(Math.max(3200, p.meaning.length * 54));
    for (const [i, g] of goals.entries()) {
      base();
      label("Mi propósito " + (i + 1), 270, 88, yellow);
      card(g, 64, 390, 952, 650);
      await frame(Math.max(2000, g.text.length * 65));
    }
  }
  base();
  label("Mis propósitos", 154, 86);
  label(p.symbols.join(" "), 256, 78);
  const cols = goals.length > 4 ? 2 : 1,
    rows = Math.ceil(goals.length / cols),
    dy = 920 / rows,
    dx = 1000 / cols;
  goals.forEach((g, i) =>
    card(
      g,
      50 + (i % cols) * dx,
      318 + Math.floor(i / cols) * dy,
      dx - 20,
      dy - 16,
    ),
  );
  if (!animated) return new Promise((resolve) => canvas.toBlob(resolve));
  await frame(3500);
  gif.finish();
  return withPlan(gif.bytes(), {alias:p.alias,meaning:p.meaning,symbols:p.symbols,goals:goals.map(({icon,text})=>({icon,text}))});
}

export function setupPlan(prediction, celebrate, animate, reduced, account) {
  const list = $("goals"),
    rows = () => Array.from(list.children);
  function swap(source, target) {
    if (!target || source === target || target.parentElement !== list) return;
    const before = positions();
    const marker = document.createComment("goal");
    source.replaceWith(marker);
    target.replaceWith(source);
    marker.replaceWith(target);
    update(before);
    source.querySelector("select").focus({preventScroll:true});
    source.scrollIntoView({block:"nearest", behavior:reduced.matches?"instant":"smooth"});
    $("moveStatus").textContent = "Propósito movido a " + period(rows().indexOf(source), rows().length);
  }
  function enableMove(card) {
    const picker = card.querySelector("select");
    picker.onchange = () => swap(card, rows()[Number(picker.value)]);
    const grip = card.querySelector(".grip");
    grip.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0) return;
      grip.setPointerCapture(event.pointerId);
      card.classList.add("moving");
      let x = event.clientX, y = event.clientY, target, frame;
      function track() {
        const speed = y < 60 ? -10 : y > innerHeight - 60 ? 10 : 0;
        if (speed) window.scrollBy(0,speed);
        const next = document.elementFromPoint(x,y)?.closest("#goals > div");
        if (next !== target) {
          target?.classList.remove("destination");
          target = next;
          if (target !== card) target?.classList.add("destination");
        }
        frame = requestAnimationFrame(track);
      }
      grip.onpointermove = e => { x = e.clientX; y = e.clientY; };
      grip.onlostpointercapture = grip.onpointercancel = grip.onpointerup = e => {
        cancelAnimationFrame(frame);
        card.classList.remove("moving");
        target?.classList.remove("destination");
        grip.onpointermove = grip.onlostpointercapture = grip.onpointercancel = grip.onpointerup = null;
        if (e.type === "pointerup") swap(card, document.elementFromPoint(e.clientX,e.clientY)?.closest("#goals > div"));
      };
      track();
    };
  }
  function positions() {
    return new Map(rows().map(el => [el, el.getBoundingClientRect()]));
  }
  function update(before) {
    const cards = rows();
    cards.forEach((el, i) => {
      const picker = el.querySelector("select");
      picker.replaceChildren(...cards.map((_, j) => new Option(period(j, cards.length), String(j))));
      picker.value = String(i);
      picker.disabled = cards.length === 1;
      picker.setAttribute("aria-label", "Mover propósito de " + period(i, cards.length));
      el.querySelector(".grip").hidden = cards.length === 1;
      el.lastElementChild.setAttribute(
        "aria-label",
        "Propósito " + period(i, cards.length),
      );
      el.querySelector(".removeGoal").disabled = cards.length === 1;
    });
    $("moveStatus").textContent = "";
    $("moveHint").hidden = cards.length < 2;
    $("addGoal").hidden = cards.length === 12;
    updateInvite();
    cards.forEach(el => {
      const old = before.get(el);
      if (!old) return;
      const now = el.getBoundingClientRect();
      animate(el, [
        {translate: (old.left-now.left)+"px "+(old.top-now.top)+"px", scale: String(old.width/now.width)+" 1"},
        {translate:"0 0",scale:"1"}
      ], 400);
      animate(el.querySelector("select"), [{opacity:0,translate:"0 -8px"},{opacity:1,translate:"0 0"}],350);
    });
  }
  function roll(button) {
    button.textContent = draw()[0];
    if (!reduced.matches)
      button.animate(
        [{ transform: "rotate(-180deg) scale(.5)" }, { transform: "none" }],
        400,
      );
  }
  function add(goal) {
    const el = document.createElement("div");
    el.innerHTML =
      '<div class="goalTitle"><button aria-label="Sortear emoji">🎲</button><select></select><button class="removeGoal" aria-label="Quitar propósito">×</button></div><div class="grip" aria-hidden="true">⠿ Arrastrar</div><textarea maxlength="64" placeholder="Por ejemplo, animarme a mi primera milonga"></textarea>';
    enableMove(el);
    const dice = el.querySelector("button");
    dice.onclick = () => roll(dice);
    el.querySelector(".removeGoal").onclick = () => {
      const before = positions();
      el.remove();
      update(before);
    };
    const before = positions();
    list.append(el);
    update(before);
    if (goal && typeof goal.text === "string") {
      el.lastElementChild.value = goal.text;
      dice.textContent = goal.icon || "🎲";
      return;
    }
    el.lastElementChild.focus({preventScroll:true});
    if (before.size) el.scrollIntoView({block:"nearest",behavior:reduced.matches?"instant":"smooth"});
  }
  function updateInvite() {
    const hasGoals = rows().some(el => el.lastElementChild.value.trim());
    $("wallPlan").textContent = hasGoals ? "Rediseñar mi 2027 →" : "Quiero diseñar mi 2027 →";
    $("nextTitle").textContent = hasGoals ? "Tu 2027 ya tomó forma" : "Ahora, diseñá tu 2027";
  }
  list.addEventListener("input", updateInvite);
  $("wallPlan").onclick = $("planOpen").onclick = () => {
    $("planner").hidden = false;
    if (!list.children.length) add();
    else list.querySelector("textarea").focus({preventScroll:true});
    $("planner").scrollIntoView({behavior:reduced.matches?"instant":"smooth"});
  };
  $("addGoal").onclick = add;
  $("shuffleGoals").onclick = () =>
    rows().forEach((el) => roll(el.querySelector("button")));
  $("returnPlan").onclick = $("planDone").onclick = () => {
    $("planner").hidden = true;
    if (!$("nextPlan").hidden) {
      $("wallPlan").focus({preventScroll:true});
      $("wall").scrollIntoView({behavior:"instant"});
      return;
    }
    animate($("result"), [{opacity:.3,translate:"0 -24px"},{opacity:1,translate:"0 0"}],420);
    $("yes").focus({preventScroll:true});
    $("ask").scrollIntoView({ block: "center" });
  };
  $("planNews").onclick = () => {
    $("newsAddress").focus();
    $("newsForm").scrollIntoView({ block: "center" });
  };
  $("savePlan").onclick = () => openAccount(true);
  $("saveImported").onclick = () => openAccount(true);
  $("planBackup").onclick = () => {
    const file = new Blob([JSON.stringify(snapshot(),null,2)],{type:"application/json"});
    const link = document.createElement("a");
    link.download = "mi-2027-respaldo.json";
    link.href = URL.createObjectURL(file);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href),60000);
  };
  $("recoverPlan").onclick = () => openAccount(false);
  function snapshot() {
    const {symbols,meaning,alias} = prediction();
    return {symbols,meaning,alias,goals:rows().map(el => ({
      text: el.lastElementChild.value,
      icon: el.querySelector("button").textContent.replace("🎲",""),
    }))};
  }
  function restoreGoals(goals) {
    list.replaceChildren();
    goals.forEach(add);
    updateInvite();
    $("planOpen").click();
  }
  function openAccount(saving) {
    account({saving,snapshot,restoreGoals});
  }
  account({start:true,saving:false,snapshot,restoreGoals});
  function calendarGoals() {
    return snapshot().goals.map((goal, index, cards) => ({
      ...goal, period: period(index, cards.length)
    }));
  }
  let lastPlan="", lastShort="";
  async function preferredLink(plan) {
    const fallback=planLink(plan);
    if(lastPlan===fallback && lastShort)return lastShort;
    try {
      lastShort=await shortLink(plan);
      lastPlan=fallback;
      return lastShort;
    } catch { return fallback; }
  }
  $("copyPlanLink").onclick = async () => {
    const button=$("copyPlanLink");
    button.disabled=true;
    $("planStatus").textContent="Preparando tu enlace privado…";
    const url=await preferredLink(snapshot());
    button.disabled=false;
    try {
      await navigator.clipboard.writeText(url);
      $("planStatus").textContent = url.includes("#p=") ? "Enlace corto copiado. Pegalo en la descripción de tu evento." : "Copiamos el enlace de respaldo largo porque no pudimos conectar. Podés reintentar.";
    } catch {
      prompt("Copiá este enlace a tus deseos", url);
    }
  };
  $("planGoogle").onclick = async event => {
    event.preventDefault();
    const popup=window.open("about:blank","_blank");
    if(popup)popup.opener=null;
    const goals = calendarGoals();
    const url=await preferredLink({...prediction(),goals});
    const query = new URLSearchParams({
      action: "TEMPLATE",
      text: "Mi 2027 en emojis · ¿Qué se cumplió?",
      dates: "20271231T100000/20271231T101500",
      details: eventDetails(url)
    });
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) query.set("ctz", zone);
    const destination="https://calendar.google.com/calendar/render?" + query;
    if(popup)popup.location.replace(destination);
    else location.assign(destination);
  };
  for (const ext of ["png", "gif", "ics"]) {
    const btn = $("plan" + ext.toUpperCase());
    btn.onclick = async () => {
      const status = $("planStatus");
      const goals = calendarGoals();
      const empty = goals.findIndex((g) => !g.text);
      if (empty >= 0 && !(ext === "ics" && goals.length === 1)) {
        rows()[empty].lastElementChild.focus();
        status.textContent = "Completá o quitá el propósito vacío.";
        return;
      }
      btn.disabled = true;
      status.textContent = "Preparando tu archivo…";
      try {
        const p = prediction();
        const blob =
          ext === "ics"
            ? calendar(await preferredLink({...p,goals}))
            : await artwork(p, goals, ext === "gif");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "mi-2027." + ext;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 60000);
        status.textContent =
          ext === "ics"
            ? "Abrí el archivo y confirmá el evento en tu calendario."
            : "¡Listo! Guardalo para diciembre.";
        celebrate(btn);
      } catch (e) {
        console.error(e);
        status.textContent = "No se pudo generar el archivo. Volvé a intentar.";
      } finally {
        btn.disabled = false;
      }
    };
  }
}
