export type Position = {
  slug: string;
  address: string;
  bridge: string | null;
  confirmed: boolean;
  status: "active" | "waiting" | "done" | "archived";
  size: number;
};
export type Work = Position & {
  title: string;
  links: [string, string][];
};

// Only reviewed Spanish titles may appear. The server never receives internal titles or notes.
export const titles: Record<string, string> = {
  "860": "860 · Ø Primera voluntad (música por síntesis modular)",
  "multiversos": "Multiversos",
  "brain": "Ø UnderTango — Gerencia de proyectos + arquitectura digital",
  "map": "Mapa de obras y proyectos",
  "dimensions": "Ensayo de las diez dimensiones",
  "poetry": "Ø: Poética de la autorreferencialidad",
  "stage": "860 · Circulación artística en la Triple Frontera",
  "rave": "Tango Rave",
  "shows": "Experiencia Tango UnderTango — Triple Frontera",
  "academy": "Academia de Tango — online y presencial",
  "gallery": "Kit de programación y videos en vivo — UnderTango Club",
  "central": "Ø Central — Equipo y mapa público",
  "theatre": "Conversación en el subsuelo",
  "tanguedia": "Tanguedia Nº 1",
  "novel": "Volviendo a Casa",
  "obra-3": "Satúp",
  "obra-4": "Primero, el último paso",
  "obra-6": "Justicia de frente — Festival Multiversos",
  "obra-7": "Tanguedia Nº 2 — La película",
  "obra-8": "Todo cabe en un punto — corto audiovisual 0–9",
  "obra-10": "El tango de Troya — composición",
  "obra-11": "La leyenda de las cataratas",
  "obra-18": "Contador de palabras — herramienta gratuita",
  "obra-23": "Tablero central — Proyectos activos",
  "obra-24": "Tarot Argentino",
  "obra-32": "Electrotango + cantante + cuarteto",
  "obra-46": "Ø Mantra Rave",
  "obra-47": "Ø Peña Rave",
  "obra-50": "Saxo + dupla de tango",
  "obra-57": "TropCalia — Raíces de la Triple Frontera",
  "obra-58": "Tropicalia Foz — Noche Tango Electrónico",
  "obra-59": "Buzo Ø UnderTango",
  "obra-61": "APRENDE — Metodología de aprendizaje avanzado",
  "obra-64": "Clases de tango",
  "obra-65": "Archivo Bernardo",
  "obra-69": "Imágenes alegóricas mensuales",
  "obra-73": "Video institucional Ø UnderTango — sistema de diez departamentos",
  "obra-77": "1.1 — Música ambiental para hoteles con controladores MIDI",
  "obra-79": "AI.LOVE.JAZZ Argentina — Otro hechizo más",
  "obra-80": "Álbum — 11 teselaciones arquimedianas",
  "obra-81": "album 20",
  "obra-82": "Álbum 20 — Música para hacer ejercicios",
  "obra-86": "La 101 — chamamé",
  "obra-87": "Lanzamiento álbumes 18–19 — Pasando Revista + Nueva Inocencia",
  "obra-88": "Ø Tango Chill",
  "obra-89": "Peña Rave — repertorio complementario",
  "obra-90": "UnderTango Music — video de 30 minutos de música meditativa",
  "obra-99": "Agenda integrada — shows, exposiciones y traslados",
  "obra-102": "Sistema Bajo Fuego — red internacional de artistas",
  "obra-110": "Ø 360 · La obra de las obras",
};

export function resources(en: boolean): Record<string, [string, string][]> {
  const t = (es: string, english: string) => en ? english : es;
  const lang = en ? "en" : "es";
  const room = (n: number) => "/360?lang=" + lang + "&sala=" + n;
  const film = "https://www.youtube.com/shorts/iaROQQy1MxU";
  const show = "/?lang=" + lang + "#caso-860";
  const brain = "https://elitros.undertangoclub.com/elitros/sistema-de-herramientas?lang=" + lang;

  return {
    "860": [[t("Abrir la interfaz de 860", "Open the 860 interface"), "/860"],
        [t("Ver la obra en escena", "Watch the performance"), show],
        [t("Explorar la sala de música", "Explore the music room"), room(6)]],
    "multiversos": [[t("Ver el registro en vivo", "Watch live footage"), film],
        [t("Abrir la interfaz de 860", "Open the 860 interface"), "/860"]],
    "brain": [[t("Recorrer el mapa de herramientas", "Explore the tool map"), brain]],
    "map": [[t("Entrar a Ø 360", "Enter Ø 360"), "/360?lang=" + lang]],
    "dimensions": [[t("Visitar la sala del ensayo", "Visit the essay room"), room(0)]],
    "poetry": [[t("Entrar a la sala de poesía", "Enter the poetry room"), room(2)]],
    "stage": [[t("Ver el caso 860", "See how 860 works"), show],
        [t("Abrir la interfaz de 860", "Open the 860 interface"), "/860"]],
    "rave": [[t("Explorar Tango Rave", "Explore Tango Rave"), "https://rave.undertangoclub.com/tango-rave?lang=" + lang]],
    "shows": [[t("Conocer los espectáculos", "Explore the shows"), en ? "/shows/en" : "/shows"]],
    "academy": [[t("Ver las clases", "View classes · Spanish"), "/club#classes"]],
    "gallery": [[t("Abrir la galería", "Watch the videos"), "/galeria"]],
    "central": [[t("Visitar Ø Central", "Explore Ø Central · Spanish"), "/central"]],
    "theatre": [[t("Ver la obra", "Read about the play · Spanish"), "/subundertango/pages/obradeteatro.html"]],
    "tanguedia": [[t("Ver el perfil de la compañía", "View the company profile"), "https://cancilleria.gob.ar/en/argentina-creativa-directories/performing-arts-production-companies/o-undertango-club"]],
    "novel": [[t("Ver la obra del autor", "Explore the author’s work"), "/pablocieslik?lang=" + lang + "#obra"]],
    "obra-3": [[t("Visitar Satúp en Ø 360 · pared 1116", "Visit Satúp in Ø 360 · wall 1116"), room(1116)],
        [t("Conocer al autor", "Meet the author"), en ? "/pablo-cieslik/en#archivo" : "/pablo-cieslik#archivo"]],
    "obra-110": [[t("Entrar a Ø 360", "Enter Ø 360"), "/360?lang=" + lang]],
  };
}
