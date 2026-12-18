import { pressureMessage } from '../data/pressureText.js';
import { message } from '../data/messages.js';
// Fase de presión (tipo Undertale): la gente que se juntó te tira sus frases y
// hay que esquivarlas moviendo el casco dentro del recuadro. En pantalla táctil
// se arrastra (como un trackpad, el dedo no tapa el casco); en PC, flechas o WASD.
import { reducedMotion } from '../ui/screen.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { enemyArchetypes } from '../data/enemies.js';
import { pressureBullets } from '../data/dialogues.js';
import { minigameBalance } from '../config/balance.js';
import { sfx, haptic } from '../ui/sfx.js';
import { MinigameBase, clamp } from './minigameKit.js';

const soulSpeed = 150;
const soulHalf = { x: 7, y: 4 };

export class DodgePhase extends MinigameBase {
  constructor(scene, { area, archetypeId, onHit, onDone }) {
    super(scene, { area, difficulty: 1, skill: 1, round: 0, onDone });
    this.archetypeId = archetypeId;
    this.config = pressureBullets[archetypeId] ?? pressureBullets.operario;
    this.damage = minigameBalance.hitDamage[archetypeId] ?? 4;
    this.onHit = onHit;
    this.elapsed = 0;
    this.spawnTimer = 0.3;
    this.invulnerable = 0;
    this.hits = 0;
    this.bullets = [];
    const width = Math.min(300, area.width - 40);
    const height = Math.round(clamp(area.height * 0.5, 120, 190));
    const groupHeight = height + 74;
    const top = Math.round(area.y + Math.max(70, (area.height - groupHeight) / 2 + 70));
    this.box = { x: Math.round(area.x + (area.width - width) / 2), y: top, width, height };
    this.drawStage();
    this.soul = { x: this.box.x + width / 2, y: this.box.y + height / 2 };
    this.soulImage = this.keep(scene.add.image(this.soul.x, this.soul.y, 'oficioStain').setScale(2).setDepth(22));
    this.bindControls();
  }

  drawStage() {
    const { scene, box } = this;
    const archetype = enemyArchetypes[this.archetypeId];
    const speaker = this.keep(scene.add.sprite(box.x + box.width / 2, box.y - 22, `char_${this.archetypeId}`, 0).setOrigin(0.5, 1).setScale(3).setDepth(20));
    if (!reducedMotion()) scene.tweens.add({ targets: speaker, y: speaker.y - 3, duration: 180, yoyo: true, repeat: -1 });
    this.label(box.x + box.width / 2, box.y - 12, `${archetype.shortName} ${message('pressure.verb')}`, 'label', palette.red);
    const frame = this.keep(scene.add.graphics().setDepth(18));
    frame.fillStyle(0x000000, 1);
    frame.fillRect(box.x, box.y, box.width, box.height);
    frame.lineStyle(3, 0xffffff, 1);
    frame.strokeRect(box.x, box.y, box.width, box.height);
    const maskShape = scene.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff, 1);
    maskShape.fillRect(box.x + 2, box.y + 2, box.width - 4, box.height - 4);
    this.maskShape = maskShape;
    this.bulletLayer = this.keep(scene.add.container(0, 0).setDepth(21));
    this.bulletLayer.setMask(maskShape.createGeometryMask());
    this.timeBar = this.keep(scene.add.rectangle(box.x, box.y + box.height + 6, box.width, 3, palette.red).setOrigin(0, 0.5).setDepth(20));
  }

  bindControls() {
    const input = this.scene.input;
    this.drag = null;
    this.listen(input, 'pointerdown', (pointer) => {
      this.drag = { pointerX: pointer.x, pointerY: pointer.y, soulX: this.soul.x, soulY: this.soul.y };
    });
    this.listen(input, 'pointermove', (pointer) => {
      if (!this.drag || !pointer.isDown) return;
      this.moveSoulTo(this.drag.soulX + (pointer.x - this.drag.pointerX), this.drag.soulY + (pointer.y - this.drag.pointerY));
    });
    this.listen(input, 'pointerup', () => {
      this.drag = null;
    });
    const keyboard = input.keyboard;
    this.keys = keyboard ? keyboard.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D', false) : null;
  }

  moveSoulTo(x, y) {
    const { box } = this;
    this.soul.x = clamp(x, box.x + soulHalf.x + 3, box.x + box.width - soulHalf.x - 3);
    this.soul.y = clamp(y, box.y + soulHalf.y + 3, box.y + box.height - soulHalf.y - 3);
    this.soulImage.setPosition(Math.round(this.soul.x), Math.round(this.soul.y));
  }

  spawnBullet() {
    const { box, config } = this;
    const index = this.rng.int(0, config.lines.length - 1);
    const attack = pressureMessage(this.archetypeId, index);
    const text = this.scene.add.text(0, 0, attack.text, textStyle('label', { color: css(config.color) })).setOrigin(0.5);
    text.setScale(Math.min(1, attack.width / Math.max(1, text.width)), Math.min(1, attack.height / Math.max(1, text.height)));
    const horizontal = this.rng.next() < ({ supervisor: 0.9, seguridad: 0.35, calidad: 0.5, jefe: 0.6 }[this.archetypeId] ?? 0.7);
    const speed = config.speed * (0.85 + this.rng.next() * 0.3);
    if (horizontal) {
      const fromLeft = this.rng.next() < 0.5;
      text.setPosition(fromLeft ? box.x - attack.width / 2 : box.x + box.width + attack.width / 2, box.y + 10 + this.rng.next() * (box.height - 20));
      this.bullets.push({ text, vx: fromLeft ? speed : -speed, vy: 0 });
    } else {
      text.setPosition(box.x + 20 + this.rng.next() * (box.width - 40), box.y - 8);
      this.bullets.push({ text, vx: (this.rng.next() - 0.5) * 30, vy: speed * 0.8 });
    }
    const bullet = this.bullets.at(-1);
    bullet.halfWidth = attack.width * 0.42;
    bullet.halfHeight = attack.height * 0.3;
    // La línea muestra el alcance incluso con una traducción más corta.
    bullet.line = this.scene.add.rectangle(text.x, text.y + 5, bullet.halfWidth * 2, 1, config.color, 0.75);
    this.bulletLayer.add([bullet.line, text]);
    bullet.warning = 0.24;
    const x = horizontal ? (bullet.vx > 0 ? box.x + 4 : box.x + box.width - 4) : text.x;
    bullet.marker = this.scene.add.rectangle(x, horizontal ? text.y : box.y + 4, horizontal ? 3 : 9, horizontal ? 9 : 3, config.color);
    this.bulletLayer.add(bullet.marker);
  }

  update(seconds) {
    if (this.finished) return;
    this.elapsed += seconds;
    this.invulnerable = Math.max(0, this.invulnerable - seconds);
    this.soulImage.setAlpha(this.invulnerable > 0 && Math.floor(this.elapsed * 12) % 2 === 0 ? 0.3 : 1);
    if (this.keys) {
      const k = this.keys;
      const dx = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
      const dy = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
      const step = soulSpeed * seconds / (Math.hypot(dx, dy) || 1);
      if (dx || dy) this.moveSoulTo(this.soul.x + dx * step, this.soul.y + dy * step);
    }
    this.spawnTimer -= seconds;
    if (this.spawnTimer <= 0 && this.elapsed < minigameBalance.dodgeSeconds - 0.6) {
      this.spawnTimer = this.config.every;
      this.spawnBullet();
    }
    const { box } = this;
    for (const bullet of [...this.bullets]) {
      if (bullet.warning > 0) {
        bullet.warning -= seconds;
        if (bullet.warning > 0) continue;
        bullet.marker.destroy();
      }
      bullet.text.x += bullet.vx * seconds;
      bullet.text.y += bullet.vy * seconds;
      bullet.line.setPosition(bullet.text.x, bullet.text.y + 5);
      const { halfWidth, halfHeight } = bullet;
      const out = bullet.text.x < box.x - 200 || bullet.text.x > box.x + box.width + 200 || bullet.text.y > box.y + box.height + 20;
      if (out) {
        this.removeBullet(bullet);
        continue;
      }
      const touching = Math.abs(bullet.text.x - this.soul.x) < halfWidth + soulHalf.x && Math.abs(bullet.text.y - this.soul.y) < halfHeight + soulHalf.y;
      if (touching && this.invulnerable <= 0) this.hit(bullet);
    }
    this.timeBar.width = Math.max(0, box.width * (1 - this.elapsed / minigameBalance.dodgeSeconds));
    if (this.elapsed >= minigameBalance.dodgeSeconds && !this.finished) this.complete(1, this.hits, 150);
  }

  hit(bullet) {
    this.hits += 1;
    this.invulnerable = minigameBalance.invulnerableSeconds;
    this.removeBullet(bullet);
    sfx.play('hurt');
    haptic(25);
    if (!reducedMotion()) this.scene.cameras.main.shake(100, 0.004);
    this.pop(this.soul.x, this.soul.y - 14, `-${this.damage}`, palette.red);
    const collapsed = this.onHit?.(this.damage);
    if (collapsed) this.complete(0, this.hits, 300);
  }

  removeBullet(bullet) {
    this.bullets.splice(this.bullets.indexOf(bullet), 1);
    bullet.line.destroy();
    bullet.text.destroy();
  }

  destroy() {
    this.bullets.forEach((bullet) => bullet.text.destroy());
    this.bullets = [];
    if (this.keys) Object.values(this.keys).forEach((key) => this.scene.input.keyboard.removeKey(key));
    super.destroy();
    this.maskShape.destroy();
  }
}
