// Menú de texto sin recuadros, estilo retro: un cursor titila junto a la opción
// elegida, el mouse la resalta al pasar, en pantallas táctiles se toca y en PC
// también se navega con flechas + Enter. Incluye un link de texto suelto.
import { palette, textStyle, css } from './theme.js';
import { fixToCamera } from './uiKit.js';
import { sfx } from './sfx.js';

const cursorBlinkMs = 360;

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
    const x = -entry.label.width / 2 - 10;
    const y = entry.top + entry.label.height / 2;
    const color = entry.enabled ? entry.item.accent ?? palette.yellow : palette.dim;
    this.cursor.clear();
    this.cursor.fillStyle(color, 1);
    this.cursor.fillTriangle(x - 6, y - 5, x - 6, y + 5, x, y);
    this.cursor.setAlpha(1);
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
  label.on('pointerup', () => {
    sfx.play('click');
    onClick?.(label);
  });
  return label;
}
