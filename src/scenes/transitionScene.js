// Capa de transiciones, siempre arriba de todo. Tres tipos:
// - loader: pantalla de carga de duración según la frase. La barra hace el 70 %
//   rápido y el 30 % restante lento; figuras animadas que se alternan y una frase
//   de planta. Se usa al abrir el juego, al fichar y al cerrar el turno.
// - wipe: barrido en persianas con título breve para entrar y salir de un combate
//   (hay unos 10 por turno: una espera larga cada vez mataría el ritmo).
// - fade: fundido corto.
// La acción (cambio de escena) corre con la pantalla tapada.
import { palette, textStyle, css } from '../ui/theme.js';
import { PixelBar } from '../ui/uiKit.js';
import { reducedMotion, onScreenResize } from '../ui/screen.js';
import { createLoaderFigure, loaderFigureIds } from '../ui/loaderArt.js';
import { readingMs } from '../ui/reading.js';
import { loadingTips } from '../data/flavor.js';
import { sfx } from '../ui/sfx.js';

// ?fast=1 acorta todas las transiciones (pruebas automáticas).
const speed = new URLSearchParams(window.location.search).get('fast') === '1' ? 0.15 : 1;
const loaderTiming = { durationMs: 2600, coverMs: 200, readyMs: 180, revealMs: 320 };
const wipeTiming = { coverMs: 280, bandDelayMs: 14, holdMs: 120, revealMs: 240 };
const fadeTiming = { coverMs: 180, holdMs: 40, revealMs: 200 };
const figureSwapMs = 1050;
const bandCount = 10;
const maxScreenSide = 1024;

// 0→70 % en el primer cuarto del tiempo; el resto avanza lento y a saltitos.
function loaderProgress(t) {
  if (t <= 0) return 0;
  if (t < 0.25) return 0.7 * Phaser.Math.Easing.Quadratic.Out(t / 0.25);
  const slow = Math.min(1, (t - 0.25) / 0.75);
  const stepped = Math.floor(slow * 10) / 10;
  return Math.min(1, 0.7 + 0.3 * (stepped * 0.65 + slow * 0.35));
}

export class TransitionScene extends Phaser.Scene {
  constructor() {
    super('transition');
  }

  create() {
    this.isCovering = false;
    this.visuals = [];
    this.loader = null;
    this.blocker = this.add.zone(0, 0, this.scale.width, this.scale.height).setOrigin(0);
    onScreenResize(this, () => this.relayout());
  }

  play({ kind = 'fade', title = '', action, durationMs, instant = false }) {
    if (this.isCovering) {
      this.runAction(action);
      return;
    }
    this.isCovering = true;
    this.scene.bringToTop();
    this.blocker.setSize(this.scale.width, this.scale.height).setInteractive();
    if (reducedMotion()) this.playFade({ action });
    else if (kind === 'loader') this.playLoader({ title, action, durationMs: durationMs ?? loaderTiming.durationMs, instant });
    else if (kind === 'wipe') this.playWipe({ title, action });
    else this.playFade({ action });
  }

  runAction(action) {
    try {
      action?.();
    } catch (error) {
      console.error('Transición: la acción falló', error);
    }
  }

  keep(gameObject) {
    this.visuals.push(gameObject);
    return gameObject;
  }

  finish() {
    this.loader?.figure?.destroy();
    this.loader?.bar.destroy();
    this.loader = null;
    this.visuals.forEach((visual) => visual.destroy());
    this.visuals = [];
    this.blocker.disableInteractive();
    this.isCovering = false;
    this.game.events.emit('transitionRevealed');
  }

  fadeOutAll(duration) {
    const targets = [...this.visuals];
    if (this.loader) targets.push(this.loader.bar.graphics, this.loader.figure.container);
    this.tweens.add({ targets, alpha: 0, duration: duration * speed, onComplete: () => this.finish() });
  }

  // ---------- Fundido ----------

  playFade({ action }) {
    const cover = this.keep(this.add.rectangle(0, 0, this.scale.width, this.scale.height, palette.bgDeep, 1).setOrigin(0).setAlpha(0));
    this.tweens.add({
      targets: cover,
      alpha: 1,
      duration: fadeTiming.coverMs * speed,
      onComplete: () => {
        this.runAction(action);
        this.time.delayedCall(fadeTiming.holdMs * speed, () => this.fadeOutAll(fadeTiming.revealMs));
      },
    });
  }

  // ---------- Persianas (combate) ----------

  playWipe({ title, action }) {
    const { width, height } = this.scale;
    sfx.play('whoosh');
    const bandHeight = Math.ceil(height / bandCount);
    const bands = [];
    for (let index = 0; index < bandCount; index++) {
      const fromLeft = index % 2 === 0;
      const color = index % 3 === 0 ? palette.bg : palette.bgDeep;
      bands.push(this.keep(this.add.rectangle(fromLeft ? 0 : width, index * bandHeight, width, bandHeight + 1, color, 1).setOrigin(fromLeft ? 0 : 1, 0).setScale(0, 1)));
    }
    const flash = this.keep(this.add.rectangle(0, 0, width, height, 0xffffff, 0.55).setOrigin(0));
    this.tweens.add({ targets: flash, alpha: 0, duration: 140 * speed });
    const label = title ? this.keep(this.add.text(Math.round(width / 2), Math.round(height / 2), title, textStyle('title', { color: css(palette.yellow) })).setOrigin(0.5).setAlpha(0)) : null;
    const coverTotal = (wipeTiming.coverMs + wipeTiming.bandDelayMs * bandCount) * speed;
    bands.forEach((band, index) => {
      this.tweens.add({ targets: band, scaleX: 1, duration: wipeTiming.coverMs * speed, delay: index * wipeTiming.bandDelayMs * speed, ease: 'Quad.easeOut' });
    });
    if (label) this.tweens.add({ targets: label, alpha: 1, scale: { from: 1.6, to: 1 }, duration: 160 * speed, delay: coverTotal * 0.6 });
    this.time.delayedCall(coverTotal, () => {
      this.runAction(action);
      this.time.delayedCall((wipeTiming.holdMs + (label ? 1050 : 0)) * speed, () => {
        bands.forEach((band, index) => {
          this.tweens.add({ targets: band, scaleX: 0, duration: wipeTiming.revealMs * speed, delay: (bandCount - index) * wipeTiming.bandDelayMs * speed, ease: 'Quad.easeIn' });
        });
        if (label) this.tweens.add({ targets: label, alpha: 0, duration: 120 * speed });
        this.time.delayedCall((wipeTiming.revealMs + wipeTiming.bandDelayMs * (bandCount + 1)) * speed, () => this.finish());
      });
    });
  }

  // ---------- Pantalla de carga ----------

  playLoader({ title, action, durationMs, instant }) {
    // Fondo y franjas más anchos que cualquier pantalla: al rotar solo se reubican.
    const background = this.keep(this.add.rectangle(0, 0, maxScreenSide, maxScreenSide, palette.bgDeep, 1).setOrigin(0));
    const stripeTop = this.keep(this.add.tileSprite(0, 0, maxScreenSide, 4, 'hazard').setOrigin(0));
    const stripeBottom = this.keep(this.add.tileSprite(0, 0, maxScreenSide, 4, 'hazard').setOrigin(0));
    const titleText = this.keep(this.add.text(0, 0, title || 'CARGANDO', textStyle('title', { color: css(palette.yellow) })).setOrigin(0.5));
    const percentText = this.keep(this.add.text(0, 0, '0%', textStyle('label', { color: css(palette.muted) })).setOrigin(0.5, 0));
    const tipText = this.keep(this.add.text(0, 0, Phaser.Utils.Array.GetRandom(loadingTips), textStyle('body', { color: css(palette.muted), align: 'center' })).setOrigin(0.5, 0));
    const bar = new PixelBar(this, { x: 0, y: 0, width: 200, height: 8, color: palette.yellow });
    this.loader = {
      elapsed: 0,
      durationMs: Math.max(durationMs, readingMs(tipText.text)) * speed,
      done: false,
      figureIndex: Phaser.Math.Between(0, loaderFigureIds.length - 1),
      figureTimer: 0,
      figure: null,
      bar,
      background,
      stripeTop,
      stripeBottom,
      titleText,
      percentText,
      tipText,
    };
    this.relayout();
    this.swapFigure();
    const fadeTargets = [...this.visuals, bar.graphics, this.loader.figure.container];
    if (instant) {
      this.runAction(action);
      return;
    }
    fadeTargets.forEach((target) => target.setAlpha(0));
    this.tweens.add({ targets: fadeTargets, alpha: 1, duration: loaderTiming.coverMs * speed, onComplete: () => this.runAction(action) });
  }

  swapFigure() {
    const loader = this.loader;
    loader.figure?.destroy();
    loader.figureIndex = (loader.figureIndex + 1) % loaderFigureIds.length;
    const { width, height } = this.scale;
    loader.figure = createLoaderFigure(this, loaderFigureIds[loader.figureIndex], width / 2, height / 2 - 16);
    const scale = loaderFigureIds[loader.figureIndex] === 'gears' ? 2.25 : 3;
    loader.figure.container.setScale(scale * 0.8);
    this.tweens.add({ targets: loader.figure.container, scale, duration: 180, ease: 'Back.easeOut' });
  }

  update(time, delta) {
    const loader = this.loader;
    if (!loader || loader.done) return;
    const seconds = Math.min(delta, 100) / 1000;
    loader.elapsed += delta;
    loader.figure.update(seconds);
    loader.figureTimer += delta;
    if (loader.figureTimer >= figureSwapMs && loader.durationMs - loader.elapsed >= 950) {
      loader.figureTimer = 0;
      this.swapFigure();
    }
    const progress = loaderProgress(loader.elapsed / loader.durationMs);
    loader.bar.setValue(progress, 1, { animate: false });
    loader.percentText.setText(`${Math.floor(progress * 100)}%`);
    if (loader.elapsed < loader.durationMs) return;
    loader.done = true;
    loader.bar.setValue(1, 1, { animate: false });
    loader.percentText.setText('¡LISTO!').setColor(css(palette.green));
    sfx.play('ready');
    this.time.delayedCall(loaderTiming.readyMs * speed, () => this.fadeOutAll(loaderTiming.revealMs));
  }

  relayout() {
    const { width, height } = this.scale;
    this.blocker.setSize(width, height);
    const loader = this.loader;
    if (!loader) return;
    const centerX = Math.round(width / 2);
    const centerY = Math.round(height / 2);
    const barWidth = Math.min(240, width - 64);
    loader.stripeBottom.setPosition(0, height - 4);
    loader.titleText.setPosition(centerX, centerY - 76);
    loader.figure?.container.setPosition(centerX, centerY - 16);
    loader.bar.setPosition(centerX - Math.round(barWidth / 2), centerY + 34);
    loader.bar.width = barWidth;
    loader.bar.redraw();
    loader.percentText.setPosition(centerX, centerY + 48);
    loader.tipText.setPosition(centerX, centerY + 66).setWordWrapWidth(Math.min(420, width - 48));
  }
}
