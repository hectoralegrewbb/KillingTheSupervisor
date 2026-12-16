// Menú: muestra la planta generada por la seed, permite cambiar modo y fichar entrada.
// Parámetros de URL opcionales: ?seed=ABC123&mode=expres&autostart=1
import { ShiftSession } from '../systems/shiftSession.js';
import { generatePlant } from '../systems/plantGenerator.js';
import { randomSeedCode } from '../core/rng.js';
import { readBestScore, readJson, writeJson } from '../core/storage.js';
import { shiftModes, shiftDurationMinutes } from '../config/balance.js';
import { ShiftClock } from '../core/shiftClock.js';
import { formatThousands } from '../systems/scoreSystem.js';
import { palette, textStyle, css, gameWidth, gameHeight } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';
import { sfx } from '../ui/sfx.js';

const lastModeKey = 'kts.lastMode';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('menu');
  }

  init(data) {
    const params = new URLSearchParams(window.location.search);
    this.seed = data?.seed ?? params.get('seed')?.toUpperCase() ?? randomSeedCode();
    const requestedMode = data?.modeId ?? params.get('mode') ?? readJson(lastModeKey, 'completo');
    this.modeId = shiftModes[requestedMode] ? requestedMode : 'completo';
    this.autostart = !data?.fromReport && params.get('autostart') === '1';
  }

  create() {
    this.drawBackground();
    this.drawTitle();
    this.plantPanel = this.add.container(0, 0);
    this.drawModePanel();
    this.drawFooter();
    this.refreshPlant();
    this.input.once('pointerdown', () => sfx.unlock());
    if (this.autostart) this.time.delayedCall(50, () => this.startShift());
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

  refreshPlant() {
    this.plantPanel.removeAll(true);
    const plant = generatePlant(this.seed, this.modeId);
    const clock = new ShiftClock({ startHour: plant.shiftType.startHour, durationMinutes: shiftDurationMinutes });
    const panelX = 20;
    const panelY = 112;
    const panelWidth = 300;
    const panelHeight = 186;
    const items = [createPanel(this, panelX, panelY, panelWidth, panelHeight)];
    items.push(this.add.text(panelX + 10, panelY + 10, 'PLANTA DE HOY', textStyle('label', { color: css(palette.yellow) })));
    items.push(this.add.text(panelX + 10, panelY + 22, plant.company.name, textStyle('bodyLarge', { wordWrap: { width: panelWidth - 20 } })));
    items.push(this.add.text(panelX + 10, panelY + 42, `"${plant.company.slogan}"`, textStyle('body', { color: css(palette.muted) })));
    items.push(this.add.text(panelX + 10, panelY + 58, `${plant.shiftType.label} ${clock.formatRange()} · ${plant.lines.length} líneas`, textStyle('body', { color: css(palette.blue) })));
    plant.lines.forEach((line, index) => {
      const column = index < 4 ? 0 : 1;
      const row = index % 4;
      const text = `${line.id} ${line.productName}`;
      items.push(this.add.text(panelX + 10 + column * 145, panelY + 76 + row * 15, text, textStyle('body', { color: css(palette.text) })));
    });
    items.push(this.add.text(panelX + 10, panelY + 140, `PLANTA #${this.seed}`, textStyle('label', { color: css(palette.muted) })));
    this.plantPanel.add(items);
    this.rerollButton?.destroy();
    this.rerollButton = new PixelButton(this, {
      x: panelX + 170,
      y: panelY + 132,
      width: 120,
      height: 24,
      label: 'OTRA PLANTA',
      onClick: () => {
        this.seed = randomSeedCode();
        this.refreshPlant();
      },
    });
    this.refreshModeButtons();
  }

  drawModePanel() {
    const panelX = 330;
    const panelY = 112;
    createPanel(this, panelX, panelY, 290, 186);
    this.add.text(panelX + 10, panelY + 10, 'ELEGÍ EL TURNO', textStyle('label', { color: css(palette.yellow) }));
    this.modeButtons = Object.values(shiftModes).map((mode, index) => new PixelButton(this, {
      x: panelX + 10,
      y: panelY + 24 + index * 42,
      width: 270,
      height: 36,
      label: mode.label,
      sublabel: `${mode.realMinutes} min reales · ${mode.lineRange[0]}-${mode.lineRange[1]} líneas`,
      onClick: () => {
        this.modeId = mode.id;
        writeJson(lastModeKey, mode.id);
        this.refreshPlant();
      },
    }));
    this.bestText = this.add.text(panelX + 10, panelY + 112, '', textStyle('body', { color: css(palette.green) }));
    this.add.text(panelX + 10, panelY + 128, 'Tocá la máquina en falla y tu técnico va solo. Repará mientras te molestan. Aguantá las 8 horas.', textStyle('body', { color: css(palette.muted), lineSpacing: -2, wordWrap: { width: 268 } }));
  }

  refreshModeButtons() {
    this.modeButtons?.forEach((button, index) => button.setSelected(Object.values(shiftModes)[index].id === this.modeId));
    const best = readBestScore(this.modeId);
    this.bestText?.setText(best ? `Récord: ${formatThousands(best.score)} pts (${best.rank})` : 'Récord: todavía nada. Estrenalo.');
  }

  drawFooter() {
    new PixelButton(this, {
      x: gameWidth / 2 - 130,
      y: 308,
      width: 260,
      height: 38,
      label: 'FICHAR ENTRADA',
      labelKind: 'title',
      accent: palette.green,
      onClick: () => this.startShift(),
    });
    const soundButton = new PixelButton(this, {
      x: 20,
      y: 314,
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
      y: 314,
      width: 140,
      height: 26,
      label: 'PANTALLA COMPL.',
      onClick: () => this.toggleFullscreen(),
    });
    this.add.text(gameWidth - 6, gameHeight - 8, 'v0.1', textStyle('label', { color: css(palette.dim) })).setOrigin(1, 1);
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

  startShift() {
    sfx.unlock();
    const session = new ShiftSession({ seed: this.seed, modeId: this.modeId });
    this.scene.start('plant', { session });
  }
}
