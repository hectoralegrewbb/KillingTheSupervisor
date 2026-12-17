// Bornera (eléctrica): conectar cada cable a su borne con el código de colores
// argentino (AEA): marrón L1/R, negro L2/S, rojo L3/T, celeste N, verde-amarillo PE. Se toca el cable
// y después el borne. Un error tira chispas, descuenta tiempo y suma un error.
import { reducedMotion } from '../ui/screen.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';
import { MinigameBase, clamp } from './minigameKit.js';

const wireDefs = [
  { id: 'L1', color: 0x8b5a2b },
  { id: 'L2', color: 0x2c2c3a },
  { id: 'L3', color: 0xc63a3a },
  { id: 'N', color: 0x6ed3ff },
  { id: 'PE', color: 0x3ecf6e, stripe: 0xf2c230 },
];

export class BorneraGame extends MinigameBase {
  static id = 'bornera';
  static title = 'BORNERA';
  static instruction = 'Tocá un cable y después su borne, según el código de colores.';

  static rounds() {
    return 1;
  }

  constructor(scene, options) {
    super(scene, options);
    const { area, difficulty, skill } = this;
    const count = clamp(2 + difficulty, 3, 5);
    this.wires = this.rng.shuffle(wireDefs).slice(0, count);
    this.terminals = this.rng.shuffle(this.wires);
    this.connected = 0;
    this.mistakes = 0;
    this.selected = null;
    this.startTimer(Math.max(12, count * 6) * skill);
    const top = area.y + 30;
    const available = area.height - 70;
    this.rowGap = Math.min(40, Math.floor(available / count));
    this.leftX = area.x + Math.max(30, area.width * 0.16);
    this.rightX = area.x + area.width - Math.max(44, area.width * 0.16);
    this.cables = this.keep(scene.add.graphics().setDepth(8));
    this.wireViews = this.wires.map((wire, index) => this.drawWire(wire, top + index * this.rowGap + this.rowGap / 2));
    this.terminalViews = this.terminals.map((wire, index) => this.drawTerminal(wire, top + index * this.rowGap + this.rowGap / 2));
    this.label(area.x + area.width / 2, area.y + area.height - 22, 'L1 marrón · L2 negro · L3 rojo\nN celeste · PE verde-amarillo', 'body', palette.muted);
  }

  drawWire(wire, y) {
    const scene = this.scene;
    const graphics = this.keep(scene.add.graphics().setDepth(10));
    const x = this.leftX;
    graphics.fillStyle(0x000000, 1);
    graphics.fillRect(x - 32, y - 6, 42, 12);
    graphics.fillStyle(wire.color, 1);
    graphics.fillRect(x - 30, y - 4, 38, 8);
    if (wire.stripe) {
      graphics.fillStyle(wire.stripe, 1);
      for (let offset = 0; offset < 38; offset += 6) graphics.fillRect(x - 30 + offset, y - 4, 3, 8);
    }
    graphics.fillStyle(0xd9a066, 1);
    graphics.fillRect(x + 8, y - 2, 6, 4);
    const highlight = this.keep(scene.add.rectangle(x - 11, y, 52, 20).setStrokeStyle(2, palette.yellow).setVisible(false).setDepth(11));
    const zone = this.keep(scene.add.zone(x - 40, y - 15, 64, 30).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(12));
    const view = { wire, y, tipX: x + 14, highlight, zone, done: false };
    zone.on('pointerdown', () => this.selectWire(view));
    return view;
  }

  drawTerminal(wire, y) {
    const scene = this.scene;
    const x = this.rightX;
    const graphics = this.keep(scene.add.graphics().setDepth(10));
    graphics.fillStyle(0x000000, 1);
    graphics.fillRect(x - 18, y - 13, 40, 26);
    graphics.fillStyle(palette.panelLight, 1);
    graphics.fillRect(x - 16, y - 11, 36, 22);
    graphics.fillStyle(palette.borderLight, 1);
    graphics.fillCircle(x - 8, y, 5);
    graphics.fillStyle(palette.bgDeep, 1);
    graphics.fillRect(x - 11, y - 1, 7, 2);
    this.keep(scene.add.text(x + 10, y, wire.id, textStyle('label', { color: css(palette.text) })).setOrigin(0.5).setDepth(11));
    const zone = this.keep(scene.add.zone(x - 26, y - 16, 56, 32).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(12));
    const view = { wire, y, x: x - 16, zone, done: false };
    zone.on('pointerup', () => this.tryConnect(view));
    return view;
  }

  selectWire(view) {
    if (this.finished || view.done) return;
    this.wireViews.forEach((other) => other.highlight.setVisible(false));
    this.selected = view;
    view.highlight.setVisible(true);
    sfx.play('tick');
  }

  tryConnect(terminal) {
    if (this.finished || terminal.done || !this.selected) return;
    const wire = this.selected;
    if (wire.wire.id !== terminal.wire.id) {
      this.mistakes += 1;
      this.penalize(2);
      sfx.play('hurt');
      if (!reducedMotion()) this.scene.cameras.main.shake(90, 0.004);
      if (!reducedMotion()) for (let i = -2; i <= 2; i++) {
        const spark = this.keep(this.scene.add.image(terminal.x, terminal.y, 'spark').setDepth(21));
        this.scene.tweens.add({ targets: spark, x: terminal.x + i * 9, y: terminal.y - 22 + i * i * 3, alpha: 0, duration: 230, onComplete: () => spark.setVisible(false) });
      }
      this.pop(terminal.x + 10, terminal.y - 18, '¡CHISPAZO!', palette.red);
      return;
    }
    this.keep(this.scene.add.circle(terminal.x + 44, terminal.y, 3, palette.green).setDepth(12));
    wire.done = true;
    terminal.done = true;
    wire.highlight.setVisible(false);
    this.selected = null;
    this.connected += 1;
    this.drawCable(wire, terminal);
    sfx.play('repair');
    if (this.connected === this.wires.length) this.finish(true);
  }

  drawCable(wire, terminal) {
    const graphics = this.cables;
    const steps = 12;
    const sag = 12 + Math.abs(terminal.y - wire.y) * 0.15;
    const point = (t) => ({
      x: wire.tipX + (terminal.x - wire.tipX) * t,
      y: wire.y + (terminal.y - wire.y) * t + Math.sin(Math.PI * t) * sag,
    });
    for (const [width, color] of [[6, 0x000000], [4, wire.wire.color]]) {
      graphics.lineStyle(width, color, 1);
      graphics.beginPath();
      const start = point(0);
      graphics.moveTo(start.x, start.y);
      for (let step = 1; step <= steps; step++) {
        const next = point(step / steps);
        graphics.lineTo(next.x, next.y);
      }
      graphics.strokePath();
    }
  }

  update(seconds) {
    if (this.tickTimer(seconds) <= 0) this.finish(false);
  }

  finish(allConnected) {
    if (this.finished) return;
    const fraction = this.connected / this.wires.length;
    const base = allConnected ? fraction : fraction * 0.7;
    const score = base * (1 - 0.12 * this.mistakes) + 0.15 * this.timeFraction();
    if (!allConnected) this.pop(this.area.x + this.area.width / 2, this.area.y + 40, 'SE TERMINÓ EL TIEMPO', palette.amber);
    this.complete(score, this.mistakes, 700);
  }
}
