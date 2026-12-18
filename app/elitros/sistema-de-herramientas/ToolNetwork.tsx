"use client";

import { useEffect, useRef, useState } from "react";
import type { Group } from "./network";
import * as spanish from "./network";
import * as english from "./network.en";
import { copy } from "./copy";
import styles from "./network.module.css";

const initialView = { yaw: 0, pitch: 0.13, zoom: 1 };

export default function ToolNetwork({ compact = false, lang = "es" }: { compact?: boolean; lang?: keyof typeof copy }) {
  const t = copy[lang];
  const { nodes, groups, edges, journey } = lang === "en" ? english : spanish;
  const otherLang = lang === "en" ? "es" : "en";
  const Container = compact ? "div" : "main";
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLButtonElement | null)[]>([]);
  const view = useRef({ ...initialView });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState("");
  const [filter, setFilter] = useState<Group | "all">("all");
  const [motion, setMotion] = useState(true);
  const [webGL, setWebGL] = useState(true);
  const details = useRef<HTMLElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const tour = useRef<HTMLElement>(null);
  const [step, setStep] = useState<number | null>(null);
  const renderState = useRef({ selected, filter, motion });
  const active = nodes.find(node => node.id === selected);
  const connections = edges.filter(edge => edge.from === selected || edge.to === selected);

  useEffect(() => { renderState.current = { selected, filter, motion }; }, [selected, filter, motion]);

  function overview() {
    setSelected("");
    setStep(null);
    setFilter("all");
    view.current = { ...initialView };
    const bar = toolbar.current;
    bar?.focus({ preventScroll: true });
    if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start" });
  }

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setMotion(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && (selected || filter !== "all")) overview();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, filter]);

  useEffect(() => {
    if (details.current) details.current.scrollTop = 0;
  }, [selected]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const gl = webGL ? element.getContext("webgl", { alpha: true, antialias: true }) : null;
    const ctx = webGL ? null : element.getContext("2d");
    let frame = 0;
    let dead = false;
    const program = gl?.createProgram();
    const buffer = gl?.createBuffer();
    const shaders: WebGLShader[] = [];
    let position = -1, color = -1;
    let pointMode: WebGLUniformLocation | null = null;
    let size: WebGLUniformLocation | null = null;
    const release = () => {
      if (!gl) return;
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
      shaders.forEach(shader => gl.deleteShader(shader));
    };
    if (webGL) try {
      if (!gl || !program || !buffer) throw new Error("WebGL unavailable");
      const compile = (type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) throw new Error("Shader unavailable");
        shaders.push(shader);
        gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("Shader failed");
        gl.attachShader(program, shader);
      };
      compile(gl.VERTEX_SHADER, "attribute vec3 aPosition; attribute vec4 aColor; varying vec4 vColor; uniform float uSize; void main(){gl_Position=vec4(aPosition,1.0); gl_PointSize=uSize; vColor=aColor;}");
      compile(gl.FRAGMENT_SHADER, "precision mediump float; varying vec4 vColor; uniform bool uPoint; void main(){float alpha=1.0; if(uPoint){float d=length(gl_PointCoord-vec2(0.5)); if(d>0.5)discard; alpha=1.0-smoothstep(0.15,0.5,d);} gl_FragColor=vec4(vColor.rgb,vColor.a*alpha);}");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Program failed");
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      position = gl.getAttribLocation(program, "aPosition"); color = gl.getAttribLocation(program, "aColor");
      pointMode = gl.getUniformLocation(program, "uPoint"); size = gl.getUniformLocation(program, "uSize");
      gl.enableVertexAttribArray(position); gl.enableVertexAttribArray(color);
      gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 28, 0);
      gl.vertexAttribPointer(color, 4, gl.FLOAT, false, 28, 12);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    } catch { setWebGL(false); release(); return; }
    const contextLost = (event: Event) => { event.preventDefault(); dead = true; cancelAnimationFrame(frame); setWebGL(false); };
    element.addEventListener("webglcontextlost", contextLost);
    let lastTime = 0;
    let lastDraw = "";
    const center = nodes.findIndex(node => node.id === "direccion");
    const boxes = nodes.map(() => ({ w: 0, h: 0 }));
    let maxW = 0, maxH = 0;
    const measure = () => {
      labels.current.forEach((label, i) => {
        if (label) boxes[i] = { w: label.offsetWidth, h: label.offsetHeight };
      });
      maxW = Math.max(...boxes.map(b => b.w));
      maxH = Math.max(...boxes.map(b => b.h));
      lastDraw = "";
    };
    const observer = new ResizeObserver(measure);
    labels.current.forEach(label => { if (label) observer.observe(label); });
    measure();
    const draw = (time: number) => {
      if (dead) return;
      const { selected: picked, filter: group, motion: animate } = renderState.current;
      const delta = lastTime ? Math.min(time - lastTime, 50) : 0; lastTime = time;
      if (animate && !drag.current) view.current.yaw += delta * 0.000075;
      const width = element.clientWidth, height = element.clientHeight;
      if (!width || !height) { frame = requestAnimationFrame(draw); return; }
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const drawKey = `${width}:${height}:${ratio}:${view.current.yaw}:${view.current.pitch}:${view.current.zoom}:${picked}:${group}`;
      if (!animate && drawKey === lastDraw) { frame = requestAnimationFrame(draw); return; }
      lastDraw = drawKey;
      if (element.width !== Math.round(width * ratio) || element.height !== Math.round(height * ratio)) {
        element.width = Math.round(width * ratio); element.height = Math.round(height * ratio);
      }
      if (gl) { gl.viewport(0, 0, element.width, element.height); gl.clear(gl.COLOR_BUFFER_BIT); }
      if (ctx) { ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, width, height); }
      // Orbit around human direction. Fit both axes to the visible scene,
      // reserving enough space for the HTML labels at their actual size.
      const { yaw, pitch, zoom } = view.current;
      const xRadius = Math.max(1, width / 2 - maxW / 2 - 14);
      const yRadius = Math.max(1, height / 2 - maxH / 2 - 27);
      const projected = nodes.map(({ position: [x, y, z] }) => {
        const rx = x * Math.cos(yaw) - y * Math.sin(yaw);
        const ry = x * Math.sin(yaw) + y * Math.cos(yaw);
        const depth = ry * Math.sin(pitch) + z * Math.cos(pitch);
        const scale = zoom * 5 / (5 + depth);
        return {
          x: rx * xRadius * scale,
          y: (ry * Math.cos(pitch) - z * Math.sin(pitch)) * yRadius * scale,
          z: depth / 3,
        };
      });
      // Keep the hit targets separate while rotating or changing orientation.
      // Resolve collisions on the smaller axis and keep the central node pinned.
      const limits = boxes.map(({ w, h }, i) => i === center ? { x: 0, y: 0 } : {
        x: Math.max(0, (width - w) / 2 - 8),
        y: Math.max(0, (height - h) / 2 - 24),
      });
      projected.forEach((p, i) => {
        p.x = Math.min(limits[i].x, Math.max(-limits[i].x, p.x));
        p.y = Math.min(limits[i].y, Math.max(-limits[i].y, p.y));
      });
      for (let pass = 0; pass < 24; pass++) {
        let moved = false;
        for (let i = 0; i < projected.length; i++) {
          const p = projected[i];
          for (let j = 0; j < i; j++) {
            const q = projected[j];
            const dx = (boxes[i].w + boxes[j].w) / 2 + 7 - Math.abs(p.x - q.x);
            const dy = (boxes[i].h + boxes[j].h) / 2 + 8 - Math.abs(p.y - q.y);
            if (dx <= 0 || dy <= 0) continue;
            // At the edge, give the remaining shift to the other node.
            // If a long label cannot fit beside the center, stack it vertically.
            const canFitX = limits[i].x + limits[j].x >= dx + Math.abs(p.x - q.x);
            const axis = canFitX && dx < dy ? "x" : "y";
            const sign = p[axis] >= q[axis] ? 1 : -1;
            const shift = axis === "x" ? dx : dy;
            const roomP = limits[i][axis] - sign * p[axis];
            const roomQ = limits[j][axis] + sign * q[axis];
            const amount = Math.min(roomP, Math.max(shift / 2, shift - roomQ));
            p[axis] += sign * amount;
            q[axis] -= sign * Math.min(roomQ, shift - amount);
            moved = true;
          }
        }
        if (!moved) break;
      }
      // On small screens, a chain of contacts can block the last few
      // pixels of movement. Find the nearest free edge of a placed label.
      const placed = [center];
      for (let i = 0; i < projected.length; i++) {
        if (i === center) continue;
        const p = projected[i];
        const fits = (x: number, y: number) => placed.every(j =>
          Math.abs(x - projected[j].x) >= (boxes[i].w + boxes[j].w) / 2 + 2 ||
          Math.abs(y - projected[j].y) >= (boxes[i].h + boxes[j].h) / 2 + 2
        );
        if (!fits(p.x, p.y)) {
          const xs = [p.x, -limits[i].x, limits[i].x];
          const ys = [p.y, -limits[i].y, limits[i].y];
          for (const j of placed) {
            const dx = (boxes[i].w + boxes[j].w) / 2 + 4;
            const dy = (boxes[i].h + boxes[j].h) / 2 + 4;
            xs.push(projected[j].x - dx, projected[j].x + dx);
            ys.push(projected[j].y - dy, projected[j].y + dy);
          }
          let best = Infinity, bx = p.x, by = p.y;
          for (const x of xs) for (const y of ys) {
            if (Math.abs(x) > limits[i].x || Math.abs(y) > limits[i].y) continue;
            const dist = (p.x - x) ** 2 + (p.y - y) ** 2;
            if (dist < best && fits(x, y)) { best = dist; bx = x; by = y; }
          }
          p.x = bx; p.y = by;
        }
        placed.push(i);
      }
      const index = (id: string) => nodes.findIndex(node => node.id === id);
      const related = new Set(edges.filter(e => e.from === picked || e.to === picked).flatMap(e => [e.from, e.to]));
      const visible = (i: number) => group === "all" || nodes[i].group === group;
      const vertex = (p: {x:number;y:number;z:number}, rgb: readonly number[], alpha: number) => [p.x / width * 2, -p.y / height * 2, p.z, ...rgb, alpha];
      const lines: number[] = [], points: number[] = [], pulses: number[] = [];
      edges.forEach((edge, n) => {
        const a = index(edge.from), b = index(edge.to);
        const human = a === center || b === center;
        const highlighted = picked ? edge.from === picked || edge.to === picked : human;
        const inLayer = visible(a) && visible(b) || (human && (visible(a) || visible(b)));
        const alpha = (inLayer ? 1 : 0.12) * (highlighted ? (picked ? .85 : .49) : picked ? .1 : .28);
        const rgb = highlighted ? groups[nodes[picked ? index(picked) : center].group].rgb : [0.48, 0.65, 0.72];
        const start = projected[a], end = projected[b];
        lines.push(...vertex(start, rgb, alpha), ...vertex(end, rgb, alpha));
        if (ctx) {
          ctx.strokeStyle = highlighted ? groups[nodes[picked ? index(picked) : center].group].color : "#7aa6b8";
          ctx.globalAlpha = alpha;
          ctx.beginPath(); ctx.moveTo(width / 2 + start.x, height / 2 + start.y);
          ctx.lineTo(width / 2 + end.x, height / 2 + end.y); ctx.stroke();
        }
        if (animate && highlighted && inLayer) {
          const t = (time * 0.00022 + n * 0.17) % 1;
          const p = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t, z: 0 };
          pulses.push(...vertex(p, rgb, .95));
          if (ctx) {
            ctx.globalAlpha = .95; ctx.fillStyle = ctx.strokeStyle;
            ctx.beginPath(); ctx.arc(width / 2 + p.x, height / 2 + p.y, 2.5, 0, 2 * Math.PI); ctx.fill();
          }
        }
      });
      projected.forEach((p, i) => {
        const alpha = visible(i) ? (related.has(nodes[i].id) ? 1 : 0.5) : 0.15;
        points.push(...vertex(p, groups[nodes[i].group].rgb, alpha));
        const label = labels.current[i];
        if (label) {
          label.style.left = `${width / 2 + p.x}px`; label.style.top = `${height / 2 + p.y}px`;
          label.style.opacity = `${visible(i) || i === center || picked === nodes[i].id ? 1 : 0.32}`;
          label.style.zIndex = `${Math.round(20 - p.z * 10)}`;
        }
      });
      const paint = (data: number[], mode: number, pointSize: number) => {
        if (!gl) return;
        gl.uniform1i(pointMode, mode === gl.POINTS ? 1 : 0); gl.uniform1f(size, pointSize * ratio);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); gl.drawArrays(mode, 0, data.length / 7);
      };
      if (gl) { paint(lines, gl.LINES, 1); paint(points, gl.POINTS, 28); paint(pulses, gl.POINTS, 10); }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { observer.disconnect(); dead = true; cancelAnimationFrame(frame); element.removeEventListener("webglcontextlost", contextLost); release(); };
  }, [nodes, groups, edges, webGL]);

  const choose = (id: string) => {
    if (id === selected) { overview(); return; }
    setSelected(id); setStep(null); setFilter("all");
    requestAnimationFrame(() => {
      const panel = details.current;
      if (panel && window.innerWidth < 901) {
        panel.querySelector("h2")?.scrollIntoView({ block: "center" });
      }
    });
  };
  const walk = (value: number) => {
    setStep(value);
    setSelected(journey[value].id);
    setFilter("all");
    if (window.innerWidth < 901) requestAnimationFrame(() => tour.current?.scrollIntoView({ block: "end" }));
  };

  return <Container lang={lang} className={`${styles.page} ${compact ? styles.compact : ""}`}>
    {!compact && <>
    <header className={styles.header}>
      <a href="https://elitros.undertangoclub.com/">Ø UnderTango <span>/ ÉLITROS</span></a>
      <a className={styles.language} lang={otherLang} hrefLang={otherLang} href={`?lang=${otherLang}`}>
        {otherLang === "en" ? "English" : "Español"}
      </a>
      <a href="https://elitros.undertangoclub.com/#madurez">{t.back}</a>
    </header>

    </>}
    <div className={styles.workspace}>
      <div className={styles.mapColumn}>
        <div ref={toolbar} tabIndex={-1} className={styles.toolbar}>
          {selected || filter !== "all" ? <button className={styles.clear} onClick={overview}>← {t.clear} <kbd>Esc</kbd></button> : <span>{t.explore}</span>}<button onClick={() => { view.current = { ...initialView }; }}>{t.reset}</button><button aria-label={t.zoomOut} onClick={() => { view.current.zoom = Math.max(0.6, view.current.zoom - 0.15); }}>−</button><button aria-label={t.zoomIn} onClick={() => { view.current.zoom = Math.min(1.6, view.current.zoom + 0.15); }}>+</button><button aria-pressed={motion} onClick={() => setMotion(!motion)}>{motion ? t.pause : t.play}</button></div>
        <div className={styles.scene} role="group" aria-label={t.mapLabel} tabIndex={0}
          onKeyDown={e => { if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) || e.target !== e.currentTarget) return; e.preventDefault(); view.current.yaw += e.key === "ArrowLeft" ? -0.15 : e.key === "ArrowRight" ? 0.15 : 0; view.current.pitch = Math.max(-0.8, Math.min(0.8, view.current.pitch + (e.key === "ArrowUp" ? -0.1 : e.key === "ArrowDown" ? 0.1 : 0))); }}
          onPointerDown={e => { if ((e.target as HTMLElement).closest("button")) return; drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={e => { if (!drag.current) return; view.current.yaw += (e.clientX - drag.current.x) * 0.006; view.current.pitch = Math.max(-0.8, Math.min(0.8, view.current.pitch + (e.clientY - drag.current.y) * 0.006)); drag.current = { x: e.clientX, y: e.clientY }; }}
          onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }}>
          <canvas key={String(webGL)} ref={canvas} aria-hidden="true" />
          {nodes.map((node, i) => <button key={node.id} data-human={node.id === "direccion"} ref={element => { labels.current[i] = element; }} className={`${styles.node} ${selected === node.id ? styles.selected : ""}`} style={{
            "--node-color": groups[node.group].color,
            "--initial-x": (50 + 33 * node.position[0]) + "%",
            "--initial-y": (50 + 39 * node.position[1]) + "%",
          } as React.CSSProperties} aria-pressed={selected === node.id} onClick={() => choose(node.id)}><strong>{node.name}</strong><span>{node.short}</span></button>)}
          <span className={styles.sceneHint}>{t.hint}</span><span className={styles.dimension}>{webGL ? "3D / WEBGL" : "3D"}</span>
        </div>
        {!compact && <div className={styles.filters} aria-label={t.layers}><button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{t.all}</button>{Object.entries(groups).map(([id, group]) => <button key={id} aria-pressed={filter === id} onClick={() => { setFilter(id as Group); setSelected(""); setStep(null); }}><i style={{ background: group.color }} />{group.name}</button>)}</div>}
        <p className={styles.caption}>{t.caption}</p>
      </div>
      {!compact && <div className={styles.rail} data-touring={step !== null}>
        <aside ref={details} aria-label={active ? t.selected : t.explore} className={styles.details} aria-live="polite">
          {active ? <>
            <button className={styles.mobileBack} onClick={overview}>← {t.clear}</button>
            <p className={styles.eyebrow} style={{ color: groups[active.group].color }}>{groups[active.group].name}</p><h2>{active.name}</h2><p className={styles.role}>{active.role}</p><p>{active.detail}</p><h3>{t.connections} · {connections.length}</h3><ul>{connections.map(edge => { const other = nodes.find(node => node.id === (edge.from === selected ? edge.to : edge.from))!; return <li key={`${edge.from}-${edge.to}`}><button onClick={() => choose(other.id)}>{other.name}<span>↗</span></button><p>{edge.label}</p></li>; })}</ul>
          </> : <div className={styles.intro}><p className={styles.eyebrow}>{t.eyebrow}</p><h1>{t.title}<br /><span>{t.subtitle}</span></h1><p>{t.intro}</p></div>}
        </aside>
        <section ref={tour} className={styles.journey} aria-labelledby="journey-title">
          <div className={styles.step}>{step !== null && <button className={styles.exitTour} onClick={overview}>← {t.clear}</button>}<p className={styles.eyebrow}>{step === null ? t.guide : t.step(step + 1, journey.length)}</p><h3 id="journey-title">{step === null ? t.startTitle : journey[step].title}</h3><p>{step === null ? t.startDescription : journey[step].text}</p><div><button disabled={step === null || step === 0} onClick={() => walk((step ?? 1) - 1)}>{t.prev}</button><button onClick={() => walk(step === null || step === journey.length - 1 ? 0 : step + 1)}>{step === null ? t.begin : step === journey.length - 1 ? t.restart : t.next} →</button></div></div>
        </section>
      </div>}
    </div>
    {compact && active && <p className={styles.selection} aria-live="polite"><strong>{active.name}</strong> · {active.role}</p>}
    {!compact && <details className={styles.directory}><summary>{t.directory} {nodes.length} {t.count}</summary><div>{nodes.map(node => <button key={node.id} onClick={() => { choose(node.id); toolbar.current?.scrollIntoView({ block: "start" }); }} aria-pressed={selected === node.id}><strong>{node.name}</strong><span>{node.role}</span></button>)}</div></details>}
    {!compact && <footer className={styles.footer}><span>{t.closing}</span><a href="https://www.undertangoclub.com/80-startup-undertango">{t.startup}</a></footer>}
  </Container>;
}
