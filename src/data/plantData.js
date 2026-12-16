// Datos de planta: etapas, máquinas, productos y nombres de empresa.

// Máquinas modulares: cada módulo mide 1 tile (16px). Rango [mín, máx] de módulos
// por etapa; el modo exprés achica el máximo con moduleScale (balance.js).
export const stageModules = {
  amasado: [2, 3],
  horno: [1, 10],
  encremado: [1, 3],
  enfriado: [2, 8],
  envasado: [1, 3],
  empaque: [1, 3],
};

// Largo de las cintas en tiles: entrada desde el silo, entre máquinas y salida a expedición.
export const conveyorTiles = {
  infeed: [1, 3],
  between: [1, 4],
  outfeed: [2, 4],
};

export const plantSizeClasses = [
  { maxLines: 3, label: 'CHICA' },
  { maxLines: 5, label: 'MEDIANA' },
  { maxLines: 8, label: 'GRANDE' },
  { maxLines: Infinity, label: 'GIGANTE' },
];

export const stages = {
  silos: {
    id: 'silos',
    label: 'Silos',
    short: 'SILOS',
    machineNames: ['Silo de harina', 'Silo de azúcar', 'Silo de harina 0000', 'Tolva de materia prima'],
  },
  amasado: {
    id: 'amasado',
    label: 'Amasado',
    short: 'AMASADO',
    machineNames: ['Amasadora', 'Mezcladora', 'Batidora planetaria'],
  },
  horno: {
    id: 'horno',
    label: 'Horno',
    short: 'HORNO',
    machineNames: ['Horno túnel', 'Horno de planchas', 'Horno a gas'],
  },
  encremado: {
    id: 'encremado',
    label: 'Encremado',
    short: 'CREMA',
    machineNames: ['Encremadora', 'Dosificadora', 'Rellenadora'],
  },
  enfriado: {
    id: 'enfriado',
    label: 'Enfriado',
    short: 'FRÍO',
    machineNames: ['Túnel de frío', 'Enfriador espiral'],
  },
  envasado: {
    id: 'envasado',
    label: 'Envasado',
    short: 'ENVASADO',
    machineNames: ['Flowpack', 'Envasadora vertical'],
  },
  empaque: {
    id: 'empaque',
    label: 'Empaque',
    short: 'EMPAQUE',
    machineNames: ['Encajonadora', 'Paletizador', 'Encintadora'],
  },
};

const simpleStages = ['amasado', 'horno', 'enfriado', 'envasado', 'empaque'];
const filledStages = ['amasado', 'horno', 'encremado', 'enfriado', 'envasado', 'empaque'];

// rate = paquetes por minuto con la línea andando.
export const products = [
  { id: 'galletitasAgua', name: 'Galletitas de agua', rate: 30, stages: simpleStages, color: 0xe8d6a8 },
  { id: 'galletitasDulces', name: 'Galletitas dulces', rate: 28, stages: simpleStages, color: 0xd9a066 },
  { id: 'bizcochitos', name: 'Bizcochitos de grasa', rate: 26, stages: simpleStages, color: 0xc8a165 },
  { id: 'budines', name: 'Budines', rate: 12, stages: simpleStages, color: 0x9b6b43 },
  { id: 'rellenas', name: 'Galletitas rellenas', rate: 24, stages: filledStages, color: 0x5b3a29 },
  { id: 'obleas', name: 'Obleas rellenas', rate: 22, stages: filledStages, color: 0xf0c987 },
  { id: 'alfajores', name: 'Alfajores', rate: 16, stages: filledStages, color: 0x6e4a2f },
  { id: 'pepas', name: 'Pepas de membrillo', rate: 22, stages: filledStages, color: 0xb5523b },
];

export const companyParts = {
  prefixes: ['Galletitas', 'Alimentos', 'Panificadora', 'Industrias', 'Fábrica de Galletas', 'Dulcería'],
  names: [
    'Don Tito',
    'La Chancha Feliz',
    'El Trigal Eterno',
    'Doña Pocha',
    'Hermanos Ruleta',
    'Santa Miga',
    'La Galleta Rebelde',
    'El Horno Loco',
    'Migas del Sur',
    'Don Cacho',
    'La Espiga Torcida',
    'Tío Bigote',
    'El Supervisor Ausente',
    'La Miga Sindical',
  ],
  suffixes: ['S.A.', 'S.R.L.', '& Hnos.', 'S.A.I.C.', 'Coop. Ltda.'],
  slogans: [
    'Desde 1974 sin preventivos',
    'Hacemos galletitas, no milagros',
    'ISO 9001 en trámite desde 2003',
    'Calidad que se nota (a veces)',
    'La galletita que te mira',
    'Si anda, no se toca',
    'Producimos más de lo que reparamos',
    'Orgullosamente atados con alambre',
  ],
};
