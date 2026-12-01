export const LAYERS = [
  { name: "Bombo", color: "#ff9f8f", pitch: 110, wave: "sine", pattern: 1 },
  { name: "Bajo", color: "#efc877", pitch: 147, wave: "triangle", pattern: 2 },
  { name: "Hi-hat", color: "#e7f285", pitch: 330, wave: "triangle", pattern: 12 },
  { name: "Acordes", color: "#a5eb99", pitch: 196, wave: "sine", pattern: 4 },
  { name: "Melodía", color: "#67e7ca", pitch: 294, wave: "sine", pattern: 3 },
  { name: "Sonido estrambólico", color: "#73d8ff", pitch: 166, wave: "triangle", pattern: 7 },
  { name: "Contravoz / contramelodía", color: "#adadff", pitch: 247, wave: "triangle", pattern: 5 },
  { name: "Efectos sonoros puntuales", color: "#ffa7db", pitch: 370, wave: "triangle", pattern: 9 },
  { name: "Aire / textura", color: "#e4ecff", pitch: 220, wave: "sine", pattern: 1 },
] as const;

export const FIRST_LAYER_SCENE = 32;
export const LAST_LAYER_SCENE = 39;
export const AIR_SLOT = 8;

export const LAYER_SCENE_NAMES = {
  32: LAYERS[0].name, 33: LAYERS[1].name, 34: LAYERS[2].name, 35: LAYERS[3].name,
  36: LAYERS[4].name, 37: LAYERS[5].name, 38: LAYERS[6].name, 39: LAYERS[7].name,
} as const;
