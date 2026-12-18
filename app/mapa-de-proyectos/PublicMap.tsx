"use client";

import { useEffect, useState } from "react";
import type { Work } from "./catalog";
import s from "../panel-de-control/mapa/map.module.css";
import p from "./public.module.css";

const order = ["2", "3", "4", "8", "0", "1", "5", "6", "7"];
const digit = (x: string) => x === "0" ? "9/0" : x;
function code(x: string) {
  if (x.length === 1) return digit(x);
  if (x === "00") return "9/0";
  if (x === "10") return "1.9 / 1.0";
  return digit(x[0]) + (x[0] === "8" ? "" : ".") + x.slice(1);
}
const clean = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const has = (x: Work, a: string) => x.address.startsWith(a) || !!x.bridge?.startsWith(a);

type Props = { en: boolean; items: Work[]; initialId: string; initialPath: string; snapshot: boolean };

export default function PublicMap({ en, items, initialId, initialPath, snapshot }: Props) {
  const [path, setPath] = useState(initialPath);
  const [id, setId] = useState(initialId);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const lang = en ? "en" : "es";
  const t = (es: string, english: string) => en ? english : es;
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => { document.documentElement.lang = previous; };
  }, [lang]);

  const names: Record<string, string> = {
    "1": t("Obra personal", "Personal work"), "8": "UnderTango",
    "0": t("El mapa", "The map"), "00": t("El mapa", "The map"),
    "11": t("Novelas", "Novels"), "12": t("Poesía", "Poetry"), "13": t("Ensayos", "Essays"),
    "14": t("Cine y guiones", "Film and scripts"), "15": t("Teatro", "Theater"), "16": t("Música", "Music"),
    "17": t("Ensayos técnicos", "Technical essays"), "18": t("Cruces con otros", "Collaborations"),
    "10": t("Diez dimensiones", "Ten dimensions"), "81": t("Shows", "Shows"), "82": t("Moda", "Fashion"),
    "83": t("Academia", "Academy"), "84": t("Audiovisual y marketing", "Media and marketing"),
    "85": t("Escenario y teatro", "Stage and theater"), "86": t("Música", "Music"), "87": t("Sistemas", "Systems"), "870": t("Programación", "Programming"), "877": t("Finanzas", "Finance"),
    "88": t("Gobernanza", "Governance"), "89": t("Extensión", "Outreach"), "80": t("Piso · Volver", "Floor · Return"),
  };
  const label = (a: string) => !a ? t("Sin ubicar", "Unplaced") : code(a) + (names[a] ? " · " + names[a] : "");
  const count = (n: number) => n + (n === 1 ? t(" proyecto", " project") : t(" proyectos", " projects"));
  const query = clean(q.trim());
  const sum = (rows: Work[]) => rows.reduce((n, x) => n + x.size, 0);
  const active = sum(items.filter(x => x.status === "active"));
  const statuses = { active: t("Activo", "Active"), waiting: t("En espera", "On hold"),
    done: t("Completado", "Completed"), archived: t("Archivado", "Archived") };
  const pending = (x: Work) => !!x.address && !x.confirmed;
  const openWork = (x: Work) => x.status === "active" || x.status === "waiting";
  const free = sum(items.filter(x => !x.address));
  const filters = [
    ["all", t("Todos", "All"), sum(items)],
    ["open", t("Abiertos", "Open"), sum(items.filter(openWork))],
    ["review", t("Propuestas", "Proposed"), sum(items.filter(pending))],
    ["free", t("Sin ubicar", "Unplaced"), free],
  ] as const;
  const matches = items.filter(x => {
    if (filter === "open" && !openWork(x)) return false;
    if (filter === "review" && !pending(x)) return false;
    if (filter === "free" && x.address) return false;
    if (!query) return true;
    if (!x.slug) return false;
    return clean([x.title, x.address, label(x.address), label(x.address[0] || ""),
      label(x.address.slice(0, 2)), x.bridge ? label(x.bridge) : "", statuses[x.status],
      x.slug === "brain" ? "brain cerebro tools herramientas ChatGPT GitHub Vercel Supabase" : "",
      x.slug === "860" ? "instrument instrumento Web MIDI WebGL Web Audio" : ""].join(" ")).includes(query);
  });
  const found = (a: string) => matches.filter(x => has(x, a));
  const here = path ? found(path) : matches;
  const visible = here.filter(x => x.slug);
  const hidden = sum(here) - visible.length;
  const parent = path[0] || "";
  const selected = items.find(x => !!x.slug && x.slug === id);
  const demo = items.find(x => x.slug === "860");
  const suffix = id ? "&project=" + id : path ? "&cell=" + path : "";
  const root = t("Vista general", "Overview");

  function focusPanel(target: string) {
    requestAnimationFrame(() => {
      const el = document.getElementById(target);
      el?.focus({ preventScroll: true });
      if (window.innerWidth <= 800 || (target === "grid" && el && el.getBoundingClientRect().bottom > window.innerHeight)) el?.scrollIntoView({ block: "start" });
    });
  }
  function go(a: string) {
    setPath(a);
    setId("");
    focusPanel(a.length === 2 ? "works" : "grid");
  }
  function reset(value = "all") {
    setFilter(value);
    setQ("");
    go("");
  }
  function open(x: Work, direct = false) {
    if (direct) { setQ(""); setFilter("all"); }
    if (direct || !path || !has(x, path)) setPath(x.address.slice(0, 2));
    setId(x.slug);
    focusPanel("works");
  }
  const from = (x: Work, a: string) => !x.address.startsWith(a);

  return <main className={s.page + " " + p.publicMap} lang={lang}>
    <div className={s.wrap}>
      <nav className={s.nav} aria-label={t("Navegación", "Navigation")}>
        <a className={p.brand} href={"/?lang=" + lang}>Ø UnderTango Club</a>
        <a className={p.author} href={"/pablocieslik?lang=" + lang}>Pablo Cieslik ↗</a>
        <div className={p.languages}>
          <a href={"?lang=es" + suffix} lang="es" aria-current={!en ? "page" : undefined}>Español</a>
          <a href={"?lang=en" + suffix} lang="en" aria-current={en ? "page" : undefined}>English</a>
        </div>
      </nav>
      <header className={s.head + " " + p.title}>
        <h1>{t("Mapa de obras y proyectos", "Map of works and projects")}</h1>
        <span>{sum(items) - free} {t("de", "of")} {sum(items)} {t("ubicados", "placed")} · {active} {t("activos", "active")}</span>
      </header>
      <p className={p.intro}>
        {t("Pablo Cieslik diseñó esta cuadrícula para vincular su obra personal (1) con las producciones de UnderTango (8). En el centro (9/0) está el propio mapa.",
          "Pablo Cieslik designed this grid to connect his own work (1) with UnderTango’s productions (8). The map itself sits at the center (9/0).")}
      </p>
      <div className={s.tools + " " + p.filters}>
        <input aria-label={t("Buscar proyecto o casillero", "Search projects or squares")} type="search"
          placeholder={t("Buscar por título, herramienta o número…", "Search by title, tool or number…")}
          value={q} onChange={e => { setQ(e.target.value); setId(""); setPath(""); }} />
        {filters.map(([key, name, n]) =>
          <button key={key} onClick={() => reset(key)} aria-pressed={filter === key}>{name} · {n}</button>)}
        {demo && <button className={p.demo} onClick={() => open(demo, true)}>{t("Explorar 860", "Explore 860")} →</button>}
      </div>
      <div className={s.body}>
        <div role="region" id="grid" tabIndex={-1} aria-label={t("Mapa interactivo", "Interactive map")}>
          <div className={s.crumb}>
            <button onClick={() => go("")}>{parent ? t("← Volver al mapa", "← Back to map") : root}</button>
            {parent && <button onClick={() => go(parent)}>{label(parent)}</button>}
            {path.length === 2 && <span>{code(path)}</span>}
          </div>
          <div key={parent} className={parent === "8" ? `${s.grid} ${p.departments}` : s.grid}>
            {(parent === "8" ? [...order, "9"] : order).map(d => {
              const a = parent + d, rows = found(a);
              const own = sum(rows.filter(x => !from(x, a)));
              const extra = sum(rows) - own;
              const publicRows = rows.filter(x => x.slug);
              const title = label(a) + " · " + count(own) + (extra ? " · " + extra + (extra === 1 ? t(" vínculo", " link") : t(" vínculos", " links")) : "");
              const heading = <>
                <span className={s.top}><strong>{parent === "8" ? a : digit(d)}</strong><small>{own || ""}{extra ? " ↗" + extra : ""}</small></span>
                <span className={s.name}>{names[a] || ""}</span>
              </>;
              if (!parent) return <button key={d} title={title} aria-label={title}
                className={s.cell} data-full={!!rows.length} data-center={d === "0"} onClick={() => go(a)}>
                {heading}
                <span className={s.mini} aria-hidden="true">{order.map(c => {
                  const inner = found(a + c);
                  return <span key={c} data-lit={!!inner.length}>{inner.filter(x => x.slug).slice(0, 9).map(x =>
                    <i key={x.slug} data-link={from(x, a + c)} data-sure={x.confirmed} />)}</span>;
                })}</span>
              </button>;
              return <div key={d} data-department={parent === "8" ? a : undefined} className={s.cell} data-full={!!rows.length} data-center={d === "0"}
                data-active={path === a || !!selected && has(selected, a)}>
                <button className={s.choose} aria-label={title} title={title} onClick={() => go(a)}>{heading}</button>
                <div className={s.dots}>{publicRows.slice(0, 3).map(x =>
                  <button key={x.slug} title={x.title} aria-label={x.title} onClick={() => open(x)}>
                    <i data-link={from(x, a)} data-sure={x.confirmed} />
                  </button>)}
                  {publicRows.length > 3 && <button className={s.more} onClick={() => go(a)}>+{publicRows.length - 3}</button>}
                </div>
              </div>;
            })}
          </div>
          <div className={s.key}>
            <span><i data-sure="true" /> {t("Ubicación", "Placement")}</span>
            <span><i /> {t("Propuesta", "Proposed placement")}</span>
            <span><i data-link="true" /> {t("Vínculo", "Cross-link")}</span>
          </div>
        </div>
        <div role="region" id="works" tabIndex={-1} className={s.detail} aria-label={t("Obras y proyectos", "Works and projects")}>
          {selected ? <>
            <button className={s.back} onClick={() => { setId(""); focusPanel("works"); }}>← {t("Ver lista", "Back to list")}</button>
            <p className={s.meta}>{statuses[selected.status]} · {!selected.address ? label("") : selected.confirmed ? t("Ubicación confirmada", "Confirmed placement") : t("Ubicación propuesta", "Proposed placement")}</p>
            <h2 lang="es">{selected.title}</h2>
            {selected.address && <p>{label(selected.address[0])} → {label(selected.address.slice(0, 2))}</p>}
            {selected.bridge && <p>{t("Esta obra también aparece en otro casillero. Podés seguir el vínculo para ver con qué otros proyectos se relaciona.", "This work also appears in another square. Follow its cross-link to explore related projects.")}</p>}
            <div className={s.links}>
              {selected.address && <button onClick={() => { setQ(""); setFilter("all"); go(selected.address.slice(0, 2)); }}>{code(selected.address)} · {names[selected.address] || names[selected.address.slice(0, 2)] || t("Casillero", "Square")}</button>}
              {selected.bridge && <button onClick={() => { setQ(""); setFilter("all"); go(selected.bridge!); }}>↗ {label(selected.bridge)}</button>}
            </div>
            <div className={s.docs + " " + p.resources}>
              {selected.links.map(([text, url]) => <a href={url} key={url} target="_blank" rel="noopener noreferrer">{text} ↗</a>)}
            </div>
          </> : <>
            <p className={s.meta} role="status">{count(sum(here))}{path ? t(" · incluye vínculos", " · including cross-links") : ""}</p>
            <h2>{path ? names[path] || code(path) : query ? t("Resultados", "Results") : filter === "free" ? label("") : filter === "review" ? t("Ubicaciones propuestas", "Proposed placements") : filter === "open" ? t("Proyectos abiertos", "Open projects") : t("Índice de proyectos", "Project index")}</h2>
            {path === "87" && <p>{t("870 · Programación y automatización · 877 · Finanzas", "870 · Programming and automation · 877 · Finance")}</p>}
            {path === "80" && <button onClick={() => go("")}>{t("Volver al origen", "Back to origin")}</button>}
            {path === "89" && <p>{t("Extensión, auditoría y acompañamiento de proyectos.", "Project outreach, auditing and support.")}</p>}
            <p>{!here.length ? (query ? t("Probá con otro título o número.", "Try another title or number.") :
              t("Todavía no hay obras públicas en este casillero.", "This square has no public works yet.")) :
              filter === "free" ? t("Estos proyectos todavía no tienen un casillero asignado.", "These projects have yet to be placed on the grid.") :
              !visible.length ? t("Este casillero solo contiene proyectos internos.", "This square contains only internal projects.") :
              !parent ? t("Abrí un cuadrado para ver sus casilleros o elegí una obra de la lista.", "Open a square to see its departments or categories, or choose a work from the list.") :
              path.length === 1 ? t("Elegí un casillero o tocá un punto para abrir una ficha.", "Choose a square or select a dot to open a project.") :
              t("Un rombo señala una obra que también aparece en otro casillero.", "A diamond marks a work that also appears in another square.")}</p>
            {!!hidden && <div className={p.counts}>{visible.length} {t("con título público", "public titles")} · {hidden} {t("solo en el conteo", "counted without titles")}</div>}
            {!visible.length && <button className={s.back} onClick={() => reset()}>{t("Ver todos los proyectos", "See all projects")}</button>}
            <div className={s.list} key={filter + path + q}>
              {visible.map(x => <button key={x.slug} onClick={() => open(x)}>
                <i data-sure={x.confirmed} data-link={!!path && from(x, path)} />
                <span><span lang="es">{x.title}</span><small>{statuses[x.status]} · {names[x.address] || names[x.address.slice(0, 2)] || label(x.address)}</small></span>
                <b>{x.address ? code(x.address) : "—"}</b>
              </button>)}
            </div>
          </>}
        </div>
      </div>
      <div role="contentinfo" className={p.foot}>
        <span>{snapshot ? t("Selección del 17 de diciembre de 2026", "Selection from December 17, 2026") :
          t("Mapa público · Títulos en español", "Public map · Original titles in Spanish")}</span>
        <a href={"https://elitros.undertangoclub.com/elitros/sistema-de-herramientas?lang=" + lang}>{t("El cerebro de UnderTango", "UnderTango’s brain")} ↗</a>
        <a href={"/360?lang=" + lang}>{t("Entrar a Ø 360", "Enter Ø 360")} ↗</a>
      </div>
    </div>
  </main>;
}
