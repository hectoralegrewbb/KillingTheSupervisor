// Catálogo de fallas y causas. Cada falla define en qué etapa ocurre, su dificultad
// (puntos de reparación en balance.js) y con qué peso aparece cada causa.

export const causes = {
  desgaste: {
    id: 'desgaste',
    label: 'Desgaste',
    culprits: ['operario'],
    lines: [
      'Desgaste natural. Nadie tiene la culpa (por esta vez).',
      'Llevaba 3 años sin preventivo.',
      'Se cumplió la vida útil hace dos navidades.',
      'El rodamiento pidió la jubilación.',
    ],
  },
  negligencia: {
    id: 'negligencia',
    label: 'Negligencia',
    culprits: ['operario'],
    lines: [
      'El operario la dejó en manual y se fue a almorzar.',
      'Alguien limpió el tablero con la manguera.',
      'La guarda estaba atada con alambre.',
      'Le pusieron grasa de cocina "porque es lo mismo".',
    ],
  },
  sabotaje: {
    id: 'sabotaje',
    label: 'Sabotaje',
    culprits: ['pasante', 'operario'],
    lines: [
      'Alguien metió un sánguche de milanesa en la fotocélula.',
      'El pasante "mejoró" el programa del PLC.',
      'Encontraron un chicle en el encoder.',
      'Alguien desenchufó la máquina para cargar el celular.',
    ],
  },
  presion: {
    id: 'presion',
    label: 'Presión de producción',
    culprits: ['supervisor'],
    lines: [
      'El supervisor subió la velocidad al 130% "para recuperar".',
      'La arrancaron sin precalentar porque "estamos atrasados".',
      'Le sacaron el sensor de seguridad porque "frenaba la producción".',
    ],
  },
  burocracia: {
    id: 'burocracia',
    label: 'Burocracia',
    culprits: [],
    lines: ['Papeles, firmas y sellos.'],
  },
};

export const failures = [
  // Silos
  { id: 'esclusaTrabada', stage: 'silos', name: 'Esclusa rotativa trabada', difficulty: 2, causes: { desgaste: 3, negligencia: 1, sabotaje: 1 } },
  { id: 'filtroMangas', stage: 'silos', name: 'Filtro de mangas tapado', difficulty: 2, causes: { desgaste: 3, negligencia: 2 } },
  { id: 'sensorNivel', stage: 'silos', name: 'Sensor de nivel mentiroso', difficulty: 1, causes: { desgaste: 2, sabotaje: 1 } },
  { id: 'turbinaTransporte', stage: 'silos', name: 'Turbina de transporte en falla', difficulty: 3, causes: { desgaste: 3, presion: 1 } },
  // Amasado
  { id: 'variadorF07801', stage: 'amasado', name: 'Variador en F07801', difficulty: 2, causes: { desgaste: 2, presion: 2, negligencia: 1 } },
  { id: 'correaCortada', stage: 'amasado', name: 'Correa cortada', difficulty: 1, causes: { desgaste: 3, presion: 1 } },
  { id: 'celdaCarga', stage: 'amasado', name: 'Celda de carga descalibrada', difficulty: 2, causes: { desgaste: 2, negligencia: 2, sabotaje: 1 } },
  { id: 'recetaMal', stage: 'amasado', name: 'Receta mal cargada', difficulty: 1, causes: { negligencia: 3, sabotaje: 2 } },
  // Horno
  { id: 'quemador', stage: 'horno', name: 'Quemador que no enciende', difficulty: 3, causes: { desgaste: 3, negligencia: 1 } },
  { id: 'termocupla', stage: 'horno', name: 'Termocupla rota', difficulty: 2, causes: { desgaste: 3, sabotaje: 1 } },
  { id: 'cadenaHorno', stage: 'horno', name: 'Cadena del horno salida', difficulty: 3, causes: { desgaste: 2, presion: 2 } },
  { id: 'ventilador', stage: 'horno', name: 'Ventilador de convección trabado', difficulty: 2, causes: { desgaste: 2, negligencia: 1 } },
  // Encremado
  { id: 'bombaCrema', stage: 'encremado', name: 'Bomba de crema empastada', difficulty: 2, causes: { desgaste: 2, negligencia: 2 } },
  { id: 'boquilla', stage: 'encremado', name: 'Boquilla tapada', difficulty: 1, causes: { negligencia: 2, sabotaje: 2 } },
  { id: 'cremaLava', stage: 'encremado', name: 'Crema a temperatura de lava', difficulty: 2, causes: { negligencia: 2, presion: 1 } },
  // Enfriado
  { id: 'compresor', stage: 'enfriado', name: 'Compresor en alarma de alta', difficulty: 3, causes: { desgaste: 3, presion: 1 } },
  { id: 'bandaDesalineada', stage: 'enfriado', name: 'Banda desalineada', difficulty: 1, causes: { desgaste: 2, negligencia: 2 } },
  { id: 'evaporador', stage: 'enfriado', name: 'Evaporador congelado', difficulty: 2, causes: { desgaste: 2, negligencia: 1 } },
  // Envasado
  { id: 'filmEnganchado', stage: 'envasado', name: 'Film enganchado', difficulty: 1, causes: { negligencia: 2, presion: 2 } },
  { id: 'mordaza', stage: 'envasado', name: 'Mordaza que no sella', difficulty: 2, causes: { desgaste: 3, negligencia: 1 } },
  { id: 'fotocelula', stage: 'envasado', name: 'Fotocélula ciega', difficulty: 1, causes: { negligencia: 1, sabotaje: 3 } },
  { id: 'fechador', stage: 'envasado', name: 'Fechador sin tinta', difficulty: 1, causes: { negligencia: 3 } },
  // Empaque
  { id: 'encajonadora', stage: 'empaque', name: 'Encajonadora atascada', difficulty: 2, causes: { desgaste: 1, presion: 2, negligencia: 1 } },
  { id: 'encintadora', stage: 'empaque', name: 'Encintadora sin cinta', difficulty: 1, causes: { negligencia: 3 } },
  { id: 'paletizador', stage: 'empaque', name: 'Paletizador en emergencia', difficulty: 3, causes: { desgaste: 2, sabotaje: 1 } },
  { id: 'balanzaControl', stage: 'empaque', name: 'Balanza de control rechaza todo', difficulty: 2, causes: { desgaste: 2, sabotaje: 2 } },
];

// Fallas administrativas: pueden caer en cualquier máquina de línea (no en silos).
export const adminFailures = [
  {
    id: 'retencionCalidad',
    stage: '*',
    name: 'Retención de Calidad',
    difficulty: 1,
    causes: { burocracia: 1 },
    culprits: ['calidad'],
    lines: [
      'Calidad retuvo la línea: encontró un pelo en una galletita.',
      'Calidad retuvo todo por una galletita "con cara rara".',
      'Retención preventiva: el checker tuvo un mal presentimiento.',
    ],
  },
  {
    id: 'clausuraSeguridad',
    stage: '*',
    name: 'Clausura de Seguridad',
    difficulty: 1,
    causes: { burocracia: 1 },
    culprits: ['seguridad'],
    lines: [
      'Seguridad e Higiene clausuró la máquina: falta un cartel.',
      'Clausura por "guarda con mirada sospechosa".',
      'Seguridad paró todo para sacar fotos al matafuegos.',
    ],
  },
];
