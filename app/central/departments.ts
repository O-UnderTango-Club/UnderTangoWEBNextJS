export type DepartmentMember = { name: string; role: string; country?: "AR" | "BR" | "PY" };

export type Department = {
  number: string;
  keyword: string;
  title: string;
  description: string;
  members: DepartmentMember[];
  memberHeading?: string;
  link?: { href: string; label: string; direct?: boolean };
  emptyLabel?: string;
  clients?: { name: string; country: "AR" | "BR" | "PY" }[];
  projects: string[];
};

// Orden espacial de Ø Central: tres filas de tres y la franja transversal 89.
export const departments: Department[] = [
  {
    number: "82", keyword: "Moda", title: "Moda",
    link: { href: "https://www.instagram.com/modaundertango/", label: "Ver Moda UnderTango", direct: true },
    description: "Diseño, vestuario, indumentaria e imagen material. El departamento lleva la identidad de UnderTango al cuerpo, la escena y sus piezas comerciales.",
    members: [],
    projects: ["Video institucional Ø UnderTango — sistema de diez departamentos"],
  },
  {
    number: "83", keyword: "Academia", title: "Academia Under Tango",
    link: { href: "/aprende", label: "Conocer el método APRENDE" },
    description: "Formación, aprendizaje y herramientas educativas: APRENDE, la Academia de Tango online y presencial y recursos gratuitos para aprender mejor.",
    members: [
      { name: "Pablo Cieslik", role: "Producción y docencia" },
    ],
    projects: [
      "APRENDE — Metodología de aprendizaje avanzado",
      "Academia de Tango — online y presencial",
      "Contador de palabras — herramienta gratuita",
      "Video institucional Ø UnderTango — sistema de diez departamentos",
    ],
  },
  {
    number: "84", keyword: "Marketing", title: "Marketing, Comunicación y Audiovisuales",
    link: { href: "/847", label: "847 · Publicaciones privadas" },
    emptyLabel: "Vacante al momento",
    description: "Comunicación, prensa, campañas, redes y producción audiovisual. Convierte la actividad real del sistema en presencia, relato, difusión y demanda.",
    members: [],
    projects: ["Video institucional Ø UnderTango — sistema de diez departamentos"],
  },
  {
    number: "88", keyword: "Equipo central", title: "Equipo central",
    description: "Núcleo humano de dirección, gobernanza y coordinación. Define prioridades, reglas de funcionamiento y los equipos que ejecutan cada proyecto.",
    members: [
      { name: "Pablo Cieslik", role: "Director General" },
      { name: "Lucila Vizcarra", role: "Secretaria General" },
    ],
    projects: [
      "88 — Gobernanza — Manual operativo + Fondo de Decisión",
      "Video institucional Ø UnderTango — sistema de diez departamentos",
    ],
  },
  {
    number: "80", keyword: "Programación", title: "Documentación, programación y sistema operativo",
    link: { href: "/807", label: "807 · Protocolo maestro" },
    description: "Sistema nervioso digital de UnderTango. Construye productos, conecta información y transforma procesos de trabajo en herramientas confiables.",
    members: [
      { name: "Maximiliano Rodriguez", role: "Programador" },
      { name: "Giuliano Sohrobigarat", role: "Programador" },
      { name: "Alejandro Miguez", role: "Representante Institucional" },
      { name: "Pablo Cieslik", role: "Gerente de Proyectos" },
    ],
    projects: [
      "Startup Ø UnderTango — Gerencia de proyectos + arquitectura digital",
      "Tablero central — Proyectos activos",
      "Presencia digital y reputación pública",
      "Sistema Bajo Fuego — red internacional de artistas",
      "Experiencia Tango UnderTango — Triple Frontera",
      "Posicionamiento — Productora artística integral Triple Frontera",
      "Brasil — CPF + residente fronteiriço + Pix + MEI/NFS-e",
      "Electrotango + cantante + cuarteto — noviembre",
      "Video institucional Ø UnderTango — sistema de diez departamentos",
    ],
  },
  {
    number: "81", keyword: "Shows", title: "Producción, shows y propuestas",
    description: "Produce y opera propuestas escénicas para hoteles, eventos, espacios, marcas y audiencias, desde la idea inicial hasta la negociación y la función.",
    memberHeading: "Bailarines profesionales de tango",
    members: [
      { name: "Evayan Behr", role: "Bailarina de tango", country: "AR" },
      { name: "Luján Rojas", role: "Bailarina de tango", country: "AR" },
      { name: "Thaís Andrade", role: "Bailarina de tango", country: "BR" },
      { name: "Renan Araujo", role: "Bailarín de tango", country: "BR" },
      { name: "Aracely Maizares", role: "Bailarina de tango", country: "PY" },
      { name: "Gustavo Páez", role: "Bailarín de tango", country: "PY" },
      { name: "Pablo Cieslik", role: "Producción" },
    ],
    projects: [
      "Producto estrella — saxo + dupla de tango",
      "Sistema Bajo Fuego — red internacional de artistas",
      "Estrategia de pricing — shows por segmento de cliente",
      "Experiencia Tango UnderTango — Triple Frontera",
      "Posicionamiento — Productora artística integral Triple Frontera",
      "Alianzas B2B — productoras técnicas y organizadores Triple Frontera",
      "Ø Peña Rave — Peña Los Amigos — septiembre 2026",
      "Brasil — CPF + residente fronteiriço + Pix + MEI/NFS-e",
      "Video institucional Ø UnderTango — sistema de diez departamentos",
    ],
  },
  {
    number: "85", keyword: "Taller", title: "Taller y fábrica",
    description: "Construcción, fabricación, reparación y prototipado. Resuelve objetos, escenografía, equipamiento, utilería y soportes físicos para los proyectos.",
    members: [{ name: "Johnny Wagner", role: "Diseñador, constructor y carpintero" }],
    projects: ["Video institucional Ø UnderTango — sistema de diez departamentos"],
  },
  {
    number: "86", keyword: "Música", title: "Música, ensayos y repertorio",
    description: "Preparación musical y escénica, ensayos, repertorio, arreglos e identidad sonora para las distintas experiencias de UnderTango.",
    members: [
      { name: "Pablo Cieslik", role: "Piano" },
      { name: "Agustín Aguilar · Sirahsax", role: "Saxofón" },
      { name: "Pablo Tevez", role: "Guitarra" },
      { name: "Iván Escobar", role: "Bajo" },
      { name: "Sergio Peralta", role: "Batería" },
    ],
    projects: [
      "Producto estrella — saxo + dupla de tango",
      "Ø Peña Rave — Peña Los Amigos — septiembre 2026",
      "Electrotango + cantante + cuarteto — noviembre",
      "Video institucional Ø UnderTango — sistema de diez departamentos",
    ],
  },
  {
    number: "87", keyword: "Finanzas", title: "Finanzas, caja y deudas",
    link: { href: "/elitros/funcionamiento-del-fdg", label: "Funcionamiento del FDG", direct: true },
    description: "Ordena cobros, pagos, obligaciones, saldos y movimientos para sostener el trabajo y permitir decisiones económicas con información real.",
    members: [{ name: "Pablo Cieslik", role: "Dirección y administración financiera" }],
    projects: ["Ø87 — Tablero financiero", "Video institucional Ø UnderTango — sistema de diez departamentos"],
  },
  {
    number: "89", keyword: "Vinculación", title: "Vinculación y alianzas",
    description: "Alianzas y relaciones con clientes de Argentina, Brasil y Paraguay.",
    members: [{ name: "Juan Pögler", role: "Not Only Wine" }],
    clients: [
      { name: "Shopping China", country: "PY" },
      { name: "Itaipu Binacional", country: "PY" },
      { name: "Howard Johnson Rooftop", country: "PY" },
      { name: "Hotel Grand Carimã", country: "BR" },
      { name: "Tic-Tum Academia de Dança", country: "BR" },
      { name: "A Piacere", country: "AR" },
      { name: "La Cabrera", country: "AR" },
      { name: "Gran Meliá", country: "AR" },
      { name: "Iguazú Grand", country: "AR" },
      { name: "Patanegra Gourmet", country: "AR" },
    ],
    projects: ["Sistema Bajo Fuego — red internacional de artistas", "Video institucional Ø UnderTango — sistema de diez departamentos"],
  },
];
