export type Position = {
  slug: string;
  address: string;
  bridge: string | null;
  confirmed: boolean;
};
export type Work = Position & {
  title: string;
  note: string;
  links: [string, string][];
};

// Public copy is deliberately independent of operational titles, notes and URLs.
export function catalog(en: boolean): Record<string, Omit<Work, keyof Position>> {
  const t = (es: string, english: string) => en ? english : es;
  const lang = en ? "en" : "es";
  const room = (n: number) => "/360?lang=" + lang + "&sala=" + n;
  const film = "https://www.youtube.com/shorts/iaROQQy1MxU";
  const show = "/?lang=" + lang + "#caso-860";
  const brain = "https://elitros.undertangoclub.com/elitros/sistema-de-herramientas?lang=" + lang;

  return {
    "860": {
      title: "860 · Primera voluntad",
      note: t(
        "El mismo teclado que Pablo toca en escena transforma la imagen en tiempo real. El instrumento combina Web MIDI, Web Audio y WebGL en el navegador. Así, una composición personal se transforma en una obra colectiva.",
        "The keyboard Pablo plays onstage also shapes the image in real time. The instrument brings Web MIDI, Web Audio and WebGL together in a browser. A piece that starts with one composer becomes a collective performance."
      ),
      links: [[t("Abrir la interfaz de 860", "Open the 860 interface"), "/860"],
        [t("Ver la obra en escena", "Watch the performance"), show],
        [t("Explorar la sala de música", "Explore the music room"), room(6)]],
    },
    multiversos: {
      title: "Multiversos",
      note: t(
        "En diciembre de 2026, el público intervino en 860 desde sus celulares. Las voces y los gestos de la sala se sumaron a la improvisación en pantalla y en la música.",
        "At Multiversos in December 2026, people in the audience used their phones to take part in 860. Their voices and gestures became part of the improvisation on screen and in the music."
      ),
      links: [[t("Ver el registro en vivo", "Watch live footage"), film],
        [t("Abrir la interfaz de 860", "Open the 860 interface"), "/860"]],
    },
    brain: {
      title: t("El cerebro de UnderTango", "UnderTango’s brain"),
      note: t(
        "¿Qué pasa entre la primera idea y la versión que llega al escenario? Pablo hizo este mapa para que el equipo pueda seguir el trabajo desde la planificación en ChatGPT y las operaciones en Supabase hasta el código en GitHub y la publicación en Vercel.",
        "How does an idea make it to the stage? Pablo mapped the tools so the team can trace a project from planning in ChatGPT and day-to-day work in Supabase to code in GitHub and deployment on Vercel."
      ),
      links: [[t("Recorrer el mapa de herramientas", "Explore the tool map"), brain]],
    },
    map: {
      title: t("Ø · La obra de las obras", "Ø · The work of works"),
      note: t(
        "El mapa también es una obra. Por eso tiene su propio casillero en el centro. En la versión 360° podés entrar a una sala, explorar las obras y dejarle una idea a la próxima persona.",
        "The map is itself a work, so it has a place at the center of the grid. In the 360° version you can enter a room, explore the works and leave an idea for the next visitor."
      ),
      links: [[t("Entrar a Ø 360", "Enter Ø 360"), "/360?lang=" + lang]],
    },
    dimensions: {
      title: t("Diez dimensiones de la conciencia y la naturaleza de los números", "Ten Dimensions of Consciousness and the Nature of Numbers"),
      note: t(
        "Primero, una página en blanco. Después, un punto. ¿Qué cambió para que apareciera un lugar? El ensayo de Pablo Cieslik da origen a la estructura de este mapa.",
        "First a blank page, then a dot. What changed for a place to appear? Pablo Cieslik’s essay is the starting point for the structure of this map."
      ),
      links: [[t("Visitar la sala del ensayo", "Visit the essay room"), room(0)]],
    },
    poetry: {
      title: t("Ø · Poética de la autorreferencialidad", "Ø · Poetics of Self-Reference"),
      note: t(
        "Un poema que cada lector puede cambiar. En la sala de poesía, quien lee también puede dejar un verso para quien llegue después.",
        "A poem that each reader can change. In the poetry room, readers can leave a line of their own for the next person."
      ),
      links: [[t("Entrar a la sala de poesía", "Enter the poetry room"), room(2)]],
    },
    stage: {
      title: t("860 · Del ensayo al escenario", "860 · From rehearsal to stage"),
      note: t(
        "Llevar 860 a una sala exige ensayar la entrada del público en la obra. El equipo coordina cámaras, pantallas y celulares con lo que toca el músico.",
        "Staging 860 means rehearsing how the audience will enter the piece. The team coordinates cameras, screens and phones with what the musician plays."
      ),
      links: [[t("Ver el caso 860", "See how 860 works"), show],
        [t("Abrir la interfaz de 860", "Open the 860 interface"), "/860"]],
    },
    rave: {
      title: "Tango Rave",
      note: t(
        "La banda, la electrónica, el baile y las visuales comparten escenario. La propuesta lleva el tango de la escucha a la pista.",
        "A live band, electronic music, dancers and projections share the stage. The set begins as a concert and ends on the dance floor."
      ),
      links: [[t("Explorar Tango Rave", "Explore Tango Rave"), "https://rave.undertangoclub.com/tango-rave?lang=" + lang]],
    },
    shows: {
      title: t("UnderTango · Producción escénica", "UnderTango · Live productions"),
      note: t(
        "UnderTango reúne intérpretes de Argentina, Brasil y Paraguay. Cada producción empieza con el espacio, el público y una pregunta sobre qué pueden hacer juntos los artistas.",
        "UnderTango brings together performers from Argentina, Brazil and Paraguay. Each production starts with the venue, the audience and a question about what the artists can do together."
      ),
      links: [[t("Conocer los espectáculos", "Explore the shows"), en ? "/shows/en" : "/shows"]],
    },
    academy: {
      title: t("Academia de tango", "Tango academy"),
      note: t(
        "UnderTango nació en 2013 como academia de tango moderno. En las clases individuales y grupales trabajamos el abrazo, la escucha y la improvisación en pareja.",
        "UnderTango began as a modern tango academy in 2013. In private and group classes, dancers practice the embrace, listening and improvising with a partner."
      ),
      links: [[t("Ver las clases", "View classes · Spanish"), "/club#classes"]],
    },
    gallery: {
      title: t("Archivo audiovisual", "Performance archive"),
      note: t(
        "Una selección de registros en vivo permite comparar cómo cambia la relación entre música y movimiento de una puesta a otra.",
        "A selection of live recordings shows how the relationship between music and movement changes from one production to the next."
      ),
      links: [[t("Abrir la galería", "Watch the videos"), "/galeria"]],
    },
    central: {
      title: t("Ø Central · El equipo", "Ø Central · The team"),
      note: t(
        "Otra vista del colectivo. Cada departamento de UnderTango reúne personas, responsabilidades y proyectos. Entrá en Música para ver cómo se organiza el equipo.",
        "Another view of the collective. Each UnderTango department brings together people, responsibilities and projects. Open Music to see how the team is organized."
      ),
      links: [[t("Visitar Ø Central", "Explore Ø Central · Spanish"), "/central"]],
    },
    theatre: {
      title: "Conversación en el subsuelo",
      note: t(
        "Una obra de teatro que cruza humor y filosofía en un subsuelo desolado por el avance de la inteligencia artificial. El proyecto conecta la escritura con la puesta en escena.",
        "In this play, humor and philosophy meet in a basement left desolate by the rise of artificial intelligence. The project connects writing with stage production."
      ),
      links: [[t("Ver la obra", "Read about the play · Spanish"), "/subundertango/pages/obradeteatro.html"]],
    },
    tanguedia: {
      title: "Tanguedia Nº 1",
      note: t(
        "Una obra musical de Pablo Cieslik. En el mapa ocupa el centro de 1.6, el espacio dedicado a la composición personal.",
        "A musical work by Pablo Cieslik. It sits at the center of 1.6, the part of the map devoted to individual composition."
      ),
      links: [[t("Ver el perfil de la compañía", "View the company profile"), "https://cancilleria.gob.ar/en/argentina-creativa-directories/performing-arts-production-companies/o-undertango-club"]],
    },
    novel: {
      title: "Volviendo a Casa",
      note: t(
        "La primera novela de Pablo Cieslik, publicada por Tinta Libre, vuelve sobre las historias y la memoria cultural de Misiones.",
        "Pablo Cieslik’s first novel, published by Tinta Libre, draws on the stories and cultural memory of Misiones."
      ),
      links: [[t("Ver la obra del autor", "Explore the author’s work"), "/pablocieslik?lang=" + lang + "#obra"]],
    },
  };
}
