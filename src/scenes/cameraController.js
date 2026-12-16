// Cámara del mapa de planta: arrastrar para mover (táctil o mouse), rueda y
// flechas en PC, seguir al técnico y centrar en un punto. El mapa se ve por un
// rectángulo de la pantalla (al lado o arriba del panel), así que el "centro"
// útil no es el centro de la pantalla: se compensa con un offset. Si el mundo
// entra entero en el rectángulo, queda centrado y la cámara no se mueve.

const dragThreshold = 8;
const followLerp = 0.12;
const keyboardSpeed = 260;
const wheelFactor = 0.6;
const dragGraceMs = 80;

export class CameraController {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.camera = scene.cameras.main;
    this.enabled = false;
    this.locked = false;
    this.following = false;
    this.drag = null;
    this.lastDragEndedAt = -Infinity;
    this.viewport = { x: 0, y: 0, width: this.camera.width, height: this.camera.height };
    this.offset = { x: 0, y: 0 };
    this.bindInput();
  }

  // Recalcula límites y offset para un nuevo rectángulo de mapa (al crear y al rotar).
  setViewport(rect) {
    const camera = this.camera;
    const { width, height } = this.scene.scale;
    if (camera.width !== width || camera.height !== height) camera.setSize(width, height);
    const world = this.world;
    this.viewport = { ...rect };
    const scrollX = world.width > rect.width;
    const scrollY = world.height > rect.height;
    this.enabled = scrollX || scrollY;
    const boundsX = scrollX ? world.x - rect.x : Math.round(world.x + world.width / 2 - (rect.x + rect.width / 2));
    const boundsY = scrollY ? world.y - rect.y : Math.round(world.y + world.height / 2 - (rect.y + rect.height / 2));
    const boundsWidth = scrollX ? world.width - rect.width + width : width;
    const boundsHeight = scrollY ? world.height - rect.height + height : height;
    camera.setBounds(boundsX, boundsY, boundsWidth, boundsHeight);
    this.offset = { x: width / 2 - (rect.x + rect.width / 2), y: height / 2 - (rect.y + rect.height / 2) };
    if (this.following) camera.setFollowOffset(-this.offset.x, -this.offset.y);
  }

  bindInput() {
    const input = this.scene.input;
    input.on('pointerdown', (pointer) => {
      if (!this.enabled || this.locked || !this.isInViewport(pointer)) return;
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
      if (!this.enabled || this.locked || !this.isInViewport(pointer)) return;
      this.stopFollow();
      this.camera.setScroll(this.camera.scrollX + deltaX * wheelFactor, this.camera.scrollY + deltaY * wheelFactor);
    });
    this.cursors = input.keyboard?.createCursorKeys() ?? null;
  }

  isInViewport(pointer) {
    const viewport = this.viewport;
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
    this.camera.startFollow(sprite, true, followLerp, followLerp, -this.offset.x, -this.offset.y);
    this.following = true;
  }

  stopFollow() {
    if (!this.following) return;
    this.camera.stopFollow();
    this.following = false;
  }

  centerOn(point, duration = 0) {
    this.stopFollow();
    const x = point.x + this.offset.x;
    const y = point.y + this.offset.y;
    if (duration > 0 && this.enabled) this.camera.pan(x, y, duration, 'Sine.easeInOut', true);
    else this.camera.centerOn(x, y);
  }

  // Lleva la cámara a la otra punta del mundo (para el paneo de presentación).
  jumpToFarEnd() {
    const bounds = this.camera.getBounds();
    this.stopFollow();
    this.camera.setScroll(bounds.x + Math.max(0, bounds.width - this.camera.width), bounds.y);
  }

  // Rectángulo del mundo visible dentro del rectángulo del mapa.
  get visibleWorldRect() {
    const viewport = this.viewport;
    return { x: this.camera.scrollX + viewport.x, y: this.camera.scrollY + viewport.y, width: viewport.width, height: viewport.height };
  }
}
