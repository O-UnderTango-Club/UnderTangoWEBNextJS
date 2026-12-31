export type Channel = {
  id: string;
  group: string;
  name: string;
  account: string;
  url: string;
  about: string;
  idea: string;
};

function profile(
  id: string,
  group: string,
  name: string,
  handle: string,
  about: string,
  idea: string,
): Channel {
  const domain = name === "Instagram" ? "instagram.com/" : "threads.com/@";
  return {
    id,
    group,
    name,
    account: "@" + handle,
    url: "https://www." + domain + handle,
    about,
    idea,
  };
}

export const club = "UnderTango Club";
const projects = "Proyectos";
export const channels: Channel[] = [
  profile(
    "ig",
    club,
    "Instagram",
    "undertangoclub",
    "La pista, los ensayos y las próximas fechas.",
    "Reel con la tirada completa. En historias, sumá el sticker de enlace y pedí una captura del resultado.",
  ),
  {
    id: "tt",
    group: club,
    name: "TikTok",
    account: "@undertangoclub",
    url: "https://www.tiktok.com/@undertangoclub",
    about: "Pasos, desafíos y escenas detrás del show.",
    idea: "Abrí con tu reacción al cuarto emoji. Volvé al giro y preguntá qué significa esa combinación.",
  },
  {
    id: "yt",
    group: club,
    name: "YouTube",
    account: "@undertangoclub",
    url: "https://www.youtube.com/@undertangoclub",
    about: "Shows en vivo, cortos y producciones del club.",
    idea: "Short con título «¿Cómo va a ser tu 2027 en cuatro emojis?». Mostrá la dirección web en el cierre.",
  },
  {
    id: "fb",
    group: club,
    name: "Facebook",
    account: "UnderTango Club",
    url: "https://www.facebook.com/undertangoclub/",
    about: "Encuentros, novedades y comunidad.",
    idea: "Acompañá el video con una anécdota del año y el enlace. Invitá a compartir los cuatro emojis en comentarios.",
  },
  profile(
    "th",
    club,
    "Threads",
    "undertangoclub",
    "Ideas y conversaciones de la comunidad.",
    "Publicá una tirada en texto. Preguntá «¿Quién se anima a interpretarla?» y dejá el enlace al juego.",
  ),
  {
    id: "sp",
    group: club,
    name: "Spotify",
    account: "UnderTango",
    url: "https://open.spotify.com/artist/6pZs3FGuJ5i1AtVrq30VuN",
    about: "La música de UnderTango para escuchar donde estés.",
    idea: "Elegí un tema del catálogo para acompañar una tirada en redes. Verificá las opciones de artista antes de registrar una publicación en Spotify.",
  },
  {
    id: "li",
    group: club,
    name: "LinkedIn",
    account: "UnderTango Club",
    url: "https://www.linkedin.com/company/undertangoclub/",
    about: "Proyectos, alianzas y producción cultural.",
    idea: "Contá cómo se diseñó una experiencia participativa para despedir el año. Sumá una captura y el enlace.",
  },
  {
    id: "wa",
    group: club,
    name: "WhatsApp",
    account: "Hablar con el club",
    url: "https://wa.me/5493757618270",
    about: "Consultas sobre clases, entradas y contrataciones.",
    idea: "Subí tu resultado al estado y compartí el enlace en el estado siguiente. Registrá ambas piezas por separado.",
  },
  {
    id: "mail",
    group: club,
    name: "Correo",
    account: "undertangoclub@gmail.com",
    url: "mailto:undertangoclub@gmail.com",
    about: "Propuestas artísticas, prensa y colaboraciones.",
    idea: "Saludo breve con un único enlace al juego. Usá solo una lista con permiso para recibir novedades.",
  },
  profile(
    "music-ig",
    projects,
    "Instagram",
    "undertangomusic",
    "UnderTango Music · Sesiones y lanzamientos.",
    "Sincronizá los cuatro emojis con cuatro acentos de un tema propio.",
  ),
  profile(
    "music-th",
    projects,
    "Threads",
    "undertangomusic",
    "UnderTango Music · Conversaciones sobre música.",
    "Pedí recomendaciones de canciones para los cuatro emojis.",
  ),
  profile(
    "aprende-ig",
    projects,
    "Instagram",
    "metodoaprende",
    "Método Aprende · Recursos y ejercicios.",
    "Proponé recordar los cuatro símbolos sin mirar la pantalla.",
  ),
  profile(
    "aprende-th",
    projects,
    "Threads",
    "metodoaprende",
    "Método Aprende · Preguntas y práctica.",
    "Invitá a escribir una frase que conecte los cuatro símbolos.",
  ),
  profile(
    "moda",
    projects,
    "Instagram",
    "modaundertango",
    "Moda UnderTango · Diseño y vestuario.",
    "Convertí la tirada en una paleta de vestuario y preguntá qué look usarían.",
  ),
];
