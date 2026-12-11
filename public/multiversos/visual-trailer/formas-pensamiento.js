import { smooth } from './geometria.js';

const turn = Math.PI * 2;
const points = (count, attributes) => Array.from({ length: count }, (_, index) => attributes(index));
const lane = (index, count) => Math.floor(index * 4 / count);

function facets(out, x, y, z, hx, hy, hz, hot, pitch = 0, yaw = 0, roll = 0) {
  out.x = x;
  out.y = y;
  out.z = z;
  out.hx = hx;
  out.hy = hy;
  out.hz = hz;
  out.hot = hot;
  out.pitch = pitch;
  out.yaw = yaw;
  out.roll = roll;
}

function cubeTiles() {
  return points(27, note => {
    const x = note % 3 - 1;
    const y = Math.floor(note / 3) % 3 - 1;
    const z = Math.floor(note / 9) - 1;
    return { x, y, z, note, group: Math.min(3, x + 1 + Number(z === 1)) };
  });
}

function cube(tile, frame, local, out) {
  const { x, y, z } = tile;
  const { loop, pressure, shear, motion } = frame;
  const pulse = .17 * loop + .11 * pressure;
  const spread = .76 + pulse + .15 * Math.abs(local) * motion;
  const layer = .14 * shear * (y + .6 * z) * motion;
  const cos = Math.cos(layer), sin = Math.sin(layer);
  const side = .295 + .055 * loop + .045 * Math.abs(local);
  facets(out, (x * cos - z * sin) * spread, y * spread + .19 * local * motion,
    (z * cos + x * sin) * spread, side, side, side,
    .10 + (x + 1) * .17 + (z + 1) * .09, local * .18, -layer, local * .15);
}

function emptyTiles() {
  return [
    ...points(88, index => ({
      angle: turn * (index % 44) / 44, echo: index >= 44 ? 1 : 0, group: lane(index % 44, 44),
    })),
    ...points(23, index => ({ slash: true, u: index / 22 * 2 - 1, group: lane(index, 23) })),
  ];
}

function empty(tile, frame, local, out) {
  const { loop, breath, pressure, fold, time, motion } = frame;
  if (tile.slash) {
    const diagonal = tile.u * (1.12 + .16 * loop);
    facets(out, diagonal * .82, diagonal, .19 + local * .15, .092, .045 + pressure * .027, .070,
      .72, 0, .05, .88 + fold * .05);
    return;
  }
  const { angle, echo } = tile;
  const radius = 1.25 + (.09 + .22 * loop) * echo + .15 * breath;
  const wave = Math.sin(angle * 3 + time * 1.4 * motion) * (.055 + .20 * loop) * motion;
  facets(out, Math.cos(angle) * radius, Math.sin(angle) * (radius + wave),
    -.12 * echo + .23 * local + wave, .11, .045 + .020 * pressure, .056,
    .20 + echo * .24, wave, local * .30, angle + Math.PI / 2);
}

function circuitTiles() {
  return points(7 * 29, index => ({
    u: (index % 29) / 28 * 2 - 1, rail: Math.floor(index / 29) - 3, group: lane(index % 29, 29),
  }));
}

function circuit(tile, frame, local, out) {
  const { u, rail } = tile;
  const { time, pressure, shear, fold, loop, motion } = frame;
  const span = 1.53 + .23 * pressure;
  const split = .16 + Math.abs(u) * .15 + .20 * loop;
  const phase = u * 3.7 - time * (1.51 + .27 * loop) * motion + rail * .51;
  const wave = Math.sin(phase) * (.12 + .20 * loop + .14 * fold);
  const lifted = Math.abs(u) > .86;
  const x = u * span;
  const y = rail * split + wave + local * .14;
  const z = .41 * Math.cos(phase) * shear + (u * rail) * .10 + local * .29 * motion;
  const warm = smooth(-.62, .62, u + .20 * Math.sin(time * motion));
  facets(out, x, y, z, lifted ? .069 : .059, lifted ? .113 : .039, .07 + .05 * loop,
    .12 + warm * .68, rail * .07, -u * .18, wave * .64 + local * .24);
}

function worldTiles() {
  return points(5 * 3 * 15, index => ({
    world: Math.floor(index / 45), orbit: Math.floor(index / 15) % 3,
    angle: turn * (index % 15) / 15, group: Math.floor(index / 45) % 4,
  }));
}

function worlds(tile, frame, local, out) {
  const { world, orbit, angle } = tile;
  const { time, loop, breath, shear, pressure, motion } = frame;
  const spoke = turn * world / 5 + Math.PI / 2 + time * .13 * motion;
  const around = (1.13 + loop * .25 + breath * .14);
  const spin = angle + time * (.59 + world * .09) * motion + orbit * 1.05;
  const radius = .31 + pressure * .097 + Math.abs(local) * .12;
  const tilt = orbit * 1.02 + world * .19 + shear * .39;
  const plane = radius * Math.sin(spin);
  facets(out, Math.cos(spoke) * around + radius * Math.cos(spin),
    Math.sin(spoke) * around * .83 + plane * Math.cos(tilt),
    Math.sin(spoke + world) * .33 + plane * Math.sin(tilt) + local * .22 * motion,
    .067, .033 + loop * .024, .053, .15 + .15 * world, tilt, local * .42, spin + Math.PI / 2);
}

function resonanceTiles() {
  return points(4 * 52, index => ({
    angle: turn * (index % 52) / 52, harmonic: Math.floor(index / 52), group: lane(index % 52, 52),
  }));
}

function resonance(tile, frame, local, out) {
  const { angle, harmonic } = tile;
  const { time, loop, breath, pressure, fold, motion } = frame;
  const r = .39 + harmonic * (.28 + .13 * breath) + .22 * loop;
  const phase = (harmonic + 2) * angle - time * 1.24 * motion;
  const ripple = Math.sin(phase) * (.15 + .34 * loop + .21 * fold) * motion;
  const x = Math.cos(angle) * (r + .10 * ripple);
  const y = Math.sin(angle) * (r + .10 * ripple);
  facets(out, x, y, ripple + (harmonic - 1.5) * .13 + local * .32 * motion,
    (.043 + harmonic * .012) * (1 + pressure * .10), .035 + pressure * .020, .055,
    .25 + harmonic * .18, ripple * .7, local * .55, angle + Math.PI / 2);
}

function pulseTiles() {
  return points(8 * 24, index => ({
    angle: turn * (index % 24) / 24, height: (Math.floor(index / 24) + .5) / 8 * 2 - 1,
    group: lane(index % 24, 24),
  }));
}

function pulse(tile, frame, local, out) {
  const { angle, height } = tile;
  const { progress, time, loop, breath, pressure, motion } = frame;
  const closing = smooth(.06, .90, progress);
  const swell = .80 + .43 * loop + .22 * pressure;
  const r = (1 - Math.abs(height)) * swell;
  const spoke = angle + .28 * height + time * .47 * motion;
  const gap = (1 - closing) * .52 + .16 * breath + local * .14 * motion;
  const x = Math.cos(spoke) * (r + gap);
  const z = Math.sin(spoke) * (r + gap);
  facets(out, x, height * (1.00 + .18 * loop) + .13 * local, z,
    .047 + r * .055, .087 + .029 * pressure, .061 + .04 * loop,
    .36 + .30 * (1 - Math.abs(height)), .25 * height, -spoke, .28 * height + local * .25);
}

const camera = (pitch, angle, distance) => ({ time, motion }) => [
  pitch + Math.sin(time * .35) * .12 * motion,
  angle + Math.sin(time * .51 + .3) * .30 * motion,
  -.07 + Math.sin(time * .23) * .11 * motion, distance, .06, .10,
];

export const THOUGHT_FORMS = {
  cubo: { tiles: cubeTiles, paint: cube, tint: [.96, 1.01, 1.23], pose: camera(.37, -.55, 6.5) },
  vacio: { tiles: emptyTiles, paint: empty, tint: [.79, 1.20, 1.15], pose: camera(.08, -.11, 6.1) },
  circuito: { tiles: circuitTiles, paint: circuit, tint: [1.10, 1.04, .81], pose: camera(.29, -.23, 7.45) },
  mundos: { tiles: worldTiles, paint: worlds, tint: [1.05, .86, 1.22], pose: camera(.12, -.21, 6.85) },
  resonancia: { tiles: resonanceTiles, paint: resonance, tint: [.87, .98, 1.32], pose: camera(.36, -.20, 6.70) },
  pulso: { tiles: pulseTiles, paint: pulse, tint: [1.33, .96, .88], pose: camera(.23, -.42, 6.5) },
};
