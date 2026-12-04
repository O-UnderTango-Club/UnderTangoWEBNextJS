const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");

const root = path.resolve(__dirname, "../..");
const clip = require("../../app/860-multiversos/scene-videos.json")
  .find(film => film.src === "/multiversos/contando-lados-posadas.mp4");
if (!clip) throw new Error("Falta el registro del videoclip de Posadas.");

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
// Reassemble the approved picture and full recording byte-for-byte, without transcoding.
for (const [stem, name, parts, expected] of [
  ["contando-lados-posadas", "contando-lados-posadas.mp4", 6, clip.sha256],
  ["preludio-futurista", "preludio-futurista.m4a", 4, "4c5c0778d93c963b56efa8990fbe1a290c2b39643f27e70184dc9c135338d889"],
]) {
  const source = path.join(__dirname, "media", stem);
  const destination = path.join(root, "public/multiversos", name);
  const bytes = Buffer.concat(Array.from({length:parts}, (_, i) =>
    fs.readFileSync(path.join(source, String(i).padStart(2,"0")))));
  if (sha256(bytes) !== expected) throw new Error("No coincide la firma de " + name);
  if (!fs.existsSync(destination) || sha256(fs.readFileSync(destination)) !== expected) {
    fs.writeFileSync(destination, bytes);
  }
}
