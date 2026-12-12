const columns = 96;
const rows = 56;
const tile = 8;
const width = columns * tile;
const height = rows * tile;
const turn = 2 * Math.PI;
type Note = { note:number; strength:number };
const blues = ["#171989", "#2022a5", "#2c34c7", "#2945d3", "#21349d", "#2747ad", "#2b3db5", "#10286c"];

function seed(index: number) {
  const value = Math.sin(index * 91.719 + 5.14) * 41689.61;
  return value - Math.floor(value);
}

function tessellate(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label: number) {
  const choice = seed(label);
  if (w > 1 && h > 1 && w * h > 4 && choice < .86) {
    if (w > h || (w === h && label % 2 === 0)) {
      const cut = Math.min(w - 1, Math.max(1, Math.floor(w * (.24 + .53 * seed(label + 11)))));
      tessellate(g, x, y, cut, h, label * 2 + 7);
      tessellate(g, x + cut, y, w - cut, h, label * 2 + 9);
    } else {
      const cut = Math.min(h - 1, Math.max(1, Math.floor(h * (.28 + .47 * seed(label + 13)))));
      tessellate(g, x, y, w, cut, label * 2 + 5);
      tessellate(g, x, y + cut, w, h - cut, label * 2 + 9);
    }
    return;
  }
  g.fillStyle = blues[Math.floor(seed(label + 6) * blues.length)];
  g.fillRect(x * tile + .85, y * tile + .85, w * tile - 1.7, h * tile - 1.7);
  if (w * h < 2 || choice < .20) return;

  const horizontal = w >= h;
  const strokes = 3 + Math.floor(seed(label + 4) * 6);
  g.fillStyle = choice < .62 ? "rgba(3,6,35,.66)" : "rgba(108,137,255,.50)";
  for (let line = 1; line <= strokes; line++) {
    const ratio = line / (strokes + 1);
    if (horizontal) g.fillRect(x * tile + 2, (y + ratio * h) * tile, w * tile - 4, .85);
    else g.fillRect((x + ratio * w) * tile, y * tile + 2, .85, h * tile - 4);
  }
}

type Point = readonly [number, number];
// An original pair of offset circuits, with their own pads and tributaries.
const circuits: Array<{ path: Point[]; palette: string[]; key: number }> = [
  { path: [[15, 39], [23, 39], [23, 27], [33, 27], [33, 17], [51, 17], [51, 10], [75, 10]],
    palette: ["#f4a45d", "#f6d16c", "#ecdfea", "#e35e8c"], key: 13 },
  { path: [[28, 49], [45, 49], [45, 38], [55, 38], [55, 31], [72, 31], [72, 21], [82, 21]],
    palette: ["#7ce7bc", "#c1dce5", "#f18e8a", "#a8a9ef"], key: 47 },
  { path: [[34, 33], [40, 33], [40, 42], [60, 42], [60, 47], [78, 47]],
    palette: ["#edb763", "#7b9fee", "#e68db4", "#c8d7ee"], key: 71 },
];

function layBoard(g: CanvasRenderingContext2D) {
  g.fillStyle = "#080b2c";
  g.fillRect(0, 0, width, height);
  for (let y = 0; y < rows; y += 7) {
    for (let x = 0; x < columns; x += 8) tessellate(g, x, y, 8, 7, y * columns + x + 13);
  }
  g.lineJoin = "miter";
  for (const { path } of circuits) {
    g.beginPath();
    path.forEach(([x, y], index) => {
      if (!index) g.moveTo(x * tile, y * tile);
      else g.lineTo(x * tile, y * tile);
    });
    g.strokeStyle = "#080920";
    g.lineWidth = tile * 4.8;
    g.stroke();
    g.strokeStyle = "#464ea0";
    g.lineWidth = tile * 1.8;
    g.stroke();
  }
  for (const { path, palette, key } of circuits) {
    for (let index = 1; index < path.length; index++) {
      const [x, y] = path[index - 1], [endX, endY] = path[index];
      const dx = Math.sign(endX - x), dy = Math.sign(endY - y);
      const length = Math.abs(endX - x) + Math.abs(endY - y);
      for (let step = 0; step < length; step++) {
        const label = key + index * 271 + step * 9;
        const a = x + step * dx, b = y + step * dy;
        const side = seed(label + 2) > .5 ? 1 : -1;
        const stripe = seed(label + 5);
        g.fillStyle = palette[Math.floor(seed(label + 1) * palette.length)];
        g.fillRect(a * tile + .65, b * tile + .65, tile - 1.3, tile - 1.3);
        if (stripe > .47) {
          const reach = 1 + Math.floor(stripe ** 3 * 6);
          const tx = a + dy * side, ty = b + dx * side;
          g.globalAlpha = .38 + stripe * .45;
          for (let finger = 0; finger < reach; finger++) {
            const u = tx + dy * side * finger, v = ty + dx * side * finger;
            const size = tile * (1 - finger / (reach + 1) * .68);
            g.fillRect(u * tile + .9, v * tile + .9, size - .9, size - .9);
          }
          g.globalAlpha = 1;
        }
      }
      if (index % 2 === 1 || index === path.length - 1) {
        g.fillStyle = "#15193b";
        g.fillRect((endX - 1.5) * tile, (endY - 1.5) * tile, 3.45 * tile, 3.45 * tile);
        g.fillStyle = palette[(index + 1) % palette.length];
        g.fillRect((endX - 1) * tile, (endY - 1) * tile, 2.4 * tile, 2.4 * tile);
        g.fillStyle = "#dfeafb";
        g.fillRect((endX - .72) * tile, (endY - .72) * tile, 1.61 * tile, 1.61 * tile);
      }
    }
  }
}

function surface() {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d", { alpha: false });
}

export function createCobaltProjection() {
  const board = surface(), horizontal = surface(), vertical = surface();
  if (!board || !horizontal || !vertical) return null;
  layBoard(board);
  horizontal.imageSmoothingEnabled = vertical.imageSmoothingEnabled = false;

  return (g: CanvasRenderingContext2D, w: number, h: number, beats: number, energy: number, key: Note, reduced: boolean) => {
    const phase = (beats % 32) / 32 * turn;
    const ensayo=window.b860 && !reduced;
    const apertura=ensayo ? .5-.5*Math.cos(phase) : 1;
    const spread = ensayo ? Math.min(.91,(.04+.67*apertura**1.4+.27*energy+.12*key.strength)) : (reduced ? .12 : (.5 - .5 * Math.cos(phase)) ** 1.23) * (.23 + .53 * energy) + energy * .46;
    const sheet = spread < .0001 ? board.canvas : vertical.canvas;
    if (sheet === vertical.canvas) {
      // Two cyclic shears displace the same raster, with the finer bands moving furthest.
      for (let y = 0; y < height; y += tile) {
        const strip = y / tile;
        const swing = Math.sin(strip * .47 - phase) * .18 + Math.sin(Math.floor(strip / 5) * 1.7 + phase) * .13;
        const travel = Math.round(width * spread * swing);
        const shift = (travel + width) % width;
        horizontal.drawImage(board.canvas, 0, y, width, tile, shift, y, width, tile);
        horizontal.drawImage(board.canvas, 0, y, width, tile, shift - width, y, width, tile);
      }
      for (let x = 0; x < width; x += tile) {
        const strip = x / tile;
        const swing = Math.sin(strip * .35 + phase * 2) * .20 + Math.cos(Math.floor(strip / 6) * 1.36 - phase) * .15;
        const travel = Math.round(height * spread * swing);
        const shift = (travel + height) % height;
        vertical.drawImage(horizontal.canvas, x, 0, tile, height, x, shift, tile, height);
        vertical.drawImage(horizontal.canvas, x, 0, tile, height, x, shift - height, tile, height);
      }
    }

    g.save();
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.imageSmoothingEnabled = false;
    const lighting = g.createRadialGradient(w * .5, h * .44, 0, w * .5, h * .5, Math.max(w, h) * .65);
    lighting.addColorStop(0, "#17244c");
    lighting.addColorStop(1, "#050814");
    g.fillStyle = lighting;
    g.fillRect(0, 0, w, h);
    const scale = Math.min(w * .93 / width, h * .83 / height)*(ensayo?.77+.32*apertura+.07*energy:1);
    const side = width * scale, depth = height * scale;
    const left = (w - side) * .5, top = (h - depth) * .43;
    g.drawImage(sheet, left, top, side, depth);
    if (key.strength > .012) {
      const circuit = circuits[key.note % circuits.length].path;
      const route = key.note % 12 / 11;
      const hue = 182 + route * 57;
      g.save();
      g.translate(left,top);
      g.scale(scale,scale);
      g.beginPath();
      for (const [i,[x,y]] of circuit.entries()) {
        if (i === 0) g.moveTo(x*tile,y*tile);
        else g.lineTo(x*tile,y*tile);
      }
      g.strokeStyle = "hsla(" + hue + ",100%,66%," + key.strength * .68 + ")";
      g.lineWidth = tile * (2.4 + key.strength * 2.2); g.stroke();
      g.strokeStyle = "hsla(" + hue + ",100%,91%," + key.strength + ")";
      g.lineWidth = tile * .70; g.stroke();
      const i = Math.min(circuit.length - 2, Math.floor(route * (circuit.length - 1)));
      const [x,y] = circuit[i], [tx,ty] = circuit[i+1];
      const p = reduced ? .5 : 1-key.strength;
      const a = (x+(tx-x)*p)*tile, b = (y+(ty-y)*p)*tile;
      g.fillStyle = "hsla(" + hue + ",100%,88%," + key.strength + ")";
      const size = tile * (2 + key.strength * 4);
      g.fillRect(a-size/2,b-size/2,size,size);
      g.restore();
    }
    const falloff = g.createLinearGradient(0, top, 0, top + depth);
    falloff.addColorStop(0, "rgba(4,7,28,.34)");
    falloff.addColorStop(.13, "rgba(4,7,28,0)");
    falloff.addColorStop(.87, "rgba(4,7,28,0)");
    falloff.addColorStop(1, "rgba(4,7,28,.45)");
    g.fillStyle = falloff;
    g.fillRect(left, top, side, depth);
    g.restore();
  };
}
