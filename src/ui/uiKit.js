import { readingMs, recordMessage } from './reading.js';
import { reducedMotion } from './screen.js';
// Componentes de UI pixel: panel, botón, barra, texto flotante, globo de diálogo,
// toasts y tarjeta centrada (intro, pausa, avisos).
import { palette, textStyle, css } from './theme.js';
import { sfx, haptic } from './sfx.js';
import { punch } from './juice.js';
import { bindCardKeys } from './cardKeys.js';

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
      this.trigger();
    });
    for (const text of [this.labelText, this.subText]) text.setScale(Math.min(1, (width - 8) / Math.max(1, text.width)));
    this.redraw();
  }

  // Confirmar el botón (toque, clic o teclado desde una tarjeta).
  trigger() {
    this.pressed = false;
    this.redraw();
    if (this.enabled) {
      sfx.play('click');
      haptic(8);
      this.flash();
      this.onClick?.();
    } else {
      sfx.play('deny');
      this.onDisabledClick?.();
    }
  }

  setHover(value) {
    this.hovered = value;
    this.redraw();
  }

  // Destello y golpe del texto al confirmar: el toque se siente aunque la
  // acción cambie de pantalla enseguida.
  flash() {
    if (!this.container.active) return;
    const shine = this.scene.add.graphics();
    shine.fillStyle(0xffffff, 1).fillRect(2, 2, this.width - 4, this.height - 4);
    shine.setAlpha(0.45);
    this.container.addAt(shine, 1);
    if (this.container.scrollFactorX === 0) shine.setScrollFactor(0);
    this.scene.tweens.add({ targets: shine, alpha: 0, duration: 160, ease: 'Quad.easeOut', onComplete: () => shine.destroy() });
    punch(this.scene, this.labelText, { amount: 0.12, duration: 140 });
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
    this.scene.tweens.killTweensOf(this.labelText);
    for (const text of [this.labelText, this.subText]) text.setScale(Math.min(1, (this.width - 8) / Math.max(1, text.width)));
    this.labelText.setData('punchBase', this.labelText.scale);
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
  constructor(scene, { x, y, width, height = 6, color = palette.green, background = palette.bgDeep, depth = 0, fixed = false, trail = true }) {
    this.trailEnabled = trail;
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.color = color;
    this.backgroundColor = background;
    this.ratio = 1;
    // Rastro: la parte perdida queda clara un instante y se vacía de a poco.
    this.trail = { ratio: 1 };
    this.graphics = scene.add.graphics().setDepth(depth);
    if (fixed) fixToCamera(this.graphics);
    this.redraw();
  }

  setValue(value, max, { animate = true, color } = {}) {
    const target = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
    if (color !== undefined) this.color = color;
    if (!animate && this.ratio === target && this.lastColor === this.color && !this.scene.tweens.isTweening(this)) return this;
    this.lastColor = this.color;
    this.startTrail(target);
    this.scene.tweens.killTweensOf(this);
    if (animate) {
      this.scene.tweens.add({ targets: this, ratio: target, duration: 260, ease: 'Quad.easeOut', onUpdate: () => this.redraw() });
    } else {
      this.ratio = target;
      this.redraw();
    }
    return this;
  }

  startTrail(target) {
    const trail = this.trail;
    const shown = Math.max(trail.ratio, this.ratio);
    const firstValue = !this.hasValue;
    this.hasValue = true;
    if (firstValue || !this.trailEnabled || target >= shown - 0.004 || reducedMotion()) {
      if (!this.scene.tweens.isTweening(trail)) trail.ratio = target;
      return;
    }
    if (this.scene.tweens.isTweening(trail) && trail.ratio > target) return;
    trail.ratio = shown;
    this.scene.tweens.add({
      targets: trail,
      ratio: target,
      delay: 260,
      duration: 420,
      ease: 'Quad.easeIn',
      onUpdate: () => this.redraw(),
      onComplete: () => this.redraw(),
    });
  }

  redraw() {
    const graphics = this.graphics;
    if (!graphics.active) return;
    graphics.clear();
    graphics.fillStyle(0x000000, 1);
    graphics.fillRect(this.x - 1, this.y - 1, this.width + 2, this.height + 2);
    graphics.fillStyle(this.backgroundColor, 1);
    graphics.fillRect(this.x, this.y, this.width, this.height);
    const trailWidth = Math.round(this.width * this.trail.ratio);
    if (trailWidth > Math.round(this.width * this.ratio)) {
      graphics.fillStyle(0xfff3c4, 0.85);
      graphics.fillRect(this.x, this.y, trailWidth, this.height);
    }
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
    this.scene.tweens.killTweensOf(this.trail);
    this.graphics.destroy();
  }
}

export function floatText(scene, x, y, text, color = palette.text, { kind = 'label', rise = 18, duration = 850, depth = 80 } = {}) {
  const label = scene.add.text(x, y, text, textStyle(kind, { color: css(color) })).setOrigin(0.5).setDepth(depth);
  label.setShadow(1, 1, '#000000', 0, false, true);
  if (!reducedMotion()) {
    label.setScale(1.6);
    scene.tweens.add({ targets: label, scale: 1, duration: 180, ease: 'Back.easeOut' });
  }
  scene.tweens.add({
    targets: label,
    y: reducedMotion() ? y : y - rise,
    alpha: { from: 1, to: 0 },
    duration,
    ease: 'Cubic.easeOut',
    onComplete: () => label.destroy(),
  });
  return label;
}

// clampToScreen: en el combate el globo no se sale de la pantalla; en el mundo de
// la planta (coordenadas que scrollean) se deja libre.
export function speechBubble(scene, x, y, text, { maxWidth = 160, duration = 1500, depth = 90, clampToScreen = true, speaker = null } = {}) {
  duration = Math.max(duration, readingMs(text));
  recordMessage(scene.session, clampToScreen ? 'Combate' : 'Planta', text);
  const label = scene.add.text(4, 1, text, textStyle('body', { color: css(palette.bg), wordWrap: { width: maxWidth - 8 } }));
  const width = Math.ceil(label.width) + 8;
  const height = Math.ceil(label.height) + 3;
  const graphics = scene.add.graphics();
  graphics.fillStyle(0x000000, 1);
  graphics.fillRect(-1, -1, width + 2, height + 2);
  graphics.fillStyle(palette.text, 1);
  graphics.fillRect(0, 0, width, height);
  const left = clampToScreen ? Math.max(4, Math.min(scene.cameras.main.width - width - 4, x - width / 2)) : Math.round(x - width / 2);
  const tailX = Math.max(4, Math.min(width - 6, x - left));
  graphics.fillStyle(0x000000, 1);
  graphics.fillRect(tailX - 3, height, 6, 3);
  graphics.fillStyle(palette.text, 1);
  graphics.fillRect(tailX - 2, height, 4, 2);
  graphics.fillRect(tailX - 1, height + 2, 2, 1);
  const top = clampToScreen ? Math.max(8, y - height - 4) : y - height - 4;
  const container = scene.add.container(left, top, [graphics, label]).setDepth(depth);
  container.setAlpha(0);
  // El globo sigue al personaje, pero el mapa, las alarmas y el minimapa
  // delimitan el espacio de lectura aunque la cámara se desplace o rote.
  if (speaker) {
    fixToCamera(container);
    const place = () => {
      const { map, minimap } = scene.screenLayout;
      const zoom = scene.cameraController?.zoom ?? 1;
      const point = scene.cameraController ? scene.cameraController.worldToScreen(speaker.x, speaker.y)
        : { x: speaker.x - scene.cameras.main.scrollX, y: speaker.y - scene.cameras.main.scrollY };
      const px = point.x, py = point.y;
      const leftEdge = map.x + 4, rightEdge = map.x + map.width - width - 4;
      const sx = Math.max(leftEdge, Math.min(rightEdge, Math.round(px - width / 2)));
      const topEdge = map.y + 5;
      const bottomEdge = (sx + width >= minimap.x ? minimap.y : map.y + map.height) - height - 8;
      const above = py - speaker.displayHeight * zoom - height - 7;
      container.setPosition(sx, Math.round(Math.max(topEdge, Math.min(bottomEdge, above < topEdge ? py + 5 : above))));
      const hidden = Boolean(scene.paused || scene.quietDialog?.open || scene.hud.toasts.active);
      container.setVisible(!hidden);
      lifetime.paused = hidden;
    };
    const lifetime = scene.time.delayedCall(duration, () => container.destroy());
    scene.events.on('postupdate', place);
    container.once('destroy', () => scene.events.off('postupdate', place));
    place();
    scene.tweens.add({ targets: container, alpha: 1, duration: reducedMotion() ? 0 : 150 });
  } else {
    scene.tweens.add({ targets: container, alpha: 1, y: container.y - 2, duration: 120 });
    scene.time.delayedCall(duration, () => {
      if (!container.active) return;
      scene.tweens.add({ targets: container, alpha: 0, duration: 200, onComplete: () => container.destroy() });
    });
  }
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
    // Se conserva el parámetro maxQueue por compatibilidad. Ningún aviso se descarta.
    this.onUpdate = () => {
      if (this.lifetime) this.lifetime.paused = Boolean(scene.paused || scene.quietDialog?.open);
    };
    scene.events.on('preupdate', this.onUpdate);
    this.queue = [];
    this.active = null;
    this.destroyed = false;
  }

  push(text, color = palette.yellow, duration = 2200) {
    if (this.destroyed) return;
    recordMessage(this.scene.session, 'Aviso', text);
    duration = Math.max(duration, readingMs(text));
    this.queue.push({ text, color, duration });
    if (!this.active) this.showNext();
  }

  alarm(text, color, duration = 3000) {
    if (this.destroyed) return;
    recordMessage(this.scene.session, 'Alarma', text);
    const item = { text, color, duration: Math.max(duration, readingMs(text)), urgent: true };
    if (this.active && !this.current.urgent) {
      this.lifetime?.remove();
      this.scene.tweens.killTweensOf(this.active);
      this.active.destroy();
      this.active = null;
      this.queue.unshift(this.current);
    }
    const normal = this.queue.findIndex(entry => !entry.urgent);
    this.queue.splice(normal < 0 ? this.queue.length : normal, 0, item);
    if (!this.active) this.showNext();
  }

  pending() {
    return this.active ? [this.current, ...this.queue] : [...this.queue];
  }

  showNext() {
    if (this.destroyed) return;
    const item = this.queue.shift();
    this.current = item;
    if (!item) {
      this.active = null;
      return;
    }
    const label = this.scene.add.text(this.width / 2, 6, item.text, textStyle('body', { color: css(item.color), align: 'center', wordWrap: { width: this.width - 16 } })).setOrigin(0.5, 0);
    const height = Math.ceil(label.height) + 12;
    const graphics = drawPanel(this.scene.add.graphics(), 0, 0, this.width, height, { fill: palette.bgDeep, border: item.color, alpha: 0.95 });
    const still = reducedMotion();
    const container = this.scene.add.container(this.x, still ? this.y : this.y - 14, [graphics, label]).setDepth(this.depth).setAlpha(0);
    if (this.fixed) fixToCamera(container);
    this.active = container;
    this.scene.tweens.add({ targets: container, alpha: 1, y: this.y, duration: still ? 120 : 260, ease: 'Back.easeOut' });
    // Las alarmas sacuden el cartel para diferenciarse de un aviso común.
    if (item.urgent && !still) {
      this.scene.tweens.add({ targets: container, x: this.x + 3, duration: 45, delay: 200, yoyo: true, repeat: 3, ease: 'Sine.easeInOut', onComplete: () => container.active && container.setX(this.x) });
    }
    this.lifetime = this.scene.time.delayedCall(item.duration, () => {
      if (this.destroyed || this.active !== container) return;
      this.scene.tweens.add({
        targets: container,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          container.destroy();
          if (this.active === container) this.showNext();
        },
      });
    });
  }

  destroy() {
    this.destroyed = true;
    this.scene.events.off('preupdate', this.onUpdate);
    this.queue = [];
    this.lifetime?.remove();
    this.active?.destroy();
    this.active = null;
  }
}

// Tarjeta centrada en un área (oscurece la pantalla y bloquea el input de abajo).
// Los bloques de texto se ajustan al ancho; el alto del panel sale del contenido.
// Devuelve la lista de objetos para destruirlos juntos.
export function createCardOverlay(scene, { area, width = 380, blocks, buttons = [], shade = 0.6, depth = 200, fixed = true }) {
  const items = [];
  const keep = (item) => {
    if (fixed && !item.container) fixToCamera(item);
    items.push(item);
    return item;
  };
  const backdrop = keep(scene.add.rectangle(0, 0, scene.scale.width, scene.scale.height, palette.bgDeep, shade).setOrigin(0).setDepth(depth).setInteractive());
  const cardWidth = Math.min(width, area.width - 16);
  const texts = blocks.map((block) => scene.add
    .text(0, 0, block.text, textStyle(block.kind ?? 'body', { color: css(block.color ?? palette.text), align: 'center', wordWrap: { width: cardWidth - 28 } }))
    .setOrigin(0.5, 0)
    .setDepth(depth + 2));
  const buttonHeight = 32;
  const buttonGap = 8;
  const textHeight = texts.reduce((sum, text, index) => sum + text.height + (index ? blocks[index].gap ?? 6 : 0), 0);
  const buttonsHeight = buttons.length ? 14 + buttons.length * buttonHeight + (buttons.length - 1) * buttonGap : 0;
  const cardHeight = textHeight + buttonsHeight + 32;
  const centerX = Math.round(area.x + area.width / 2);
  const top = Math.round(Math.max(area.y + 8, area.y + (area.height - cardHeight) / 2));
  keep(createPanel(scene, centerX - Math.round(cardWidth / 2), top, cardWidth, cardHeight, { depth: depth + 1 }));
  let y = top + 16;
  texts.forEach((text, index) => {
    if (index) y += blocks[index].gap ?? 6;
    text.setPosition(centerX, y);
    y += text.height;
    keep(text);
  });
  if (buttons.length) y += 14;
  const pixelButtons = buttons.map((button) => {
    const buttonWidth = Math.min(button.width ?? 220, cardWidth - 28);
    const pixelButton = keep(new PixelButton(scene, { ...button, x: centerX - Math.round(buttonWidth / 2), y, width: buttonWidth, height: buttonHeight, depth: depth + 3, fixed }));
    y += buttonHeight + buttonGap;
    return pixelButton;
  });
  animateCardIn(scene, backdrop, shade, items.slice(1).map((item) => item.container ?? item));
  const keys = bindCardKeys(scene, pixelButtons);
  if (keys) items.push(keys);
  return items;
}

// Entrada de la tarjeta: el fondo se oscurece y el contenido sube escalonado.
function animateCardIn(scene, backdrop, shade, parts) {
  const still = reducedMotion();
  backdrop.setFillStyle(palette.bgDeep, 0);
  const fade = scene.tweens.addCounter({ from: 0, to: shade, duration: 160, onUpdate: (tween) => backdrop.active && backdrop.setFillStyle(palette.bgDeep, tween.getValue()) });
  backdrop.once('destroy', () => fade.remove());
  parts.forEach((part, index) => {
    const finalY = part.y;
    part.setAlpha(0);
    if (!still) part.setY(finalY + 10);
    const tween = scene.tweens.add({ targets: part, alpha: 1, y: finalY, duration: still ? 120 : 240, delay: index ? 50 + index * 28 : 30, ease: 'Back.easeOut' });
    part.once('destroy', () => tween.remove());
  });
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
