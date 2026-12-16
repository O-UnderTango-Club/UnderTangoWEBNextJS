// Todo cabe en un punto · 860. The clock owns the duration. The musical
// transport articulates 3+3+2 even if the performer changes tempo mid-cue.
export const MILONGA_CUE = 84; // visible 83; stable IDs also index the Órganon
const names = ["Punto", "Línea", "Plano", "Volumen", "Teseracto",
  "Dispositivos", "Condiciones", "Universos", "Infinito", "Totalidad"];
const ice = "#55e9f6", gold = "#ffb85e", pink = "#ff669e", ivory = "#fff4dd";
const inks = [ice, gold, pink];
const { sin, cos, PI, exp, hypot, floor } = Math;
const tau = 2 * PI;
const unit = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, x: number) => a + (b - a) * x;
function ease(a: number, b: number, x: number) {
  const t = unit((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
type Point = [number, number];
type Vertex = [number, number, number];
type Ink = CanvasRenderingContext2D;
type Input = { beats: number; attack: number; frequency: number; low: number; high: number; rms: number };
const origin: Point = [0, 0];
function polar(r: number, a: number): Point { return [r * cos(a), r * sin(a)]; }
function rotate(x: number, y: number, a: number): Point {
  return [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a)];
}

// Quantise the inner boundaries once, not on every fader movement. Compress
// very short manual durations proportionally, keeping all ten figures.
export function dimensionGrid(seconds: number, bpm: number, firstBeat: number) {
  const beats = seconds * bpm / 60;
  return Array.from({ length: 11 }, (_, n) => {
    if (n === 0 || n === 10 || beats < 20) return seconds * n / 10;
    // With ten full bars, give the spare beats to the return to the point.
    const span = beats >= 40 && beats <= 44 ? 4 : beats / 10;
    return (Math.round(firstBeat + span * n) - firstBeat) * 60 / bpm;
  });
}

function stageAt(t: number, grid: number[]) {
  let i = 0;
  while (i < 9 && t >= grid[i + 1]) i++;
  return i + unit((t - grid[i]) / (grid[i + 1] - grid[i]));
}

function path(g: Ink, points: Point[], color: string, opacity: number, width = 1.5) {
  if (opacity <= 0) return;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.globalAlpha = unit(opacity);
  g.beginPath();
  g.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) g.lineTo(...points[i]);
  g.stroke();
}

function ring(g: Ink, p: Point, r: number, color: string, alpha: number, width = 1.3) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.globalAlpha = unit(alpha);
  g.beginPath();
  g.arc(...p, r, 0, tau);
  g.stroke();
}

// One cached additive light per colour. No per-particle blur or GPU readback.
function lightStamp(color: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 192;
  const g = c.getContext("2d")!;
  const gradient = g.createRadialGradient(96, 96, 0, 96, 96, 96);
  gradient.addColorStop(0, ivory);
  gradient.addColorStop(.053, "#ffffff");
  gradient.addColorStop(.085, color);
  gradient.addColorStop(.16, color + "92");
  gradient.addColorStop(.37, color + "35");
  gradient.addColorStop(.69, color + "0d");
  gradient.addColorStop(1, color + "00");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 192, 192);
  return c;
}

function orbit(t: number): Point {
  return [212 * cos(t), 212 * cos(t * 1.5)];
}

// Extrude the same square in z and then w. Rotation through XW/YW precedes
// perspective from 4D to 3D and the camera rotation in 3D.
function body(n: number, depth: number, fourth: number, angle: number, yaw: number): Vertex[] {
  return Array.from({ length: n }, (_, id) => {
    let x = id & 1 ? 1 : -1, y = id & 2 ? 1 : -1;
    let z = id & 4 ? depth : -depth, w = id & 8 ? fourth : -fourth;
    [x, w] = rotate(x, w, angle);
    [y, w] = rotate(y, w, angle * .54);
    [z, w] = rotate(z, w, angle * .34);
    const scale = 1 / (1 - .32 * w);
    [x, z] = rotate(x, z, yaw);
    [y, z] = rotate(y, z, depth * (.46 + .14 * sin(yaw * 2)));
    return [x * scale, y * scale, z * scale];
  });
}

function wire(g: Ink, points: Point[], opacity: number, tint?: string) {
  for (let i = 0; i < points.length; i++) {
    for (let bit = 1; bit < points.length; bit *= 2) {
      if (i & bit) continue;
      const color = tint ?? (bit === 8 ? pink : bit === 4 || (i & 8) ? gold : ice);
      const edge = [points[i], points[i | bit]];
      path(g, edge, color, opacity * .085, 9);
      path(g, edge, color, opacity * (bit === 8 ? .52 : .84), tint ? 1.35 : 2.1);
    }
  }
}

function branch(g: Ink, p: Point, a: number, r: number, depth: number, age: number,
  twist: number, color: string, alpha: number, lamps: Map<string, HTMLCanvasElement>) {
  const grow = ease(depth, depth + 1, age);
  if (!grow) return;
  const angle = a + .14 * sin(twist + a * 4 + depth);
  const [x, y] = polar(r * grow, angle);
  const end: Point = [p[0] + x, p[1] + y];
  path(g, [p, end], color, alpha * (.55 - depth * .055), 2.2 - .22 * depth);
  g.fillStyle = color;
  g.globalAlpha = alpha * grow;
  g.beginPath();
  g.arc(...end, 3.2 - depth * .29, 0, tau);
  g.fill();
  if (depth < 5 || grow < 1) {
    const halo = 33 - 3 * depth;
    g.drawImage(lamps.get(color)!, end[0] - halo, end[1] - halo, 2 * halo, 2 * halo);
  }
  if (depth === 6 || grow < 1) return;
  for (const sign of [-1, 1]) {
    branch(g, end, angle + sign * (.56 + .14 * cos(twist + depth)), r * .74,
      depth + 1, age, twist, sign === 1 && depth === 3 ? gold : color, alpha, lamps);
  }
}

// Project all 2^9 signed vertices. Transform nine basis vectors just once
// and form the vertices by subset sums. Each edge flips exactly one bit.
const size = 1 << 9;
function totality(g: Ink, turn: number, spread: number, alpha: number, xyz: Float32Array) {
  const basis: Vertex[] = Array.from({ length: 9 }, (_, i) => {
    const a = i * PI / 9;
    return [cos(a), sin(a), cos(3 * a)];
  });
  for (let i = 0; i < 4; i++) {
    const angle = (.32 + .17 * i) * sin(turn * 2 + i * 1.31);
    for (let j = 0; j < 3; j++) {
      [basis[i][j], basis[i + 5][j]] = rotate(basis[i][j], basis[i + 5][j], angle);
    }
  }
  xyz.fill(0, 0, 3);
  for (const v of basis) {
    [v[0], v[2]] = rotate(v[0], v[2], .43 * sin(turn));
    [v[0], v[1]] = rotate(v[0], v[1], turn * .45);
    for (let j = 0; j < 3; j++) xyz[j] -= v[j];
  }
  for (let bit = 1, axis = 0; bit < size; bit *= 2, axis++) {
    for (let i = 0; i < 3 * bit; i++) xyz[i + 3 * bit] = xyz[i] + 2 * basis[axis][i % 3];
  }
  for (let i = 0; i < size * 3; i += 3) {
    const k = spread / (1 - .043 * xyz[i + 2]);
    xyz[i + 2] = hypot(xyz[i], xyz[i + 1]);
    xyz[i] *= k;
    xyz[i + 1] *= k;
  }
  // Batch all 2,304 edges into three depths, with a fine gold exterior.
  for (let band = 0; band < 3; band++) {
    g.beginPath();
    for (let i = 0; i < size; i++) {
      for (let bit = 1; bit < size; bit *= 2) {
        if (i & bit) continue;
        const a = i * 3, b = (i | bit) * 3;
        const d = (xyz[a + 2] + xyz[b + 2]) / 2;
        if ((d < 2.9 ? 0 : d < 4.4 ? 1 : 2) !== band) continue;
        g.moveTo(xyz[a], xyz[a + 1]);
        g.lineTo(xyz[b], xyz[b + 1]);
      }
    }
    g.strokeStyle = [ice, pink, gold][band];
    g.globalAlpha = alpha * [.056, .10, .39][band];
    g.lineWidth = band === 2 ? 1.65 : 1.1;
    g.stroke();
  }
  for (let i = 0; i < size * 3; i += 3) {
    const d = xyz[i + 2];
    g.fillStyle = d > 3.6 ? ivory : ice;
    g.globalAlpha = alpha * (.25 + .75 * ease(1, 5, d));
    const r = d > 4.8 ? 3.8 : 1.7;
    g.beginPath();
    g.arc(xyz[i], xyz[i + 1], r, 0, tau);
    g.fill();
  }
}

export function createDimensionalScore() {
  const lamps = new Map(inks.map(color => [color, lightStamp(color)]));
  const xyz = new Float32Array(size * 3);
  const dust = Array.from({ length: 600 }, (_, i) => polar(40 + 725 * Math.sqrt(i / 600), 2.399963 * i));
  return (g: Ink, w: number, h: number, seconds: number, grid: number[], audio: Input, calm: boolean) => {
    const q = stageAt(seconds, grid);
    const index = Math.min(9, floor(q)), u = q - index;
    const bar = audio.beats % 4;
    const beat = exp(-5 * (bar >= 3 ? bar - 3 : bar >= 1.5 ? bar - 1.5 : bar));
    const bass = unit(audio.low * .65 + audio.rms * 3);
    const impact = calm ? .24 : unit(.68 * beat + .55 * bass + audio.attack);
    const key = calm ? 0 : audio.attack * Math.tanh(Math.log2((audio.frequency || 440) / 440));
    const speed = calm ? .25 : 1;
    const span = Math.min(w, h) / 1000;
    const light = (p: Point, color: string, r: number, a = 1) => {
      if (a <= 0 || r <= 0) return;
      g.globalAlpha = unit(a);
      g.drawImage(lamps.get(color)!, p[0] - r, p[1] - r, r * 2, r * 2);
    };
    g.clearRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(span, span);
    g.lineCap = "round";
    // Let the original live bellows show through at the edges and on return.
    const veil = g.createRadialGradient(0, 0, 60, 0, 0, 790);
    veil.addColorStop(0, "#020813fb");
    veil.addColorStop(.46, "#030817f5");
    veil.addColorStop(1, "#03071600");
    g.fillStyle = veil;
    g.globalAlpha = .36 + .64 * ease(0, .47, q) * (1 - ease(9.55, 10, q));
    g.fillRect(-790, -790, 1580, 1580);
    g.globalCompositeOperation = "lighter";
    g.fillStyle = ice;
    for (let i = 0; i < dust.length; i++) {
      const [x, y] = dust[i];
      g.globalAlpha = (.16 + .12 * sin(i + speed * q * 2)) * (.42 + audio.high) * ease(0, .4, q) * (1 - ease(9.6, 10, q));
      g.fillRect(x, y + 7 * sin(speed * q + i), i % 9 ? 1.4 : 2.6, 1.7);
    }

    if (q < 1 || q >= 9.66) {
      const t = q < 1 ? q : (q - 9.66) * 3;
      const a = q < 1 ? ease(0, .08, t) : ease(0, .18, t);
      for (const offset of [0, .375, .75]) {
        const age = (t - offset) / .63;
        if (age >= 0 && age < 1) ring(g, origin, 16 + 340 * (1 - (1-age)**2), gold, a * .58 * (1-age)**2, 1.8);
      }
      light(origin, gold, 155 + 68 * impact, a);
      light(origin, gold, 76, a);
      path(g, [[-115, 0], [115, 0]], gold, a * .25, 1.2);
    }

    if (q >= 1 && q < 2) {
      const y = 212 * ease(.72, 1, u);
      const x = u < .375 ? -280 * ease(0, .375, u) :
        u < .75 ? mix(-280, 280, ease(.375, .75, u)) : mix(280, 212, ease(.75, 1, u));
      const left = -280 * ease(0, .375, u), right = 280 * ease(.375, .75, u);
      path(g, [[left, y], [right, y]], gold, .15, 12);
      path(g, [[left, y], [right, y]], gold, .92, 2.4);
      for (let i = -14; i <= 14; i++) {
        if (20 * i < left || 20 * i > right) continue;
        path(g, [[i * 20, y + 12], [i * 20, y + (i % 7 ? 18 : 24)]], gold, .55);
      }
      light([x, y], gold, mix(165, 96, ease(0, .18, u)) + 30 * impact);
    }

    if (q >= 2 && q < 3) {
      const rise = ease(0, .29, u);
      const top = 212 - 424 * rise;
      const pos = (s: number): Point => orbit(tau * 2 * ease(.1, 1, s));
      for (let i = 0; i <= 10; i++) {
        const x = 42.4 * i - 212, edge = i === 0 || i === 10;
        path(g, [[x, 212], [x, top]], ice, edge ? .86 : .18, edge ? 2.3 : 1);
        if (x > top) path(g, [[-212, x], [212, x]], ice, .18, 1);
      }
      path(g, [[-212, top], [212, top]], ice, .9, 2.4);
      const base = 280 - 68 * ease(.72, 1, u);
      path(g, [[-base, 212], [base, 212]], gold, 1, 2.5);
      const p = pos(u), shadow: Point = [p[0], 212];
      const trail = Array.from({length: 126}, (_, i) => pos(u - i * .0035));
      path(g, trail, ice, .11, 9);
      path(g, trail, ice, .83, 2.2);
      g.setLineDash([5, 8]);
      path(g, [p, shadow], gold, .82, 1.8);
      g.setLineDash([]);
      light(shadow, gold, 78 + impact * 28);
      light(p, ice, 85 + impact * 25, rise);
    }

    if (q >= 3 && q < 6.08) {
      const depth = ease(3, 3.46, q), fourth = ease(4, 4.27, q);
      const split = ease(4.84, 5.22, q), merge = ease(5.76, 6.08, q);
      const turn = Math.max(0, q - 4.12) * 3.15 * speed;
      const yaw = depth * (.58 + (q - 3.3) * 1.3 * speed + .13 * key);
      const n = q < 4 ? 8 : 16;
      const scale = mix(212 - 92 * depth - 20 * fourth, 46, split) * (1 - .78 * merge);
      for (let i = 0; i < (split > 0 ? 3 : 1); i++) {
        const center = polar(181 * split * (1 - merge), -PI / 2 + i * tau / 3);
        const opacity = (i ? split : 1) * (1 - merge);
        const v = body(n, depth, fourth, turn + i * 1.1, yaw + i * 1.5);
        const points = v.map(([x, y, z]): Point => {
          const d = scale / (1 - z * .07);
          return [center[0] + x * d, center[1] + y * d - 59 * depth * (1 - fourth)];
        });
        if (split) {
          ring(g, center, 118 * split, inks[i], opacity * split * .65);
          ring(g, center, (122 + 12 * impact) * split, inks[i], opacity * split * .28);
          path(g, [center, origin], inks[i], opacity * split * .37);
        }
        wire(g, points, opacity, split > .5 ? inks[i] : undefined);
        points.forEach((p, j) => light(p, split > .5 ? inks[i] : j & 8 ? gold : ice, 21 + 9 * impact, opacity));
        if (q >= 4) {
          // One travelling point. The three devices share its position in 4D.
          const route = [3, 11, 9, 8, 0, 4, 6, 14, 15, 7, 3];
          const step = ((q - 4) * 6 * speed) % 10;
          const a = points[route[floor(step)]], b = points[route[floor(step) + 1]];
          const f = step % 1;
          light([mix(a[0], b[0], f), mix(a[1], b[1], f)], split > .5 ? inks[i] : gold,
            (82 + impact * 24) * (1 - .4 * split), opacity);
        } else {
          // Orthogonal shadows of the very same rotating cube.
          const views = [[0, 1], [0, 2], [1, 2]];
          const a = ease(3.22, 3.48, q) * (1 - ease(3.86, 4, q));
          views.forEach(([x, y], j) => {
            const small = v.map((pt): Point => [(j - 1) * 177 + pt[x] * 41, 241 + pt[y] * 41]);
            wire(g, small, a, inks[j]);
            light(small[3], inks[j], 38, a);
          });
          light(points[3], ice, 88 + 26 * impact);
        }
      }
      if (split) light(origin, gold, 75 + impact * 31, split);
    }

    if (q >= 5.9 && q < 7.2) {
      const age = 7 * ease(5.9, 6.66, q), a = 1 - ease(6.84, 7.2, q);
      for (let i = 0; i < 6; i++) {
        const angle = i * tau / 6 + speed * q * .21;
        branch(g, origin, angle, 92 + impact * 6, 0, age, speed * q * 3 + key * .35, inks[i % 3], a, lamps);
      }
      light(origin, gold, 94 + impact * 33, a);
    }

    if (q >= 6.8 && q < 8.36) {
      const open = ease(6.8, 7.22, q), fade = 1 - ease(7.86, 8.36, q);
      for (const sign of [-1, 1]) {
        const color = sign < 0 ? ice : pink;
        const center: Point = [sign * 178 * open, sign * 86 * open - 192 * (1 - fade)];
        const r = 148 * open * fade;
        ring(g, center, r * 1.08, color, .44 * fade);
        // Two different orbital laws. Project the paths after a shared tilt.
        for (let band = 0; band < 9; band++) {
          const orbit: Point[] = [];
          const tilt = (band - 4) * .054 + .6 + key * .1;
          for (let k = 0; k <= 168; k++) {
            const t = k * tau / 168 + speed * (q - 7) * 2;
            const phase = sign < 0 ? t * 3 : t * 2;
            const x = r * cos(phase) * (.73 + .21 * cos(t * 5));
            const y = r * sin(phase) * (.73 + .21 * cos(t * 5));
            const z = r * .65 * sin(t * (sign < 0 ? 4 : 3));
            const v = rotate(x, y * cos(tilt) - z * sin(tilt), sign * speed * q * .84);
            orbit.push([v[0] + center[0], v[1] + center[1]]);
          }
          path(g, orbit, color, (band === 4 ? .91 : .17) * fade, band === 4 ? 2.2 : 1);
          if (band === 4) light(orbit[0], color, 75 + 35 * impact, open * fade);
        }
      }
    }

    if (q >= 7.78 && q < 9.29) {
      const show = ease(7.78, 8.21, q) * (1 - ease(8.87, 9.29, q));
      const tilt = speed * .18 * sin((q - 8.54) * 3);
      const horizon = -130 + (1 - show) * 82;
      const project = (x: number, z: number) => rotate(x * 163 / z, horizon + 540 / z, tilt);
      for (let i = -24; i <= 24; i++) {
        path(g, [project(i, 1), project(i, 45)], ice, show * .25, 1.35);
      }
      for (let row = 0; row < 34; row++) {
        const z = 1 + row - (speed * q * 4 % 1);
        if (z <= .85) continue;
        const a = show * ease(.85, 1.7, z) * (1 - ease(12, 34, z));
        path(g, [project(-24, z), project(24, z)], ice, a * .36, 1.55);
        for (let i = -14; i <= 14; i++) {
          const p = project(i, z);
          if (Math.abs(p[0]) > 760 || Math.abs(p[1]) > 405) continue;
          const hash = Math.abs(i * 73 + (row + floor(speed * q * 4)) * 37);
          if (hash % 7 < 3) light(p, inks[hash % 3], 9 + 58 / z, a * (.64 + .36 * impact));
        }
      }
      light(rotate(0, horizon, tilt), gold, 126, show);
    }

    if (q >= 8.86 && q < 9.78) {
      const enter = ease(8.86, 9.18, q), close = ease(9.48, 9.73, q);
      const k = enter * (1 - close);
      const radius = (48 + impact * 2.5) * k;
      g.save();
      g.translate(0, -130 * (1 - enter));
      totality(g, (q - 9) * speed * 2.8 + key * .035, radius, k, xyz);
      ring(g, origin, 6.1 * radius, gold, .53 * k);
      ring(g, origin, 6.24 * radius, ice, .25 * k);
      light(origin, gold, 115 + impact * 34, enter);
      g.restore();
    }

    // Keep a single word and a number in the projection. The colour break
    // at five separates the geometric construction from the poetic readings.
    const a = ease(0, .12, u) * (1 - ease(index === 9 ? .40 : .87, index === 9 ? .51 : 1, u));
    const tone = index < 5 ? ice : gold;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.globalAlpha = a;
    g.font = "64px Georgia,serif";
    g.fillStyle = ivory;
    g.fillText(String(index), 0, -363);
    for (const sign of [-1, 1]) path(g, [[sign * 49, -366], [sign * 99, -366]], tone, a * .62);
    g.globalAlpha = a;
    g.fillStyle = tone;
    g.font = "500 28px system-ui,sans-serif";
    g.fillText(names[index].toUpperCase().split("").join(" "), 0, 370);
    if (q > 9.51) {
      g.globalAlpha = ease(9.51, 9.61, q);
      g.font = "italic 40px Georgia,serif";
      g.fillStyle = ivory;
      g.fillText("Todo cabe en un punto.", 0, mix(370, 145, ease(9.52, 9.77, q)));
    }
    g.restore();
  };
}
