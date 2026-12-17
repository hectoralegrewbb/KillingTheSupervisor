// Texturas pixel art generadas por código (placeholder reemplazable por sprites
// finales manteniendo las mismas keys). Personajes: template 12x16 con paletas
// por rol, poses por estado y contorno automático.

const outlineColor = [22, 22, 29];

const headShapes = {
  helmet: ['....HHHH....', '...HHHHHH...', '..HHHHHHHH..'],
  cofia: ['....HHHH....', '...HHHHHH...', '...HHHHHH...'],
  cap: ['....HHHH....', '...HHHHHH...', '...HHHHHHHH.'],
  hair: ['....HHHH....', '...HHHHHH...', '...HSSSSH...'],
};

const faceRows = {
  smile: ['...SSSSSS...', '...SESSES...', '...SSSSSS...', '....SMMS....'],
  mustache: ['...SSSSSS...', '...SESSES...', '...SSSSSS...', '...SMMMMS...'],
  serious: ['...SSSSSS...', '...SESSES...', '...SSSSSS...', '....SSSS....'],
};

const torsoRows = ['..CCCCCCCC..', '.CCCCCCCCCC.', '.SCCCCCCCCS.', '.SCCCCCCCCS.', '...PPPPPP...'];

const legFrames = [
  ['...PP..PP...', '...PP..PP...', '...BB..BB...', '..BBB..BBB..'],
  ['..PP....PP..', '..PP....PP..', '..BB....BB..', '.BBB....BBB.'],
];

// Overlays de cuerpo: lista de [col, fila, clave de color].
const bodyStyles = {
  suspenders: [[4, 7, 'V'], [7, 7, 'V'], [4, 8, 'V'], [7, 8, 'V'], [4, 9, 'V'], [7, 9, 'V'], [4, 10, 'V'], [7, 10, 'V']],
  tie: [[5, 7, 'V'], [6, 7, 'V'], [5, 8, 'V'], [6, 8, 'V'], [5, 9, 'V'], [6, 9, 'V'], [5, 10, 'V']],
  vest: [[2, 7, 'V'], [3, 7, 'V'], [8, 7, 'V'], [9, 7, 'V'], [2, 8, 'V'], [3, 8, 'V'], [8, 8, 'V'], [9, 8, 'V'], [2, 9, 'W'], [3, 9, 'W'], [4, 9, 'W'], [5, 9, 'W'], [6, 9, 'W'], [7, 9, 'W'], [8, 9, 'W'], [9, 9, 'W'], [2, 10, 'V'], [3, 10, 'V'], [8, 10, 'V'], [9, 10, 'V']],
  coat: [[3, 8, 'V'], [2, 11, 'C'], [3, 11, 'C'], [4, 11, 'C'], [5, 11, 'C'], [6, 11, 'C'], [7, 11, 'C'], [8, 11, 'C'], [9, 11, 'C'], [5, 9, 'D'], [5, 10, 'D']],
  logo: [[5, 8, 'V'], [6, 8, 'V'], [5, 9, 'V']],
};

const accessories = {
  wrench: [[10, 6, 'A'], [11, 6, 'A'], [11, 7, 'A'], [11, 8, 'A'], [11, 9, 'A'], [11, 10, 'A']],
  clipboard: [[11, 7, 'A'], [11, 8, 'W'], [11, 9, 'W'], [11, 10, 'A']],
  magnifier: [[11, 6, 'W'], [10, 7, 'A'], [11, 7, 'W'], [11, 8, 'A'], [11, 9, 'A']],
  phone: [[11, 8, 'A'], [11, 9, 'A'], [11, 10, 'A']],
  none: [],
};

export const characterDefs = {
  tecnico: { head: 'helmet', face: 'smile', body: 'suspenders', accessory: 'wrench', colors: { H: 0xf28c28, S: 0xe0ac69, E: 0x1b1b26, M: 0x9c5a3c, C: 0x2f5d9e, V: 0xffd23f, P: 0x24467a, B: 0x3b2f2f, A: 0xc3ccd8 } },
  operario: { head: 'cofia', face: 'mustache', body: 'suspenders', accessory: 'none', colors: { H: 0xf4f4f4, S: 0xc68642, E: 0x1b1b26, M: 0x3b2a20, C: 0xe6e6e6, V: 0x7fb3d5, P: 0xcfd6dd, B: 0x5a5a66 } },
  pasante: { head: 'hair', face: 'smile', body: 'logo', accessory: 'phone', colors: { H: 0x6b4f3a, S: 0xf1c27d, E: 0x1b1b26, M: 0xb5654a, C: 0x8ed081, V: 0xffffff, P: 0x3d4f7a, B: 0xe5484d, A: 0x333344 } },
  supervisor: { head: 'cap', face: 'serious', body: 'tie', accessory: 'clipboard', colors: { H: 0x3a6fd8, S: 0xe0ac69, E: 0x1b1b26, M: 0x9c5a3c, C: 0xa8d0ff, V: 0xc0392b, P: 0x2c3e50, B: 0x222222, A: 0x8b5a2b, W: 0xf4f4f4 } },
  calidad: { head: 'cofia', face: 'serious', body: 'coat', accessory: 'magnifier', colors: { H: 0xf4f4f4, S: 0x8d5524, E: 0x1b1b26, M: 0x5a3220, C: 0xffffff, V: 0x3fa34d, P: 0xd9dde3, B: 0x5a5a66, A: 0x3fa34d, W: 0xa0e0ff, D: 0xc8ccd4 } },
  seguridad: { head: 'helmet', face: 'serious', body: 'vest', accessory: 'none', colors: { H: 0x2ecc71, S: 0xf1c27d, E: 0x1b1b26, M: 0x9c5a3c, C: 0x7f8c8d, V: 0xff7f11, P: 0x34495e, B: 0x222222, W: 0xfff2a8 } },
  jefe: { head: 'hair', face: 'serious', body: 'tie', accessory: 'phone', colors: { H: 0xbdbdbd, S: 0xf1c27d, E: 0x1b1b26, M: 0x9c5a3c, C: 0x2c2c3a, V: 0xc0392b, P: 0x2c2c3a, B: 0x111111, A: 0x111111 } },
  medioOficial: { head: 'cap', face: 'smile', body: 'vest', accessory: 'wrench', colors: { H: 0xf28c28, S: 0xf1c27d, E: 0x1b1b26, M: 0x9c5a3c, C: 0x3f4654, V: 0xff7f11, P: 0x2c3e50, B: 0x3b2f2f, A: 0xc3ccd8, W: 0xfff2a8 } },
};

export const characterSize = { width: 14, height: 18 };

function buildCharacterGrid(definition, frameIndex) {
  const rows = [
    ...headShapes[definition.head],
    ...faceRows[definition.face],
    ...torsoRows,
    ...legFrames[frameIndex === 1 ? 1 : 0],
  ].map((row) => row.split(''));
  for (const [col, row, key] of bodyStyles[definition.body]) rows[row][col] = key;
  for (const [col, row, key] of accessories[definition.accessory]) rows[row][col] = key;
  // Las poses reutilizan la ropa, la cara y los accesorios elegidos.
  if (frameIndex === 2) rows[4] = [...'...SSSSSS...'];
  if (frameIndex === 3 || frameIndex === 4) {
    rows[14] = [...(frameIndex === 3 ? '..BB...PP...' : '...PP...BB..')];
    rows[15] = [...(frameIndex === 3 ? '......BBB...' : '..BBB.......')];
    rows[9][frameIndex === 3 ? 0 : 2] = 'S';
  }
  if (frameIndex >= 5) {
    for (let y = 6; y <= 10; y++) rows[y][11] = '.';
    if (frameIndex === 5) { // herramienta en contacto
      rows[8][10] = rows[8][11] = 'S';
      for (let y = 5; y <= 9; y++) rows[y][11] = 'A';
      rows[5][10] = 'A';
      rows.splice(12, 2);
      rows.unshift([... '............'], [... '............']);
    } else if (frameIndex === 6) { // señalar
      rows[7][10] = rows[7][11] = 'S';
      rows[6][11] = 'S';
      rows[6][5] = 'M';
    } else if (frameIndex === 7) { // retroceso
      rows[4] = [...'...SEESSES..'];
      rows[6] = [...'....SMMS....'];
      for (let y = 0; y < 8; y++) { rows[y].shift(); rows[y].push('.'); }
    } else if (frameIndex === 8) { // celebración
      for (let y = 4; y < 9; y++) rows[y][1] = rows[y][10] = 'S';
      rows[6] = [...'.S..SMMS..S.'];
    } else if (frameIndex === 9) { // mate
      rows[7][8] = rows[7][9] = rows[8][9] = 'B';
      rows[6][7] = 'W';
      rows[9][9] = 'S';
    } else if (frameIndex === 10) { // cansancio
      rows[4] = [...'...SSSSSS...'];
      rows.splice(10, 4);
      for (let i = 0; i < 4; i++) rows.unshift([... '............']);
    } else if (frameIndex === 11) { // consultar planilla o teléfono
      for (let y = 7; y < 10; y++) rows[y][8] = rows[y][9] = 'W';
      rows[9][7] = rows[9][10] = 'S';
    }
  }
  return rows;
}

function hexToRgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function paintGrid(imageData, grid, colors, offsetX, offsetY) {
  const { data, width } = imageData;
  grid.forEach((row, y) => {
    row.forEach((key, x) => {
      const color = colors[key] ?? ({ A: 0xc4cbd4, W: 0xf4f4f4, M: 0x713c30 })[key];
      if (key === '.' || color === undefined) return;
      const [r, g, b] = hexToRgb(color);
      const index = ((offsetY + y) * width + offsetX + x) * 4;
      data[index] = r;
      data[index + 1] = g;
      data[index + 2] = b;
      data[index + 3] = 255;
    });
  });
}

// Contorno de 1px alrededor de todo lo opaco dentro de un rectángulo.
function addOutline(imageData, rectX, rectY, rectWidth, rectHeight) {
  const { data, width } = imageData;
  const isOpaque = (x, y) => {
    if (x < rectX || y < rectY || x >= rectX + rectWidth || y >= rectY + rectHeight) return false;
    return data[(y * width + x) * 4 + 3] > 0;
  };
  const outline = [];
  for (let y = rectY; y < rectY + rectHeight; y++) {
    for (let x = rectX; x < rectX + rectWidth; x++) {
      if (isOpaque(x, y)) continue;
      if (isOpaque(x - 1, y) || isOpaque(x + 1, y) || isOpaque(x, y - 1) || isOpaque(x, y + 1)) outline.push([x, y]);
    }
  }
  for (const [x, y] of outline) {
    const index = (y * width + x) * 4;
    [data[index], data[index + 1], data[index + 2]] = outlineColor;
    data[index + 3] = 255;
  }
}

function createCanvasTexture(scene, key, width, height) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  return scene.textures.createCanvas(key, width, height);
}

// Textura de personaje con poses a partir de una definición.
export function generateCharacterTexture(scene, key, definition) {
  const { width, height } = characterSize;
  const texture = createCanvasTexture(scene, key, width * 12, height);
  const context = texture.getContext();
  const imageData = context.createImageData(width * 12, height);
  for (let frame = 0; frame < 12; frame++) {
    paintGrid(imageData, buildCharacterGrid(definition, frame), definition.colors, frame * width + 1, 1);
    addOutline(imageData, frame * width, 0, width, height);
  }
  context.putImageData(imageData, 0, 0);
  for (let frame = 0; frame < 12; frame++) texture.add(frame, 0, frame * width, 0, width, height);
  texture.refresh();
}

function generateCharacters(scene) {
  for (const [key, definition] of Object.entries(characterDefs)) generateCharacterTexture(scene, `char_${key}`, definition);
}

// ---------- Técnico del jugador (apariencia elegida en la creación) ----------

export const playerTextureKey = 'char_player';

const accessoryColors = {
  wrench: { A: 0xc3ccd8 },
  phone: { A: 0x333344 },
  clipboard: { A: 0x8b5a2b, W: 0xf4f4f4 },
  magnifier: { A: 0x3f4654, W: 0xa0e0ff },
  none: {},
};

const darken = (hex, factor) => {
  const [r, g, b] = hexToRgb(hex);
  return (Math.round(r * factor) << 16) | (Math.round(g * factor) << 8) | Math.round(b * factor);
};

export function playerCharacterDef(appearance, options) {
  const find = (key, id) => options[key].find((option) => option.id === id) ?? options[key][0];
  const skin = find('skin', appearance.skin).color;
  const uniform = find('uniform', appearance.uniform);
  const headwear = find('headwear', appearance.headwear).id;
  const hat = headwear === 'cofia' ? 0xf4f4f4 : find('hatColor', appearance.hatColor).color;
  const face = find('face', appearance.face).id;
  const accessory = find('accessory', appearance.accessory).id;
  return {
    head: headwear,
    face,
    body: 'suspenders',
    accessory,
    colors: {
      H: hat,
      S: skin,
      E: 0x1b1b26,
      M: face === 'mustache' ? 0x3b2a20 : darken(skin, 0.62),
      C: uniform.color,
      V: find('accent', appearance.accent).color,
      P: uniform.pants,
      B: 0x3b2f2f,
      ...accessoryColors[accessory],
    },
  };
}

// Regenera la textura del jugador (se llama al crear, al cambiar la apariencia y al fichar).
export function generatePlayerTexture(scene, appearance, options, key = playerTextureKey) {
  generateCharacterTexture(scene, key, playerCharacterDef(appearance, options));
  return key;
}

// ---------- Helpers de pintado ----------

function paintWithRects(scene, key, width, height, painter, { outline = true } = {}) {
  const texture = createCanvasTexture(scene, key, width, height);
  const context = texture.getContext();
  const imageData = context.createImageData(width, height);
  const rect = (x, y, rectWidth, rectHeight, color, alpha = 255) => {
    const [r, g, b] = hexToRgb(color);
    for (let py = y; py < y + rectHeight; py++) {
      for (let px = x; px < x + rectWidth; px++) {
        if (px < 0 || py < 0 || px >= width || py >= height) continue;
        const index = (py * width + px) * 4;
        imageData.data[index] = r;
        imageData.data[index + 1] = g;
        imageData.data[index + 2] = b;
        imageData.data[index + 3] = alpha;
      }
    }
  };
  painter(rect);
  if (outline) addOutline(imageData, 0, 0, width, height);
  context.putImageData(imageData, 0, 0);
  texture.refresh();
}

// ---------- Máquinas modulares (tiles de 16x24) ----------
// Cada máquina se arma con módulos: cabeza + N cuerpos + cola ("single" si es 1).
// El cuerpo se pinta a todo el ancho para que no haya costura entre módulos; la
// cabeza deja libre la columna 0 y la cola la 15, así el contorno cierra solo los extremos.

export const moduleSize = { width: 16, height: 24 };
const moduleParts = ['head', 'body', 'tail', 'single'];
const partRanges = { head: [1, 16], body: [0, 16], tail: [0, 15], single: [1, 15] };
const isLeftEnd = (part) => part === 'head' || part === 'single';
const isRightEnd = (part) => part === 'tail' || part === 'single';

export function machinePartsFor(modules, maxShown = Infinity) {
  if (modules <= 1) return ['single'];
  const bodies = Math.max(0, Math.min(modules - 2, maxShown - 2));
  return ['head', ...Array(bodies).fill('body'), 'tail'];
}

function shell(rect, x0, x1, { top, bottom, base, light, dark }) {
  rect(x0, top, x1 - x0, bottom - top + 1, base);
  rect(x0, top, x1 - x0, 1, light);
  rect(x0, bottom, x1 - x0, 1, dark);
  for (let x = x0 + 2; x < x1 - 1; x += 8) rect(x, bottom + 1, 2, 2, 0x3b4252);
}

function panelLight(rect, x, y) {
  rect(x, y, 5, 4, 0x3b4252);
  rect(x + 1, y + 1, 2, 1, 0x3ecf6e);
  rect(x + 4, y + 1, 1, 1, 0xe5484d);
}

function box(rect, x, y, width, height, color) {
  rect(x, y, width, height, color);
  rect(x, y + Math.floor(height / 2), width, 1, 0xe8d5a8);
}

const modulePainters = {
  amasado(rect, part, x0, x1) {
    shell(rect, x0, x1, { top: 10, bottom: 20, base: 0x8a94a6, light: 0xb4bccb, dark: 0x5f6778 });
    if (!isRightEnd(part) || part === 'single') {
      rect(x0 + 1, 3, 13, 7, 0xc0c7d1);
      rect(x0 + 1, 3, 13, 1, 0x7b8494);
      rect(x0 + 3, 4, 9, 3, 0xf0d9a8);
    }
    if (isRightEnd(part)) {
      rect(x1 - 5, 1, 3, 9, 0x5f6778);
      rect(x0, 1, x1 - 5 - x0, 2, 0x5f6778);
      rect(x0 + 1, 3, 2, 3, 0x5f6778);
      panelLight(rect, x1 - 7, 12);
    }
  },
  horno(rect, part, x0, x1) {
    shell(rect, x0, x1, { top: 6, bottom: 20, base: 0x9b4a2f, light: 0xc0623f, dark: 0x5e2c1c });
    rect(x0, 7, x1 - x0, 1, 0xc0623f);
    for (let x = x0 + 1; x < x1; x += 4) rect(x, 7, 1, 1, 0x5e2c1c);
    const windowStart = isLeftEnd(part) ? x0 + 3 : x0;
    const windowEnd = isRightEnd(part) ? x1 - 3 : x1;
    rect(windowStart, 10, windowEnd - windowStart, 5, 0x2b1a12);
    rect(windowStart, 11, windowEnd - windowStart, 3, 0xff9f1a);
    for (const [x, y] of [[4, 11], [11, 12]]) {
      const from = Math.max(windowStart, x);
      const to = Math.min(windowEnd, x + 3);
      if (to > from) rect(from, y, to - from, 1, 0xffe08a);
    }
    if (isLeftEnd(part)) {
      rect(x0 + 2, 0, 4, 6, 0x5f6778);
      rect(x0 + 1, 0, 6, 1, 0x3b4252);
    }
    if (isRightEnd(part)) panelLight(rect, x1 - 6, 15);
  },
  encremado(rect, part, x0, x1) {
    shell(rect, x0, x1, { top: 10, bottom: 20, base: 0xd8d2c4, light: 0xf2eee4, dark: 0xa59d8d });
    rect(x0, 17, x1 - x0, 1, 0xf2c230);
    if (isLeftEnd(part)) {
      rect(x0 + 1, 1, 12, 2, 0xb8b0a0);
      rect(x0 + 2, 1, 10, 1, 0xfff3c4);
      rect(x0 + 2, 3, 10, 3, 0xa59d8d);
      rect(x0 + 4, 6, 6, 4, 0xa59d8d);
    } else if (part === 'body') {
      rect(x0 + 4, 5, 8, 2, 0xb8b0a0);
      rect(x0 + 5, 5, 6, 1, 0xfff3c4);
      rect(x0 + 6, 7, 4, 3, 0xa59d8d);
    }
    if (isRightEnd(part)) panelLight(rect, x1 - 6, 12);
  },
  enfriado(rect, part, x0, x1) {
    shell(rect, x0, x1, { top: 7, bottom: 20, base: 0x4a90c2, light: 0x7cc0ea, dark: 0x2f6690 });
    rect(x0, 8, x1 - x0, 1, 0x7cc0ea);
    const ventMin = isLeftEnd(part) ? x0 + 3 : x0;
    const ventMax = isRightEnd(part) ? x1 - 9 : x1;
    for (const x of [2, 7, 12]) if (x >= ventMin && x + 2 <= ventMax) rect(x, 11, 2, 6, 0x2f6690);
    if (isLeftEnd(part)) {
      rect(x0 + 2, 2, 10, 5, 0x5f6778);
      rect(x0 + 3, 3, 8, 3, 0x3b4252);
      rect(x0 + 6, 3, 2, 3, 0x9aa3b8);
      rect(x0, 12, 2, 6, 0x1b3a52);
    }
    if (isRightEnd(part)) {
      rect(x1 - 6, 11, 1, 5, 0xffffff);
      rect(x1 - 8, 13, 5, 1, 0xffffff);
      for (const [dx, dy] of [[-7, 12], [-5, 12], [-7, 14], [-5, 14]]) rect(x1 + dx, dy, 1, 1, 0xffffff);
    }
  },
  envasado(rect, part, x0, x1) {
    shell(rect, x0, x1, { top: 8, bottom: 20, base: 0xa7b1c2, light: 0xd0d6e0, dark: 0x6b7586 });
    const jawStart = x0 + 2;
    const jawEnd = isRightEnd(part) ? x1 - 9 : x1 - 2;
    if (jawEnd - jawStart >= 4) {
      rect(jawStart, 11, jawEnd - jawStart, 5, 0x4a5568);
      rect(jawStart + 1, 12, 2, 3, 0xc0c7d1);
      if (jawEnd - jawStart >= 8) rect(jawEnd - 3, 12, 2, 3, 0xc0c7d1);
    }
    if (isLeftEnd(part)) {
      rect(x0 + 1, 1, 10, 7, 0xd8d8d8);
      rect(x0 + 1, 4, 10, 1, 0xe5484d);
      rect(x0 + 5, 3, 2, 3, 0x7b8494);
    }
    if (isRightEnd(part)) {
      rect(x1 - 7, 10, 6, 4, 0x1b1b26);
      rect(x1 - 6, 11, 4, 1, 0x3ecf6e);
      rect(x1 - 4, 16, 3, 3, 0x7b8494);
    }
  },
  empaque(rect, part, x0, x1) {
    shell(rect, x0, x1, { top: 11, bottom: 20, base: 0x6b7a8f, light: 0x92a0b4, dark: 0x4a5568 });
    if (part === 'body') box(rect, x0 + 3, 4, 10, 7, 0xc49a6c);
    if (part === 'head') {
      box(rect, x0 + 1, 5, 6, 6, 0xb5875a);
      box(rect, x0 + 7, 2, 7, 9, 0xc49a6c);
    }
    if (part === 'single') box(rect, x0 + 1, 5, 6, 6, 0xc49a6c);
    if (isRightEnd(part)) {
      rect(x1 - 3, 1, 2, 10, 0xf2c230);
      rect(x1 - 8, 1, 6, 2, 0xf2c230);
      rect(x1 - 8, 3, 2, 2, 0x3b4252);
      rect(x1 - 6, 14, 3, 3, 0x3b4252);
      rect(x1 - 5, 15, 1, 1, 0x3ecf6e);
    }
  },
};

function generateModules(scene) {
  for (const [stageId, painter] of Object.entries(modulePainters)) {
    for (const part of moduleParts) {
      const [x0, x1] = partRanges[part];
      paintWithRects(scene, `mod_${stageId}_${part}`, moduleSize.width, moduleSize.height, (rect) => painter(rect, part, x0, x1));
    }
  }
}

// Silo suelto para el combate (en el mapa se dibuja con altura variable).
function generateSiloTexture(scene) {
  paintWithRects(scene, 'machine_silos', 26, 38, (paint) => {
    const rect = (x, y, w, h, c) => paint(x + 1, y + 1, w, h, c);
    rect(4, 0, 16, 2, 0x9aa5b4);
    rect(2, 2, 20, 26, 0xc9d1dc);
    rect(4, 2, 3, 26, 0xe8edf3);
    rect(18, 2, 4, 26, 0x9aa5b4);
    rect(2, 10, 20, 1, 0x9aa5b4);
    rect(2, 18, 20, 1, 0x9aa5b4);
    rect(5, 28, 14, 3, 0xb4bcc8);
    rect(8, 31, 8, 2, 0x9aa5b4);
    rect(10, 33, 4, 2, 0x5f6778);
    rect(2, 28, 2, 7, 0x5f6778);
    rect(20, 28, 2, 7, 0x5f6778);
  });
}

function generateMisc(scene) {
  paintWithRects(scene, 'floorTile', 16, 16, (rect) => {
    rect(0, 0, 16, 16, 0x2c303c);
    rect(0, 15, 16, 1, 0x272a35);
    rect(15, 0, 1, 16, 0x272a35);
    rect(3, 4, 1, 1, 0x323644);
    rect(10, 9, 1, 1, 0x323644);
    rect(6, 12, 1, 1, 0x30343f);
  }, { outline: false });
  paintWithRects(scene, 'belt', 8, 6, (rect) => {
    rect(0, 0, 8, 6, 0x22252e);
    rect(0, 0, 8, 1, 0x5f6778);
    rect(0, 5, 8, 1, 0x5f6778);
    rect(1, 2, 2, 2, 0x3a3f4d);
    rect(5, 2, 2, 2, 0x3a3f4d);
  }, { outline: false });
  paintWithRects(scene, 'cookies', 14, 6, (rect) => {
    rect(5, 1, 4, 4, 0xffffff);
    rect(4, 2, 6, 2, 0xffffff);
    rect(6, 2, 1, 1, 0x9a9a9a);
    rect(8, 3, 1, 1, 0x9a9a9a);
  }, { outline: false });
  paintWithRects(scene, 'alarmIcon', 11, 11, (rect) => {
    rect(5, 1, 1, 1, 0xe5484d);
    rect(4, 2, 3, 2, 0xe5484d);
    rect(3, 4, 5, 2, 0xe5484d);
    rect(2, 6, 7, 2, 0xe5484d);
    rect(1, 8, 9, 2, 0xe5484d);
    rect(5, 3, 1, 3, 0xffffff);
    rect(5, 7, 1, 1, 0xffffff);
  });
  paintWithRects(scene, 'puff', 6, 6, (rect) => {
    rect(1, 0, 4, 6, 0xb8bfcc);
    rect(0, 1, 6, 4, 0xb8bfcc);
  }, { outline: false });
  paintWithRects(scene, 'spark', 2, 2, (rect) => rect(0, 0, 2, 2, 0xffe08a), { outline: false });
  paintWithRects(scene, 'oficioStain', 12, 8, (rect) => {
    rect(3, 1, 6, 1, 0xf2c230);
    rect(2, 2, 8, 2, 0xf2c230);
    rect(1, 4, 10, 2, 0xf2c230);
    rect(3, 2, 2, 1, 0xffe08a);
    rect(0, 6, 12, 1, 0x9c7a14);
  });
  paintWithRects(scene, 'pixel', 2, 2, (rect) => rect(0, 0, 2, 2, 0xffffff), { outline: false });
  paintWithRects(scene, 'hazard', 8, 4, (rect) => {
    rect(0, 0, 8, 4, 0x1b1b26);
    for (let y = 0; y < 4; y++) {
      for (let i = 0; i < 4; i++) rect((y + i) % 8, y, 1, 1, 0xf2c230);
    }
  }, { outline: false });
}

export function generateTextures(scene) {
  generateCharacters(scene);
  generateModules(scene);
  generateSiloTexture(scene);
  generateMisc(scene);
}
