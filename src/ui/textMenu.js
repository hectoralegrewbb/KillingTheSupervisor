// Menú de texto sin recuadros, estilo retro: un cursor titila junto a la opción
// elegida, el mouse la resalta al pasar, en pantallas táctiles se toca y en PC
// también se navega con flechas + Enter. Incluye un link de texto suelto.
import { palette, textStyle, css } from './theme.js';
import { fixToCamera } from './uiKit.js';
import { sfx, haptic } from './sfx.js';
import { reducedMotion } from './screen.js';
import { punch } from './juice.js';

const cursorBlinkMs = 360;
const selectedNudge = 3;

export class TextMenu {
  constructor(scene, { x, y, items, spacing = 14, labelKind = 'title', width = 300, depth = 10, fixed = false, keyboard = true }) {
    this.scene = scene;
    this.entries = [];
    this.selectedIndex = -1;
    this.container = scene.add.container(Math.round(x), Math.round(y)).setDepth(depth);
    this.cursor = scene.add.graphics();
    this.container.add(this.cursor);

    let top = 0;
    items.forEach((item, index) => {
      const enabled = item.enabled !== false;
      const label = scene.add.text(0, top, item.label, textStyle(item.labelKind ?? labelKind, { color: css(enabled ? palette.text : palette.dim) })).setOrigin(0.5, 0);
      const parts = [label];
      let height = label.height;
      let sub = null;
      if (item.sublabel) {
        sub = scene.add
          .text(0, top + label.height + 3, item.sublabel, textStyle('body', { color: css(enabled ? palette.muted : palette.dim), align: 'center', wordWrap: { width } }))
          .setOrigin(0.5, 0);
        parts.push(sub);
        height += 3 + sub.height;
      }
      const hitWidth = Math.max(width, label.width + 48);
      const zone = scene.add.zone(-hitWidth / 2, top - 5, hitWidth, height + 10).setOrigin(0).setInteractive({ useHandCursor: true });
      parts.push(zone);
      this.container.add(parts);
      const entry = { item, label, sub, zone, top, enabled, pressed: false };
      zone.on('pointerover', () => this.select(index));
      zone.on('pointerdown', () => {
        entry.pressed = true;
        this.select(index, false);
      });
      zone.on('pointerout', () => {
        entry.pressed = false;
      });
      zone.on('pointerup', () => {
        if (!entry.pressed) return;
        entry.pressed = false;
        this.activate(index);
      });
      this.entries.push(entry);
      top += height + spacing;
    });
    this.height = Math.max(0, top - spacing);
    if (fixed) fixToCamera(this.container);

    this.blinkTween = scene.tweens.add({ targets: this.cursor, alpha: 0.25, duration: cursorBlinkMs, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.keyHandlers = keyboard ? this.bindKeyboard() : [];
    const first = this.entries.findIndex((entry) => entry.enabled);
    this.select(first >= 0 ? first : 0, false);
  }

  bindKeyboard() {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) return [];
    const handlers = [
      ['keydown-UP', () => this.move(-1)],
      ['keydown-DOWN', () => this.move(1)],
      ['keydown-W', () => this.move(-1)],
      ['keydown-S', () => this.move(1)],
      ['keydown-ENTER', () => this.activate(this.selectedIndex)],
      ['keydown-SPACE', () => this.activate(this.selectedIndex)],
    ];
    handlers.forEach(([eventName, handler]) => keyboard.on(eventName, handler));
    return handlers;
  }

  move(step) {
    if (!this.entries.length) return;
    let index = this.selectedIndex;
    for (let tries = 0; tries < this.entries.length; tries++) {
      index = (index + step + this.entries.length) % this.entries.length;
      if (this.entries[index].enabled) break;
    }
    this.select(index);
  }

  select(index, withSound = true) {
    if (index === this.selectedIndex || !this.entries[index]) return;
    if (withSound && this.selectedIndex >= 0) sfx.play('tick');
    this.selectedIndex = index;
    this.entries.forEach((entry, entryIndex) => {
      const active = entryIndex === index;
      const accent = entry.item.accent ?? palette.yellow;
      entry.label.setColor(css(!entry.enabled ? palette.dim : active ? accent : palette.text));
    });
    const entry = this.entries[index];
    const still = reducedMotion();
    // La opción elegida se corre unos píxeles y el cursor se desliza hasta ella.
    this.entries.forEach((other, otherIndex) => {
      const targetX = otherIndex === index && !still ? selectedNudge : 0;
      this.scene.tweens.add({ targets: other.label, x: targetX, duration: still ? 0 : 120, ease: 'Quad.easeOut' });
    });
    const x = (still ? 0 : selectedNudge) - entry.label.width / 2 - 10;
    const y = entry.top + entry.label.height / 2;
    const color = entry.enabled ? entry.item.accent ?? palette.yellow : palette.dim;
    this.cursor.clear();
    this.cursor.fillStyle(color, 1);
    this.cursor.fillTriangle(-6, -5, -6, 5, 0, 0);
    this.cursor.setAlpha(1);
    if (!this.cursorPlaced || still) this.cursor.setPosition(x, y);
    else this.scene.tweens.add({ targets: this.cursor, x, y, duration: 110, ease: 'Quad.easeOut' });
    this.cursorPlaced = true;
  }

  activate(index) {
    const entry = this.entries[index];
    if (!entry) return;
    if (!entry.enabled) {
      sfx.play('deny');
      entry.item.onDisabled?.();
      return;
    }
    sfx.play('click');
    haptic(8);
    // Destello blanco breve sobre la opción confirmada.
    entry.label.setColor(css(palette.text));
    punch(this.scene, entry.label, { amount: 0.1, duration: 160 });
    this.scene.time.delayedCall(90, () => entry.label.active && entry.label.setColor(css(entry.item.accent ?? palette.yellow)));
    entry.item.onSelect?.();
  }

  destroy() {
    const keyboard = this.scene.input.keyboard;
    this.keyHandlers.forEach(([eventName, handler]) => keyboard?.off(eventName, handler));
    this.blinkTween.remove();
    this.container.destroy();
  }
}

// Texto clickeable suelto (sonido, pantalla completa): se ilumina al pasar el mouse.
export function createTextLink(scene, { x, y, text, originX = 0, originY = 0, kind = 'label', color = palette.muted, hover = palette.yellow, depth = 10, onClick }) {
  const label = scene.add.text(Math.round(x), Math.round(y), text, textStyle(kind, { color: css(color) })).setOrigin(originX, originY).setDepth(depth);
  label.setPadding(6, 6, 6, 6);
  label.setInteractive({ useHandCursor: true });
  label.on('pointerover', () => label.setColor(css(hover)));
  label.on('pointerout', () => label.setColor(css(color)));
  let press = null;
  label.on('pointerdown', pointer => { press = { id: pointer.id, x: pointer.x, y: pointer.y }; });
  label.on('pointerout', () => { press = null; });
  label.on('pointermove', pointer => {
    if (press && Math.hypot(pointer.x - press.x, pointer.y - press.y) > 7) press = null;
  });
  label.on('pointerup', pointer => {
    const start = press;
    press = null;
    if (!start || pointer.id !== start.id || Math.hypot(pointer.x - start.x, pointer.y - start.y) > 7) return;
    sfx.play('click');
    onClick?.(label);
  });
  return label;
}

// Selector ◀ valor ▶ sin recuadro (apariencia, clase). Tocar el valor también avanza.
export function createArrowSelector(scene, { x, y, width, label = '', labelWidth = 0, value, kind = 'label', color = palette.text, depth = 10, onChange }) {
  const container = scene.add.container(Math.round(x), Math.round(y)).setDepth(depth);
  const parts = [];
  if (label) parts.push(scene.add.text(0, 0, label, textStyle('label', { color: css(palette.muted) })).setOrigin(0, 0.5));
  const left = labelWidth;
  const valueText = scene.add.text(Math.round((left + width) / 2), 0, value, textStyle(kind, { color: css(color) })).setOrigin(0.5);
  const arrows = scene.add.graphics();
  arrows.fillStyle(palette.yellow, 1);
  arrows.fillTriangle(left + 2, 0, left + 9, -6, left + 9, 6);
  arrows.fillTriangle(width - 2, 0, width - 9, -6, width - 9, 6);
  parts.push(valueText, arrows);
  const bind = (zone, step) => {
    zone.setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => {
      sfx.play('tick');
      onChange?.(step);
    });
    parts.push(zone);
  };
  bind(scene.add.zone(left - 6, -13, 30, 26).setOrigin(0), -1);
  bind(scene.add.zone(width - 24, -13, 30, 26).setOrigin(0), 1);
  bind(scene.add.zone(left + 26, -13, Math.max(10, width - left - 52), 26).setOrigin(0), 1);
  container.add(parts);
  return {
    container,
    width,
    left,
    setValue(text, newColor = color) {
      valueText.setText(text).setColor(css(newColor));
    },
    destroy() {
      container.destroy();
    },
  };
}
