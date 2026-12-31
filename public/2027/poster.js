const ink = "#14131b",
  cream = "#fff9e7",
  blue = "#243eeb",
  yellow = "#ffdf35";
const emojiFont =
  '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export function wrap(ctx, text, max) {
  const segments = new Intl.Segmenter("es", { granularity: "grapheme" });
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = (line ? line + " " : "") + word;
    if (ctx.measureText(next).width <= max) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const { segment } of segments.segment(word)) {
      if (ctx.measureText(line + segment).width > max) {
        lines.push(line);
        line = "";
      }
      line += segment;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function makePoster(canvas, { alias, meaning, symbols }) {
  const heart = document.querySelector(".love img"),
    smile = document.querySelector(".smile img"),
    machine = document.querySelector(".frame");
  await Promise.all([
    heart.decode(),
    smile.decode(),
    machine.decode(),
    document.fonts.load("900 100px Display"),
    document.fonts.load("800 64px DM"),
  ]);
  canvas.setAttribute(
    "aria-label",
    "Así va a ser mi 2027. " +
      symbols.join(" ") +
      ". " +
      meaning +
      " — " +
      alias,
  );
  const ctx = canvas.getContext("2d");
  ctx.resetTransform();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  function box(x, y, w, h, r, color) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function star(x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = color;
    ctx.fill(
      new Path2D("M0 -1Q.1 -.1 .85 0Q.1 .1 0 1Q-.1 .1 -.85 0Q-.1 -.1 0 -1"),
    );
    ctx.restore();
  }
  function sticker(img, x, y, width, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const h = (width * img.naturalHeight) / img.naturalWidth;
    ctx.drawImage(img, -width / 2, -h / 2, width, h);
    ctx.restore();
  }
  box(0, 0, 1080, 1350, 0, blue);
  ctx.save();
  ctx.translate(540, 595);
  ctx.fillStyle = "#ffffff0e";
  for (let i = 0; i < 23; i++) {
    ctx.rotate((2 * Math.PI) / 23);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-72, -1000);
    ctx.lineTo(72, -1000);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = cream;
  ctx.font = "900 80px Display";
  ctx.letterSpacing = "-5px";
  ctx.fillText("Así va a ser mi", 540, 114);
  ctx.font = "900 263px Display";
  ctx.letterSpacing = "-18px";
  ctx.lineJoin = "round";
  ctx.lineWidth = 14;
  ctx.strokeStyle = ink;
  ctx.strokeText("2027", 534, 303);
  ctx.fillStyle = ink;
  ctx.fillText("2027", 534, 303);
  ctx.strokeText("2027", 534, 288);
  ctx.fillStyle = yellow;
  ctx.fillText("2027", 534, 288);
  ctx.letterSpacing = "0px";
  sticker(heart, 126, 196, 195, -0.31);
  sticker(smile, 957, 339, 142, 0.32);
  star(113, 365, 40, cream);
  star(169, 334, 19, cream);
  star(931, 135, 49, yellow);
  ctx.drawImage(machine, 72, 422, 936, 438.75);
  ctx.font = "133px " + emojiFont;
  symbols.forEach((s, i) => {
    const x = 143 + i * 200;
    box(x, 494, 192, 274, 12, cream);
    ctx.fillText(s, x + 96, 641, 178);
  });
  box(76, 899, 936, 346, 45, ink);
  box(72, 888, 936, 346, 45, ink);
  box(78, 894, 924, 334, 39, cream);
  ctx.fillStyle = ink;
  let lines,
    size = 56;
  do {
    ctx.font = "800 " + size + "px DM";
    lines = wrap(ctx, meaning, 844);
    if (lines.length * size * 1.1 <= 222) break;
    size -= 1;
  } while (size > 15);
  lines.forEach((line, i) =>
    ctx.fillText(
      line,
      540,
      1024 + (i - (lines.length - 1) / 2) * size * 1.1,
      850,
    ),
  );
  ctx.font = "900 39px DM";
  ctx.fillStyle = blue;
  ctx.fillText("— " + alias, 540, 1171, 830);
  ctx.font = "900 41px DM";
  ctx.fillStyle = cream;
  ctx.fillText("Ø  UnderTango Club", 540, 1291);
  star(255, 1290, 19, yellow);
  star(825, 1290, 19, yellow);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("PNG"))),
      "image/png",
    ),
  );
}
