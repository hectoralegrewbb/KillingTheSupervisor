// Cámara del mapa de planta. Usa la cámara principal recortada al rectángulo del
// mapa (al lado o arriba del panel) y con zoom propio; la UI fija va en una cámara
// aparte sin zoom (ver attachUiCamera). Arrastrar mueve, pellizcar (táctil) o
// Ctrl+rueda / + y − (PC) hacen zoom, rueda y flechas desplazan. El zoom inicial
// llena el alto del mapa para que en celular vertical la planta no quede chiquita.

const dragThreshold = 8;
const followLerp = 0.12;
const keyboardSpeed = 260;
const wheelFactor = 0.6;
const dragGraceMs = 80;
const zoomStep = 0.25;
const maxZoom = 2.5;
const minVisibleWorldWidth = 190;
const worldMargin = 12;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const snap = (value) => Math.max(zoomStep, Math.floor(value / zoomStep) * zoomStep);

export class CameraController {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.camera = scene.cameras.main;
    this.enabled = false;
    this.locked = false;
    this.following = null;
    this.drag = null;
    this.pinch = null;
    this.lastDragEndedAt = -Infinity;
    this.viewport = { x: 0, y: 0, width: this.camera.width, height: this.camera.height };
    this.zoom = 1;
    this.userZoom = null;
    this.bindInput();
  }

  // Recalcula viewport, zoom y límites para un nuevo rectángulo de mapa (al crear y al rotar).
  setViewport(rect) {
    const center = this.viewport.width ? this.centerPoint() : null;
    this.viewport = { ...rect };
    this.camera.setViewport(rect.x, rect.y, rect.width, rect.height);
    this.fitZoom = this.computeFitZoom();
    this.minZoom = Math.min(1, snap(Math.min(rect.width / (this.world.width + worldMargin), rect.height / (this.world.height + worldMargin))));
    this.applyZoom(this.userZoom ?? this.fitZoom, center);
  }

  // Zoom que llena el alto del mapa sin dejar ver menos de minVisibleWorldWidth de ancho.
  computeFitZoom() {
    const { width, height } = this.viewport;
    const byHeight = height / (this.world.height + worldMargin);
    // Horizontal (PC o celular acostado): se prioriza ver la planta entera.
    if (width >= height) return clamp(snap(Math.min(byHeight, width / (this.world.width + worldMargin))), 1, maxZoom);
    const byWidth = Math.max(1, width / minVisibleWorldWidth);
    return clamp(snap(Math.min(byHeight, byWidth)), 1, maxZoom);
  }

  applyZoom(zoom, keepCenter = null) {
    const center = keepCenter ?? this.centerPoint();
    this.zoom = clamp(zoom, this.minZoom ?? 1, maxZoom);
    this.camera.setZoom(this.zoom);
    const visibleWidth = this.viewport.width / this.zoom;
    const visibleHeight = this.viewport.height / this.zoom;
    const world = this.world;
    const scrollX = world.width > visibleWidth;
    const scrollY = world.height > visibleHeight;
    this.enabled = scrollX || scrollY;
    // Si el mundo entra entero en un eje, los límites se agrandan para dejarlo centrado.
    const boundsX = scrollX ? world.x : world.x + world.width / 2 - visibleWidth / 2;
    const boundsY = scrollY ? world.y : world.y + world.height / 2 - visibleHeight / 2;
    this.camera.setBounds(boundsX, boundsY, scrollX ? world.width : visibleWidth, scrollY ? world.height : visibleHeight);
    if (center && !this.following) this.camera.centerOn(center.x, center.y);
  }

  zoomBy(delta) {
    if (this.locked) return;
    this.userZoom = clamp(this.zoom + delta, this.minZoom, maxZoom);
    this.applyZoom(this.userZoom);
  }

  resetZoom() {
    this.userZoom = null;
    this.applyZoom(this.fitZoom);
  }

  bindInput() {
    const input = this.scene.input;
    input.addPointer(1);
    input.on('pointerdown', (pointer) => {
      if (this.locked || !this.isInViewport(pointer)) return;
      const touches = this.activeTouches();
      if (touches.length >= 2) {
        this.drag = null;
        this.pinch = { distance: this.touchDistance(touches), zoom: this.zoom };
        this.lastDragEndedAt = this.scene.time.now;
        return;
      }
      this.drag = { startX: pointer.x, startY: pointer.y, scrollX: this.camera.scrollX, scrollY: this.camera.scrollY, active: false };
    });
    input.on('pointermove', (pointer) => {
      if (this.pinch) {
        const touches = this.activeTouches();
        if (touches.length < 2) return;
        const ratio = this.touchDistance(touches) / Math.max(1, this.pinch.distance);
        this.userZoom = clamp(Math.round(this.pinch.zoom * ratio * 8) / 8, this.minZoom, maxZoom);
        if (this.userZoom !== this.zoom) this.applyZoom(this.userZoom);
        return;
      }
      if (!this.drag || !pointer.isDown) return;
      const dx = pointer.x - this.drag.startX;
      const dy = pointer.y - this.drag.startY;
      if (!this.drag.active && Math.abs(dx) + Math.abs(dy) > dragThreshold) {
        this.drag.active = true;
        this.stopFollow();
      }
      if (this.drag.active) this.camera.setScroll(this.drag.scrollX - dx / this.zoom, this.drag.scrollY - dy / this.zoom);
    });
    input.on('pointerup', () => {
      if (this.drag?.active || this.pinch) this.lastDragEndedAt = this.scene.time.now;
      if (this.activeTouches().length < 2) this.pinch = null;
      this.drag = null;
    });
    input.on('wheel', (pointer, objects, deltaX, deltaY, deltaZ, event) => {
      if (this.locked || !this.isInViewport(pointer)) return;
      // Ctrl+rueda (y el pellizco del touchpad, que llega así) hace zoom.
      if (event?.ctrlKey || pointer.event?.ctrlKey) {
        pointer.event?.preventDefault?.();
        this.zoomBy(deltaY > 0 ? -zoomStep : zoomStep);
        return;
      }
      if (!this.enabled) return;
      this.stopFollow();
      this.camera.setScroll(this.camera.scrollX + (deltaX * wheelFactor) / this.zoom, this.camera.scrollY + (deltaY * wheelFactor) / this.zoom);
    });
    const keyboard = input.keyboard;
    this.cursors = keyboard?.createCursorKeys() ?? null;
    if (keyboard) {
      const zoomIn = () => this.zoomBy(zoomStep);
      const zoomOut = () => this.zoomBy(-zoomStep);
      const reset = () => !this.locked && this.resetZoom();
      keyboard.on('keydown-PLUS', zoomIn);
      keyboard.on('keydown-NUMPAD_ADD', zoomIn);
      keyboard.on('keydown-MINUS', zoomOut);
      keyboard.on('keydown-NUMPAD_SUBTRACT', zoomOut);
      keyboard.on('keydown-ZERO', reset);
      this.scene.events.once('shutdown', () => {
        keyboard.off('keydown-PLUS', zoomIn);
        keyboard.off('keydown-NUMPAD_ADD', zoomIn);
        keyboard.off('keydown-MINUS', zoomOut);
        keyboard.off('keydown-NUMPAD_SUBTRACT', zoomOut);
        keyboard.off('keydown-ZERO', reset);
      });
    }
  }

  activeTouches() {
    const input = this.scene.input;
    return [input.pointer1, input.pointer2].filter((pointer) => pointer?.isDown);
  }

  touchDistance([first, second]) {
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  isInViewport(pointer) {
    const viewport = this.viewport;
    return pointer.x >= viewport.x && pointer.x < viewport.x + viewport.width && pointer.y >= viewport.y && pointer.y < viewport.y + viewport.height;
  }

  // true mientras se arrastra o pellizca (o recién se soltó): así no cuenta como toque.
  get isDragging() {
    return Boolean(this.drag?.active || this.pinch) || this.scene.time.now - this.lastDragEndedAt < dragGraceMs;
  }

  update(seconds) {
    if (!this.enabled || this.locked || !this.cursors) return;
    const step = (keyboardSpeed * seconds) / this.zoom;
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
    this.camera.startFollow(sprite, true, followLerp, followLerp);
    this.following = sprite;
  }

  stopFollow() {
    if (!this.following) return;
    this.camera.stopFollow();
    this.following = null;
  }

  centerOn(point, duration = 0) {
    this.stopFollow();
    if (duration > 0 && this.enabled) this.camera.pan(point.x, point.y, duration, 'Sine.easeInOut', true);
    else this.camera.centerOn(point.x, point.y);
  }

  // Lleva la cámara a la otra punta del mundo (para el paneo de presentación).
  jumpToFarEnd() {
    this.stopFollow();
    this.camera.centerOn(this.world.x + this.world.width, this.world.y);
  }

  centerPoint() {
    const view = this.visibleWorldRect;
    return { x: view.x + view.width / 2, y: view.y + view.height / 2 };
  }

  // Rectángulo del mundo visible dentro del mapa (calculado, no espera al render).
  get visibleWorldRect() {
    const camera = this.camera;
    const width = camera.width / this.zoom;
    const height = camera.height / this.zoom;
    return { x: camera.scrollX + camera.width / 2 - width / 2, y: camera.scrollY + camera.height / 2 - height / 2, width, height };
  }

  // Punto del mundo → pantalla (para globos de UI que siguen a un personaje).
  worldToScreen(x, y) {
    const view = this.visibleWorldRect;
    return { x: this.viewport.x + (x - view.x) * this.zoom, y: this.viewport.y + (y - view.y) * this.zoom };
  }
}

// La UI fija (scrollFactor 0) se dibuja en una cámara de pantalla completa sin zoom;
// el mundo, en la cámara del mapa. Se reparte en cada cuadro por el scrollFactor.
export function attachUiCamera(scene) {
  const { width, height } = scene.scale;
  const uiCamera = scene.cameras.add(0, 0, width, height).setName('ui');
  const route = () => {
    const mapId = scene.cameras.main.id;
    const uiId = uiCamera.id;
    for (const object of scene.children.list) object.cameraFilter = object.scrollFactorX === 0 ? mapId : uiId;
  };
  scene.events.on('prerender', route);
  scene.events.on('postupdate', route);
  scene.events.once('shutdown', () => {
    scene.events.off('prerender', route);
    scene.events.off('postupdate', route);
  });
  return uiCamera;
}
