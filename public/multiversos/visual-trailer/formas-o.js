import { smooth } from './geometria.js';
import { THOUGHT_FORMS } from './formas-pensamiento.js';

function sheets(columns, rows, layers) {
  return Array.from({ length: columns * rows * layers }, (_, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns) % rows;
    const layer = Math.floor(index / (columns * rows));
    return { col, row, layer, u: (col + .5) / columns * 2 - 1, v: (row + .5) / rows * 2 - 1,
      group: Math.floor(col / columns * 4) };
  });
}

function doorways(frames, segments) {
  return Array.from({ length: frames * segments * 4 }, (_, index) => ({
    layer: Math.floor(index / (segments * 4)),
    side: Math.floor(index / segments) % 4,
    group: Math.floor(index / (segments * 4)) % 4,
    u: (index % segments + .5) / segments * 2 - 1,
    step: segments,
  }));
}

function pads(tile, frame, local, out) {
  const { u, v, layer } = tile;
  const { progress, time, breath, pressure, sheen, fold, loop, motion } = frame;
  const tier = layer - 1;
  const spread = .26 + .66 * smooth(.04, .87, progress) + breath * .21 + loop * .34;
  const phase = u * (2.9 + .58 * loop) + tier * .50 + time * .54 * motion;
  const curl = Math.sin(phase);
  out.x = u * (1.57 + spread * .54) + v * .15 * tier;
  out.y = tier * (.42 + spread * .41) + v * .21 + curl * (.12 + spread * .30 + .15 * loop);
  out.z = v * (.41 + spread * .42) + tier * .27 + Math.cos(phase) * .25 + local * .35 * motion;
  out.hx = .103 + spread * .013;
  out.hy = .052 + .012 * pressure;
  out.hz = .042 + .035 * sheen;
  out.pitch = .68 + (.25 + loop * .16) * curl + fold * .16;
  out.yaw = -.22 + u * (.30 + .38 * spread);
  out.roll = Math.cos(phase) * (.11 + spread * .25);
  out.hot = .13 + layer * .11;
}

function umbral(tile, frame, local, out) {
  const { u, layer, side, step } = tile;
  const { progress, time, breath, pressure, shear, fold, motion } = frame;
  const forward = smooth(0, 1, progress);
  const aperture = .76 + .37 * forward + .22 * pressure;
  const width = (.94 + .15 * layer) * aperture;
  const height = (.62 + .105 * layer) * (aperture + .11 * breath);
  const across = side < 2;
  const sign = side % 2 === 0 ? -1 : 1;
  const x = across ? width * u : sign * width;
  const y = across ? sign * height : height * u;
  const turn = layer * .078 - .15 + Math.sin(layer * .9 + time * .48) * .08 * motion + local * .22;
  const cosine = Math.cos(turn), sine = Math.sin(turn);
  out.x = x * cosine - y * sine + layer * .058 - .11 + shear * .11 * Math.cos(layer);
  out.y = x * sine + y * cosine + sign * breath * .07;
  out.z = -1.92 + layer * .78 + forward * .35 + fold * .13 * u + local * .31 * motion;
  out.hx = across ? width / step * .91 : .048 + pressure * .022;
  out.hy = across ? .049 + pressure * .024 : height / step * .90;
  out.hz = .075 + breath * .041;
  out.pitch = .07 + (across ? sign : -sign) * local * .22;
  out.yaw = local * .28 + u * .10 * fold;
  out.roll = turn + local * (across ? .13 : -.15);
  out.hot = layer === 1 ? .54 : .19 + layer * .06;
}

function ensamble(tile, frame, local, out) {
  const { u, v, col, layer } = tile;
  const { progress, time, breath, pressure, shear, fold, motion } = frame;
  const side = layer === 0 ? 1 : -1;
  const pleat = col % 2 === 0 ? -1 : 1;
  const release = smooth(.08, .76, progress);
  const opening = .31 + .51 * release + breath * .38;
  const wave = Math.sin(time * .87 * motion + u * 4.2);
  out.x = u * (1.32 + opening * .68) + v * (.11 * shear + side * .05);
  out.y = v * (.84 + Math.abs(u) * .24) + wave * (.06 + .11 * opening);
  const ridge = .16 + pressure * .20 + opening * .09;
  out.z = side * (.29 + .20 * (1 - v * v) + pleat * ridge + local * .21 * motion) + u * .25;
  out.hx = (.085 + opening * .038) * (1 + local * .19);
  out.hy = .115 * (1 + Math.abs(u) * .24);
  out.hz = .058 + local * .036;
  out.pitch = .09 * wave + v * .19 * fold;
  out.yaw = pleat * side * (.68 + pressure * .19 + local * .20) - .15;
  out.roll = .12 * wave + u * .08;
  out.hot = .62 + .24 * (1 - Math.abs(v));
}

export const FORMAS = {
  ...THOUGHT_FORMS,
  pads: {
    tiles: () => sheets(21, 7, 3), paint: pads, tint: [.74, 1.05, 1.25],
    pose: ({ progress, time, motion }) => [
      .24 + Math.sin(time * .20) * .13 * motion, (-.37 + progress * .64) * motion, -.10,
      8.70 + .42 * Math.cos(progress * Math.PI), -.04, .24,
    ],
  },
  umbral: {
    tiles: () => doorways(5, 14), paint: umbral, tint: [.79, 1.20, 1.08],
    pose: ({ progress, motion }) => [
      .04 + .07 * (1 - progress), (-.29 + progress * .44) * motion, .06,
      7.65 - smooth(0, 1, progress) * 1.84 * motion, .025, -.035,
    ],
  },
  ensamble: {
    tiles: () => sheets(19, 8, 2), paint: ensamble, tint: [1.38, .88, .65],
    pose: ({ progress, time, motion }) => [
      .25 + Math.sin(time * .25) * .14 * motion, (-.64 + progress * .89) * motion, -.12,
      7.38 - .43 * smooth(0, .9, progress), .02, .055,
    ],
  },
};
