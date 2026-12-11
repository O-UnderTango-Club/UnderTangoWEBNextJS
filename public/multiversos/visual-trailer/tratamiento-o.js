import { FORMAS } from './formas-o.js';
import { clip, smooth } from './geometria.js';

const layersByKind = { pressure: 0, shear: 1, fold: 2, cut: 3, trace: 4 };
const decay = [5.5, 8.5, 7, 10, 12];
const TAU = Math.PI * 2;
const maxCells = 860;
const stride = 36;
const lerp = (a, b, mix) => a + (b - a) * mix;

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

function blendTile(pack, start, smaller, snapshot, anchor, mix) {
  const ins = anchor * stride;
  for (let axis = 0; axis < 3; axis++) {
    const center = (snapshot[ins + axis] + snapshot[ins + axis + 28]) * .5;
    for (let offset = axis; offset < 32; offset += 4) {
      const from = snapshot[ins + offset];
      pack[start + offset] = lerp(smaller ? center + (from - center) * .018 : from, pack[start + offset], mix);
    }
  }
  pack[start + 32] = lerp(smaller ? 0 : snapshot[ins + 32], pack[start + 32], mix);
  pack[start + 34] = lerp(snapshot[ins + 34], pack[start + 34], mix);
}

export class FormasTratamiento {
  constructor(name, reducedMotion) {
    this.count = 0;
    this.pack = new Float32Array(maxCells * stride);
    this.lines = new Float32Array(maxCells * 10);
    this.lineCount = 0;
    this.art = new Float32Array(20);
    this.petals = this.flower = 0;
    this.drawCells = true;
    this.surge = new Float32Array(5);
    this.groups = new Float32Array(4);
    this.notes = new Float32Array(27);
    this.frame = { progress: 0, time: 0, breath: 0, pressure: 0, shear: 0, fold: 0, sheen: 0, loop: 0,
      motion: reducedMotion ? .30 : 1 };
    this.shape = {};
    this.setTreatment(name, 0);
    for (let i = 0; i < maxCells; i++) {
      this.pack[i * stride + 33] = seed(i);
      this.pack[i * stride + 35] = seed(maxCells + i);
    }
    this.pose = this.definition.pose(this.frame);
    this.tint = this.definition.tint;
  }

  setTreatment(name, now) {
    if (this.name === name) return;
    const definition = FORMAS[name];
    if (!definition) throw new Error('Tratamiento no reconocido');
    this.change = this.count ? {
      count: this.count, time: now, pack: this.pack.slice(0, this.count * stride), pose: this.pose, tint: this.tint,
    } : null;
    this.name = name;
    this.definition = definition;
    this.tiles = definition.tiles();
    this.grid = name === 'umbral' ? .22 : 0;
    this.folio = name === 'pads' ? .22 : name === 'ensamble' ? .15 : 0;
  }

  update(progress, time, now, input, loopBands) {
    const { surge, groups, notes, frame, shape, pack } = this;
    surge.fill(0);
    groups.fill(0);
    notes.fill(0);
    let loopAttacks = 0;
    for (const hit of input.events) {
      const age = now - hit.at;
      if (age < 0 || age > 1) continue;
      const band = layersByKind[hit.kind];
      if (band === undefined) continue;
      const impulse = hit.strength * Math.exp(-age * decay[band]);
      const keyboard = hit.source === 'teclado';
      surge[band] += impulse * (keyboard ? .77 : 1);
      if (hit.source === 'lupera') loopAttacks += impulse;
      if (keyboard && hit.note !== undefined) {
        const cell = ((hit.note - 36) % 27 + 27) % 27;
        notes[cell] = Math.max(notes[cell], impulse);
      }
      const group = keyboard ? Math.min(band, groups.length - 1) : Math.floor(hit.phase / TAU * groups.length);
      groups[group] += hit.polarity * impulse * (keyboard ? 1 : .57);
    }

    const held = input.bands;
    const loopPower = loopBands ? .56 * loopBands[0] + .32 * loopBands[1] + .18 * loopBands[2] + .11 * loopBands[3] : 0;
    frame.progress = progress;
    frame.time = time;
    frame.loop = clip(loopPower * .87 + loopAttacks * .35, 0, 1);
    frame.breath = clip(.59 * held[0] + .29 * held[1] + .15 * held[2], 0, 1);
    frame.pressure = clip(surge[0] * .74 + held[0] * .32, 0, 1);
    frame.shear = clip(surge[1] * .62 + held[1] * .29, 0, 1);
    frame.fold = clip(surge[2] * .68 + held[2] * .28, 0, 1);
    frame.sheen = clip(surge[3] * .55 + surge[4] * .71 + held[4] * .23, 0, 1);

    const mix = this.change ? smooth(0, frame.motion < 1 ? .48 : 1.15, now - this.change.time) : 1;
    if (mix === 1) this.change = null;
    const change = this.change;
    const { paint, tint, pose } = this.definition;
    const targetPose = pose(frame);
    this.pose = change ? targetPose.map((v, i) => lerp(change.pose[i], v, mix)) : targetPose;
    this.tint = change ? tint.map((v, i) => lerp(change.tint[i], v, mix)) : tint;

    const length = this.tiles.length;
    this.count = change ? Math.max(length, change.count) : length;
    let lines = 0;
    for (let i = 0; i < this.count; i++) {
      const outgoing = i >= length;
      const tile = this.tiles[outgoing ? Math.floor(i * length / this.count) : i];
      const start = i * stride;
      const key = tile.note === undefined ? 0 : notes[tile.note];
      const local = clip(groups[tile.group] + key * .54, -.85, .85);
      paint(tile, frame, local, shape);
      if (outgoing) {
        shape.hx *= .018;
        shape.hy *= .018;
        shape.hz *= .018;
      }
      writeTile(pack, start, shape);
      const shine = clip(frame.pressure * .30 + frame.sheen * .45 + frame.loop * .23 + Math.abs(local) * .56 + key * .32, 0, .86);
      pack[start + 32] = outgoing ? 0 : shine;
      pack[start + 34] = shape.hot;
      if (change) {
        const incoming = i >= change.count;
        const anchor = incoming ? Math.floor(i * change.count / this.count) : i;
        blendTile(pack, start, incoming, change.pack, anchor, mix);
      }
      if (!outgoing && shine > .24 && i % 8 === 0) {
        lines = writeTrace(this.lines, lines, pack, start, shine * .68, .20 + .57 * pack[start + 35]);
      }
    }
    this.lineCount = lines / 5;
  }
}
