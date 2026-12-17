"use client";

import { useState, type ReactNode } from "react";
import styles from "./resources.module.css";

export default function ResourceFilters({ dj, vj }: { dj: ReactNode; vj: ReactNode }) {
  const [selected, setSelected] = useState<"todos" | "djs" | "vjs">("todos");
  const filters = [["todos", "DJs y VJs"], ["djs", "DJs"], ["vjs", "VJs"]] as const;
  return <>
    <div className={styles.filters} role="group" aria-label="Filtrar recursos">
      {filters.map(([value, label]) => (
        <button type="button" key={value} aria-pressed={selected === value} aria-controls="recursos" onClick={() => setSelected(value)}>{label}</button>
      ))}
    </div>
    <div className={styles.grid} data-filter={selected} id="recursos">
      <div hidden={selected === "vjs"}>{dj}</div>
      <div hidden={selected === "djs"}>{vj}</div>
    </div>
  </>;
}
