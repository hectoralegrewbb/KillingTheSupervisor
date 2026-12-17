// Secuencia de rearme (automatización): el HMI muestra el orden de los botones
// (RESET, HABIL., MARCHA, PARO, ACK) y hay que repetirlo en la botonera. Un error
// repite la secuencia; al tercero, la ronda sale floja. Con más Automatización la
// secuencia se muestra más lenta.
import { palette, textStyle, css } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';
import { MinigameBase, clamp } from './minigameKit.js';

const buttonDefs = [
  { id: 'reset', label: 'RESET', color: 0x4aa3df },
  { id: 'habil', label: 'HABIL', color: 0xf0f0e8 },
  { id: 'marcha', label: 'MARCHA', color: 0x3ecf6e },
  { id: 'paro', label: 'PARO', color: 0xe5484d },
  { id: 'ack', label: 'ACK', color: 0xf2c230 },
];

export class RearmeGame extends MinigameBase {
  static id = 'rearme';
  static title = 'SECUENCIA DE REARME';
  static instruction = 'Mirá la secuencia en el HMI y repetila en la botonera.';

  static rounds(difficulty) {
    return difficulty >= 3 ? 3 : 2;
  }

  constructor(scene, options) {
    super(scene, options);
    const { area, difficulty, skill, round } = this;
    const length = clamp(2 + difficulty + round, 3, 7);
    this.sequence = Array.from({ length }, () => buttonDefs[Math.floor(this.rng.next() * buttonDefs.length)].id);
    this.flashMs = clamp(380 * skill, 260, 560);
    this.mistakes = 0;
    this.position = 0;
    this.accepting = false;
    const screenWidth = Math.min(260, area.width - 40);
    const screenX = area.x + (area.width - screenWidth) / 2;
    const groupHeight = area.width >= 330 ? 150 : 216;
    const screenY = Math.round(area.y + Math.max(22, (area.height - groupHeight) / 2));
    const screen = this.keep(scene.add.graphics().setDepth(10));
    screen.fillStyle(0x000000, 1);
    screen.fillRect(screenX - 3, screenY - 3, screenWidth + 6, 46);
    screen.fillStyle(0x0d1f12, 1);
    screen.fillRect(screenX, screenY, screenWidth, 40);
    this.hmiText = this.keep(scene.add.text(screenX + screenWidth / 2, screenY + 20, '', textStyle('label', { color: css(palette.green) })).setOrigin(0.5).setDepth(11));
    this.buttons = this.layoutButtons(screenY + 70);
    this.scene.time.delayedCall(500, () => this.playSequence());
  }

  // Una fila de 5 botones si entra; si no, 3 + 2.
  layoutButtons(top) {
    const { area } = this;
    const perRow = area.width >= 330 ? 5 : 3;
    const spacing = Math.min(70, Math.floor((area.width - 20) / perRow));
    return buttonDefs.map((def, index) => {
      const row = Math.floor(index / perRow);
      const inRow = Math.min(perRow, buttonDefs.length - row * perRow);
      const col = index % perRow;
      const x = Math.round(area.x + area.width / 2 + (col - (inRow - 1) / 2) * spacing);
      const y = Math.round(top + 22 + row * 66);
      const ring = this.keep(this.scene.add.circle(x, y, 22, 0x000000).setDepth(10));
      const body = this.keep(this.scene.add.circle(x, y, 18, def.color).setDepth(11).setAlpha(0.55));
      this.keep(this.scene.add.text(x, y + 26, def.label, textStyle('label', { color: css(palette.muted) })).setOrigin(0.5, 0).setDepth(11));
      const zone = this.keep(this.scene.add.zone(x - 26, y - 26, 52, 52).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(12));
      const view = { def, ring, body };
      zone.on('pointerdown', () => this.press(view));
      return view;
    });
  }

  light(view, duration) {
    view.body.setAlpha(1).setScale(1.15);
    view.ring.setFillStyle(0xffffff);
    this.scene.time.delayedCall(duration, () => {
      if (!view.body.active) return;
      view.body.setAlpha(0.55).setScale(1);
      view.ring.setFillStyle(0x000000);
    });
  }

  playSequence() {
    if (this.finished) return;
    this.accepting = false;
    this.position = 0;
    this.hmiText.setText('SECUENCIA...').setColor(css(palette.green));
    this.sequence.forEach((id, index) => {
      this.scene.time.delayedCall(index * (this.flashMs + 160), () => {
        if (this.finished) return;
        this.hmiText.setText((index + 1) + '/' + this.sequence.length + '   ' + id.toUpperCase());
        this.light(this.buttons.find((view) => view.def.id === id), this.flashMs);
        sfx.play('tick');
      });
    });
    this.scene.time.delayedCall(this.sequence.length * (this.flashMs + 160) + 150, () => {
      if (this.finished) return;
      this.accepting = true;
      this.hmiText.setText(`TU TURNO 0/${this.sequence.length}`);
    });
  }

  press(view) {
    if (!this.accepting || this.finished) return;
    this.light(view, 160);
    if (view.def.id !== this.sequence[this.position]) {
      this.mistakes += 1;
      sfx.play('deny');
      this.hmiText.setText('ERROR · SECUENCIA INCORRECTA').setColor(css(palette.red));
      this.accepting = false;
      if (this.mistakes >= 3) {
        this.complete(0.2, this.mistakes, 900);
        return;
      }
      this.scene.time.delayedCall(900, () => this.playSequence());
      return;
    }
    this.position += 1;
    sfx.play('click');
    this.hmiText.setText(`TU TURNO ${this.position}/${this.sequence.length}`);
    if (this.position === this.sequence.length) {
      this.accepting = false;
      this.hmiText.setText('LÍNEA REARMADA').setColor(css(palette.green));
      sfx.play('repair');
      this.complete(Math.max(0.2, 1 - 0.3 * this.mistakes), this.mistakes, 700);
    }
  }
}
