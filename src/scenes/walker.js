// Personaje que camina por una ruta de pasillos (técnico y los que deambulan).
// Los tramos son siempre horizontales o verticales.

import { reducedMotion } from '../ui/screen.js';
const stride = [0, 3, 1, 4];

export class Walker {
  constructor(scene, { textureKey, position, speedPxPerSecond }) {
    this.scene = scene;
    this.position = { x: position.x, y: position.y };
    this.route = [];
    this.speed = speedPxPerSecond;
    this.frame = 0;
    this.frameTimer = 0;
    this.sprite = scene.add.sprite(position.x, position.y, textureKey, 0).setOrigin(0.5, 1);
    this.syncSprite();
  }

  get isMoving() {
    return this.route.length > 0;
  }

  get destination() {
    return this.route.length ? this.route[this.route.length - 1] : this.position;
  }

  setRoute(points) {
    this.frameTimer = this.frame = 0;
    this.sprite.setFrame(0);
    this.route = points.map((point) => ({ x: point.x, y: point.y }));
  }

  teleport(point) {
    this.position = { x: point.x, y: point.y };
    this.route = [];
    this.sprite.setFrame(0);
    this.syncSprite();
  }

  // Devuelve true si llegó al final de la ruta en este frame.
  update(seconds) {
    if (!this.route.length) {
      this.sprite.setFrame(!reducedMotion() && this.scene.time.now % 3200 < 130 ? 2 : 0);
      return false;
    }
    let distance = this.speed * seconds;
    while (distance > 0 && this.route.length) {
      const target = this.route[0];
      const dx = target.x - this.position.x;
      const dy = target.y - this.position.y;
      const length = Math.abs(dx) + Math.abs(dy);
      if (dx !== 0) this.sprite.setFlipX(dx < 0);
      if (length <= distance) {
        this.position = { x: target.x, y: target.y };
        this.route.shift();
        distance -= length;
      } else {
        const ratio = distance / length;
        this.position.x += dx * ratio;
        this.position.y += dy * ratio;
        distance = 0;
      }
    }
    const frameSeconds = Math.min(0.19, Math.max(0.075, 8 / this.speed));
    this.frameTimer += seconds;
    if (this.frameTimer >= frameSeconds) {
      this.frame = (this.frame + Math.floor(this.frameTimer / frameSeconds)) % stride.length;
      this.frameTimer %= frameSeconds;
      this.sprite.setFrame(stride[this.frame]);
    }
    this.syncSprite();
    if (!this.route.length) {
      this.sprite.setFrame(0);
      return true;
    }
    return false;
  }

  syncSprite() {
    this.sprite.setPosition(Math.round(this.position.x), Math.round(this.position.y));
    this.sprite.setDepth(10 + this.position.y / 1000);
  }

  distanceTo(other) {
    return Math.hypot(this.position.x - other.position.x, this.position.y - other.position.y);
  }

  destroy() {
    this.sprite.destroy();
  }
}
