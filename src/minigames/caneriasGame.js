import { reducedMotion } from '../ui/screen.js';
// Cañerías (fluidos): girar los caños (toque = 90°) hasta llevar el aire del
// compresor al cilindro. El camino se genera al azar y el resto de las piezas
// confunde. Cuando conecta, el aire corre por el circuito.
import { palette, textStyle, css } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';
import { MinigameBase } from './minigameKit.js';

// Aberturas como bits: N=1, E=2, S=4, W=8. Rotar 90° horario: N→E→S→W→N.
const N = 1;
const E = 2;
const S = 4;
const W = 8;
const directions = [
  { bit: N, dx: 0, dy: -1, opposite: S },
  { bit: E, dx: 1, dy: 0, opposite: W },
  { bit: S, dx: 0, dy: 1, opposite: N },
  { bit: W, dx: -1, dy: 0, opposite: E },
];
const rotateMask = (mask, times = 1) => {
  let result = mask;
  for (let index = 0; index < times % 4; index++) result = ((result << 1) | (result >> 3)) & 15;
  return result;
};
const randomPiece = (rng) => (rng.next() < 0.5 ? N | S : N | E);

export class CaneriasGame extends MinigameBase {
  static id = 'canerias';
  static title = 'CAÑERÍAS';
  static instruction = 'Tocá los caños para girarlos y llevá el aire del compresor al cilindro.';

  static rounds() {
    return 1;
  }

  constructor(scene, options) {
    super(scene, options);
    const { area, difficulty, skill } = this;
    this.cols = difficulty === 1 ? 4 : 5;
    this.rows = difficulty === 3 ? 4 : 3;
    this.cell = Math.max(28, Math.min(48, Math.floor((area.width - 110) / this.cols), Math.floor((area.height - 56) / this.rows)));
    this.left = Math.round(area.x + (area.width - this.cell * this.cols) / 2);
    this.top = Math.round(area.y + 26 + (area.height - 56 - this.cell * this.rows) / 2);
    this.buildPuzzle();
    this.startTimer((10 + 2.5 * this.pathLength) * skill);
    this.graphics = this.keep(scene.add.graphics().setDepth(10));
    this.drawEnds();
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const zone = this.keep(scene.add.zone(this.left + col * this.cell, this.top + row * this.cell, this.cell, this.cell).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(12));
        zone.on('pointerup', () => this.rotate(col, row));
      }
    }
    this.redraw();
  }

  // Camino al azar de izquierda a derecha y piezas con rotación aleatoria.
  buildPuzzle() {
    const { cols, rows } = this;
    this.sourceRow = Math.floor(this.rng.next() * rows);
    this.targetRow = Math.floor(this.rng.next() * rows);
    const path = [];
    let row = this.sourceRow;
    for (let col = 0; col < cols; col++) {
      const goal = col === cols - 1 ? this.targetRow : Math.floor(this.rng.next() * rows);
      path.push({ col, row });
      while (row !== goal) {
        row += goal > row ? 1 : -1;
        path.push({ col, row });
      }
    }
    this.pathLength = path.length;
    this.path = path;
    this.masks = Array.from({ length: rows }, () => Array.from({ length: cols }, () => randomPiece(this.rng)));
    path.forEach((cell, index) => {
      const previous = path[index - 1];
      const next = path[index + 1];
      const from = previous ? directions.find((dir) => dir.dx === previous.col - cell.col && dir.dy === previous.row - cell.row).bit : W;
      const to = next ? directions.find((dir) => dir.dx === next.col - cell.col && dir.dy === next.row - cell.row).bit : E;
      this.masks[cell.row][cell.col] = from | to;
      cell.solution = from | to;
    });
    do {
      this.masks = this.masks.map((line) => line.map((mask) => rotateMask(mask, Math.floor(this.rng.next() * 4))));
    } while (this.connectedCells().solved);
  }

  connectedCells() {
    const { cols, rows, masks } = this;
    const reached = new Set();
    if (!(masks[this.sourceRow][0] & W)) return { reached, solved: false };
    const queue = [{ col: 0, row: this.sourceRow }];
    reached.add(`0,${this.sourceRow}`);
    while (queue.length) {
      const cell = queue.shift();
      for (const dir of directions) {
        if (!(masks[cell.row][cell.col] & dir.bit)) continue;
        const col = cell.col + dir.dx;
        const row = cell.row + dir.dy;
        if (col < 0 || row < 0 || col >= cols || row >= rows) continue;
        if (!(masks[row][col] & dir.opposite) || reached.has(`${col},${row}`)) continue;
        reached.add(`${col},${row}`);
        queue.push({ col, row });
      }
    }
    const solved = reached.has(`${cols - 1},${this.targetRow}`) && Boolean(masks[this.targetRow][cols - 1] & E);
    return { reached, solved };
  }

  drawEnds() {
    const scene = this.scene;
    const sourceY = this.top + this.sourceRow * this.cell + this.cell / 2;
    const targetY = this.top + this.targetRow * this.cell + this.cell / 2;
    const ends = this.keep(scene.add.graphics().setDepth(10));
    ends.fillStyle(palette.borderLight, 1);
    ends.fillRect(this.left - 34, sourceY - 12, 26, 24);
    ends.fillStyle(palette.blue, 1);
    ends.fillRect(this.left - 30, sourceY - 8, 18, 16);
    ends.fillStyle(palette.borderLight, 1);
    ends.fillRect(this.left + this.cols * this.cell + 8, targetY - 8, 30, 16);
    ends.fillRect(this.left + this.cols * this.cell + 38, targetY - 2, 8, 4);
    this.keep(scene.add.text(this.left - 21, sourceY + 16, 'AIRE', textStyle('label', { color: css(palette.blue) })).setOrigin(0.5, 0).setDepth(11));
    this.keep(scene.add.text(this.left + this.cols * this.cell + 23, targetY + 12, 'CIL', textStyle('label', { color: css(palette.muted) })).setOrigin(0.5, 0).setDepth(11));
  }

  redraw(solvedReached = null) {
    const graphics = this.graphics;
    graphics.clear();
    const { reached } = this.connectedCells();
    const half = this.cell / 2;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const x = this.left + col * this.cell;
        const y = this.top + row * this.cell;
        graphics.fillStyle(0x000000, 1);
        graphics.fillRect(x, y, this.cell, this.cell);
        graphics.fillStyle(palette.panel, 1);
        graphics.fillRect(x + 1, y + 1, this.cell - 2, this.cell - 2);
        const key = `${col},${row}`;
        const color = solvedReached?.has(key) ? palette.blue : reached.has(key) ? 0x7fb3d5 : palette.borderLight;
        const mask = this.masks[row][col];
        const pipe = Math.max(6, Math.round(this.cell * 0.22));
        const p = pipe / 2;
        // Cada abertura va del centro al borde del casillero, sin pasarse.
        const segments = directions.filter((dir) => mask & dir.bit).map((dir) => {
          if (dir.bit === N) return [x + half - p, y, pipe, half + p];
          if (dir.bit === S) return [x + half - p, y + half - p, pipe, half + p];
          if (dir.bit === E) return [x + half - p, y + half - p, half + p, pipe];
          return [x, y + half - p, half + p, pipe];
        });
        for (const [segmentX, segmentY, width, height] of segments) {
          const left = Math.max(x, segmentX - 1);
          const top = Math.max(y, segmentY - 1);
          graphics.fillStyle(0x000000, 1);
          graphics.fillRect(left, top, Math.min(x + this.cell, segmentX + width + 1) - left, Math.min(y + this.cell, segmentY + height + 1) - top);
        }
        graphics.fillStyle(color, 1);
        for (const [segmentX, segmentY, width, height] of segments) graphics.fillRect(segmentX, segmentY, width, height);
      }
    }
  }

  rotate(col, row) {
    if (this.finished) return;
    this.masks[row][col] = rotateMask(this.masks[row][col]);
    sfx.play('tick');
    const { solved, reached } = this.connectedCells();
    this.redraw(solved ? reached : null);
    if (solved) {
      const cells = [...reached];
      const flow = this.keep(this.scene.add.graphics().setDepth(11));
      cells.forEach((key, i) => {
        const [cx, cy] = key.split(',').map(Number);
        this.scene.time.delayedCall(reducedMotion() ? 0 : 600 * i / cells.length, () => {
          if (flow.active) flow.fillStyle(0xc4f2ff).fillCircle(this.left + (cx + 0.5) * this.cell, this.top + (cy + 0.5) * this.cell, 3);
        });
      });
      const rod = this.keep(this.scene.add.rectangle(this.left + this.cols * this.cell + 38, this.top + (this.targetRow + 0.5) * this.cell, 4, 5, palette.green).setOrigin(0, 0.5).setDepth(12));
      if (reducedMotion()) rod.setScale(4, 1);
      else this.scene.tweens.add({ targets: rod, scaleX: 4, delay: 590, duration: 210 });
      sfx.play('win');
      this.pop(this.left + (this.cols * this.cell) / 2, this.top - 6, '¡LLEGA EL AIRE!', palette.green);
      this.complete(0.5 + 0.5 * this.timeFraction(), 0, 900);
    }
  }

  update(seconds) {
    if (this.tickTimer(seconds) > 0 || this.finished) return;
    this.pop(this.left + (this.cols * this.cell) / 2, this.top - 6, 'CAMBIO DE VÁLVULAS', palette.amber);
    this.complete(0.3, 1, 1000);
  }
}
