// Cámara del mapa de planta: arrastrar para mover (táctil o mouse), rueda y
// flechas en PC, seguir al técnico y centrar en un punto. El mapa se ve por un
// viewport a la izquierda del panel de alarmas, así que el "centro" útil no es
// el centro de la pantalla: se compensa con un offset.

const dragThreshold = 8;
const followLerp = 0.12;
const keyboardSpeed = 260;
const wheelFactor = 0.6;
const dragGraceMs = 80;

export class CameraController {
  constructor(scene, layout) {
    this.scene = scene;
    this.layout = layout;
    this.camera = scene.cameras.main;
    this.enabled = layout.scrollable;
    this.locked = false;
    this.following = false;
    this.drag = null;
    this.lastDragEndedAt = -Infinity;
    const viewport = layout.viewport;
    // Diferencia entre el centro de la cámara y el centro del viewport del mapa.
    this.offset = {
      x: this.camera.width / 2 - (viewport.x + viewport.width / 2),
      y: this.camera.height / 2 - (viewport.y + viewport.height / 2),
    };
    const bounds = layout.cameraBounds;
    this.camera.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
    if (this.enabled) this.bindInput();
  }

  bindInput() {
    const input = this.scene.input;
    input.on('pointerdown', (pointer) => {
      if (this.locked || !this.isInViewport(pointer)) return;
      this.drag = { startX: pointer.x, startY: pointer.y, scrollX: this.camera.scrollX, scrollY: this.camera.scrollY, active: false };
    });
    input.on('pointermove', (pointer) => {
      if (!this.drag || !pointer.isDown) return;
      const dx = pointer.x - this.drag.startX;
      const dy = pointer.y - this.drag.startY;
      if (!this.drag.active && Math.abs(dx) + Math.abs(dy) > dragThreshold) {
        this.drag.active = true;
        this.stopFollow();
      }
      if (this.drag.active) this.camera.setScroll(this.drag.scrollX - dx, this.drag.scrollY - dy);
    });
    input.on('pointerup', () => {
      if (this.drag?.active) this.lastDragEndedAt = this.scene.time.now;
      this.drag = null;
    });
    input.on('wheel', (pointer, objects, deltaX, deltaY) => {
      if (this.locked || !this.isInViewport(pointer)) return;
      this.stopFollow();
      this.camera.setScroll(this.camera.scrollX + deltaX * wheelFactor, this.camera.scrollY + deltaY * wheelFactor);
    });
    this.cursors = input.keyboard?.createCursorKeys() ?? null;
  }

  isInViewport(pointer) {
    const viewport = this.layout.viewport;
    return pointer.x >= viewport.x && pointer.x < viewport.x + viewport.width && pointer.y >= viewport.y && pointer.y < viewport.y + viewport.height;
  }

  // true mientras se arrastra (o recién se soltó): así un arrastre no cuenta como toque.
  get isDragging() {
    return Boolean(this.drag?.active) || this.scene.time.now - this.lastDragEndedAt < dragGraceMs;
  }

  update(seconds) {
    if (!this.enabled || this.locked || !this.cursors) return;
    const step = keyboardSpeed * seconds;
    let dx = 0;
    let dy = 0;
    if (this.cursors.left.isDown) dx -= step;
    if (this.cursors.right.isDown) dx += step;
    if (this.cursors.up.isDown) dy -= step;
    if (this.cursors.down.isDown) dy += step;
    if (dx || dy) {
      this.stopFollow();
      this.camera.setScroll(this.camera.scrollX + dx, this.camera.scrollY + dy);
    }
  }

  follow(sprite) {
    if (!this.enabled) return;
    this.camera.startFollow(sprite, true, followLerp, followLerp, -this.offset.x, -this.offset.y);
    this.following = true;
  }

  stopFollow() {
    if (!this.following) return;
    this.camera.stopFollow();
    this.following = false;
  }

  centerOn(point, duration = 0) {
    if (!this.enabled) return;
    this.stopFollow();
    const x = point.x + this.offset.x;
    const y = point.y + this.offset.y;
    if (duration > 0) this.camera.pan(x, y, duration, 'Sine.easeInOut', true);
    else this.camera.centerOn(x, y);
  }

  // Rectángulo del mundo visible dentro del viewport del mapa.
  get visibleWorldRect() {
    const viewport = this.layout.viewport;
    return { x: this.camera.scrollX + viewport.x, y: this.camera.scrollY + viewport.y, width: viewport.width, height: viewport.height };
  }
}
