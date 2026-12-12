// Original phase lengths are also used to recover older saved performances.
// Stable cue ID for the visible scene 20.
export const NUMBER_STUDY_CUE = 22;
export const MIRROR_STUDY_CUE = 23;
export const THREE_STUDY_CUE = 24;
export const SIX_STUDY_CUE = 25;
export const TWO_STUDY_CUE = 26;
export const SEVEN_STUDY_CUE = 27;
export const FOUR_STUDY_CUE = 28;
export const FIVE_STUDY_CUE = 29;
export const IDENTITY_CUE = 30;
export const SUMMARY_CUE = 31;
export const isClosingStudy = (cue:number|null) => cue!==null && cue>=FOUR_STUDY_CUE && cue<=SUMMARY_CUE;
export const isDiagonalStudy = (cue: number | null) => cue === TWO_STUDY_CUE || cue === SEVEN_STUDY_CUE;
export const isVerticalStudy = (cue: number | null) => cue === THREE_STUDY_CUE || cue === SIX_STUDY_CUE;
export const isNumberStudy = (cue: number | null) => cue === NUMBER_STUDY_CUE || cue === MIRROR_STUDY_CUE || isVerticalStudy(cue) || isDiagonalStudy(cue) || isClosingStudy(cue);
export const NUMEROLOGY_PROLOGUE_CUE = 21;
export const TONAL_FIRST_CUE = 18; // Visible scene 17 begins equal temperament.
export const TEMPERAMENT_SCENE = 31;
export const RETIRED_SCENE = 17;
export const LOOP_FADE_CUE = 53; // El punto pensado, escena visible 45.
export const LOOP_FADE_SECONDS = 5;
export const LOOP_SILENCE_SECONDS = 2;
export const PRELUDE_FADE_IN_SECONDS = 2;
export const JUSTICIA_CUE = 61;
export const JUSTICIA_SECONDS = 138.176;
export const FUTURIST_PRELUDE_CUE = 46; // Inicio de la música en Esfera 3D · escena 42 visible.
export const FUTURIST_CONTACT_CUE = 47; // Esfera en contacto · escena 43 visible.
export const FUTURIST_CONTACT_MIN_SECONDS = 10;
export const FUTURIST_TRANSITION_SECONDS = 5;
export const FUTURIST_FILM_CUE = 43; // Eco de letras y su videoclip · escena 44 visible.
export const PIANO_NOTATION_FIRST_CUE = 88;
export const LAST_COFFEE_CUE = 89;
export const CODA_ENTRY_CUE = 90;
const ANIMATION_ONLY_CUES = new Set<number>([79, 80, 81, 83]); // 78, 79, 80 y 82 visibles.

export function isAnimationOnlyCue(scene: number | null) {
  return scene !== null && ANIMATION_ONLY_CUES.has(scene);
}

export function allowsCameraAndAudiovisuals(scene: number | null) {
  return scene !== FUTURIST_FILM_CUE && scene !== 60 && !isAnimationOnlyCue(scene);
}

export const SHOW_TRANSITIONS = { pointHold: 2.5, lineHold: 4, trailTurn: 3 } as const;
export const SHOW_OPENING = { opening: 5, beacon: 12.5, line: 12, harmonics: 14, space: 9, time: 9, rest: 4 } as const;
export const SHOW_CONTINUATION = { cross: 8, sphere: 10, noise: 12, return: 7, breath: 6 } as const;
export const SHOW_NOTES = { ten: 9, eleven: 9, twelve: 13, thirteen: 16, fourteen: 22 } as const;

export const SHOW_INTERLUDES = {
  40: "Pulso residual", 41: "Polirritmia geométrica", 43: "Eco de letras", 44: "Órbita",
  46: "Esfera 3D", 47: "Esfera en contacto", 48: "Espejo", 49: "Convergencia",
  50: "Umbral", 51: "Grano", 52: "Trama", 53: "El punto pensado", 54: "Interferencia",
  55: "Campo", 56: "Latido", 57: "Oleaje", 58: "Foco", 59: "Ascenso",
} as const;

export const BLACKOUT_CUE = 112;
export const CODA_SCENES = [
  90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101,
  102, 103, 104, 105, 106, 107, 108, 109, 110, 111,
] as const;
export type CodaScene = typeof CODA_SCENES[number];

// Durations are seconds of the performance clock. Each row is a scene boundary,
// even when the tail of the previous instrument is still audible.
const cues = [
  [0, "El conjunto vacío · Ruido blanco", 10],
  [1, "La entidad mínima · Primer golpe", 15],
  [2, "Dos puntos · Del golpe al armónico", 19],
  [3, "Espacio", SHOW_OPENING.space],
  [4, "Tiempo y giro", SHOW_OPENING.time + SHOW_TRANSITIONS.trailTurn],
  [5, "Cruce", SHOW_CONTINUATION.cross],
  [6, "Esfera", SHOW_CONTINUATION.sphere],
  [7, "Los cuatro ruidos", SHOW_CONTINUATION.noise],
  [8, "Blanco y rosa", SHOW_CONTINUATION.return],
  [9, "La esfera en reposo", SHOW_CONTINUATION.breath + SHOW_OPENING.rest],
  [10, "Una nota · 111 Hz", SHOW_NOTES.ten],
  [11, "Dos notas · 111 y 999 Hz", SHOW_NOTES.eleven],
  [12, "Nueve alturas", SHOW_NOTES.twelve],
  [13, "El cubo", SHOW_NOTES.thirteen],
  [14, "Visor de acordes", SHOW_NOTES.fourteen],
  [16, "Vibración y condición inicial", 10],
  [15, "Tres visores melódicos", 25],
  [RETIRED_SCENE, "Serie armónica · 111 Hz", 0],
  [18, "Tres cubos · Semitonos", 6],
  [19, "El timbre", 6],
  [20, "Armónicos", 6], [NUMEROLOGY_PROLOGUE_CUE, "Mapa numerológico", 16], [NUMBER_STUDY_CUE, "Ensayo numerológico · La sucesión", 0],
  [MIRROR_STUDY_CUE, "Ensayo numerológico · La dirección del 8", 0], [THREE_STUDY_CUE, "Ensayo numerológico · La vertical del 3", 0], [SIX_STUDY_CUE, "Ensayo numerológico · El descenso del 6", 0],
  [TWO_STUDY_CUE, "Ensayo numerológico · La diagonal del 2", 0], [SEVEN_STUDY_CUE, "Ensayo numerológico · El espejo del 7", 0], [FOUR_STUDY_CUE, "Ensayo numerológico · La diagonal del 4", 0], [FIVE_STUDY_CUE, "Ensayo numerológico · La diagonal del 5", 0],
  [IDENTITY_CUE, "Ensayo numerológico · El centro 0/9", 0], [SUMMARY_CUE, "Ensayo numerológico · Ocho direcciones", 0],
  [32, "Piano", 26], [33, "Bajo de pulso", 23], [34, "Pads abiertos", 26],
  [35, "Cuerda pulsada", 18], [36, "Acordes cortos", 16], [37, "Bajo ácido", 20],
  [38, "Melodía de sierra", 20], [39, "Ensamble temperado · Un estilo difícil", 27],
  [40, SHOW_INTERLUDES[40], 8], [41, SHOW_INTERLUDES[41], 8], [42, "Abanico polirrítmico", 18],
  [FUTURIST_PRELUDE_CUE, SHOW_INTERLUDES[FUTURIST_PRELUDE_CUE], 8],
  [FUTURIST_CONTACT_CUE, SHOW_INTERLUDES[FUTURIST_CONTACT_CUE], FUTURIST_CONTACT_MIN_SECONDS],
  [FUTURIST_FILM_CUE, SHOW_INTERLUDES[FUTURIST_FILM_CUE], 206],
  [53, SHOW_INTERLUDES[53], 18], [45, "Espiral expansiva", 18], [48, SHOW_INTERLUDES[48], 8],
  [49, SHOW_INTERLUDES[49], 8], [50, SHOW_INTERLUDES[50], 8], [51, SHOW_INTERLUDES[51], 8],
  [52, SHOW_INTERLUDES[52], 8], [44, SHOW_INTERLUDES[44], 8], [54, SHOW_INTERLUDES[54], 8],
  [55, SHOW_INTERLUDES[55], 8], [56, SHOW_INTERLUDES[56], 8], [57, SHOW_INTERLUDES[57], 8],
  [58, SHOW_INTERLUDES[58], 8], [59, SHOW_INTERLUDES[59], 12],
  [60, "Primera voluntad · Hardstyle", 22], [JUSTICIA_CUE, "Seguimos de pie · Público", JUSTICIA_SECONDS],
  [62, "Letras de pie", 20], [63, "Dub", 13], [64, "House", 13], [65, "Garage", 13],
  [66, "Breakbeat", 13], [67, "Electro", 13], [68, "Techno · Cámara ASCII", 18], [69, "Trance", 18],
  [70, "Bombo psy", 22], [71, "Bajo rodante", 32], [72, "Contratiempo", 20],
  [73, "Ácido", 24], [75, "Percusión metálica", 18], [74, "Solista Goa", 26],
  [76, "Atmósfera", 20], [77, "Resonancia", 20], [78, "Lead en octavas", 26], [79, "Ensamble psy", 34],
  [80, "Contrabajo", 22], [81, "Bandoneón", 24], [82, "Marcato", 19], [83, "Cuerdas", 20],
  [84, "Milonga", 22], [85, "Arrastre", 18], [86, "Bordoneo", 20], [87, "Ensamble de tango", 26],
  [PIANO_NOTATION_FIRST_CUE, "Antesala", 30],
  // One continuous piano performance. First 80 seconds, then 40 for credits and rest.
  [LAST_COFFEE_CUE, "El último café", 9], [CODA_ENTRY_CUE, "La sala respira", 6],
  [91, "Pliegues", 5], [92, "Vitrales", 4], [93, "Primer eco", 4], [94, "Estela", 4],
  [95, "Penumbra", 4], [96, "Trama", 4], [97, "Segundo eco", 4], [98, "Resonancia", 4],
  [99, "Remanso", 4], [100, "Repaso de los hilos", 5], [101, "Último eco", 5],
  [102, "Distancia", 5], [103, "Decantación", 6], [104, "Memoria", 7],
  [105, "Créditos", 6], [106, "Agradecimientos", 5], [107, "Silicon Misiones / Festival Multiversos", 7],
  [108, "Al público", 10], [109, "Última luz", 5], [110, "Reposo", 4], [111, "Fin", 3], [BLACKOUT_CUE, "Pantalla negra", 0],
] as const;

export type ShowScene = typeof cues[number][0];
export type ShowCue = { number: ShowScene; title: string; seconds: number; start: number; end: number };

function buildScore(): ShowCue[] {
  let end = 0;
  return cues.map(([number, title, seconds]) => {
    const start = end;
    end += seconds;
    return { number, title, seconds, start, end };
  });
}

const performanceOrder = buildScore();
// Duration settings and saved mappings index this array by stable cue ID.
export const SHOW_SCORE = [...performanceOrder].sort((a,b)=>a.number-b.number);
export const ACTIVE_SCORE = performanceOrder.filter(cue=>cue.number!==RETIRED_SCENE);
export const SHOW_SCENE_COUNT = ACTIVE_SCORE.length-1;
// Cue IDs remain stable for saved timings, DJ assignments, media and voting.
const visibleNumbers = new Map<number, number>(ACTIVE_SCORE.map(({number}, position) => [number, position]));
export const displaySceneNumber = (id:number) => visibleNumbers.get(id) ?? (id>RETIRED_SCENE ? id-1 : id);
export const activeCueId = (id:ShowScene):ShowScene => id===RETIRED_SCENE ? 18 : id;
export const SHOW_TOTAL_SECONDS = SHOW_SCORE[SHOW_SCORE.length - 1].end;
export const SHOW_EXTENDED_SECONDS: Record<number, number> = Object.fromEntries(
  SHOW_SCORE.filter(cue => cue.number >= 15).map(cue => [cue.number, cue.seconds])
);
