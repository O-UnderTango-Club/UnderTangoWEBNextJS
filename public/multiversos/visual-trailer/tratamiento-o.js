import { FORMAS } from './formas-o.js';
import { clip } from './geometria.js';

const layersByKind = { pressure: 0, shear: 1, fold: 2, cut: 3, trace: 4 };
const decay = [5.5, 8.5, 7, 10, 12];
const TAU = Math.PI * 2;

function seed(index) {
  const sample = Math.sin(9.37 + index * 37.825) * 19341.31;
  return sample - Math.floor(sample);
}

function writeTile(buffer, start, tile) {
  const { x, y, z, hx, hy, hz, pitch, yaw, roll } = tile;
  const ca = Math.cos(pitch), sa = Math.sin(pitch);
  const cb = Math.cos(yaw), sb = Math.sin(yaw);
  const cc = Math.cos(roll), sc = Math.sin(roll);
  const ax = cc * cb * hx, ay = sc * cb * hx, az = -sb * hx;
  const bx = (cc * sb * sa - sc * ca) * hy;
  const by = (sc * sb * sa + cc * ca) * hy;
  const bz = cb * sa * hy;
  const cx = (cc * sb * ca + sc * sa) * hz;
  const cy = (sc * sb * ca - cc * sa) * hz;
  const cz = cb * ca * hz;
  for (let point = 0; point < 8; point++) {
    const u = point & 1 ? 1 : -1, v = point & 2 ? 1 : -1, w = point & 4 ? 1 : -1;
    const at = start + point * 4;
    buffer[at] = x + u * ax + v * bx + w * cx;
    buffer[at + 1] = y + u * ay + v * by + w * cy;
    buffer[at + 2] = z + u * az + v * bz + w * cz;
  }
}

function writeTrace(lines, offset, pack, start, strength, hue) {
  const first = start + 28, second = start + 24;
  lines[offset] = pack[first];
  lines[offset + 1] = pack[first + 1];
  lines[offset + 2] = pack[first + 2];
  lines[offset + 3] = strength;
  lines[offset + 4] = hue;
  for (let axis = 0; axis < 3; axis++) {
    lines[offset + 5 + axis] = pack[second + axis] + .36 * (pack[second + axis] - pack[first + axis]);
  }
  lines[offset + 8] = strength * .36;
  lines[offset + 9] = hue;
  return offset + 10;
}

export class FormasTratamiento {
  constructor(name, reducedMotion) {
    this.definition = FORMAS[name];
    if (!this.definition) throw new Error('Tratamiento no reconocido');
    this.tiles = this.definition.tiles();
    this.count = this.tiles.length;
    this.pack = new Float32Array(this.count * 36);
    this.lines = new Float32Array(this.count * 10);
    this.lineCount = 0;
    this.art = new Float32Array(20);
    this.petals = this.flower = 0;
    this.grid = name === 'umbral' ? .22 : 0;
    this.folio = name === 'pads' ? .22 : name === 'ensamble' ? .15 : 0;
    this.drawCells = true;
    this.tint = this.definition.tint;
    this.surge = new Float32Array(5);
    this.groups = new Float32Array(4);
    this.frame = { progress: 0, time: 0, breath: 0, pressure: 0, shear: 0, fold: 0, sheen: 0,
      motion: reducedMotion ? .30 : 1 };
    this.pose = this.definition.pose(this.frame);
    this.shape = {};
    for (let i = 0; i < this.count; i++) {
      this.pack[i * 36 + 33] = seed(i);
      this.pack[i * 36 + 35] = seed(this.count + i);
    }
  }

  update(progress, time, now, input) {
    const { surge, groups, frame, shape, pack } = this;
    surge.fill(0);
    groups.fill(0);
    for (const hit of input.events) {
      const age = now - hit.at;
      if (age < 0 || age > 1) continue;
      const band = layersByKind[hit.kind];
      if (band === undefined) continue;
      const impulse = hit.strength * Math.exp(-age * decay[band]);
      const keyboard = hit.source === 'teclado';
      surge[band] += impulse * (keyboard ? .77 : 1);
      // MIDI localizes the reflection by register. Loop and mix peaks travel across the planes.
      const group = keyboard ? Math.min(band, groups.length - 1) : Math.floor(hit.phase / TAU * groups.length);
      groups[group] += hit.polarity * impulse * (keyboard ? 1 : .57);
    }

    const held = input.bands;
    frame.progress = progress;
    frame.time = time;
    frame.breath = clip(.59 * held[0] + .29 * held[1] + .15 * held[2], 0, 1);
    frame.pressure = clip(surge[0] * .74 + held[0] * .32, 0, 1);
    frame.shear = clip(surge[1] * .62 + held[1] * .29, 0, 1);
    frame.fold = clip(surge[2] * .68 + held[2] * .28, 0, 1);
    frame.sheen = clip(surge[3] * .55 + surge[4] * .71 + held[4] * .23, 0, 1);
    this.pose = this.definition.pose(frame);

    let lines = 0;
    for (let i = 0; i < this.count; i++) {
      const tile = this.tiles[i];
      const start = i * 36;
      const local = clip(groups[tile.group], -.85, .85);
      this.definition.paint(tile, frame, local, shape);
      writeTile(pack, start, shape);
      const shine = clip(frame.pressure * .34 + frame.sheen * .52 + Math.abs(local) * .78, 0, .86);
      pack[start + 32] = shine;
      pack[start + 34] = shape.hot;
      if (shine > .24 && i % 8 === 0) {
        lines = writeTrace(this.lines, lines, pack, start, shine * .68, .20 + .57 * pack[start + 35]);
      }
    }
    this.lineCount = lines / 5;
  }
}
