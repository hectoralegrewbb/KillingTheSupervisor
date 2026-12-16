// Paleta y estilos de texto. Todo pixel: Press Start 2P para títulos/etiquetas
// (múltiplos de 8px) y VT323 para texto corrido (16/20px). El tamaño de pantalla
// es variable: se lee de scene.scale (ver ui/screen.js).

export const palette = {
  bg: 0x14161f,
  bgDeep: 0x0b0c12,
  panel: 0x1f2333,
  panelLight: 0x2a2f45,
  border: 0x4b5470,
  borderLight: 0x7f8aa3,
  yellow: 0xf2c230,
  yellowDark: 0x9c7a14,
  text: 0xf0f0e8,
  muted: 0x9aa3b8,
  dim: 0x5d6680,
  red: 0xe5484d,
  redDark: 0x8e2226,
  amber: 0xf59e0b,
  green: 0x3ecf6e,
  greenDark: 0x1f7a3d,
  blue: 0x4aa3df,
  purple: 0xa855f7,
  orange: 0xf28c28,
  floor: 0x2c303c,
  floorDark: 0x252833,
  floorLine: 0x343947,
  aisle: 0x363b49,
};

export const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;

export const fonts = {
  title: 'PressStart, monospace',
  body: 'VT323, monospace',
};

const textKinds = {
  title: { fontFamily: fonts.title, fontSize: '16px', color: css(palette.yellow) },
  label: { fontFamily: fonts.title, fontSize: '8px', color: css(palette.text) },
  body: { fontFamily: fonts.body, fontSize: '16px', color: css(palette.text) },
  bodyLarge: { fontFamily: fonts.body, fontSize: '20px', color: css(palette.text) },
  huge: { fontFamily: fonts.title, fontSize: '32px', color: css(palette.yellow) },
};

export function textStyle(kind = 'body', overrides = {}) {
  return { ...textKinds[kind], ...overrides };
}

export const stateColors = {
  running: palette.green,
  stopped: palette.amber,
  broken: palette.purple,
};

export const stateLabels = {
  running: 'ANDANDO',
  stopped: 'PARADA',
  broken: 'ROTA',
};
