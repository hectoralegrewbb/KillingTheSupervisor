// Figuras animadas de la pantalla de carga (pixel art por código): engranajes
// con chispas, llave ajustando una tuerca, cinta con caja y mate humeante.
// Se alternan durante la espera para que no sea monótona.

export const loaderFigureIds = ['gears', 'wrench', 'belt', 'mate'];

const outline = '#16161d';

function canvasTexture(scene, key, width, height) {
  if (scene.textures.exists(key)) return null;
  return scene.textures.createCanvas(key, width, height);
}

// Engranaje pixel: dientes por sectores, contorno, luz arriba a la izquierda y buje.
function makeGear(scene, key, { outer, inner, teeth, hole, fill, light, dark }) {
  const size = outer * 2 + 2;
  const texture = canvasTexture(scene, key, size, size);
  if (!texture) return;
  const context = texture.getContext();
  const center = size / 2;
  const inside = (x, y) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return false;
    const dx = x + 0.5 - center;
    const dy = y + 0.5 - center;
    const radius = Math.hypot(dx, dy);
    if (radius < hole) return false;
    const angle = (Math.atan2(dy, dx) + Math.PI * 2) % (Math.PI * 2);
    const sector = (angle / (Math.PI * 2)) * teeth;
    return radius <= (sector - Math.floor(sector) < 0.5 ? outer : inner);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      const dx = x + 0.5 - center;
      const dy = y + 0.5 - center;
      const radius = Math.hypot(dx, dy);
      let color = fill;
      if (edge) color = outline;
      else if (radius < hole + 2) color = dark;
      else if (dx + dy < -outer * 0.45) color = light;
      else if (dx + dy > outer * 0.6) color = dark;
      context.fillStyle = color;
      context.fillRect(x, y, 1, 1);
    }
  }
  texture.refresh();
}

function paintRows(scene, key, rows, colors) {
  const texture = canvasTexture(scene, key, rows[0].length, rows.length);
  if (!texture) return;
  const context = texture.getContext();
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (!colors[char]) return;
      context.fillStyle = colors[char];
      context.fillRect(x, y, 1, 1);
    });
  });
  texture.refresh();
}

export function generateLoaderTextures(scene) {
  makeGear(scene, 'loaderGearBig', { outer: 15, inner: 12, teeth: 10, hole: 4, fill: '#7f8aa3', light: '#b8c0d0', dark: '#4b5470' });
  makeGear(scene, 'loaderGearSmall', { outer: 10, inner: 8, teeth: 7, hole: 3, fill: '#f2c230', light: '#ffe08a', dark: '#9c7a14' });
  paintRows(scene, 'loaderWrench', [
    '..OOO.............',
    '.OAAAO............',
    'OAA.AAOOOOOOOOOOO.',
    'OA...AALLLLLLLLLAO',
    'OAA.AAOOOOOOOOOOO.',
    '.OAAAO............',
    '..OOO.............',
  ], { O: outline, A: '#9aa3b8', L: '#c9d0dc' });
  paintRows(scene, 'loaderNut', [
    '..OOOO..',
    '.ONNNNO.',
    'ONND.NNO',
    'OND..DNO',
    'OND..DNO',
    'ONND.NNO',
    '.ONNNNO.',
    '..OOOO..',
  ], { O: outline, N: '#f28c28', D: '#a85a12' });
  paintRows(scene, 'loaderMate', [
    '........OO..',
    '.......OSO..',
    '......OSO...',
    '..OOOOSOOO..',
    '.OGGGSGGGGO.',
    'OBGGGGGGGGBO',
    'OBBBBBBBBBBO',
    'OBBLBBBBBBBO',
    'OBBLBBBBBBBO',
    'OBBBBBBBBBBO',
    '.OBBBBBBBBO.',
    '..OBBBBBBO..',
    '...OOOOOO...',
  ], { O: outline, S: '#c9d0dc', G: '#3ecf6e', B: '#8a5a33', L: '#b07a4a' });
}

function spawnDrift(scene, container, { key, x, y, dx, dy, duration, scale = 1 }) {
  const piece = scene.add.image(x, y, key).setScale(scale);
  container.add(piece);
  scene.tweens.add({ targets: piece, x: x + dx, y: y + dy, alpha: 0, duration, onComplete: () => piece.destroy() });
}

const figureBuilders = {
  gears(scene, container) {
    const big = scene.add.image(-7, 2, 'loaderGearBig');
    const small = scene.add.image(13, -9, 'loaderGearSmall');
    container.add([big, small]);
    // Un diente de la rueda grande enfrenta un hueco de la chica.
    const contact = Math.atan2(-11, 20);
    big.rotation = contact - Math.PI / 20;
    small.rotation = contact + Math.PI - 1.5 * Math.PI / 7;
    let sparkTimer = 0;
    return (seconds) => {
      big.rotation += seconds * 1.7;
      small.rotation -= seconds * 1.7 * (10 / 7);
      sparkTimer -= seconds;
      if (sparkTimer <= 0) {
        sparkTimer = 0.1;
        spawnDrift(scene, container, { key: 'spark', x: 4, y: -5, dx: Phaser.Math.Between(-9, 12), dy: Phaser.Math.Between(-14, -4), duration: 360, scale: 0.5 });
      }
    };
  },
  wrench(scene, container) {
    const nut = scene.add.image(0, 2, 'loaderNut');
    const wrench = scene.add.image(0, 2, 'loaderWrench').setOrigin(3.5 / 18, 0.5);
    container.add([nut, wrench]);
    wrench.setAngle(-55);
    scene.tweens.add({
      targets: wrench,
      angle: 15,
      duration: 380,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      onYoyo: () => spawnDrift(scene, container, { key: 'spark', x: 12, y: 0, dx: 6, dy: -8, duration: 260, scale: 0.5 }),
    });
    return (seconds) => {
      nut.rotation = wrench.rotation;
    };
  },
  belt(scene, container) {
    const belt = scene.add.tileSprite(0, 6, 36, 6, 'belt');
    const box = scene.add.container(-12, -1);
    box.add([
      scene.add.rectangle(0, 0, 10, 8, 0xc18a50).setStrokeStyle(1, 0x16161d),
      scene.add.rectangle(0, -2, 2, 4, 0xffda94),
      scene.add.rectangle(-2, 2, 4, 1, 0xffefcc),
    ]);
    container.add([belt, box]);
    return (seconds) => {
      const travel = Math.min(seconds * 26, 12 - box.x);
      belt.tilePositionX -= travel;
      box.x += travel;
    };
  },
  mate(scene, container) {
    const mate = scene.add.image(0, 3, 'loaderMate');
    container.add(mate);
    scene.tweens.add({ targets: mate, angle: { from: -6, to: 6 }, duration: 460, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    let puffTimer = 0;
    return (seconds) => {
      puffTimer -= seconds;
      if (puffTimer <= 0) {
        puffTimer = 0.22;
        spawnDrift(scene, container, { key: 'puff', x: Phaser.Math.Between(-2, 3), y: -6, dx: Phaser.Math.Between(-4, 4), dy: -12, duration: 700, scale: 0.5 });
      }
    };
  },
};

// Devuelve { container, update(segundos), destroy() } centrado en (x, y).
export function createLoaderFigure(scene, id, x, y, scale = 3) {
  const container = scene.add.container(Math.round(x), Math.round(y)).setScale(scale);
  const update = figureBuilders[id](scene, container);
  return {
    container,
    update,
    destroy() {
      scene.tweens.killTweensOf(container.list);
      container.destroy();
    },
  };
}
