// Componentes de UI pixel: panel, botón, barra, texto flotante, globo de diálogo y toasts.
import { palette, textStyle, css, gameWidth } from './theme.js';
import { sfx } from './sfx.js';

export function drawPanel(graphics, x, y, width, height, { fill = palette.panel, border = palette.border, alpha = 1 } = {}) {
  graphics.fillStyle(0x000000, 0.45 * alpha);
  graphics.fillRect(x + 2, y + 2, width, height);
  graphics.fillStyle(border, alpha);
  graphics.fillRect(x, y, width, height);
  graphics.fillStyle(fill, alpha);
  graphics.fillRect(x + 2, y + 2, width - 4, height - 4);
  graphics.fillStyle(0xffffff, 0.06 * alpha);
  graphics.fillRect(x + 2, y + 2, width - 4, 2);
  return graphics;
}

// Los objetos "fijos" no se mueven con la cámara (UI sobre un mapa con scroll).
// En un Container se fija también cada hijo: el dibujo usa el scrollFactor del
// container, pero el hit-test de input usa el de cada hijo.
export function fixToCamera(gameObject) {
  gameObject.setScrollFactor(0);
  if (gameObject.type === 'Container') gameObject.list.forEach((child) => fixToCamera(child));
  return gameObject;
}

export function createPanel(scene, x, y, width, height, options = {}) {
  const graphics = scene.add.graphics();
  if (options.depth !== undefined) graphics.setDepth(options.depth);
  if (options.fixed) fixToCamera(graphics);
  return drawPanel(graphics, x, y, width, height, options);
}

export class PixelButton {
  constructor(scene, { x, y, width, height, label, sublabel = '', onClick, onDisabledClick, enabled = true, accent = palette.yellow, labelKind = 'label', depth = 0, fixed = false }) {
    this.scene = scene;
    this.width = width;
    this.height = height;
    this.onClick = onClick;
    this.onDisabledClick = onDisabledClick;
    this.enabled = enabled;
    this.accent = accent;
    this.hovered = false;
    this.pressed = false;
    this.selected = false;

    this.container = scene.add.container(x, y).setDepth(depth);
    this.background = scene.add.graphics();
    this.labelText = scene.add.text(0, 0, label, textStyle(labelKind)).setOrigin(0.5);
    this.subText = scene.add.text(0, 0, sublabel, textStyle('body', { color: css(palette.muted) })).setOrigin(0.5);
    this.hitZone = scene.add.zone(0, 0, width, height).setOrigin(0).setInteractive({ useHandCursor: true });
    this.container.add([this.background, this.labelText, this.subText, this.hitZone]);
    if (fixed) fixToCamera(this.container);

    this.hitZone.on('pointerover', () => this.setHover(true));
    this.hitZone.on('pointerout', () => {
      this.pressed = false;
      this.setHover(false);
    });
    this.hitZone.on('pointerdown', () => {
      this.pressed = true;
      this.redraw();
    });
    this.hitZone.on('pointerup', () => {
      if (!this.pressed) return;
      this.pressed = false;
      this.redraw();
      if (this.enabled) {
        sfx.play('click');
        this.onClick?.();
      } else {
        sfx.play('deny');
        this.onDisabledClick?.();
      }
    });
    this.redraw();
  }

  setHover(value) {
    this.hovered = value;
    this.redraw();
  }

  redraw() {
    const graphics = this.background;
    const offset = this.pressed ? 1 : 0;
    const active = this.enabled && (this.hovered || this.selected);
    const border = this.enabled ? (active ? this.accent : palette.borderLight) : palette.border;
    const fill = this.enabled ? (this.pressed ? palette.panelLight : palette.panel) : palette.bgDeep;
    graphics.clear();
    graphics.fillStyle(0x000000, 0.5);
    graphics.fillRect(2, 2, this.width, this.height);
    graphics.fillStyle(border, 1);
    graphics.fillRect(offset, offset, this.width, this.height);
    graphics.fillStyle(fill, 1);
    graphics.fillRect(offset + 2, offset + 2, this.width - 4, this.height - 4);
    if (this.enabled) {
      graphics.fillStyle(0xffffff, 0.07);
      graphics.fillRect(offset + 2, offset + 2, this.width - 4, 2);
    }
    const hasSub = this.subText.text.length > 0;
    this.labelText.setPosition(this.width / 2 + offset, (hasSub ? this.height / 2 - 6 : this.height / 2) + offset);
    this.subText.setPosition(this.width / 2 + offset, this.height / 2 + 7 + offset);
    this.labelText.setColor(css(this.enabled ? (this.selected ? this.accent : palette.text) : palette.dim));
    this.subText.setColor(css(this.enabled ? palette.muted : palette.dim));
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    this.redraw();
    return this;
  }

  setSelected(selected) {
    this.selected = selected;
    this.redraw();
    return this;
  }

  setLabel(label, sublabel = this.subText.text) {
    this.labelText.setText(label);
    this.subText.setText(sublabel);
    this.redraw();
    return this;
  }

  setVisible(visible) {
    this.container.setVisible(visible);
    if (this.hitZone.input) this.hitZone.input.enabled = visible;
    return this;
  }

  destroy() {
    this.container.destroy();
  }
}

export class PixelBar {
  constructor(scene, { x, y, width, height = 6, color = palette.green, background = palette.bgDeep, depth = 0, fixed = false }) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.color = color;
    this.backgroundColor = background;
    this.ratio = 1;
    this.graphics = scene.add.graphics().setDepth(depth);
    if (fixed) fixToCamera(this.graphics);
    this.redraw();
  }

  setValue(value, max, { animate = true, color } = {}) {
    const target = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    if (color !== undefined) this.color = color;
    this.scene.tweens.killTweensOf(this);
    if (animate) {
      this.scene.tweens.add({ targets: this, ratio: target, duration: 260, ease: 'Quad.easeOut', onUpdate: () => this.redraw() });
    } else {
      this.ratio = target;
      this.redraw();
    }
    return this;
  }

  redraw() {
    const graphics = this.graphics;
    graphics.clear();
    graphics.fillStyle(0x000000, 1);
    graphics.fillRect(this.x - 1, this.y - 1, this.width + 2, this.height + 2);
    graphics.fillStyle(this.backgroundColor, 1);
    graphics.fillRect(this.x, this.y, this.width, this.height);
    const fillWidth = Math.round(this.width * this.ratio);
    if (fillWidth > 0) {
      graphics.fillStyle(this.color, 1);
      graphics.fillRect(this.x, this.y, fillWidth, this.height);
      graphics.fillStyle(0xffffff, 0.25);
      graphics.fillRect(this.x, this.y, fillWidth, 1);
    }
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.redraw();
    return this;
  }

  setVisible(visible) {
    this.graphics.setVisible(visible);
    return this;
  }

  setAlpha(alpha) {
    this.graphics.setAlpha(alpha);
    return this;
  }

  destroy() {
    this.scene.tweens.killTweensOf(this);
    this.graphics.destroy();
  }
}

export function floatText(scene, x, y, text, color = palette.text, { kind = 'label', rise = 18, duration = 850, depth = 80 } = {}) {
  const label = scene.add.text(x, y, text, textStyle(kind, { color: css(color) })).setOrigin(0.5).setDepth(depth);
  label.setShadow(1, 1, '#000000', 0, false, true);
  scene.tweens.add({
    targets: label,
    y: y - rise,
    alpha: { from: 1, to: 0 },
    duration,
    ease: 'Cubic.easeOut',
    onComplete: () => label.destroy(),
  });
  return label;
}

export function speechBubble(scene, x, y, text, { maxWidth = 160, duration = 1500, depth = 90 } = {}) {
  const label = scene.add.text(4, 1, text, textStyle('body', { color: css(palette.bg), wordWrap: { width: maxWidth - 8 } }));
  const width = Math.ceil(label.width) + 8;
  const height = Math.ceil(label.height) + 3;
  const graphics = scene.add.graphics();
  graphics.fillStyle(0x000000, 1);
  graphics.fillRect(-1, -1, width + 2, height + 2);
  graphics.fillStyle(palette.text, 1);
  graphics.fillRect(0, 0, width, height);
  const left = Math.max(4, Math.min(gameWidth - width - 4, x - width / 2));
  const tailX = Math.max(4, Math.min(width - 6, x - left));
  graphics.fillStyle(0x000000, 1);
  graphics.fillRect(tailX - 3, height, 6, 3);
  graphics.fillStyle(palette.text, 1);
  graphics.fillRect(tailX - 2, height, 4, 2);
  graphics.fillRect(tailX - 1, height + 2, 2, 1);
  const container = scene.add.container(left, y - height - 4, [graphics, label]).setDepth(depth);
  container.setAlpha(0);
  scene.tweens.add({ targets: container, alpha: 1, y: container.y - 2, duration: 120 });
  scene.time.delayedCall(duration, () => {
    scene.tweens.add({ targets: container, alpha: 0, duration: 200, onComplete: () => container.destroy() });
  });
  return container;
}

// Cola de avisos en la parte superior del mapa.
export class ToastQueue {
  constructor(scene, { x, y, width, depth = 100, maxQueue = 3, fixed = false }) {
    this.scene = scene;
    this.fixed = fixed;
    this.x = x;
    this.y = y;
    this.width = width;
    this.depth = depth;
    this.maxQueue = maxQueue;
    this.queue = [];
    this.active = null;
  }

  push(text, color = palette.yellow, duration = 2200) {
    this.queue.push({ text, color, duration });
    while (this.queue.length > this.maxQueue) this.queue.shift();
    if (!this.active) this.showNext();
  }

  showNext() {
    const item = this.queue.shift();
    if (!item) {
      this.active = null;
      return;
    }
    const label = this.scene.add.text(this.width / 2, 6, item.text, textStyle('body', { color: css(item.color), align: 'center', wordWrap: { width: this.width - 16 } })).setOrigin(0.5, 0);
    const height = Math.ceil(label.height) + 12;
    const graphics = drawPanel(this.scene.add.graphics(), 0, 0, this.width, height, { fill: palette.bgDeep, border: item.color, alpha: 0.95 });
    const container = this.scene.add.container(this.x, this.y - 8, [graphics, label]).setDepth(this.depth).setAlpha(0);
    if (this.fixed) fixToCamera(container);
    this.active = container;
    this.scene.tweens.add({ targets: container, alpha: 1, y: this.y, duration: 160 });
    this.scene.time.delayedCall(item.duration, () => {
      this.scene.tweens.add({
        targets: container,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          container.destroy();
          this.showNext();
        },
      });
    });
  }
}

export function tweenPromise(scene, config) {
  return new Promise((resolve) => {
    scene.tweens.add({ ...config, onComplete: () => resolve() });
  });
}

export function wait(scene, milliseconds) {
  return new Promise((resolve) => {
    if (milliseconds <= 0) {
      resolve();
      return;
    }
    scene.time.delayedCall(milliseconds, resolve);
  });
}
