import { reducedMotion } from '../ui/screen.js';
// Ajuste fino (mecánica): como la barra de ataque de Undertale. Una aguja va y
// viene por una regla y hay que frenarla en la zona verde (tensar la cadena,
// alinear la correa...). Con más Mecánica la zona es más ancha y la aguja más lenta.
import { palette } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';
import { MinigameBase, clamp, judgeScore } from './minigameKit.js';

const tasks = ['TENSÁ LA CADENA', 'ALINEÁ LA CORREA', 'CENTRÁ EL RODILLO', 'AJUSTÁ EL BUJE', 'NIVELÁ LA GUÍA'];

export class AjusteGame extends MinigameBase {
  static id = 'ajuste';
  static title = 'AJUSTE FINO';
  static instruction = 'Tocá la pantalla (o ESPACIO) cuando la aguja pase por la zona verde.';

  static rounds(difficulty) {
    return 1 + difficulty;
  }

  constructor(scene, options) {
    super(scene, options);
    const { area, difficulty, skill, round } = this;
    this.trackWidth = Math.min(420, area.width - 48);
    this.trackX = Math.round(area.x + (area.width - this.trackWidth) / 2);
    this.trackY = Math.round(area.y + area.height / 2 + 8);
    this.zoneWidth = clamp(this.trackWidth * (0.2 - 0.025 * round - 0.02 * (difficulty - 1)) * skill, 18, this.trackWidth * 0.35);
    this.zoneX = this.trackX + this.rng.next() * (this.trackWidth - this.zoneWidth);
    const crossSeconds = clamp(0.95 * Math.sqrt(skill) - 0.07 * round - 0.05 * (difficulty - 1), 0.42, 1.3);
    this.speed = this.trackWidth / crossSeconds;
    this.needleX = this.trackX;
    this.direction = 1;
    this.stopped = false;
    this.draw();
    const stop = () => this.stop();
    this.listen(scene.input, 'pointerdown', stop);
    if (scene.input.keyboard) {
      this.listen(scene.input.keyboard, 'keydown-SPACE', stop);
      this.listen(scene.input.keyboard, 'keydown-ENTER', stop);
    }
  }

  draw() {
    const { trackX, trackY, trackWidth, zoneX, zoneWidth } = this;
    this.label(trackX + trackWidth / 2, trackY - 44, tasks[(this.round + Math.floor(this.rng.next() * tasks.length)) % tasks.length], 'title', palette.yellow);
    const graphics = this.keep(this.scene.add.graphics().setDepth(10));
    graphics.fillStyle(0x000000, 1);
    graphics.fillRect(trackX - 3, trackY - 15, trackWidth + 6, 30);
    graphics.fillStyle(palette.panelLight, 1);
    graphics.fillRect(trackX, trackY - 12, trackWidth, 24);
    for (let x = 0; x <= trackWidth; x += 12) {
      graphics.fillStyle(palette.border, 1);
      graphics.fillRect(trackX + x, trackY + (x % 48 === 0 ? 4 : 8), 1, x % 48 === 0 ? 8 : 4);
    }
    graphics.fillStyle(palette.greenDark, 1);
    graphics.fillRect(zoneX, trackY - 12, zoneWidth, 24);
    graphics.fillStyle(palette.green, 1);
    graphics.fillRect(zoneX + zoneWidth / 2 - 1, trackY - 12, 2, 24);
    const beltY = trackY + 54;
    graphics.lineStyle(2, palette.borderLight).strokeRoundedRect(trackX, beltY - 12, trackWidth, 24, 12);
    this.rollers = [trackX + 12, trackX + trackWidth - 12].map(x => {
      graphics.fillStyle(palette.borderLight).fillCircle(x, beltY, 9);
      return this.keep(this.scene.add.rectangle(x, beltY, 12, 3, palette.bgDeep).setDepth(12));
    });
    this.needle = this.keep(this.scene.add.rectangle(trackX, trackY, 3, 34, 0xffffff).setDepth(12));
  }

  update(seconds) {
    if (this.stopped) return;
    this.needleX += this.direction * this.speed * seconds;
    if (this.needleX >= this.trackX + this.trackWidth) {
      this.needleX = this.trackX + this.trackWidth;
      this.direction = -1;
    } else if (this.needleX <= this.trackX) {
      this.needleX = this.trackX;
      this.direction = 1;
    }
    this.needle.x = this.needleX;
    if (!reducedMotion()) this.rollers.forEach(roller => roller.setAngle((this.needleX - this.trackX) * 2));
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    const center = this.zoneX + this.zoneWidth / 2;
    const distance = Math.abs(this.needleX - center);
    const half = this.zoneWidth / 2;
    const score = distance <= half ? 1 - 0.3 * (distance / half) : Math.max(0, 0.7 - ((distance - half) / (this.trackWidth * 0.3)) * 0.7);
    const verdict = judgeScore(score);
    this.needle.setFillStyle(verdict.color);
    this.pop(this.needleX, this.trackY - 26, verdict.text, verdict.color);
    sfx.play(score >= 0.65 ? 'repair' : 'hurt');
    this.complete(score, score < 0.35 ? 1 : 0, 650);
  }
}
