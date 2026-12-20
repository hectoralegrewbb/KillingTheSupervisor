import { locale } from '../core/i18n.js';
import { message as tr } from '../data/messages.js';
import { mixer } from '../ui/mixer.js';
// Menú principal estilo retro, sin recuadros: CONTINUAR la partida en curso (pasa
// por el vestuario) o PARTIDA NUEVA eligiendo la duración del turno y armando el
// técnico (la planta es sorpresa: se genera al fichar). Si cambia el tamaño de
// pantalla, la escena se rearma en la misma vista.
// Parámetros de URL para pruebas: ?seed=ABC123&mode=expres&autostart=1&fast=1
import { readRun, startNewRun, readBestRun, createDaySession, abandonInfo } from '../systems/runManager.js';
import { readBestScore } from '../core/storage.js';
import { shiftModes } from '../config/balance.js';
import { formatThousands } from '../systems/scoreSystem.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { TextMenu, createTextLink } from '../ui/textMenu.js';
import { screenInfo, onScreenResize } from '../ui/screen.js';
import { openPractice } from './practice.js';
import { transitionTo, whenRevealed } from '../ui/transitions.js';
import { sfx } from '../ui/sfx.js';
import { version } from '../ui/betaPanel.js';
import { reducedMotion } from '../ui/screen.js';
import { ensurePixelTexture, burst, staggerIn } from '../ui/juice.js';

// La presentación completa (letras que caen) solo al abrir el juego; al volver
// de una partida o al rotar, el menú aparece con una entrada corta.
let introPlayed = false;

const gameVersion = 'v' + version;

const modeBlurbs = {
  completo: tr('menuScene.fullHint'),
  expres: tr('menuScene.shortHint'),
};

const modeShortLabels = { completo: tr('menuScene.full'), expres: tr('menuScene.short') };

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  init(data) {
    const params = new URLSearchParams(window.location.search);
    this.practice = params.get('practica') === '1' && !data?.fromGame;
    this.forcedSeed = params.get('seed')?.toUpperCase() ?? null;
    const requestedMode = params.get('mode');
    this.autostartMode = !this.practice && !data?.fromGame && params.get('autostart') === '1' ? (shiftModes[requestedMode] ? requestedMode : 'completo') : null;
    this.view = data?.view ?? 'main';
    this.starting = false;
  }

  create() {
    mixer.setState('menu');
    this.screen = screenInfo(this);
    this.metrics = this.screen.portrait ? this.portraitMetrics(this.screen.height) : { titleY: 22, beltY: 100, charY: 92, charX: 56, subtitleKind: 'bodyLarge', menuTop: 118 };
    this.items = [];
    this.fullIntro = !introPlayed && !reducedMotion() && !this.practice && !this.autostartMode;
    introPlayed = true;
    this.drawBackground();
    this.drawTitle();
    this.drawFooter();
    this.showView(this.view);
    this.input.once('pointerdown', () => sfx.unlock());
    onScreenResize(this, () => this.scene.restart({ fromGame: !this.practice || !document.querySelector('dialog[open]'), view: this.view }));
    if (this.practice) whenRevealed(this, () => openPractice(this));
    else if (this.autostartMode) this.time.delayedCall(50, () => this.startNewGame(this.autostartMode));
  }

  // En vertical el bloque del título y el menú se reparten según el alto disponible.
  portraitMetrics(height) {
    // En pantallas altas el bloque baja hacia el centro para no dejar un vacío abajo.
    const titleY = Math.round(Math.max(46, height * 0.13));
    const beltY = titleY + 134;
    return { titleY, beltY, charY: beltY - 4, charX: 44, subtitleKind: 'body', menuTop: beltY + Math.round(Math.max(34, height * 0.11)) };
  }

  drawBackground() {
    const { width, height } = this.screen;
    this.add.tileSprite(0, 0, width, height, 'floorTile').setOrigin(0);
    this.add.rectangle(0, 0, width, height, palette.bgDeep, 0.6).setOrigin(0);
    this.add.tileSprite(0, 0, width, 4, 'hazard').setOrigin(0);
    this.add.tileSprite(0, height - 4, width, 4, 'hazard').setOrigin(0);
    this.belt = this.add.tileSprite(0, this.metrics.beltY, width, 6, 'belt').setOrigin(0);
    this.cookies = this.add.tileSprite(0, this.metrics.beltY, width, 6, 'cookies').setOrigin(0).setTint(0xd9a066);
    this.drawDust();
  }

  // Polvillo de harina que sube despacio: la planta respira detrás del menú.
  drawDust() {
    if (reducedMotion()) return;
    const { width, height } = this.screen;
    const key = ensurePixelTexture(this);
    for (let index = 0; index < 18; index++) {
      const mote = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), key).setAlpha(0).setTint(index % 3 ? palette.muted : palette.yellowDark);
      const rise = Phaser.Math.Between(30, 70);
      const peak = Phaser.Math.FloatBetween(0.15, 0.4);
      const startY = mote.y;
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: Phaser.Math.Between(4000, 8000),
        delay: Phaser.Math.Between(0, 4000),
        repeat: -1,
        onUpdate: (tween) => {
          const t = tween.getValue();
          mote.setPosition(mote.x, Math.round(startY - rise * t));
          mote.setAlpha(peak * Math.sin(Math.PI * t));
        },
      });
    }
  }

  update(time, delta) {
    this.belt.tilePositionX -= delta * 0.03;
    this.cookies.tilePositionX -= delta * 0.03;
  }

  drawTitle() {
    const { width, centerX } = this.screen;
    const { titleY, charX, charY, subtitleKind } = this.metrics;
    const kicker = this.add.text(centerX, titleY, 'DON’T KILL THE', textStyle('title', { color: css(palette.red) })).setOrigin(0.5);
    this.titleLetters = this.drawTitleLetters(centerX, titleY + 30);
    const subtitle = this.add
      .text(centerX, titleY + 52, tr('menuScene.subtitle'), textStyle(subtitleKind, { color: css(palette.muted), align: 'center', wordWrap: { width: width - 32 } }))
      .setOrigin(0.5, 0);

    const tech = this.add.sprite(charX, charY, 'char_tecnico', 0).setScale(3).setOrigin(0.5, 1);
    const boss = this.add.sprite(width - charX, charY, 'char_supervisor', 0).setScale(3).setOrigin(0.5, 1).setFlipX(true);
    this.animateTitleIn({ kicker, subtitle, tech, boss });
    let frame = 0;
    this.time.addEvent({
      delay: 380,
      loop: true,
      callback: () => {
        frame = 1 - frame;
        tech.setFrame(frame);
        boss.setFrame(1 - frame);
      },
    });
  }

  // SUPERVISOR letra por letra: caen al abrir, después ondulan y cada tanto brillan.
  drawTitleLetters(centerX, y) {
    const word = 'SUPERVISOR';
    const probe = this.add.text(0, 0, word, textStyle('huge'));
    const letterWidth = probe.width / word.length;
    probe.destroy();
    const left = centerX - (letterWidth * word.length) / 2 + letterWidth / 2;
    return [...word].map((char, index) => {
      const letter = this.add.text(Math.round(left + index * letterWidth), y, char, textStyle('huge')).setOrigin(0.5);
      letter.setShadow(3, 3, css(palette.redDark), 0, false, true);
      letter.setData('baseY', y);
      return letter;
    });
  }

  animateTitleIn({ kicker, subtitle, tech, boss }) {
    const letters = this.titleLetters;
    const { width } = this.screen;
    if (reducedMotion()) return;
    const intro = this.fullIntro;
    const letterStep = intro ? 55 : 0;
    const letterDelay = intro ? 220 : 0;
    staggerIn(this, [kicker], { offsetY: -10, duration: intro ? 320 : 160 });
    letters.forEach((letter, index) => {
      if (!intro) return;
      letter.setAlpha(0).setY(letter.getData('baseY') - 70);
      this.tweens.add({ targets: letter, y: letter.getData('baseY'), alpha: 1, duration: 520, delay: letterDelay + index * letterStep, ease: 'Bounce.easeOut' });
    });
    const landed = letterDelay + (letters.length - 1) * letterStep + (intro ? 380 : 0);
    if (intro) {
      this.time.delayedCall(landed, () => {
        this.cameras.main.shake(140, 0.004);
        burst(this, this.screen.centerX, this.metrics.beltY + 2, { colors: [palette.muted, palette.borderLight], count: 18, speed: [30, 90], spread: Math.PI, gravity: 160, depth: 5 });
      });
    }
    staggerIn(this, [subtitle], { delay: intro ? landed : 60, offsetY: 6, duration: 260 });
    const slide = (sprite, fromX) => {
      const finalX = sprite.x;
      sprite.setX(fromX).setAlpha(0);
      this.tweens.add({ targets: sprite, x: finalX, alpha: 1, duration: intro ? 520 : 300, delay: intro ? landed - 200 : 0, ease: 'Back.easeOut' });
    };
    slide(tech, -40);
    slide(boss, width + 40);
    this.time.delayedCall(landed + 200, () => this.startTitleIdle(tech, boss));
  }

  startTitleIdle(tech, boss) {
    const letters = this.titleLetters;
    this.tweens.addCounter({
      from: 0,
      to: Math.PI * 2,
      duration: 2400,
      repeat: -1,
      onUpdate: (tween) => {
        const t = tween.getValue();
        letters.forEach((letter, index) => letter.active && letter.setY(letter.getData('baseY') + Math.round(Math.sin(t + index * 0.55) * 2)));
      },
    });
    this.time.addEvent({ delay: 3600, loop: true, callback: () => this.glintTitle() });
    // Cada tanto uno de los dos pega un saltito (el técnico de alegría, el supervisor de bronca).
    this.time.addEvent({
      delay: 2700,
      loop: true,
      callback: () => {
        const sprite = Phaser.Math.Between(0, 1) ? tech : boss;
        if (!sprite.active || this.tweens.isTweening(sprite)) return;
        this.tweens.add({ targets: sprite, y: sprite.y - 6, duration: 130, yoyo: true, ease: 'Quad.easeOut' });
      },
    });
  }

  glintTitle() {
    this.titleLetters.forEach((letter, index) => {
      this.time.delayedCall(index * 45, () => {
        if (!letter.active) return;
        letter.setColor(css(palette.text));
        this.time.delayedCall(90, () => letter.active && letter.setColor(css(palette.yellow)));
      });
    });
  }

  drawFooter() {
    const { width, height, centerX } = this.screen;
    this.add
      .text(centerX, height - 56, tr('menuScene.warning'), textStyle('body', { color: css(palette.muted), align: 'center', wordWrap: { width: width - 32 } }))
      .setOrigin(0.5, 1);
    const soundLabel = () => (sfx.isMuted() ? tr('menuScene.muted') : tr('menuScene.sound'));
    createTextLink(this, {
      x: 8,
      y: height - 34,
      text: soundLabel(),
      onClick: (label) => {
        sfx.setMuted(!sfx.isMuted());
        label.setText(soundLabel());
      },
    });
    createTextLink(this, { x: width - 8, y: height - 34, originX: 1, text: tr('menuScene.fullscreen'), onClick: () => this.toggleFullscreen() });
    this.add.text(centerX, height - 8, gameVersion, textStyle('label', { color: css(palette.dim) })).setOrigin(0.5, 1);
  }

  clearItems() {
    this.items.forEach((item) => item.destroy());
    this.items = [];
  }

  showView(view) {
    const firstView = !this.items.length && this.fullIntro;
    this.view = view;
    this.clearItems();
    if (view === 'mode') this.showModePicker();
    else this.showMain();
    const parts = this.items.map((item) => item.container ?? item);
    staggerIn(this, parts, { delay: firstView ? 1250 : 0, step: 60, offsetY: 8, duration: 240 });
  }

  showMain() {
    const run = readRun();
    const menuItems = [];
    if (run) {
      menuItems.push({
        label: tr('menuScene.next'),
        sublabel: `${run.tech.name} · ${tr('menuScene.dayName')} ${run.day} · ${formatThousands(run.totalScore)} pts${abandonInfo(run) ? (abandonInfo(run).penalty > 0 ? ` · faltazo −${abandonInfo(run).penalty} oficio` : ' · faltazo') : ''}`,
        accent: palette.green,
        onSelect: () => this.goTo('vestuario', { run }),
      });
    }
    menuItems.push({ label: tr('menuScene.newGame'), sublabel: tr('menuScene.random'), onSelect: () => this.showView('mode') });
    const menu = new TextMenu(this, { x: this.screen.centerX, y: this.metrics.menuTop, items: menuItems, width: Math.min(320, this.screen.width - 40) });
    this.items.push(menu);
    this.drawRecords(this.metrics.menuTop + menu.height + 22);
  }

  drawRecords(top) {
    const { width, centerX } = this.screen;
    this.items.push(this.add.text(centerX, top, tr('menuScene.records'), textStyle('label', { color: css(palette.yellow) })).setOrigin(0.5, 0));
    let y = top + 14;
    Object.values(shiftModes).forEach((mode) => {
      const bestRun = readBestRun(mode.id);
      const bestShift = readBestScore(mode.id);
      const runText = bestRun ? `${tr('menuScene.lasted')} ${bestRun.days} ${tr('menuScene.dayName')}${bestRun.days === 1 ? '' : 's'} · ${formatThousands(bestRun.totalScore)} pts` : tr('menuScene.employed');
      const shiftText = bestShift ? ` · ${tr('menuScene.best')} ${formatThousands(bestShift.score)} (${bestShift.rank})` : '';
      const line = this.add
        .text(centerX, y, `${modeShortLabels[mode.id]}: ${runText}${shiftText}`, textStyle('body', { color: css(bestRun ? palette.text : palette.dim), align: 'center', wordWrap: { width: width - 32 } }))
        .setOrigin(0.5, 0);
      this.items.push(line);
      y += line.height + 1;
    });
  }

  showModePicker() {
    const run = readRun();
    const { centerX, width } = this.screen;
    const top = this.metrics.menuTop;
    this.items.push(this.add.text(centerX, top, tr('menuScene.selectMode'), textStyle('label', { color: css(palette.yellow) })).setOrigin(0.5, 0));
    const menuItems = Object.values(shiftModes).map((mode) => ({
      label: locale === 'en' ? modeShortLabels[mode.id] : mode.label,
      sublabel: modeBlurbs[mode.id],
      accent: palette.green,
      onSelect: () => this.goTo('creator', { modeId: mode.id, forcedSeed: this.forcedSeed }),
    }));
    menuItems.push({ label: tr('menuScene.back'), labelKind: 'label', accent: palette.muted, onSelect: () => this.showView('main') });
    const menu = new TextMenu(this, { x: centerX, y: top + 24, items: menuItems, width: Math.min(320, width - 40) });
    this.items.push(menu);
    if (run) {
      this.items.push(this.add
        .text(centerX, top + 24 + menu.height + 14, tr('menuScene.overwrite', { day: run.day }), textStyle('body', { color: css(palette.amber), align: 'center', wordWrap: { width: width - 32 } }))
        .setOrigin(0.5, 0));
    }
  }

  toggleFullscreen() {
    if (this.scale.isFullscreen) this.scale.stopFullscreen();
    else this.scale.startFullscreen();
  }

  goTo(sceneKey, data) {
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    transitionTo(this, () => this.scene.start(sceneKey, data), { kind: 'fade' });
  }

  // Atajo de pruebas (?autostart=1): partida nueva con un todero, directo a la planta.
  startNewGame(modeId) {
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    const run = startNewRun(modeId);
    const session = createDaySession(run, this.forcedSeed);
    transitionTo(this, () => this.scene.start('plant', { session, run }), { kind: 'loader', title: tr('menuScene.clockingIn') });
  }
}
