// Tester (eléctrica / automatización): buscar el borne flojo midiendo. Cada
// medición muestra la tensión: cuanto más cerca de la falla, menos voltios. Con
// más nivel en el dominio hay más puntas de prueba.
import { palette, textStyle, css } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';
import { MinigameBase, clamp } from './minigameKit.js';

const readingColors = [palette.red, palette.amber, palette.yellow, palette.green, palette.green];

export class TesterGame extends MinigameBase {
  static id = 'tester';
  static title = 'TESTER';
  static instruction = 'Tocá los bornes para medir. Menos voltios = más cerca del borne flojo.';

  static rounds() {
    return 1;
  }

  constructor(scene, options) {
    super(scene, options);
    const { area, difficulty, skill } = this;
    this.cols = 5;
    this.rows = difficulty >= 3 ? 4 : 3;
    this.fault = { col: Math.floor(this.rng.next() * this.cols), row: Math.floor(this.rng.next() * this.rows) };
    this.probes = clamp(Math.round(3 + 2 * skill) - (difficulty - 1), 3, 7);
    this.used = 0;
    const cellWidth = Math.min(64, Math.floor((area.width - 40) / this.cols));
    const cellHeight = Math.min(48, Math.floor((area.height - 70) / this.rows));
    const gridWidth = cellWidth * this.cols;
    const left = area.x + (area.width - gridWidth) / 2;
    const top = Math.round(area.y + 24 + (area.height - 24 - cellHeight * this.rows) / 2);
    this.probesText = this.label(area.x + area.width - 12, area.y + 18, '', 'label', palette.yellow, [1, 0]);
    this.meter = this.label(area.x + 18, area.y + 20, 'DC  -- V', 'label', palette.green, [0, 0.5]);
    this.probe = this.keep(scene.add.graphics().setDepth(15));
    this.points = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const x = Math.round(left + col * cellWidth + cellWidth / 2);
        const y = Math.round(top + row * cellHeight + cellHeight / 2);
        this.points.push(this.drawPoint(col, row, x, y, row * this.cols + col + 1));
      }
    }
    this.refreshProbes();
  }

  drawPoint(col, row, x, y, number) {
    const scene = this.scene;
    const graphics = this.keep(scene.add.graphics().setDepth(10));
    graphics.fillStyle(0x000000, 1);
    graphics.fillCircle(x, y, 9);
    graphics.fillStyle(palette.borderLight, 1);
    graphics.fillCircle(x, y, 7);
    graphics.fillStyle(palette.bgDeep, 1);
    graphics.fillRect(x - 4, y - 1, 8, 2);
    this.keep(scene.add.text(x, y + 9, `X${number}`, textStyle('label', { color: css(palette.muted) })).setOrigin(0.5, 0).setDepth(10));
    const zone = this.keep(scene.add.zone(x - 18, y - 18, 36, 36).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(12));
    const point = { col, row, x, y, measured: false };
    zone.on('pointerup', () => this.measure(point));
    return point;
  }

  refreshProbes() {
    this.probesText.setText(`PUNTAS: ${this.probes - this.used}`);
  }

  measure(point) {
    if (this.finished || point.measured) return;
    point.measured = true;
    this.used += 1;
    this.refreshProbes();
    const distance = Math.abs(point.col - this.fault.col) + Math.abs(point.row - this.fault.row);
    const volts = Math.min(24, distance * 6);
    this.meter.setText('DC  ' + volts + ' V').setColor(css(readingColors[Math.min(4, distance)]));
    this.probe.clear().lineStyle(2, palette.red).lineBetween(point.x, point.y, point.x + 12, point.y - 12);
    this.probe.lineStyle(3, palette.text).lineBetween(point.x, point.y, point.x + 4, point.y - 4);
    const value = this.label(point.x, point.y - 14, `${volts}V`, 'label', readingColors[Math.min(4, distance)]);
    this.scene.tweens.add({ targets: value, alpha: { from: 0.3, to: 1 }, duration: 180 });
    if (distance === 0) {
      sfx.play('win');
      this.pop(point.x, point.y - 30, '¡AHÍ ESTÁ!', palette.green);
      this.complete(Math.max(0.4, 1 - 0.12 * (this.used - 1)), 0, 800);
      return;
    }
    sfx.play('tick');
    if (this.used >= this.probes) this.giveUp();
  }

  giveUp() {
    const fault = this.points.find((point) => point.col === this.fault.col && point.row === this.fault.row);
    const marker = this.keep(this.scene.add.circle(fault.x, fault.y, 12).setStrokeStyle(2, palette.red).setDepth(13));
    this.scene.tweens.add({ targets: marker, alpha: 0.2, duration: 160, yoyo: true, repeat: 4 });
    this.pop(fault.x, fault.y - 30, 'CAMBIASTE TODO', palette.amber);
    sfx.play('deny');
    this.complete(0.25, 1, 1100);
  }
}
