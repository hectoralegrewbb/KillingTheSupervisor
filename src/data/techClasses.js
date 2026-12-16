// El técnico: atributos estilo Souls (en vez de destreza, Eléctrica), clases de
// arranque, opciones de apariencia y nombres con apodo.

export const attributes = {
  paciencia: { id: 'paciencia', label: 'Paciencia', short: 'PAC', color: 0x3ecf6e, hint: 'Paciencia máxima: aguantás más quejas.' },
  aguante: { id: 'aguante', label: 'Aguante', short: 'AGU', color: 0x4aa3df, hint: 'Más foco por ronda y paso más rápido.' },
  electrica: { id: 'electrica', label: 'Eléctrica', short: 'ELÉ', color: 0xf2c230, hint: 'Reparás mejor motores, variadores y resistencias.' },
  mecanica: { id: 'mecanica', label: 'Mecánica', short: 'MEC', color: 0xf28c28, hint: 'Reparás mejor cadenas, correas y transmisiones.' },
  fluidos: { id: 'fluidos', label: 'Fluidos', short: 'FLU', color: 0x6ed3ff, hint: 'Neumática, hidráulica, gas y frío.' },
  automatizacion: { id: 'automatizacion', label: 'Automatización', short: 'AUT', color: 0xa855f7, hint: 'PLC, sensores e instrumentos.' },
  labia: { id: 'labia', label: 'Labia', short: 'LAB', color: 0xe5484d, hint: 'Convencer, explicar y zafar de los papeles.' },
};

export const attributeOrder = ['paciencia', 'aguante', 'electrica', 'mecanica', 'fluidos', 'automatizacion', 'labia'];
export const domainAttributes = ['electrica', 'mecanica', 'fluidos', 'automatizacion'];

export const techClasses = {
  electricista: {
    id: 'electricista',
    label: 'ELECTRICISTA',
    blurb: 'Vive con el tester en la mano. Le tiene miedo a la grasa.',
    attributes: { paciencia: 5, aguante: 5, electrica: 9, mecanica: 4, fluidos: 4, automatizacion: 6, labia: 5 },
    items: { mate: 6, cinta: 3, facturas: 1 },
    look: { headwear: 'helmet', hatColor: 'amarillo', uniform: 'azul', accent: 'amarillo', face: 'smile', accessory: 'wrench' },
  },
  mecanico: {
    id: 'mecanico',
    label: 'MECÁNICO',
    blurb: 'Si no se arregla con un golpe, es eléctrico.',
    attributes: { paciencia: 6, aguante: 5, electrica: 4, mecanica: 9, fluidos: 6, automatizacion: 3, labia: 5 },
    items: { mate: 6, cinta: 2, facturas: 1 },
    look: { headwear: 'helmet', hatColor: 'naranja', uniform: 'gris', accent: 'rojo', face: 'mustache', accessory: 'wrench' },
  },
  automatista: {
    id: 'automatista',
    label: 'AUTOMATISTA',
    blurb: 'Habla en ladder y lleva la notebook a todos lados.',
    attributes: { paciencia: 5, aguante: 6, electrica: 6, mecanica: 3, fluidos: 4, automatizacion: 9, labia: 5 },
    items: { mate: 7, cinta: 2, facturas: 1 },
    look: { headwear: 'cap', hatColor: 'azul', uniform: 'azul', accent: 'blanco', face: 'serious', accessory: 'phone' },
  },
  todero: {
    id: 'todero',
    label: 'TODERO',
    blurb: 'Sabe un poco de todo y tiene verso para el resto.',
    attributes: { paciencia: 5, aguante: 5, electrica: 5, mecanica: 6, fluidos: 6, automatizacion: 5, labia: 6 },
    items: { mate: 6, cinta: 2, facturas: 2 },
    look: { headwear: 'helmet', hatColor: 'naranja', uniform: 'azul', accent: 'amarillo', face: 'smile', accessory: 'wrench' },
  },
  pasante: {
    id: 'pasante',
    label: 'PASANTE',
    blurb: 'Modo difícil. Ganas no le faltan. Todo lo demás, sí.',
    hard: true,
    attributes: { paciencia: 3, aguante: 3, electrica: 3, mecanica: 3, fluidos: 3, automatizacion: 3, labia: 6 },
    items: { mate: 4, cinta: 1, facturas: 3 },
    look: { headwear: 'cap', hatColor: 'verde', uniform: 'verde', accent: 'blanco', face: 'smile', accessory: 'phone' },
  },
};

export const classOrder = ['electricista', 'mecanico', 'automatista', 'todero', 'pasante'];

// Opciones de apariencia: cada una es una lista que se recorre con ◀ ▶.
export const appearanceOptions = {
  skin: [
    { id: 'clara', label: 'CLARA', color: 0xf1c27d },
    { id: 'triguena', label: 'TRIGUEÑA', color: 0xe0ac69 },
    { id: 'morena', label: 'MORENA', color: 0xc68642 },
    { id: 'oscura', label: 'OSCURA', color: 0x8d5524 },
    { id: 'palida', label: 'PÁLIDA', color: 0xffdbac },
  ],
  headwear: [
    { id: 'helmet', label: 'CASCO' },
    { id: 'cap', label: 'GORRA' },
    { id: 'cofia', label: 'COFIA' },
  ],
  hatColor: [
    { id: 'naranja', label: 'NARANJA', color: 0xf28c28 },
    { id: 'amarillo', label: 'AMARILLO', color: 0xf2c230 },
    { id: 'blanco', label: 'BLANCO', color: 0xf4f4f4 },
    { id: 'azul', label: 'AZUL', color: 0x3a6fd8 },
    { id: 'rojo', label: 'ROJO', color: 0xd94a4a },
    { id: 'verde', label: 'VERDE', color: 0x2ecc71 },
    { id: 'negro', label: 'NEGRO', color: 0x2c2c3a },
  ],
  uniform: [
    { id: 'azul', label: 'AZUL', color: 0x2f5d9e, pants: 0x24467a },
    { id: 'gris', label: 'GRIS', color: 0x6b7280, pants: 0x3f4654 },
    { id: 'verde', label: 'VERDE', color: 0x2f7a4f, pants: 0x1f5136 },
    { id: 'naranja', label: 'NARANJA', color: 0xd9771f, pants: 0x2c3e50 },
    { id: 'bordo', label: 'BORDÓ', color: 0x7a1f3d, pants: 0x3b1020 },
    { id: 'negro', label: 'NEGRO', color: 0x30323d, pants: 0x1c1d24 },
  ],
  accent: [
    { id: 'amarillo', label: 'AMARILLO', color: 0xffd23f },
    { id: 'rojo', label: 'ROJO', color: 0xe5484d },
    { id: 'blanco', label: 'BLANCO', color: 0xf4f4f4 },
    { id: 'fluo', label: 'VERDE FLÚO', color: 0x9dff5c },
  ],
  face: [
    { id: 'smile', label: 'CONTENTO' },
    { id: 'mustache', label: 'BIGOTE' },
    { id: 'serious', label: 'SERIO' },
  ],
  accessory: [
    { id: 'wrench', label: 'LLAVE' },
    { id: 'phone', label: 'CELULAR' },
    { id: 'clipboard', label: 'PLANILLA' },
    { id: 'magnifier', label: 'LUPA' },
    { id: 'none', label: 'NADA' },
  ],
};

export const appearanceOrder = ['skin', 'headwear', 'hatColor', 'uniform', 'accent', 'face', 'accessory'];

export const appearanceLabels = {
  skin: 'PIEL',
  headwear: 'CABEZA',
  hatColor: 'COLOR',
  uniform: 'ROPA',
  accent: 'TIRADORES',
  face: 'CARA',
  accessory: 'EN LA MANO',
};

export const namePools = {
  first: [
    'Hugo', 'Raúl', 'Mirta', 'Silvia', 'Claudio', 'Ramón', 'Norma', 'Sergio', 'Graciela', 'Walter',
    'Mónica', 'Daniel', 'Patricia', 'Rubén', 'Gladys', 'Marcelo', 'Andrea', 'Gustavo', 'Liliana', 'Pablo',
    'Carla', 'Diego', 'Vanesa', 'Fabián', 'Romina', 'Oscar', 'Susana', 'Néstor', 'Karina', 'Jorge',
  ],
  nicknames: [
    'El Chispa', 'Tornillo', 'Cable Pelado', 'Teflón', 'Fusible', 'La Llave', 'Multímetro', 'Bulón',
    'Cortocircuito', 'Grasita', 'Rulemán', 'Precinto', 'Varilla', 'Voltio', 'Chicharra', 'Termo',
    'Cuchilla', 'Ladder', 'Contactor', 'Seccionador', 'Arandela', 'Reset', 'Encoder', 'Manómetro',
  ],
};

export const maxNameLength = 22;
