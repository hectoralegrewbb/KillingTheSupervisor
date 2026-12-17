import { MinigameBase } from './minigameKit.js';
import { PixelButton } from '../ui/uiKit.js';
import { palette } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';

class Calibration extends MinigameBase {
  static rounds() { return 1; }

  constructor(scene, options) {
    super(scene, options);
    this.cx = this.area.x + this.area.width / 2;
    this.cy = this.area.y + this.area.height / 2;
    this.board = this.keep(scene.add.graphics().setDepth(10));
    this.moves = 0;
    this.controls = [];
    this.handledKeys = new WeakSet();
    this.startTimer((21 + this.difficulty * 2) * Math.sqrt(this.skill));
  }

  control(x, width, label, action) {
    const index = this.controls.length;
    const activate = event => {
      if (this.finished || event?.repeat) return;
      this.moves++;
      action();
      this.draw();
      if (this.solved()) this.finish(true);
    };
    const button = this.keep(new PixelButton(this.scene, {
      x: this.cx + x - width / 2, y: this.cy + 50, width, height: 46, label,
      labelKind: 'bodyLarge', depth: 25, accent: palette.green, onClick: activate,
    }));
    this.controls.push(button);
    if (this.scene.input.keyboard) this.listen(this.scene.input.keyboard, 'keydown', event => {
      if (event.key !== String(index + 1) || this.handledKeys.has(event)) return;
      this.handledKeys.add(event);
      activate(event);
    });
  }

  finish(success) {
    const excess = Math.max(0, this.moves - this.minimum);
    const score = success ? Math.max(0.65, 1 - excess * 0.035) : 0.2;
    this.controls.forEach(button => button.setEnabled(false));
    this.scene.instructionText.setText(success ? 'Calibración lista.' : 'Se acabó el tiempo.');
    sfx.play(success ? 'ready' : 'deny');
    this.complete(score, success ? excess : 1, 950);
  }

  update(seconds) {
    if (this.tickTimer(seconds) <= 0) this.finish(false);
  }
}

export class PoleasGame extends Calibration {
  static id = 'poleas';
  static title = 'POLEAS';
  static instruction = 'Llevá las dos marcas arriba. 1 gira ambas a la derecha. 2 gira solo la derecha.';

  constructor(scene, options) {
    super(scene, options);
    const n = this.teeth = 3 + this.difficulty;
    this.left = this.rng.int(1, n - 1);
    this.right = (this.left + this.rng.int(1, n - 1)) % n;
    this.minimum = n - this.left + (this.left - this.right + n) % n;
    this.status = this.label(this.cx, this.cy - 83, '', 'bodyLarge');
    this.control(-73, 138, '1 · AMBAS', () => {
      this.left = (this.left + 1) % n;
      this.right = (this.right + 1) % n;
    });
    this.control(73, 138, '2 · DERECHA', () => { this.right = (this.right + 1) % n; });
    this.draw();
  }

  solved() { return this.left === 0 && this.right === 0; }

  draw() {
    const g = this.board.clear();
    const y = this.cy - 10;
    this.status.setText('Giros ' + this.moves + '  /  Óptimo ' + this.minimum);
    g.lineStyle(4, palette.borderLight);
    for (const dy of [-42, 42]) g.lineBetween(this.cx - 73, y + dy, this.cx + 73, y + dy);
    [this.left, this.right].forEach((phase, index) => {
      const x = this.cx + (index ? 73 : -73);
      const ink = phase ? palette.yellow : palette.green;
      g.fillStyle(palette.panelLight).fillCircle(x, y, 42);
      g.lineStyle(3, ink).strokeCircle(x, y, 42);
      g.fillStyle(palette.bgDeep).fillCircle(x, y, 12);
      g.fillStyle(ink).fillTriangle(x - 7, y - 56, x + 7, y - 56, x, y - 46);
      for (let i = 0; i < this.teeth; i++) {
        const angle = Math.PI * 2 * i / this.teeth;
        const px = x + Math.sin(angle) * 30, py = y - Math.cos(angle) * 30;
        g.fillStyle(i === phase ? ink : palette.borderLight).fillCircle(px, py, i === phase ? 7 : 3);
        if (i === phase) g.lineStyle(5, ink).lineBetween(x, y, px, py);
      }
    });
  }
}

export class CaudalGame extends Calibration {
  static id = 'caudal';
  static title = 'CAUDAL';
  static instruction = 'Sumá el caudal pedido. Tocá las válvulas o pulsá su número para abrir o cerrar.';

  constructor(scene, options) {
    super(scene, options);
    const count = Math.min(5, this.difficulty + 2);
    const rates = [2, 3, 5, 7, 9, 11, 13];
    this.rates = Array.from({ length: count }, () => rates.splice(this.rng.int(0, rates.length - 1), 1)[0]);
    const sums = new Map();
    for (let mask = 1; mask < 2 ** count - 1; mask++) {
      const open = this.rates.filter((_, i) => mask & (1 << i));
      const sum = open.reduce((a, b) => a + b);
      sums.set(sum, Math.min(sums.get(sum) ?? Infinity, open.length));
    }
    const targets = [...sums.keys()].filter(sum => sums.get(sum) >= Math.min(3, count - 1));
    this.target = this.rng.pick(targets);
    this.minimum = sums.get(this.target);
    this.open = this.rates.map(() => false);
    this.status = this.label(this.cx, this.cy - 83, '', 'bodyLarge');
    this.spacing = Math.min(80, Math.floor((this.area.width - 18) / count));
    this.rates.forEach((rate, i) => {
      const offset = (i - (count - 1) / 2) * this.spacing;
      this.label(this.cx + offset, this.cy + 31, String(i + 1), 'label', palette.muted);
      this.control(offset, this.spacing - 6, '+' + rate, () => { this.open[i] = !this.open[i]; });
    });
    this.draw();
  }

  solved() { return this.total === this.target; }

  draw() {
    const g = this.board.clear();
    this.total = this.rates.reduce((sum, rate, i) => sum + (this.open[i] ? rate : 0), 0);
    this.status.setText('Caudal ' + this.total + '  /  Objetivo ' + this.target + ' L/min');
    const width = this.spacing * this.rates.length;
    const x = this.cx - width / 2, y = this.cy - 55;
    const max = this.rates.reduce((a, b) => a + b);
    g.fillStyle(palette.panelLight).fillRect(x, y, width, 12);
    g.fillStyle(this.total > this.target ? palette.amber : palette.blue).fillRect(x, y, width * this.total / max, 12);
    g.fillStyle(palette.text).fillRect(x + width * this.target / max - 2, y - 4, 4, 20);
    this.controls.forEach((button, i) => {
      const px = x + (i + 0.5) * this.spacing, py = y + 48;
      const on = this.open[i];
      const color = on ? palette.green : palette.borderLight;
      g.lineStyle(7, color).lineBetween(px, y + 16, px, py + 23);
      g.fillStyle(palette.bgDeep).fillCircle(px, py, 15);
      g.lineStyle(3, color).strokeCircle(px, py, 15);
      const dx = on ? 0 : 9, dy = on ? 9 : 0;
      g.lineBetween(px - dx, py - dy, px + dx, py + dy);
      button.setSelected(on).setLabel((on ? '-' : '+') + this.rates[i]);
    });
  }
}
