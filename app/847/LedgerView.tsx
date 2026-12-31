"use client";
import { useState, type FormEvent } from "react";
import type { Channel } from "../84/channels";
import {
  states,
  published,
  validate,
  webUrl,
  type Entry,
  type Ledger,
} from "./model";
import s from "./private.module.css";

function localTime() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Argentina/Cordoba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  return parts.format(new Date()).replace(" ", "T");
}

function download(channels: Channel[], entries: Entry[]) {
  const rows = [
    [
      "Grupo",
      "Canal",
      "Cuenta",
      "Destino",
      "Formato sugerido",
      "Estado",
      "Fecha y hora (Argentina)",
      "Material",
      "Enlace o ID",
    ],
  ];
  for (const c of channels) {
    const matches = entries.filter((e) => e.channel === c.id);
    for (const e of matches.length ? matches : [null]) {
      rows.push([
        c.group,
        c.name,
        c.account,
        c.url,
        c.idea,
        e?.status ?? "Pendiente",
        e?.time ?? "",
        e?.piece ?? "",
        e?.proof ?? "",
      ]);
    }
  }
  const csv = rows
    .map((row) =>
      row
        .map(
          (cell) =>
            '"' +
            (/^[\s]*[=+@-]/.test(cell) ? "'" : "") +
            cell.replaceAll('"', '""') +
            '"',
        )
        .join(";"),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "UnderTango-2027-registro.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

export default function LedgerView({
  initial,
  directory,
}: {
  initial: Ledger | null;
  directory: Channel[];
}) {
  const [data, setData] = useState(initial);
  const [selected, choose] = useState(directory[0].id);
  const [filter, setFilter] = useState("Todos");
  const [search, setSearch] = useState("");
  const [draft, edit] = useState<Entry | null>(null);
  const [notice, tell] = useState("");
  const [adding, add] = useState(false);
  const [busy, wait] = useState(false);
  const channels = [...directory, ...(data?.extra ?? [])];
  const entries = data?.entries ?? [];
  const posts = entries.filter(published);
  const done = new Set(posts.map((e) => e.channel));
  const visible = channels.filter(
    (c) =>
      (filter === "Todos" ||
        (filter === "Sin publicar" ? !done.has(c.id) : c.group === filter)) &&
      (c.name + " " + c.account + " " + c.group)
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  const current = visible.find((c) => c.id === selected) ?? visible[0];
  const history = entries
    .filter((e) => e.channel === current?.id)
    .sort((a, b) => b.time.localeCompare(a.time));

  async function save(next: Ledger) {
    if (!validate(next, directory)) {
      tell(
        "Revisá los datos, las cuentas repetidas y el comprobante si marcaste Verificado.",
      );
      return false;
    }
    wait(true);
    tell("Guardando…");
    try {
      const response = await fetch("/api/panel/canales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!response.ok) {
        tell(
          response.status === 409
            ? "El registro cambió en otra pestaña. Copiá tus cambios y recargá antes de continuar."
            : response.status === 403
              ? "Volvé a ingresar al panel. No se guardaron los cambios."
              : "No se pudo guardar. Revisá la conexión y los datos.",
        );
        return false;
      }
      setData(await response.json());
      tell("Registro guardado.");
      return true;
    } catch {
      tell("No se pudo confirmar el guardado. Recargá y comprobá el registro.");
      return false;
    } finally {
      wait(false);
    }
  }
  async function newChannel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    const form = new FormData(event.currentTarget);
    const field = (key: string) => String(form.get(key) ?? "").trim();
    const item = {
      id: crypto.randomUUID(),
      name: field("name"),
      account: field("account"),
      group: "Agregados",
      about: "",
      url: field("url"),
      idea: field("idea"),
    };
    if (item.url && !webUrl(item.url)) {
      tell("Usá un enlace https válido.");
      return;
    }
    if (await save({ ...data, extra: [...data.extra, item] })) {
      setSearch("");
      setFilter("Todos");
      choose(item.id);
      add(false);
    }
  }
  async function record(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || !draft) return;
    const updated = entries.some((e) => e.id === draft.id)
      ? entries.map((e) => (e.id === draft.id ? draft : e))
      : [...entries, draft];
    if (await save({ ...data, entries: updated })) edit(null);
  }
  const locked = busy || !!draft || adding;
  const brief = current
    ? [
        "Prepará una pieza para " +
          current.name +
          " · " +
          current.account +
          " (" +
          current.group +
          ").",
        "Campaña 2027 en emojis · https://www.undertangoclub.com/2027",
        current.idea,
        "Dejame el material y el texto para revisar. Esperá mi orden para publicar.",
      ].join("\n")
    : "";
  return (
    <div className={s.board}>
      {!data && (
        <p role="alert">
          El registro privado no está disponible. Podés consultar la guía y
          preparar el video. <a href="/847">Reintentar</a>
        </p>
      )}
      <div className={s.stats}>
        <div>
          <b>{channels.length}</b>espacios
        </div>
        <div>
          <b>{data ? done.size : "—"}</b>con publicación
        </div>
        <div>
          <b>{data ? posts.length : "—"}</b>piezas publicadas
        </div>
        <div>
          <b>{data ? channels.length - done.size : "—"}</b>sin publicar
        </div>
      </div>
      <div className={s.flex}>
        <button
          disabled={!data || locked}
          onClick={() => {
            add(true);
            tell("");
          }}
        >
          + Agregar espacio
        </button>
        <button
          disabled={!data || locked}
          onClick={() => download(channels, entries)}
        >
          Descargar registro CSV
        </button>
      </div>
      {adding && (
        <form onSubmit={newChannel}>
          <label>
            Red o espacio
            <input name="name" maxLength={200} required />
          </label>
          <label>
            Cuenta o grupo
            <input name="account" maxLength={200} required />
          </label>
          <label>
            Enlace (opcional)
            <input
              name="url"
              type="url"
              maxLength={800}
              placeholder="https://"
            />
          </label>
          <label>
            Enfoque
            <input name="idea" maxLength={600} required />
          </label>
          <div className={s.flex}>
            <button disabled={busy}>Guardar espacio</button>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                add(false);
                tell("");
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
      <p role="status">{notice}</p>
      <div className={s.columns}>
        <div>
          <div className={s.filters}>
            <input
              type="search"
              disabled={locked}
              value={search}
              placeholder="Buscar cuenta"
              aria-label="Buscar cuenta"
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              aria-label="Filtrar espacios"
              value={filter}
              disabled={locked}
              onChange={(e) => setFilter(e.target.value)}
            >
              {[
                "Todos",
                "Sin publicar",
                ...new Set(channels.map((c) => c.group)),
              ].map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          <div className={s.list}>
            {visible.map((c) => (
              <button
                key={c.id}
                disabled={locked}
                aria-pressed={current?.id === c.id}
                onClick={() => {
                  choose(c.id);
                  tell("");
                }}
              >
                <strong>
                  {c.name} {done.has(c.id) ? "✓" : ""}
                </strong>
                <span>{c.account}</span>
              </button>
            ))}
          </div>
        </div>
        {current ? (
          <div className={s.detail}>
            <small>
              {current.group} ·{" "}
              {visible.findIndex((c) => c.id === current.id) + 1} de{" "}
              {visible.length}
            </small>
            <h2>{current.name}</h2>
            {current.url ? (
              <a target="_blank" rel="noopener noreferrer" href={current.url}>
                {current.account} ↗
              </a>
            ) : (
              <span>{current.account}</span>
            )}
            <p>{current.idea}</p>
            <div className={s.flex}>
              <button
                className={s.primary}
                disabled={locked || !data}
                onClick={() => {
                  tell("");
                  edit({
                    channel: current.id,
                    id: crypto.randomUUID(),
                    piece: "",
                    proof: "",
                    status: "Preparado",
                    time: localTime(),
                  });
                }}
              >
                Registrar material
              </button>
              <button
                disabled={locked}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(brief);
                    tell("Pedido copiado. Pegalo en el chat con el material.");
                  } catch {
                    tell(brief);
                  }
                }}
              >
                Copiar pedido para el chat
              </button>
              <button
                disabled={locked || visible.length < 2}
                onClick={() => {
                  choose(
                    visible[(visible.indexOf(current) + 1) % visible.length].id,
                  );
                  tell("");
                }}
              >
                Siguiente →
              </button>
            </div>
            {draft && (
              <form onSubmit={record}>
                <label>
                  Material o nota
                  <textarea
                    value={draft.piece}
                    maxLength={600}
                    required
                    onChange={(e) => edit({ ...draft, piece: e.target.value })}
                  />
                </label>
                <label>
                  Estado
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      edit({
                        ...draft,
                        status: e.target.value as Entry["status"],
                      })
                    }
                  >
                    {states.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Fecha y hora de Argentina
                  <input
                    type="datetime-local"
                    required
                    value={draft.time}
                    onChange={(e) => edit({ ...draft, time: e.target.value })}
                  />
                </label>
                <label>
                  Enlace o ID de publicación
                  <input
                    value={draft.proof}
                    maxLength={800}
                    required={draft.status === "Verificado"}
                    onChange={(e) => edit({ ...draft, proof: e.target.value })}
                  />
                </label>
                <small>
                  Guardar solo actualiza el registro privado. Para verificar una
                  publicación, agregá el enlace o ID.
                </small>
                <div className={s.flex}>
                  <button disabled={busy}>Guardar registro</button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      edit(null);
                      tell("");
                    }}
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            )}
            {!history.length && data && <p>Sin material registrado.</p>}
            {history.map((e) => (
              <div className={s.entry} key={e.id}>
                <b>{e.status}</b> · {e.time.replace("T", " ")}
                <p>{e.piece}</p>
                {webUrl(e.proof) ? (
                  <a href={e.proof} target="_blank" rel="noopener noreferrer">
                    Ver publicación ↗
                  </a>
                ) : (
                  e.proof
                )}{" "}
                <button
                  disabled={locked}
                  onClick={() => {
                    edit(e);
                    tell("");
                  }}
                >
                  Editar
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p>No hay espacios para este filtro.</p>
        )}
      </div>
      <details>
        <summary>Otros espacios por confirmar</summary>
        <p>
          Revisá la cuenta activa en{" "}
          <a
            href="https://x.com/account/switch"
            target="_blank"
            rel="noopener noreferrer"
          >
            X
          </a>
          , el boletín, la revista, los grupos y listas de difusión de WhatsApp
          y los medios aliados. Agregá cada destino cuando esté identificado.
        </p>
      </details>
    </div>
  );
}
