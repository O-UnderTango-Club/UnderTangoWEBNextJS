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
  if (x === "80") return "89 / 80";
  return digit(x[0]) + (x[0] === "8" ? "" : ".") + x.slice(1);
}
const clean = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const has = (x: Work, a: string) => x.address.startsWith(a) || !!x.bridge?.startsWith(a);

type Props = { en: boolean; items: Work[]; initialId: string; initialPath: string; snapshot: boolean };

export default function PublicMap({ en, items, initialId, initialPath, snapshot }: Props) {
  const [path, setPath] = useState(initialPath);
  const [id, setId] = useState(initialId);
  const [q, setQ] = useState("");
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
    "85": t("Escenario y teatro", "Stage and theater"), "86": t("Música", "Music"), "87": t("Finanzas", "Finance"),
    "88": t("Equipo y gobierno", "Team and governance"), "80": t("Programación y vínculos", "Code and connections"),
  };
  const label = (a: string) => code(a) + (names[a] ? " · " + names[a] : "");
  const count = (n: number) => n + (n === 1 ? t(" proyecto", " project") : t(" proyectos", " projects"));
  const query = clean(q.trim());
  const matches = items.filter(x => !query || clean([x.title, x.note, x.address, code(x.address),
    label(x.address[0]), label(x.address.slice(0, 2)), x.bridge ? label(x.bridge) : ""].join(" ")).includes(query));
  const found = (a: string) => matches.filter(x => has(x, a));
  const here = path ? found(path) : matches;
  const parent = path[0] || "";
  const selected = items.find(x => x.slug === id);
  const demo = items.find(x => x.slug === "860");
  const suffix = id ? "&project=" + id : path ? "&cell=" + path : "";
  const root = t("Vista general", "Overview");

  function focusPanel(target: string) {
    requestAnimationFrame(() => {
      const el = document.getElementById(target);
      el?.focus({ preventScroll: true });
      if (window.innerWidth <= 800) el?.scrollIntoView({ block: "start" });
    });
  }
  function go(a: string) {
    setPath(a);
    setId("");
    focusPanel(a.length === 2 ? "works" : "grid");
  }
  function reset() {
    setQ("");
    go("");
  }
  function open(x: Work, direct = false) {
    if (direct) setQ("");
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
        <span>{items.length} {t("proyectos activos", "active projects")}</span>
      </header>
      <p className={p.intro}>
        {t("Pablo Cieslik diseñó esta cuadrícula para vincular su obra personal (1) con las producciones de UnderTango (8). En el centro (9/0) está el propio mapa.",
          "Pablo Cieslik designed this grid to connect his own work (1) with UnderTango’s productions (8). The map itself sits at the center (9/0).")}
      </p>
      <div className={s.tools}>
        <input aria-label={t("Buscar proyecto o casillero", "Search projects or squares")} type="search"
          placeholder={t("Buscar por título, herramienta o número…", "Search by title, tool or number…")}
          value={q} onChange={e => { setQ(e.target.value); setId(""); setPath(""); }} />
        <button onClick={reset} aria-pressed={!path && !query}>{t("Todos", "All projects")}</button>
        {demo && <button className={p.demo} onClick={() => open(demo, true)}>{t("Explorar 860", "Explore 860")} →</button>}
      </div>
      <div className={s.body}>
        <section id="grid" tabIndex={-1} aria-label={t("Mapa interactivo", "Interactive map")}>
          <div className={s.crumb}>
            <button onClick={() => go("")}>{parent ? t("← Volver al mapa", "← Back to map") : root}</button>
            {parent && <button onClick={() => go(parent)}>{label(parent)}</button>}
            {path.length === 2 && <span>{code(path)}</span>}
          </div>
          <div key={parent} className={s.grid}>
            {order.map(d => {
              const a = parent + d, rows = found(a);
              const own = rows.filter(x => !from(x, a)).length;
              const extra = rows.length - own;
              const title = label(a) + " · " + count(own) + (extra ? " · " + extra + (extra === 1 ? t(" vínculo", " link") : t(" vínculos", " links")) : "");
              const heading = <>
                <span className={s.top}><strong>{digit(d)}</strong><small>{own || ""}{extra ? " ↗" + extra : ""}</small></span>
                <span className={s.name}>{names[a] || ""}</span>
              </>;
              if (!parent) return <button key={d} title={title} aria-label={title}
                className={s.cell} data-full={!!rows.length} data-center={d === "0"} onClick={() => go(a)}>
                {heading}
                <span className={s.mini} aria-hidden="true">{order.map(c => {
                  const inner = found(a + c);
                  return <span key={c} data-lit={!!inner.length}>{inner.slice(0, 9).map(x =>
                    <i key={x.slug} data-link={from(x, a + c)} data-sure={x.confirmed} />)}</span>;
                })}</span>
              </button>;
              return <div key={d} className={s.cell} data-full={!!rows.length} data-center={d === "0"}
                data-active={path === a || !!selected && has(selected, a)}>
                <button className={s.choose} aria-label={title} title={title} onClick={() => go(a)}>{heading}</button>
                <div className={s.dots}>{rows.slice(0, 3).map(x =>
                  <button key={x.slug} title={x.title} aria-label={x.title} onClick={() => open(x)}>
                    <i data-link={from(x, a)} data-sure={x.confirmed} />
                  </button>)}
                  {rows.length > 3 && <button className={s.more} onClick={() => go(a)}>+{rows.length - 3}</button>}
                </div>
              </div>;
            })}
          </div>
          <div className={s.key}>
            <span><i data-sure="true" /> {t("Ubicación", "Placement")}</span>
            <span><i /> {t("Propuesta", "Proposed placement")}</span>
            <span><i data-link="true" /> {t("Vínculo", "Cross-link")}</span>
          </div>
        </section>
        <section id="works" tabIndex={-1} className={s.detail} aria-label={t("Obras y proyectos", "Works and projects")}>
          {selected ? <>
            <button className={s.back} onClick={() => { setId(""); focusPanel("works"); }}>← {t("Ver lista", "Back to list")}</button>
            <p className={s.meta}>{t("Activo", "Active")} · {selected.confirmed ? t("Ubicación confirmada", "Confirmed placement") : t("Ubicación propuesta", "Proposed placement")}</p>
            <h2>{selected.title}</h2>
            <p>{selected.note}</p>
            <div className={s.links}>
              <button onClick={() => { setQ(""); go(selected.address.slice(0, 2)); }}>{code(selected.address)} · {names[selected.address.slice(0, 2)] || t("Casillero", "Square")}</button>
              {selected.bridge && <button onClick={() => { setQ(""); go(selected.bridge!); }}>↗ {label(selected.bridge)}</button>}
            </div>
            <div className={s.docs + " " + p.resources}>
              {selected.links.map(([text, url]) => <a href={url} key={url} target="_blank" rel="noopener noreferrer">{text} ↗</a>)}
            </div>
          </> : <>
            <p className={s.meta} role="status">{count(here.length)}{path ? t(" · incluye vínculos", " · including cross-links") : ""}</p>
            <h2>{path ? names[path] || code(path) : query ? t("Resultados", "Results") : t("Índice de proyectos", "Project index")}</h2>
            <p>{!here.length ? (query ? t("Probá con otro título o número.", "Try another title or number.") :
              t("Todavía no hay obras públicas en este casillero.", "This square has no public works yet.")) :
              !parent ? t("Abrí un cuadrado para ver sus nueve casilleros o elegí una obra de la lista.", "Open a square to see its nine smaller squares, or choose a work from the list.") :
              path.length === 1 ? t("Elegí un casillero o tocá un punto para abrir una ficha.", "Choose a square or select a dot to open a project.") :
              t("Un rombo señala una obra que también aparece en otro casillero.", "A diamond marks a work that also appears in another square.")}</p>
            {!here.length && <button className={s.back} onClick={reset}>{t("Ver todos los proyectos", "See all projects")}</button>}
            <div className={s.list} key={path + q}>
              {here.map(x => <button key={x.slug} onClick={() => open(x)}>
                <i data-sure={x.confirmed} data-link={!!path && from(x, path)} />
                <span>{x.title}<small>{t("Activo", "Active")} · {names[x.address.slice(0, 2)] || code(x.address)}</small></span>
                <b>{code(x.address)}</b>
              </button>)}
            </div>
          </>}
        </section>
      </div>
      <footer className={p.foot}>
        <span>{snapshot ? t("Selección del 17 de diciembre de 2026", "Selection from December 17, 2026") :
          t("Selección pública del mapa de proyectos activos", "Selected works from the active project map")}</span>
        <a href={"https://elitros.undertangoclub.com/elitros/sistema-de-herramientas?lang=" + lang}>{t("El cerebro de UnderTango", "UnderTango’s brain")} ↗</a>
        <a href={"/360?lang=" + lang}>{t("Entrar a Ø 360", "Enter Ø 360")} ↗</a>
      </footer>
    </div>
  </main>;
}
