const turn = 2 * Math.PI;
const loopSeconds = 10;
type Tone = readonly [number, number, number];

const rose: Tone = [237, 76, 137];
const guava: Tone = [247, 132, 157];
const mint: Tone = [112, 211, 157];
const iris: Tone = [83, 113, 235];
const lilac: Tone = [170, 116, 235];
const cream: Tone = [255, 239, 221];
const night: Tone = [38, 33, 96];

function mix(a: Tone, b: Tone, amount: number): Tone {
  return [
    a[0] + (b[0] - a[0]) * amount,
    a[1] + (b[1] - a[1]) * amount,
    a[2] + (b[2] - a[2]) * amount,
  ];
}

function color(tone: Tone, opacity = 1) {
  return "rgba(" + tone.map(Math.round).join(",") + "," + opacity + ")";
}

const fibers = Array.from({ length: 46 }, (_, index) => {
  const radius = Math.sqrt((index + .5) / 46) * .81;
  const angle = index * 2.399963;
  return [radius * Math.cos(angle), radius * Math.sin(angle), .009 + .009 * Math.sin(index * 1.7) ** 2];
});

function puff(g: CanvasRenderingContext2D, x: number, y: number, length: number, width: number,
  angle: number, pigment: Tone, shade: number, opacity: number) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(length, width);
  g.globalAlpha = opacity;
  const light = g.createRadialGradient(-.32, -.46, .018, .07, .09, 1.14);
  light.addColorStop(0, color(mix(pigment, cream, .72)));
  light.addColorStop(.36, color(mix(pigment, cream, .47)));
  light.addColorStop(.66, color(pigment));
  light.addColorStop(.89, color(mix(pigment, night, .31 + shade * .22)));
  light.addColorStop(1, color(mix(pigment, night, .51 + shade * .20)));
  g.fillStyle = light;
  g.beginPath();
  g.ellipse(0, 0, 1, 1, 0, 0, turn);
  g.fill();

  g.fillStyle = color(cream, .23 - shade * .09);
  g.beginPath();
  for (const [fx, fy, size] of fibers) {
    if (fy > .44) continue;
    g.moveTo(fx + size, fy);
    g.ellipse(fx, fy, size, size * .53, -.16, 0, turn);
  }
  g.fill();
  g.restore();
}

export function drawFlower(g: CanvasRenderingContext2D, w: number, h: number, elapsed: number, energy: number, key: {note:number;strength:number}, reduced: boolean) {
  const progress = reduced ? .02 : (elapsed % loopSeconds) / loopSeconds;
  const phase = turn * progress;
  const fold = (.5 - .5 * Math.cos(phase)) ** 1.35;
  const sway = Math.sin(phase);
  const tilt = .59 + .18 * fold + .05 * sway;
  const breath = energy * (reduced ? .026 : .11);
  const cadence = key.note % 11;
  const span = Math.min(w * .36, h * .397);
  const cx = w * .5 + span * .10 * sway;
  const cy = h * .40 - span * (.045 * fold + breath);
  const sky = g.createLinearGradient(0, 0, w * .53, h);
  sky.addColorStop(0, "#bdcadf");
  sky.addColorStop(.52, "#e1dfee");
  sky.addColorStop(1, "#8d9bbd");
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const halo = g.createRadialGradient(cx, cy, 0, cx, cy, span * 1.9);
  halo.addColorStop(0, color(mix([255, 210, 222], [199, 218, 255], fold), .8));
  halo.addColorStop(.49, color(mix([255, 230, 229], [204, 225, 244], fold), .43));
  halo.addColorStop(1, "rgba(215,225,250,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);

  g.save();
  g.translate(cx, cy);
  g.scale(span, span);

  const stem = g.createLinearGradient(-.07, .25, .31 + .13 * sway, 1.49);
  stem.addColorStop(0, color(mix(lilac, iris, fold)));
  stem.addColorStop(.28, color(mix(guava, mint, fold)));
  stem.addColorStop(.52, color(mix(mint, cream, .52)));
  stem.addColorStop(.77, color(mix(rose, mint, .41 + fold * .55)));
  stem.addColorStop(1, "#47577b");
  g.fillStyle = stem;
  g.beginPath();
  g.moveTo(-.087, .18);
  g.bezierCurveTo(-.15, .66, -.05 - .2 * sway, 1.04, .225 - .43 * sway, 1.95);
  g.lineTo(.39 - .43 * sway, 1.95);
  g.bezierCurveTo(.10 - .3 * sway, 1.02, .073, .69, .089, .18);
  g.closePath();
  g.fill();

  const sweep = phase + .09 * sway;
  const puffs = Array.from({ length: 11 }, (_, index) => {
    const angle = turn * index / 11 + sweep;
    const facing = Math.sin(angle);
    const softWave = .5 + .5 * Math.sin(angle * 2 - phase + .6);
    const distance = Math.abs(index - cadence);
    const accent = key.strength * Math.exp(-1.25 * Math.min(distance, 11-distance));
    const reach = .575 - .195 * fold + .038 * softWave + breath + accent * (reduced ? .05 : .22);
    const blush = mix(rose, guava, Math.max(0, facing * .5 + softWave * .16));
    const wash = mix(iris, mix(mint, cream, .26), softWave ** 1.8);
    const pigment = mix(mix(blush,wash,fold*(.67+.33*softWave)),mix(cream,key.note%2 ? mint : lilac,.44),accent*.88);
    return { angle, facing, reach, pigment, accent };
  }).sort((a, b) => a.facing - b.facing);

  function crown(front: boolean) {
    for (const { angle, facing, reach, pigment, accent } of puffs) {
      if ((facing > .04) !== front) continue;
      const depth = .5 + facing * .5;
      const skew = Math.atan2(Math.sin(angle) * tilt, Math.cos(angle));
      const fullness = .93 + depth * .13;
      puff(g, reach * Math.cos(angle), reach * facing * tilt,
        (.35 + fold * .067 + breath * .35 + accent * .05) * fullness, (.283 + fold * .034 + accent * .04) * fullness,
        skew + .24 * fold, pigment, 1 - depth, 1);
    }
  }

  crown(false);
  const throat = g.createRadialGradient(-.02, .03, .025, 0, -.005, .39);
  throat.addColorStop(0, color(mix(night, [12, 17, 45], fold)));
  throat.addColorStop(.46, color(mix([89, 34, 102], iris, fold * .62)));
  throat.addColorStop(.8, color(mix(rose, lilac, fold), .88));
  throat.addColorStop(1, color(guava, 0));
  g.save();
  g.scale(1, tilt);
  g.fillStyle = throat;
  g.beginPath();
  g.arc(0, 0, .39, 0, turn);
  g.fill();
  g.restore();

  // Each ring returns through the throat. Its ends are fully dissolved at the wrap.
  const rings = [0, 1, 2].map(index => (progress + index / 3) % 1).sort((a, b) => a - b);
  for (const depth of rings) {
    const emergence = Math.sin(Math.PI * depth) ** 1.65;
    const radius = .08 + .34 * depth;
    const pearl = .036 + .077 * depth + fold * .028;
    for (let index = 0; index < 9; index++) {
      const angle = turn * index / 9 - phase + depth * 3.4;
      const pigment = mix(mix(guava, lilac, depth), mint, fold * (.3 + .3 * Math.cos(angle)));
      puff(g, radius * Math.cos(angle), radius * Math.sin(angle) * tilt - fold * .105 * (1 - depth),
        pearl, pearl * (.81 + depth * .14), angle, pigment, 1 - depth, emergence * (.56 + fold * .32));
    }
  }
  crown(true);
  g.restore();
}
