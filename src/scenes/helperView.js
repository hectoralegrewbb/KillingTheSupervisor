// Vista del medio oficial en la planta: su sprite (sigue la posición que calcula
// HelperSystem en minutos de juego), una barra de avance mientras trabaja y un
// mate mientras descansa.
import { palette } from '../ui/theme.js';

const frameSeconds = 0.18;

export class HelperView {
  constructor(scene, helper) {
    this.scene = scene;
    this.helper = helper;
    this.frame = 0;
    this.frameTimer = 0;
    this.lastPosition = { ...helper.position };
    this.sprite = scene.add.sprite(helper.position.x, helper.position.y, 'char_medioOficial', 0).setOrigin(0.5, 1);
    this.bar = scene.add.graphics();
    this.mate = scene.add.image(0, 0, 'loaderMate').setVisible(false);
    this.sync(0);
  }

  get position() {
    return this.helper.position;
  }

  sync(seconds) {
    const { position, state } = this.helper;
    const moved = position.x !== this.lastPosition.x || position.y !== this.lastPosition.y;
    this.lastPosition = { ...position };
    this.sprite.setPosition(Math.round(position.x), Math.round(position.y)).setDepth(10 + position.y / 1000).setFlipX(this.helper.facing < 0);
    if (moved) {
      this.frameTimer += seconds;
      if (this.frameTimer >= frameSeconds) {
        this.frameTimer = 0;
        this.frame = 1 - this.frame;
        this.sprite.setFrame(this.frame);
      }
    } else {
      this.sprite.setFrame(state === 'break' ? 9 : state === 'working' && this.scene.time.now % 600 < 350 ? 5 : 0);
    }
    this.bar.clear();
    if (state === 'working') {
      const x = Math.round(position.x - 10);
      const y = Math.round(position.y - 24);
      this.bar.fillStyle(0x000000, 1).fillRect(x - 1, y - 1, 22, 4);
      this.bar.fillStyle(palette.blue, 1).fillRect(x, y, Math.round(20 * this.helper.progress), 2);
      this.bar.setDepth(11 + position.y / 1000);
    }
    this.mate.setVisible(state === 'break').setPosition(Math.round(position.x + 9), Math.round(position.y - 8)).setDepth(11 + position.y / 1000);
  }

  destroy() {
    this.sprite.destroy();
    this.bar.destroy();
    this.mate.destroy();
  }
}
