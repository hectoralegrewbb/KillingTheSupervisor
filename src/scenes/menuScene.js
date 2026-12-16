// Menú estilo roguelike: CONTINUAR la partida en curso o arrancar una PARTIDA NUEVA
// eligiendo la duración del turno. La planta es sorpresa: se genera al fichar.
// Parámetros de URL para pruebas: ?seed=ABC123&mode=expres&autostart=1
import { ShiftSession } from '../systems/shiftSession.js';
import { readRun, startNewRun, readBestRun } from '../systems/runManager.js';
import { readBestScore } from '../core/storage.js';
import { randomSeedCode } from '../core/rng.js';
import { shiftModes } from '../config/balance.js';
import { formatThousands } from '../systems/scoreSystem.js';
import { palette, textStyle, css, gameWidth, gameHeight } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';
import { sfx } from '../ui/sfx.js';

const modeBlurbs = {
  completo: '10 min reales · 6 a 12 líneas',
  expres: '5 min reales · 2 a 5 líneas',
};

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  init(data) {
    const params = new URLSearchParams(window.location.search);
    this.forcedSeed = params.get('seed')?.toUpperCase() ?? null;
    const requestedMode = params.get('mode');
    this.autostartMode = !data?.fromGame && params.get('autostart') === '1' ? (shiftModes[requestedMode] ? requestedMode : 'completo') : null;
  }

  create() {
    this.drawBackground();
    this.drawTitle();
    this.drawFooter();
    this.items = [];
    this.showMain();
    this.input.once('pointerdown', () => sfx.unlock());
    if (this.autostartMode) this.time.delayedCall(50, () => this.startNewGame(this.autostartMode));
  }

  drawBackground() {
    this.add.tileSprite(0, 0, gameWidth, gameHeight, 'floorTile').setOrigin(0);
    this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.55).setOrigin(0);
    this.add.tileSprite(0, 0, gameWidth, 4, 'hazard').setOrigin(0);
    this.add.tileSprite(0, gameHeight - 4, gameWidth, 4, 'hazard').setOrigin(0);
    this.belt = this.add.tileSprite(0, 100, gameWidth, 6, 'belt').setOrigin(0);
    this.cookies = this.add.tileSprite(0, 100, gameWidth, 6, 'cookies').setOrigin(0).setTint(0xd9a066);
  }

  update(time, delta) {
    this.belt.tilePositionX -= delta * 0.03;
    this.cookies.tilePositionX -= delta * 0.03;
  }

  drawTitle() {
    this.add.text(gameWidth / 2, 22, 'KILLING THE', textStyle('title', { color: css(palette.red) })).setOrigin(0.5);
    const title = this.add.text(gameWidth / 2, 52, 'SUPERVISOR', textStyle('huge')).setOrigin(0.5);
    title.setShadow(3, 3, css(palette.redDark), 0, false, true);
    this.add.text(gameWidth / 2, 84, 'RPG por turnos de mantenimiento bajo presión', textStyle('bodyLarge', { color: css(palette.muted) })).setOrigin(0.5);

    const tech = this.add.sprite(56, 92, 'char_tecnico', 0).setScale(3).setOrigin(0.5, 1);
    const boss = this.add.sprite(gameWidth - 56, 92, 'char_supervisor', 0).setScale(3).setOrigin(0.5, 1).setFlipX(true);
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

  clearItems() {
    this.items.forEach((item) => item.destroy());
    this.items = [];
  }

  showMain() {
    this.clearItems();
    const run = readRun();
    const x = gameWidth / 2 - 150;
    let y = 118;
    if (run) {
      this.items.push(new PixelButton(this, {
        x,
        y,
        width: 300,
        height: 44,
        label: 'CONTINUAR',
        labelKind: 'title',
        sublabel: `Día ${run.day} · ${shiftModes[run.modeId].label.toLowerCase()} · ${formatThousands(run.totalScore)} pts`,
        accent: palette.green,
        onClick: () => this.startDay(run),
      }));
      y += 52;
    }
    this.items.push(new PixelButton(this, {
      x,
      y,
      width: 300,
      height: run ? 36 : 44,
      label: 'PARTIDA NUEVA',
      labelKind: run ? 'label' : 'title',
      sublabel: 'planta sorpresa',
      accent: run ? palette.yellow : palette.green,
      onClick: () => this.showModePicker(run),
    }));
    this.items.push(...this.drawRecords(run ? 220 : 178));
  }

  drawRecords(top) {
    const items = [createPanel(this, 120, top, 400, 70, { fill: palette.bgDeep })];
    items.push(this.add.text(132, top + 8, 'RÉCORDS', textStyle('label', { color: css(palette.yellow) })));
    Object.values(shiftModes).forEach((mode, index) => {
      const bestRun = readBestRun(mode.id);
      const bestShift = readBestScore(mode.id);
      const runText = bestRun ? `duraste ${bestRun.days} día${bestRun.days === 1 ? '' : 's'} · ${formatThousands(bestRun.totalScore)} pts` : 'nadie te despidió aún';
      const shiftText = bestShift ? ` · mejor día ${formatThousands(bestShift.score)} (${bestShift.rank})` : '';
      const shortLabel = mode.id === 'expres' ? 'EXPRÉS' : 'COMPLETO';
      items.push(this.add.text(132, top + 22 + index * 18, `${shortLabel}: ${runText}${shiftText}`, textStyle('body', { color: css(bestRun ? palette.text : palette.dim) })));
    });
    return items;
  }

  showModePicker(run) {
    this.clearItems();
    const x = gameWidth / 2 - 160;
    this.items.push(createPanel(this, x - 10, 112, 340, 184, { fill: palette.bgDeep }));
    this.items.push(this.add.text(gameWidth / 2, 124, 'ELEGÍ CUÁNTO TIEMPO TENÉS', textStyle('label', { color: css(palette.yellow) })).setOrigin(0.5));
    Object.values(shiftModes).forEach((mode, index) => {
      this.items.push(new PixelButton(this, {
        x,
        y: 138 + index * 46,
        width: 320,
        height: 40,
        label: mode.label,
        sublabel: modeBlurbs[mode.id],
        accent: palette.green,
        onClick: () => this.startNewGame(mode.id),
      }));
    });
    if (run) {
      this.items.push(this.add.text(gameWidth / 2, 236, `Ojo: se pierde tu partida en el día ${run.day}.`, textStyle('body', { color: css(palette.amber) })).setOrigin(0.5));
    }
    this.items.push(new PixelButton(this, { x: gameWidth / 2 - 70, y: 256, width: 140, height: 28, label: 'VOLVER', accent: palette.muted, onClick: () => this.showMain() }));
  }

  drawFooter() {
    const soundButton = new PixelButton(this, {
      x: 20,
      y: 318,
      width: 140,
      height: 26,
      label: sfx.isMuted() ? 'SONIDO: NO' : 'SONIDO: SÍ',
      onClick: () => {
        sfx.setMuted(!sfx.isMuted());
        soundButton.setLabel(sfx.isMuted() ? 'SONIDO: NO' : 'SONIDO: SÍ');
      },
    });
    new PixelButton(this, {
      x: gameWidth - 160,
      y: 318,
      width: 140,
      height: 26,
      label: 'PANTALLA COMPL.',
      onClick: () => this.toggleFullscreen(),
    });
    this.add.text(gameWidth / 2, 303, 'Cada día es una planta nueva. Si te ponen F, te despiden.', textStyle('body', { color: css(palette.muted) })).setOrigin(0.5);
    this.add.text(gameWidth - 6, gameHeight - 8, 'v0.2', textStyle('label', { color: css(palette.dim) })).setOrigin(1, 1);
  }

  toggleFullscreen() {
    if (this.scale.isFullscreen) {
      this.scale.stopFullscreen();
      return;
    }
    this.scale.startFullscreen();
    try {
      screen.orientation?.lock?.('landscape').catch(() => null);
    } catch {
      // Orientación no soportada.
    }
  }

  startNewGame(modeId) {
    this.startDay(startNewRun(modeId), this.forcedSeed);
  }

  startDay(run, seed = null) {
    sfx.unlock();
    const session = new ShiftSession({ seed: seed ?? randomSeedCode(), modeId: run.modeId, day: run.day });
    this.scene.start('plant', { session, run });
  }
}
