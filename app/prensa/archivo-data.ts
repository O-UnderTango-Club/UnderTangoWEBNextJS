import type { Language } from "../studio-copy";
export type Category = "authority" | "recognition" | "press" | "catalogue";
export type Entry = {id:string; category:Category; year:string; source:string; mark:string; title:Record<Language,string>; description:Record<Language,string>; links:{label:string;url:string}[]; image?:string};
// Editorial archive: only named, publicly documented external references.
// Add distinct sources, not links to our own site, duplicate translations or unsupported awards.
// No personal identifiers or private material in thumbnails. Verified by review on 30 Dec 2026.
export const entries:Entry[] = [
  {
    "id": "bn",
    "category": "authority",
    "year": "2024",
    "source": "Biblioteca Nacional Mariano Moreno",
    "mark": "BNMM",
    "title": {
      "es": "Registro de autoridad de Pablo Guillermo Cieslik",
      "en": "Pablo Guillermo Cieslik authority record",
      "pt": "Registro de autoridade de Pablo Guillermo Cieslik"
    },
    "description": {
      "es": "Incluido en el catálogo nacional de autores misioneros, p. 5.",
      "en": "Listed in the national catalogue of Misiones authors, p. 5.",
      "pt": "Incluído no catálogo nacional de autores de Misiones, p. 5."
    },
    "links": [
      {
        "label": "Listado oficial · p. 5",
        "url": "https://www.bn.gob.ar/resources/files/Listado%20de%20autores%20misioneros%20para%20noticia%202024_1.pdf#page=5"
      },
      {
        "label": "Nota institucional",
        "url": "https://www.bn.gob.ar/noticias/autores-misioneros-en-el-catalogo-de-autoridades-de-la-biblioteca-nacional"
      }
    ]
  },
  {
    "id": "cancilleria",
    "category": "authority",
    "year": "",
    "source": "Cancillería Argentina · Argentina Creativa",
    "mark": "AR",
    "title": {
      "es": "Ø UnderTango Club · directorios oficiales",
      "en": "Ø UnderTango Club · official directories",
      "pt": "Ø UnderTango Club · diretórios oficiais"
    },
    "description": {
      "es": "Tres fichas distintas: artes escénicas, Argentina Tango Trade y representación musical.",
      "en": "Three distinct listings: performing arts, Argentina Tango Trade and music representation.",
      "pt": "Três fichas distintas: artes cênicas, Argentina Tango Trade e representação musical."
    },
    "links": [
      {
        "label": "Productoras de artes escénicas",
        "url": "https://www.cancilleria.gob.ar/es/directorios-argentina-creativa/productoras-artes-escenicas/o-undertango-club"
      },
      {
        "label": "Argentina Tango Trade",
        "url": "https://www.cancilleria.gob.ar/es/directorios-argentina-creativa/argentina-tango-trade/o-undertango-club"
      },
      {
        "label": "Pablo Cieslik · industria musical",
        "url": "https://www.cancilleria.gob.ar/es/directorios-argentina-creativa/industria-musical/representantes-de-proyectos-musicales/pablo"
      }
    ]
  },
  {
    "id": "diccionario",
    "category": "authority",
    "year": "2017",
    "source": "Biblioteca Pública de las Misiones",
    "mark": "BPM",
    "title": {
      "es": "Diccionario de escritores misioneros",
      "en": "Dictionary of Misiones writers",
      "pt": "Dicionário de escritores de Misiones"
    },
    "description": {
      "es": "Entrada biobibliográfica de Pablo Cieslik, p. 44.",
      "en": "Biobibliographic entry for Pablo Cieslik, p. 44.",
      "pt": "Verbete biobibliográfico de Pablo Cieslik, p. 44."
    },
    "links": [
      {
        "label": "Diccionario · p. 44",
        "url": "https://bpm.parquedelconocimiento.com/Files/Otras/DiccionarioBPM2017.pdf#page=44"
      }
    ]
  },
  {
    "id": "boletin",
    "category": "authority",
    "year": "2013",
    "source": "Boletín Oficial de la República Argentina",
    "mark": "BORA",
    "title": {
      "es": "Volviendo a casa · registro de obra publicada",
      "en": "Volviendo a casa · published work record",
      "pt": "Volviendo a casa · registro de obra publicada"
    },
    "description": {
      "es": "Registro oficial de la novela como obra publicada, 22/07/2013, p. 13 (edición de 2012).",
      "en": "Official published-work record, 22 July 2013, p. 13 (2012 edition).",
      "pt": "Registro oficial do romance como obra publicada, 22/07/2013, p. 13 (edição de 2012)."
    },
    "links": [
      {
        "label": "Boletín Oficial · p. 13 (copia)",
        "url": "https://www.eldial.com/nuevo/boletin/2013/BO130722.pdf#page=13"
      }
    ]
  },
  {
    "id": "unioeste",
    "category": "authority",
    "year": "2018",
    "source": "Universidade Estadual do Oeste do Paraná",
    "mark": "UNIOESTE",
    "title": {
      "es": "El tango espectáculo en la frontera binacional",
      "en": "Tango shows in the binational border region",
      "pt": "O tango espetáculo na região binacional"
    },
    "description": {
      "es": "Tesis de Daiane Glaucia de Oliveira documenta a Pablo como director artístico de Resto Muá e incluye su entrevista de 2017.",
      "en": "Daiane Glaucia de Oliveira’s thesis documents Pablo as Resto Muá’s artistic director and includes his 2017 interview.",
      "pt": "Dissertação de Daiane Glaucia de Oliveira documenta Pablo como diretor artístico do Resto Muá e inclui sua entrevista de 2017."
    },
    "links": [
      {
        "label": "Repositorio UNIOESTE",
        "url": "https://tede.unioeste.br/handle/tede/4523"
      },
      {
        "label": "Tesis · pp. 41, 53–54, 75",
        "url": "https://tede.unioeste.br/bitstream/tede/4523/5/Daiane_Glaucia_de_Oliveira_2018.pdf#page=41"
      }
    ]
  },
  {
    "id": "unila",
    "category": "authority",
    "year": "2022",
    "source": "Universidade Federal da Integração Latino-Americana",
    "mark": "UNILA",
    "title": {
      "es": "Volviendo a casa · referencia académica",
      "en": "Volviendo a casa · academic reference",
      "pt": "Volviendo a casa · referência acadêmica"
    },
    "description": {
      "es": "Tesis de maestría de Pedro Louvain de Campos Oliveira cita la novela a través de Hugo López; no es validación arqueológica.",
      "en": "Pedro Louvain de Campos Oliveira's master's thesis cites the novel via Hugo López; not archaeological validation.",
      "pt": "Dissertação de Pedro Louvain de Campos Oliveira cita o romance por meio de Hugo López; não é validação arqueológica."
    },
    "links": [
      {
        "label": "Tesis · pp. 148–151",
        "url": "https://dspace.unila.edu.br/server/api/core/bitstreams/94147553-1612-4a34-88dc-426996af73d3/content#page=149"
      }
    ]
  },
  {
    "id": "danza",
    "category": "authority",
    "year": "2020",
    "source": "IAAviM · Catálogo audiovisual",
    "mark": "IAAviM",
    "title": {
      "es": "Danza telepática",
      "en": "Danza telepática",
      "pt": "Danza telepática"
    },
    "description": {
      "es": "El catálogo acredita a Pablo Cieslik y Evayan Behr como intérpretes.",
      "en": "The catalogue credits Pablo Cieslik and Evayan Behr as performers.",
      "pt": "O catálogo credita Pablo Cieslik e Evayan Behr como intérpretes."
    },
    "links": [
      {
        "label": "Ficha de la obra",
        "url": "https://catalogo.iaavim.gob.ar/catalogo/danza-telepatica/"
      }
    ]
  },
  {
    "id": "ipti",
    "category": "authority",
    "year": "2024",
    "source": "Instituto Provincial del Teatro Independiente",
    "mark": "IPTI",
    "title": {
      "es": "Registro de propuestas de capacitación",
      "en": "Training proposals register",
      "pt": "Registro de propostas de formação"
    },
    "description": {
      "es": "Listado oficial de propuestas: experiencia en dirección de Compañía Undertango. No implica adjudicación.",
      "en": "Official proposal listing: directing Compañía Undertango. Does not imply selection.",
      "pt": "Lista oficial de propostas: experiência em direção da Compañía Undertango. Não implica seleção."
    },
    "links": [
      {
        "label": "Listado de propuestas",
        "url": "https://ipti.misiones.gob.ar/wp-content/uploads/2024/07/Propuestas-Capacitadores-.pdf#page=1"
      }
    ]
  },
  {
    "id": "fic",
    "category": "recognition",
    "year": "2023",
    "source": "Secretaría de Estado de Cultura de Misiones",
    "mark": "FIC",
    "title": {
      "es": "Fomento a las Industrias Culturales 2022",
      "en": "Cultural Industries Support 2022",
      "pt": "Fomento às Indústrias Culturais 2022"
    },
    "description": {
      "es": "Pablo Cieslik figura entre los beneficiarios de Región Norte, anunciado en abril de 2023.",
      "en": "Pablo Cieslik is listed among Northern Region beneficiaries, announced in April 2023.",
      "pt": "Pablo Cieslik consta entre os beneficiários da Região Norte, anunciado em abril de 2023."
    },
    "links": [
      {
        "label": "Anuncio oficial y listado",
        "url": "https://cultura.misiones.gob.ar/2023/04/02/estos-son-los-beneficiarios-del-fic-2022/"
      }
    ]
  },
  {
    "id": "salon",
    "category": "recognition",
    "year": "2023",
    "source": "Ministerio de Cultura · Argentina.gob.ar",
    "mark": "SNAV",
    "title": {
      "es": "Salón Nacional de Artes Visuales",
      "en": "National Salon of Visual Arts",
      "pt": "Salão Nacional de Artes Visuais"
    },
    "description": {
      "es": "Preselección regional NEA: no equivale a selección final ni premio.",
      "en": "Northeast regional shortlist: not a final selection or award.",
      "pt": "Pré-seleção regional NEA: não equivale a seleção final nem prêmio."
    },
    "links": [
      {
        "label": "Preselección oficial",
        "url": "https://www.argentina.gob.ar/noticias/los-jurados-regionales-dieron-conocer-las-obras-preseleccionadas"
      }
    ]
  },
  {
    "id": "barte",
    "category": "recognition",
    "year": "2022",
    "source": "B·Arte · ONG Bitcoin Argentina",
    "mark": "B·Arte",
    "title": {
      "es": "Dos inteligencias artificiales hablando entre sí",
      "en": "Two artificial intelligences talking to each other",
      "pt": "Duas inteligências artificiais conversando entre si"
    },
    "description": {
      "es": "Primer premio en la categoría Video; consta en el catálogo del certamen.",
      "en": "First prize, Video category; documented in the competition catalogue.",
      "pt": "Primeiro prêmio na categoria Vídeo; registrado no catálogo do concurso."
    },
    "links": [
      {
        "label": "Catálogo B·Arte · p. 43",
        "url": "https://es.scribd.com/document/931688469/Ongbitcoin-Libro-Arte-Finalmayo"
      }
    ]
  },
  {
    "id": "feria",
    "category": "recognition",
    "year": "2013",
    "source": "El Territorio · Misiones Online",
    "mark": "Feria",
    "title": {
      "es": "39.ª Feria Internacional del Libro de Buenos Aires",
      "en": "39th Buenos Aires International Book Fair",
      "pt": "39ª Feira Internacional do Livro de Buenos Aires"
    },
    "description": {
      "es": "Entre las diez obras elegidas para representar a Misiones, Volviendo a casa cerró las presentaciones del Día de Misiones en La Rural el 2/05/2013.",
      "en": "One of ten works chosen to represent Misiones, Volviendo a casa closed the province’s presentations at La Rural on 2 May 2013.",
      "pt": "Entre as dez obras escolhidas para representar Misiones, Volviendo a casa encerrou as apresentações do dia da província na La Rural em 2/05/2013."
    },
    "links": [
      {
        "label": "El Territorio · selección",
        "url": "https://www.elterritorio.com.ar/noticias/2013/03/22/339410-misiones-ya-tiene-los-textos-que-la-representaran-en-la-feria-del-libro"
      },
      {
        "label": "Misiones Online · La Rural",
        "url": "https://misionesonline.net/2013/05/04/escritores-misioneros-presentaron-sus-obras-en-el-escenario-mayor-de-la-feria-internacional-del-libro/"
      }
    ]
  },
  {
    "id": "primera",
    "category": "press",
    "year": "2026",
    "source": "Misiones Online",
    "mark": "MO",
    "title": {
      "es": "Ø 860 · Primera Voluntad",
      "en": "Ø 860 · Primera Voluntad",
      "pt": "Ø 860 · Primera Voluntad"
    },
    "description": {
      "es": "Crónicas de la performance generativa en Iguazú y Silicon Misiones.",
      "en": "Coverage of the generative performance in Iguazú and Silicon Misiones.",
      "pt": "Cobertura da performance generativa em Iguazú e Silicon Misiones."
    },
    "links": [
      {
        "label": "Posadas · 12/12",
        "url": "https://misionesonline.net/2026/12/12/festival-multiversos-2026-transita-sus-ultimas-jornadas-con-arte-generativo-animacion-y-experiencias-tecnologicas/"
      },
      {
        "label": "Iguazú · 03/12",
        "url": "https://misionesonline.net/2026/12/03/multiversos-abrio-en-iguazu/"
      },
      {
        "label": "Entrevista previa · 01/12",
        "url": "https://misionesonline.net/2026/12/01/festival-multiversos-se-prepara-su-quinta-edicion/"
      }
    ],
    "image": "/images/agenda/primera-voluntad-posadas.webp"
  },
  {
    "id": "justicia",
    "category": "press",
    "year": "2026",
    "source": "La Voz de Cataratas",
    "mark": "LVC",
    "title": {
      "es": "Justicia de frente · Øid Mortales",
      "en": "Justicia de frente · Øid Mortales",
      "pt": "Justicia de frente · Øid Mortales"
    },
    "description": {
      "es": "La programación de Multiversos nombra la obra y a su autor.",
      "en": "Multiversos' programme names the film and its author.",
      "pt": "A programação do Multiversos cita a obra e seu autor."
    },
    "links": [
      {
        "label": "Programación del festival",
        "url": "https://lavozdecataratas.com/2026/12/02/multiversos-2026-el-festival-de-arte-y-tecnologia-comienza-este-miercoles/"
      }
    ],
    "image": "/images/multiversos/justicia-de-frente.png"
  },
  {
    "id": "rave",
    "category": "press",
    "year": "2026",
    "source": "La Voz de Cataratas",
    "mark": "LVC",
    "title": {
      "es": "Tango Rave · Festival La Frontera",
      "en": "Tango Rave · La Frontera Festival",
      "pt": "Tango Rave · Festival La Frontera"
    },
    "description": {
      "es": "Crónica del quinteto, música, baile y electrónica en Bernardo de Irigoyen.",
      "en": "Coverage of the quintet, dance and electronics in Bernardo de Irigoyen.",
      "pt": "Cobertura do quinteto, dança e eletrônica em Bernardo de Irigoyen."
    },
    "links": [
      {
        "label": "Crónica · 31/08",
        "url": "https://lavozdecataratas.com/2026/08/31/tango-rock-y-electronica-undertango-hizo-vibrar-el-festival-binacional-la-frontera/"
      },
      {
        "label": "Crónica Iguazú Ahora · 31/08/2026",
        "url": "https://iguazuahora.com/undertango-hizo-vibrar-el-festival-binacional-la-frontera/"
      }
    ],
    "image": "/galeria/2026-08-29-tango-rave-la-frontera.webp"
  },
  {
    "id": "entrevista",
    "category": "press",
    "year": "2025",
    "source": "100fronteiras",
    "mark": "100",
    "title": {
      "es": "Una experiencia de danza que conecta",
      "en": "A dance experience that connects",
      "pt": "Uma experiência de dança que conecta"
    },
    "description": {
      "es": "Reportaje sobre UnderTango y su comunidad de danza.",
      "en": "Feature on UnderTango and its dance community.",
      "pt": "Reportagem sobre UnderTango e sua comunidade de dança."
    },
    "links": [
      {
        "label": "Reportaje",
        "url": "https://100fronteiras.com/entretenimento/noticia/undertango-uma-experiencia-dancante-que-conecta-as-pessoas/"
      }
    ]
  },
  {
    "id": "moda",
    "category": "recognition",
    "year": "2024",
    "source": "Misiones Online · MiDi",
    "mark": "MiDi",
    "title": {
      "es": "Moda Ø UnderTango",
      "en": "Moda Ø UnderTango",
      "pt": "Moda Ø UnderTango"
    },
    "description": {
      "es": "Reconocimiento Mi Primer Emprendimiento de Moda durante Cataratas Day.",
      "en": "Recognition at Mi Primer Emprendimiento de Moda during Cataratas Day.",
      "pt": "Reconhecimento Mi Primer Emprendimiento de Moda no Cataratas Day."
    },
    "links": [
      {
        "label": "Nota · 13/11",
        "url": "https://misionesonline.net/2024/11/13/cataratas-day-el-midi-y-la-final-de-la-ruta-del-diseno-misionero-impulsaron-la-moda-local/"
      }
    ],
    "image": "/assets/images/modaImage1.png"
  },
  {
    "id": "guata",
    "category": "press",
    "year": "2023",
    "source": "Guatá Foz",
    "mark": "GUATÁ",
    "title": {
      "es": "Clases de tango en la frontera",
      "en": "Tango classes across the border",
      "pt": "Aulas de tango na fronteira"
    },
    "description": {
      "es": "Nota sobre las clases de Pablo en Foz y Puerto Iguazú.",
      "en": "Article on Pablo's classes in Foz and Puerto Iguazú.",
      "pt": "Matéria sobre as aulas de Pablo em Foz e Puerto Iguazú."
    },
    "links": [
      {
        "label": "Leer reportaje",
        "url": "https://guatafoz.com.br/aulas-de-tango-na-fronteira/"
      }
    ]
  },
  {
    "id": "malbec",
    "category": "press",
    "year": "2023",
    "source": "100fronteiras",
    "mark": "100",
    "title": {
      "es": "Malbec Day · Hotel Bourbon",
      "en": "Malbec Day · Hotel Bourbon",
      "pt": "Malbec Day · Hotel Bourbon"
    },
    "description": {
      "es": "Cobertura del evento con música y danza de UnderTango.",
      "en": "Event coverage including UnderTango music and dance.",
      "pt": "Cobertura do evento com música e dança do UnderTango."
    },
    "links": [
      {
        "label": "Crónica del evento",
        "url": "https://100fronteiras.com/eventos/noticia/malbec-day-2023-tudo-o-que-aconteceu-no-evento-do-grupo-100fronteiras/"
      }
    ]
  },
  {
    "id": "tanguedia",
    "category": "press",
    "year": "2022",
    "source": "El Territorio",
    "mark": "ET",
    "title": {
      "es": "Tanguedia Nº1 · Me han robado el corazón",
      "en": "Tanguedia No. 1 · Me han robado el corazón",
      "pt": "Tanguedia Nº1 · Me han robado el corazón"
    },
    "description": {
      "es": "Entrevista al elenco y crónica del estreno con sala llena; relanzamiento de mayo.",
      "en": "Cast interview and report of the sold-out premiere; May return.",
      "pt": "Entrevista com o elenco e cobertura da estreia lotada; retorno em maio."
    },
    "links": [
      {
        "label": "Estreno · 26/04",
        "url": "https://www.elterritorio.com.ar/noticias/2022/04/26/745678-tanguedia-un-ensamble-de-tango-comedia-y-tragedia/"
      },
      {
        "label": "Regreso · 21/05",
        "url": "https://www.elterritorio.com.ar/noticias/2022/05/21/748634-tanguedia-titeres-musica-y-taller-desde-este-sabado-en-la-cabana-de-los-munecos/"
      }
    ]
  },
  {
    "id": "cabaña",
    "category": "press",
    "year": "2021",
    "source": "El Territorio",
    "mark": "ET",
    "title": {
      "es": "Cierre de año a puro arte",
      "en": "Year-end arts programme",
      "pt": "Encerramento do ano de arte"
    },
    "description": {
      "es": "Programación de La Cabaña de los Muñecos menciona el taller de tango coordinado por Pablo.",
      "en": "La Cabaña de los Muñecos programme mentions Pablo's tango workshop.",
      "pt": "A programação da Cabaña de los Muñecos cita a oficina de tango coordenada por Pablo."
    },
    "links": [
      {
        "label": "Nota · 18/12",
        "url": "https://www.elterritorio.com.ar/noticias/2021/12/18/731539-cierre-de-ano-a-puro-arte"
      }
    ]
  },
  {
    "id": "anfiteatro",
    "category": "press",
    "year": "2017",
    "source": "El Territorio",
    "mark": "ET",
    "title": {
      "es": "Tango al aire libre · Anfiteatro Ramón Ayala",
      "en": "Outdoor tango · Ramón Ayala Amphitheatre",
      "pt": "Tango ao ar livre · Anfiteatro Ramón Ayala"
    },
    "description": {
      "es": "Crónica de la primera clase abierta de tango con Pablo en la costanera de Iguazú.",
      "en": "Report on Pablo's first open tango class on Iguazú's waterfront.",
      "pt": "Matéria sobre a primeira aula aberta de tango de Pablo na orla de Iguazú."
    },
    "links": [
      {
        "label": "Nota · 08/07",
        "url": "https://www.elterritorio.com.ar/noticias/2017/07/08/537529-iguazu-se-brindan-clases-de-tango-al-aire-libre-en-el-anfiteatro-ramon-ayala"
      }
    ]
  },
  {
    "id": "paraguay",
    "category": "press",
    "year": "2014",
    "source": "Misiones Online · Primera Edición",
    "mark": "SADE",
    "title": {
      "es": "XVI Muestra del Arte Misionero · Paraguay",
      "en": "16th Misiones Art Exhibition · Paraguay",
      "pt": "XVI Mostra de Arte Missioneira · Paraguai"
    },
    "description": {
      "es": "Dos medios registran su participación literaria en San Ignacio Guazú.",
      "en": "Two outlets document his literary participation in San Ignacio Guazú.",
      "pt": "Dois veículos registram sua participação literária em San Ignacio Guazú."
    },
    "links": [
      {
        "label": "Anuncio de SADE",
        "url": "https://misionesonline.net/2014/12/26/la-sadem-adhirio-a-la-muestra-del-arte-misionero-que-se-realiza-por-primera-vez-en-paraguay/"
      },
      {
        "label": "Crónica de cierre",
        "url": "https://www.primeraedicion.com.ar/nota/138017/culmino-la-xvi-muestra-de-arte-misionero/"
      }
    ]
  },
  {
    "id": "cordoba",
    "category": "press",
    "year": "2013",
    "source": "Misiones Online",
    "mark": "MO",
    "title": {
      "es": "Primera peña misionera en Córdoba",
      "en": "First Misiones cultural gathering in Córdoba",
      "pt": "Primeiro encontro missioneiro em Córdoba"
    },
    "description": {
      "es": "Registro de la presentación literaria de Volviendo a casa.",
      "en": "Coverage of the literary presentation of Volviendo a casa.",
      "pt": "Registro da apresentação literária de Volviendo a casa."
    },
    "links": [
      {
        "label": "Nota · 06/06",
        "url": "https://misionesonline.net/2013/06/06/se-realiz-la-primera-pe-a-misionera-en-c-rdoba/"
      }
    ]
  },
  {
    "id": "novela",
    "category": "catalogue",
    "year": "2012",
    "source": "Tinta Libre · El Territorio",
    "mark": "TL",
    "title": {
      "es": "Volviendo a casa",
      "en": "Volviendo a casa",
      "pt": "Volviendo a casa"
    },
    "description": {
      "es": "Ficha editorial de la primera novela y nota de presentación.",
      "en": "Publisher's book listing and launch coverage for the first novel.",
      "pt": "Ficha editorial do primeiro romance e matéria de lançamento."
    },
    "links": [
      {
        "label": "Editorial · libro",
        "url": "https://tintalibre.com.ar/book/45/Volviendo_a_casa"
      },
      {
        "label": "Editorial · autor",
        "url": "https://tintalibre.com.ar/author/19/Pablo_Guillermo_Cieslik"
      },
      {
        "label": "El Territorio · presentación",
        "url": "https://www.elterritorio.com.ar/noticias/2012/07/06/309020-volviendo-a-casa-el-primer-libro-de-pablo-cieslik"
      }
    ]
  },
  {
    "id": "grg",
    "category": "press",
    "year": "2004",
    "source": "El Territorio",
    "mark": "ET",
    "title": {
      "es": "GRG · Tangos inolvidables",
      "en": "GRG · Unforgettable tangos",
      "pt": "GRG · Tangos inesquecíveis"
    },
    "description": {
      "es": "El diario acredita a Pablo en saxo alto junto a Gonzalo Gudiño.",
      "en": "Newspaper credits Pablo on alto saxophone alongside Gonzalo Gudiño.",
      "pt": "Jornal credita Pablo no sax alto com Gonzalo Gudiño."
    },
    "links": [
      {
        "label": "Nota · 19/12",
        "url": "https://www.elterritorio.com.ar/noticias/2004/12/19/24713-tangos-inolvidables"
      }
    ]
  },
  {
    "id": "cvi",
    "category": "press",
    "year": "2024",
    "source": "CVI Noticias",
    "mark": "CVI",
    "title": {
      "es": "Pablo Cieslik · UnderTango",
      "en": "Pablo Cieslik · UnderTango",
      "pt": "Pablo Cieslik · UnderTango"
    },
    "description": {
      "es": "Registro audiovisual publicado por el medio CVI Noticias.",
      "en": "Video published by the news outlet CVI Noticias.",
      "pt": "Registro audiovisual publicado pelo veículo CVI Noticias."
    },
    "links": [
      {
        "label": "Video de CVI Noticias",
        "url": "https://www.youtube.com/watch?v=UxcbVskPdeI"
      },
      {
        "label": "Nota web · Día del Tango",
        "url": "https://cvinoticias.com/v3/bajo-el-ritmo-de-la-historia-pablo-y-bianca-guardianes-del-tango-en-iguazu/"
      }
    ]
  },
  {
    "id": "1n1",
    "category": "catalogue",
    "year": "2023",
    "source": "Leanpub · Barnes & Noble",
    "mark": "1n1",
    "title": {
      "es": "1n1 · publicación ilustrada",
      "en": "1n1 · illustrated publication",
      "pt": "1n1 · publicação ilustrada"
    },
    "description": {
      "es": "Fichas editoriales y comerciales del libro ilustrado en inglés.",
      "en": "Publisher and retailer listings for the illustrated English-language book.",
      "pt": "Fichas editoriais e comerciais do livro ilustrado em inglês."
    },
    "links": [
      {
        "label": "Leanpub",
        "url": "https://leanpub.com/1n1"
      },
      {
        "label": "Barnes & Noble",
        "url": "https://www.barnesandnoble.com/w/1n1-pablo-cieslik/1143800587"
      }
    ]
  },
  {
    "id": "inamu-2023",
    "category": "recognition",
    "year": "2023",
    "source": "Instituto Nacional de la Música",
    "mark": "INAMU",
    "title": {
      "es": "Tango Electrónico · Fomento Regional",
      "en": "Tango Electrónico · Regional Support",
      "pt": "Tango Electrónico · Fomento Regional"
    },
    "description": {
      "es": "Figura entre los proyectos beneficiados de Fomento Regional (NEA), primera etapa 2023, con Tango Electrónico.",
      "en": "Listed among the 2023 first-stage Regional Support beneficiaries (NEA) for Tango Electrónico.",
      "pt": "Consta entre os projetos beneficiados do Fomento Regional (NEA), primeira etapa de 2023, com Tango Electrónico."
    },
    "links": [
      {
        "label": "Resultados Fomento 2023",
        "url": "https://inamu.musica.ar/resultados-convocatoria2023"
      }
    ]
  },
  {
    "id": "repa",
    "category": "authority",
    "year": "",
    "source": "IAAviM · Registro Provincial del Audiovisual",
    "mark": "RePA",
    "title": {
      "es": "Ficha de Pablo Cieslik en RePA",
      "en": "Pablo Cieslik · RePA listing",
      "pt": "Ficha de Pablo Cieslik no RePA"
    },
    "description": {
      "es": "Figura en el directorio público RePA como productor, director y guionista audiovisual de Iguazú.",
      "en": "Listed in the public RePA directory as an audiovisual producer, director and screenwriter from Iguazú.",
      "pt": "Consta no diretório público RePA como produtor, diretor e roteirista audiovisual de Iguazú."
    },
    "links": [
      {
        "label": "Directorio público RePA",
        "url": "https://repa.iaavim.gob.ar/buscador/PF"
      }
    ]
  },
  {
    "id": "conventillo-gavilan",
    "category": "press",
    "year": "2026",
    "source": "La Voz de Cataratas",
    "mark": "LVC",
    "title": {
      "es": "El conventillo del Gavilán · preestreno",
      "en": "El conventillo del Gavilán · preview",
      "pt": "El conventillo del Gavilán · pré-estreia"
    },
    "description": {
      "es": "La crónica del preestreno a sala llena en Espacio La Estación acredita a Pablo como integrante del elenco.",
      "en": "Coverage of the packed preview at Espacio La Estación credits Pablo as a cast member.",
      "pt": "A matéria sobre a pré-estreia com casa cheia no Espacio La Estación credita Pablo como integrante do elenco."
    },
    "links": [
      {
        "label": "Crónica 23/12/2026",
        "url": "https://lavozdecataratas.com/2026/12/23/el-conventillo-del-gavilan-tuvo-su-preestreno-a-sala-llena/"
      }
    ]
  },
  {
    "id": "inpi-2023",
    "category": "authority",
    "year": "2023",
    "source": "Instituto Nacional de la Propiedad Industrial",
    "mark": "INPI",
    "title": {
      "es": "UnderTango Club · concesión de marca",
      "en": "UnderTango Club · trademark grant",
      "pt": "UnderTango Club · concessão de marca"
    },
    "description": {
      "es": "Concesión de marca UnderTango Club Buscando la Esencia, clase 41, publicada en el Boletín de Marcas de 2023.",
      "en": "Grant of the UnderTango Club Buscando la Esencia trademark, Class 41, published in the 2023 Trademark Bulletin.",
      "pt": "Concessão da marca UnderTango Club Buscando la Esencia, classe 41, publicada no Boletim de Marcas de 2023."
    },
    "links": [
      {
        "label": "Boletín 5580 · p. 95",
        "url": "https://portaltramites.inpi.gob.ar/Uploads/Boletines/5580_3_.pdf#page=95"
      }
    ]
  },
  {
    "id": "tinta-roja-2014",
    "category": "press",
    "year": "2014",
    "source": "Tinta Roja",
    "mark": "TR",
    "title": {
      "es": "V Festival de Tango Independiente",
      "en": "5th Independent Tango Festival",
      "pt": "V Festival de Tango Independente"
    },
    "description": {
      "es": "La programación del festival independiente incluye a Pablo Cieslik y Monserrat Vélez en Córdoba, 15/03/2014.",
      "en": "The independent tango festival programme lists Pablo Cieslik and Monserrat Vélez in Córdoba, 15 March 2014.",
      "pt": "A programação do festival independente inclui Pablo Cieslik e Monserrat Vélez em Córdoba, 15/03/2014."
    },
    "links": [
      {
        "label": "Programación 08/03/2014",
        "url": "https://www.tintaroja-tango.com.ar/festival-tango-independiente-5/"
      }
    ]
  },
  {
    "id": "vemprabrasil-2023",
    "category": "press",
    "year": "2023",
    "source": "Silvana Canal",
    "mark": "#VEM",
    "title": {
      "es": "#VEMPRABRASIL · clases abiertas de tango y zouk",
      "en": "#VEMPRABRASIL · open tango and zouk classes",
      "pt": "#VEMPRABRASIL · aulas abertas de tango e zouk"
    },
    "description": {
      "es": "Programación de clases abiertas de tango y zouk con Pablo y Júlia Donato en Foz do Iguaçu.",
      "en": "Free tango and zouk classes with Pablo and Júlia Donato listed in the Foz do Iguaçu programme.",
      "pt": "Programação de aulas abertas de tango e zouk com Pablo e Júlia Donato em Foz do Iguaçu."
    },
    "links": [
      {
        "label": "Programação 09/05/2023",
        "url": "https://silvanacanal.com.br/index.php/2023/05/09/vemprabrasil-traz-inumeras-apresentacoes-artisticas-na-vespera-do-dia-das-maes/"
      }
    ]
  }
];
export const categories:Category[]=["authority","recognition","press","catalogue"];
