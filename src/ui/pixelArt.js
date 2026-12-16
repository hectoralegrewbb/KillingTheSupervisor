// Texturas pixel art generadas por código (placeholder reemplazable por sprites
// finales manteniendo las mismas keys). Personajes: template 12x16 con paletas
// por rol, 2 frames de caminata y contorno automático.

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
};

export const characterSize = { width: 14, height: 18 };

function buildCharacterGrid(definition, frameIndex) {
  const rows = [
    ...headShapes[definition.head],
    ...faceRows[definition.face],
    ...torsoRows,
    ...legFrames[frameIndex],
  ].map((row) => row.split(''));
  for (const [col, row, key] of bodyStyles[definition.body]) rows[row][col] = key;
  for (const [col, row, key] of accessories[definition.accessory]) rows[row][col] = key;
  return rows;
}

function hexToRgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function paintGrid(imageData, grid, colors, offsetX, offsetY) {
  const { data, width } = imageData;
  grid.forEach((row, y) => {
    row.forEach((key, x) => {
      const color = colors[key];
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

function generateCharacters(scene) {
  const { width, height } = characterSize;
  for (const [key, definition] of Object.entries(characterDefs)) {
    const texture = createCanvasTexture(scene, `char_${key}`, width * 2, height);
    const context = texture.getContext();
    const imageData = context.createImageData(width * 2, height);
    for (let frame = 0; frame < 2; frame++) {
      paintGrid(imageData, buildCharacterGrid(definition, frame), definition.colors, frame * width + 1, 1);
      addOutline(imageData, frame * width, 0, width, height);
    }
    context.putImageData(imageData, 0, 0);
    texture.add(0, 0, 0, 0, width, height);
    texture.add(1, 0, width, 0, width, height);
    texture.refresh();
  }
}

// ---------- Máquinas (dibujadas con rectángulos) ----------

const machinePainters = {
  amasado: (rect) => {
    rect(2, 9, 26, 12, 0x8a94a6);
    rect(2, 9, 26, 1, 0xb4bccb);
    rect(2, 20, 26, 1, 0x5f6778);
    rect(4, 3, 14, 7, 0xc0c7d1);
    rect(4, 3, 14, 1, 0x7b8494);
    rect(6, 4, 10, 3, 0xf0d9a8);
    rect(18, 1, 3, 9, 0x5f6778);
    rect(10, 1, 9, 2, 0x5f6778);
    rect(10, 3, 2, 3, 0x5f6778);
    rect(21, 11, 6, 6, 0x3b4252);
    rect(22, 12, 2, 2, 0x3ecf6e);
    rect(25, 12, 1, 1, 0xe5484d);
    rect(22, 15, 4, 1, 0x4aa3df);
  },
  horno: (rect) => {
    rect(1, 6, 42, 15, 0x9b4a2f);
    rect(1, 6, 42, 2, 0xc0623f);
    rect(1, 19, 42, 2, 0x5e2c1c);
    rect(4, 10, 36, 5, 0x2b1a12);
    rect(5, 11, 34, 3, 0xff9f1a);
    rect(8, 11, 4, 1, 0xffe08a);
    rect(20, 12, 6, 1, 0xffe08a);
    rect(31, 11, 4, 1, 0xffe08a);
    rect(6, 0, 4, 6, 0x5f6778);
    rect(5, 0, 6, 1, 0x3b4252);
    rect(35, 16, 6, 3, 0x3b4252);
    rect(36, 17, 2, 1, 0x3ecf6e);
    for (let x = 3; x < 42; x += 6) rect(x, 7, 1, 1, 0x5e2c1c);
  },
  encremado: (rect) => {
    rect(2, 10, 26, 11, 0xd8d2c4);
    rect(2, 10, 26, 1, 0xf2eee4);
    rect(2, 17, 26, 1, 0xf2c230);
    rect(6, 1, 18, 2, 0xb8b0a0);
    rect(7, 1, 16, 1, 0xfff3c4);
    rect(7, 3, 16, 2, 0xb8b0a0);
    rect(8, 5, 14, 2, 0xa59d8d);
    rect(10, 7, 10, 3, 0xa59d8d);
    rect(13, 10, 4, 3, 0x7b8494);
    rect(21, 12, 5, 4, 0x3b4252);
    rect(22, 13, 2, 1, 0x3ecf6e);
  },
  enfriado: (rect) => {
    rect(1, 5, 36, 16, 0x4a90c2);
    rect(1, 5, 36, 2, 0x7cc0ea);
    rect(1, 19, 36, 2, 0x2f6690);
    for (let i = 0; i < 5; i++) rect(4 + i * 5, 9, 3, 7, 0x2f6690);
    rect(31, 10, 1, 5, 0xffffff);
    rect(29, 12, 5, 1, 0xffffff);
    rect(30, 11, 1, 1, 0xffffff);
    rect(32, 11, 1, 1, 0xffffff);
    rect(30, 13, 1, 1, 0xffffff);
    rect(32, 13, 1, 1, 0xffffff);
    rect(8, 1, 10, 4, 0x5f6778);
    rect(9, 2, 8, 2, 0x3b4252);
  },
  envasado: (rect) => {
    rect(2, 8, 26, 13, 0xa7b1c2);
    rect(2, 8, 26, 1, 0xd0d6e0);
    rect(2, 20, 26, 1, 0x6b7586);
    rect(5, 1, 12, 7, 0xd8d8d8);
    rect(5, 4, 12, 1, 0xe5484d);
    rect(10, 3, 2, 3, 0x7b8494);
    rect(20, 10, 6, 4, 0x1b1b26);
    rect(21, 11, 4, 1, 0x3ecf6e);
    rect(21, 12, 2, 1, 0x3ecf6e);
    rect(23, 16, 4, 3, 0x7b8494);
  },
  empaque: (rect) => {
    rect(1, 10, 30, 11, 0x6b7a8f);
    rect(1, 10, 30, 1, 0x92a0b4);
    rect(1, 20, 30, 1, 0x4a5568);
    rect(3, 2, 10, 8, 0xc49a6c);
    rect(3, 5, 10, 1, 0xe8d5a8);
    rect(14, 4, 8, 6, 0xb5875a);
    rect(14, 6, 8, 1, 0xe8d5a8);
    rect(24, 1, 2, 9, 0xf2c230);
    rect(20, 1, 6, 2, 0xf2c230);
    rect(20, 3, 2, 2, 0x3b4252);
    rect(26, 13, 3, 3, 0x3b4252);
    rect(27, 14, 1, 1, 0x3ecf6e);
  },
};

// Silo suelto (para el combate; en el mapa se dibuja con altura variable).
machinePainters.silos = (rect) => {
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
};

export const machineTextureSize = {
  silos: { width: 26, height: 38 },
  amasado: { width: 32, height: 24 },
  horno: { width: 46, height: 24 },
  encremado: { width: 32, height: 24 },
  enfriado: { width: 40, height: 24 },
  envasado: { width: 32, height: 24 },
  empaque: { width: 34, height: 24 },
};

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

function generateMachines(scene) {
  for (const [stageId, painter] of Object.entries(machinePainters)) {
    const size = machineTextureSize[stageId];
    // Se dibuja con 1px de margen para que entre el contorno.
    paintWithRects(scene, `machine_${stageId}`, size.width, size.height, (rect) => painter((x, y, w, h, c) => rect(x + 1, y + 1, w, h, c)));
  }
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
  generateMachines(scene);
  generateMisc(scene);
}
