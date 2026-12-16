// Vista del combate: escenario, técnico, máquina, enemigos, barras y log.
// Cada evento de CombatSystem tiene su animación; playEvent devuelve una promesa.
import { palette, textStyle, css, gameWidth, gameHeight } from '../ui/theme.js';
import { PixelBar, createPanel, floatText, speechBubble, wait, drawPanel } from '../ui/uiKit.js';
import { sfx, haptic } from '../ui/sfx.js';
import { statusInfo } from '../data/playerActions.js';
import { enemyArchetypes } from '../data/enemies.js';
import { techBalance } from '../config/balance.js';
import { machinePartsFor, moduleSize } from '../ui/pixelArt.js';

const stageTop = 50;
const stageBottom = 228;
const groundY = 208;
const techPosition = { x: 92, y: groundY };
const machinePosition = { x: 222, y: groundY };
const slotX = [392, 474, 556];
const spriteScale = 4;
const logBox = { x: 8, y: 232, width: 292, height: 124 };
const maxLogEntries = 30;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const outcomeStyles = {
  repaired: { title: '¡REPARADO!', color: palette.green, sound: 'win' },
  won: { title: '¡ZAFASTE!', color: palette.green, sound: 'win' },
  escaped: { title: 'TE FUISTE', color: palette.amber, sound: 'click' },
  collapsed: { title: 'COLAPSO', color: palette.red, sound: 'lose' },
  shiftOver: { title: 'SIRENA', color: palette.yellow, sound: 'siren' },
};

export class CombatView {
  constructor(scene, combat) {
    this.scene = scene;
    this.combat = combat;
    this.session = combat.session;
    this.incident = combat.incident;
    this.enemyViews = [null, null, null];
    this.logEntries = [];
    this.logTexts = [];
    this.targetMarkers = [];
    this.activeBubble = null;

    this.drawBackdrop();
    this.drawHeader();
    this.drawPlayer();
    this.drawMachine();
    this.drawLogBox();
    this.refreshPlayerStats(false);

    this.handlers = {
      enemyJoined: this.playEnemyJoined,
      playerAction: this.playPlayerAction,
      repair: this.playRepair,
      enemyDamaged: this.playEnemyDamaged,
      enemyLeft: this.playEnemyLeft,
      enemyAway: this.playEnemyAway,
      enemyReturned: this.playEnemyReturned,
      enemyStatus: this.playEnemyStatus,
      enemyMove: this.playEnemyMove,
      playerHurt: this.playPlayerHurt,
      playerHealed: this.playPlayerHealed,
      playerStatus: this.playPlayerStatus,
      log: this.playLog,
      time: this.playTime,
      radio: this.playRadio,
      escalated: this.playEscalated,
      focus: this.playFocus,
      end: this.playEnd,
      invalid: this.playInvalid,
    };
  }

  async playEvent(event, speed) {
    const handler = this.handlers[event.type];
    if (handler) await handler.call(this, event, speed);
  }

  // ---------- Construcción ----------

  drawBackdrop() {
    const scene = this.scene;
    scene.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.94).setOrigin(0).setInteractive();
    createPanel(scene, 8, stageTop, gameWidth - 16, stageBottom - stageTop, { fill: palette.bg });
    scene.add.tileSprite(10, stageTop + 60, gameWidth - 20, stageBottom - stageTop - 62, 'floorTile').setOrigin(0);
    const wall = scene.add.graphics();
    wall.fillStyle(0x23283a, 1);
    wall.fillRect(10, stageTop + 2, gameWidth - 20, 58);
    wall.fillStyle(0x2c3247, 1);
    for (let x = 10; x < gameWidth - 10; x += 32) wall.fillRect(x, stageTop + 2, 1, 58);
    wall.fillStyle(0x5f6778, 1);
    wall.fillRect(10, stageTop + 34, gameWidth - 20, 3);
    wall.fillRect(10, stageTop + 42, gameWidth - 20, 2);
    scene.add.tileSprite(10, stageTop + 56, gameWidth - 20, 4, 'hazard').setOrigin(0);
  }

  drawHeader() {
    const scene = this.scene;
    createPanel(scene, 8, 4, gameWidth - 16, 42, { fill: palette.bgDeep });
    if (this.incident) {
      const where = this.session.describeIncident(this.incident);
      scene.add.text(16, 10, truncate(`${where} — ${this.incident.name}`.toUpperCase(), 48), textStyle('label', { color: css(palette.yellow) }));
      scene.add.text(16, 22, truncate(this.incident.causeText, 50), textStyle('body', { color: css(palette.muted) }));
      this.repairLabel = scene.add.text(424, 10, 'REPARACIÓN', textStyle('label', { color: css(palette.green) }));
      this.repairBar = new PixelBar(scene, { x: 424, y: 25, width: 136, height: 8, color: palette.green });
      this.repairText = scene.add.text(626, 21, '', textStyle('body')).setOrigin(1, 0);
      this.updateRepair(this.incident.progress, this.incident.required, false);
    } else {
      scene.add.text(16, 10, '¡TE INTERCEPTARON!', textStyle('label', { color: css(palette.red) }));
      scene.add.text(16, 22, 'Sacátelo de encima o escapá. Acá no hay nada que reparar.', textStyle('body', { color: css(palette.muted) }));
    }
    this.clockText = scene.add.text(gameWidth - 14, 10, this.session.timeText, textStyle('label')).setOrigin(1, 0);
  }

  drawPlayer() {
    const scene = this.scene;
    this.techSprite = scene.add.sprite(techPosition.x, techPosition.y, 'char_tecnico', 0).setOrigin(0.5, 1).setScale(spriteScale).setDepth(10);
    createPanel(scene, 14, stageTop + 4, 138, 52, { fill: palette.bgDeep, alpha: 0.92 });
    this.patienceLabel = scene.add.text(20, stageTop + 9, '', textStyle('label'));
    this.patienceBar = new PixelBar(scene, { x: 20, y: stageTop + 20, width: 126, height: 6, color: palette.green });
    this.focusLabel = scene.add.text(20, stageTop + 31, '', textStyle('label', { color: css(palette.blue) }));
    this.focusBar = new PixelBar(scene, { x: 20, y: stageTop + 42, width: 126, height: 6, color: palette.blue });
    this.statusText = scene.add.text(14, stageTop + 60, '', textStyle('label', { color: css(palette.amber) }));
  }

  drawMachine() {
    if (!this.incident) return;
    // La máquina se arma con sus módulos (hasta 5 a la vista); el que falla titila.
    const machine = this.session.plant.machineById.get(this.incident.machineId);
    this.machineGroup = this.scene.add.container(machinePosition.x, machinePosition.y).setDepth(5);
    if (machine.stage === 'silos') {
      this.machineImages = [this.scene.add.image(0, 0, 'machine_silos').setOrigin(0.5, 1).setScale(3)];
      this.machineTopY = machinePosition.y - 38 * 3;
    } else {
      const scale = 2;
      const parts = machinePartsFor(machine.modules, 5);
      const totalWidth = parts.length * moduleSize.width * scale;
      this.machineImages = parts.map((part, index) => this.scene.add
        .image(-totalWidth / 2 + index * moduleSize.width * scale, 0, `mod_${machine.stage}_${part}`)
        .setOrigin(0, 1)
        .setScale(scale));
      this.machineTopY = machinePosition.y - moduleSize.height * scale;
      // Si se muestran menos módulos que los reales, el que titila se ubica proporcional.
      const shown = this.machineImages.length;
      const failingIndex = machine.modules <= 1 ? 0 : Math.round(((this.incident.moduleIndex ?? 0) / (machine.modules - 1)) * (shown - 1));
      const failing = this.machineImages[failingIndex];
      this.scene.tweens.add({ targets: failing, alpha: 0.55, duration: 260, yoyo: true, repeat: -1 });
    }
    this.machineGroup.add(this.machineImages);
    if (this.incident.broken) this.tintMachine(0xc58cff);
  }

  drawLogBox() {
    createPanel(this.scene, logBox.x, logBox.y, logBox.width, logBox.height, { fill: palette.bgDeep });
  }

  createEnemyView(slot, archetypeId) {
    const scene = this.scene;
    const x = slotX[slot];
    const archetype = enemyArchetypes[archetypeId];
    const sprite = scene.add.sprite(x, groundY, `char_${archetypeId}`, 0).setOrigin(0.5, 1).setScale(spriteScale).setFlipX(true).setDepth(10);
    const name = scene.add.text(x, groundY - 92, archetype.shortName, textStyle('label')).setOrigin(0.5).setDepth(11);
    const bar = new PixelBar(scene, { x: x - 28, y: groundY - 84, width: 56, height: 5, color: palette.red, depth: 11 });
    const status = scene.add.text(x, groundY + 4, '', textStyle('label', { color: css(palette.amber) })).setOrigin(0.5, 0).setDepth(11);
    const zone = scene.add.zone(x - 32, groundY - 100, 64, 104).setOrigin(0).setDepth(12);
    return {
      slot,
      sprite,
      name,
      bar,
      status,
      zone,
      destroy() {
        sprite.destroy();
        name.destroy();
        bar.destroy();
        status.destroy();
        zone.destroy();
      },
    };
  }

  // ---------- Helpers de estado ----------

  addLog(text, color = palette.text) {
    this.logEntries.push({ text, color });
    if (this.logEntries.length > maxLogEntries) this.logEntries.shift();
    this.renderLog();
  }

  renderLog() {
    this.logTexts.forEach((text) => text.destroy());
    this.logTexts = [];
    let bottom = logBox.y + logBox.height - 6;
    for (let index = this.logEntries.length - 1; index >= 0; index--) {
      const entry = this.logEntries[index];
      const text = this.scene.add.text(logBox.x + 8, 0, entry.text, textStyle('body', { color: css(entry.color), wordWrap: { width: logBox.width - 16 }, lineSpacing: -3 }));
      const top = bottom - text.height;
      if (top < logBox.y + 4) {
        text.destroy();
        break;
      }
      text.setY(top).setAlpha(index === this.logEntries.length - 1 ? 1 : 0.6);
      this.logTexts.push(text);
      bottom = top - 1;
    }
  }

  refreshPlayerStats(animate = true) {
    const patience = Math.round(this.session.tech.patience);
    const focus = Math.round(this.combat.player.focus);
    const patienceColor = patience > 60 ? palette.green : patience > 30 ? palette.amber : palette.red;
    this.patienceLabel.setText(`PACIENCIA ${patience}`);
    this.patienceBar.setValue(patience, this.session.tech.maxPatience, { animate, color: patienceColor });
    this.focusLabel.setText(`FOCO ${focus}`);
    this.focusBar.setValue(focus, techBalance.maxFocus, { animate });
    const statuses = Object.keys(this.combat.player.statuses)
      .filter((status) => this.combat.hasPlayerStatus(status))
      .map((status) => statusInfo[status]?.label ?? status);
    this.statusText.setText(statuses.join(' · '));
  }

  updateRepair(progress, required, animate = true) {
    if (!this.incident) return;
    const broken = this.incident.broken;
    this.repairBar.setValue(progress, required, { animate, color: broken ? palette.purple : palette.green });
    this.repairText.setText(`${Math.round(progress)}/${required}`);
    this.repairLabel.setText(broken ? 'REPARACIÓN·ROTA' : 'REPARACIÓN').setColor(css(broken ? palette.purple : palette.green));
  }

  setClock(text) {
    this.clockText.setText(text);
  }

  enableTargeting(slots, onPick) {
    this.disableTargeting();
    for (const slot of slots) {
      const view = this.enemyViews[slot];
      if (!view) continue;
      const marker = this.scene.add.graphics().setDepth(20);
      marker.fillStyle(palette.yellow, 1);
      marker.fillTriangle(slotX[slot] - 6, groundY - 112, slotX[slot] + 6, groundY - 112, slotX[slot], groundY - 104);
      this.scene.tweens.add({ targets: marker, y: 3, duration: 260, yoyo: true, repeat: -1 });
      this.targetMarkers.push(marker);
      view.sprite.setTint(0xfff3a0);
      view.zone.setInteractive({ useHandCursor: true });
      view.zone.once('pointerup', () => {
        this.disableTargeting();
        onPick(slot);
      });
    }
  }

  disableTargeting() {
    this.targetMarkers.forEach((marker) => marker.destroy());
    this.targetMarkers = [];
    for (const view of this.enemyViews) {
      if (!view) continue;
      view.sprite.clearTint();
      view.zone.removeAllListeners('pointerup');
      if (view.zone.input) view.zone.disableInteractive();
    }
  }

  spriteTop(sprite) {
    return sprite.y - sprite.displayHeight;
  }

  tintMachine(color) {
    for (const image of this.machineImages ?? []) {
      if (color === null) image.clearTint();
      else image.setTint(color);
    }
  }

  // Un solo globo de diálogo a la vez para que no se pisen.
  say(x, text, duration) {
    if (this.activeBubble?.active) this.activeBubble.destroy();
    this.activeBubble = speechBubble(this.scene, x, groundY - 100, text, { duration });
  }

  // ---------- Animaciones por evento ----------

  async playEnemyJoined(event, speed) {
    this.enemyViews[event.slot]?.destroy();
    const view = this.createEnemyView(event.slot, event.archetypeId);
    this.enemyViews[event.slot] = view;
    const enemy = this.combat.slots[event.slot];
    view.bar.setValue(enemy ? enemy.hp : 1, enemy ? enemy.maxHp : 1, { animate: false });
    const targetX = view.sprite.x;
    view.sprite.x = gameWidth + 40;
    this.scene.tweens.add({ targets: view.sprite, x: targetX, duration: 380 * speed, ease: 'Quad.easeOut' });
    this.say(targetX, event.quote, 1300 * Math.max(speed, 0.5));
    this.addLog(event.text, palette.muted);
    await wait(this.scene, 650 * speed);
  }

  async playPlayerAction(event, speed) {
    this.addLog(`${event.label}: ${event.text}`, palette.text);
    this.scene.tweens.add({ targets: this.techSprite, x: techPosition.x + 16, duration: 140 * speed, yoyo: true });
    await wait(this.scene, 520 * speed);
  }

  async playRepair(event, speed) {
    this.updateRepair(event.progress, event.required, true);
    const x = machinePosition.x;
    const y = this.machineGroup ? this.machineTopY : groundY - 60;
    if (event.amount > 0) {
      floatText(this.scene, x, y, `+${Math.round(event.amount)}`, palette.green, { kind: 'title' });
      for (let index = 0; index < 6; index++) {
        const spark = this.scene.add.image(x + Phaser.Math.Between(-30, 30), groundY - Phaser.Math.Between(10, 50), 'spark').setDepth(30).setScale(2);
        this.scene.tweens.add({ targets: spark, y: spark.y - Phaser.Math.Between(8, 22), alpha: 0, duration: 400, onComplete: () => spark.destroy() });
      }
      sfx.play('repair');
    } else if (event.amount < 0) {
      floatText(this.scene, x, y, `${Math.round(event.amount)}`, palette.red, { kind: 'title' });
      if (this.machineGroup) this.scene.tweens.add({ targets: this.machineGroup, x: x + 4, duration: 50, yoyo: true, repeat: 3 });
      sfx.play('hurt');
    }
    await wait(this.scene, 450 * speed);
  }

  async playEnemyDamaged(event, speed) {
    const view = this.enemyViews[event.slot];
    if (!view) return;
    view.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => view.sprite.active && view.sprite.clearTint());
    this.scene.tweens.add({ targets: view.sprite, x: slotX[event.slot] + 4, duration: 45, yoyo: true, repeat: 2 });
    floatText(this.scene, slotX[event.slot], this.spriteTop(view.sprite) - 6, `-${event.amount}`, event.effective ? palette.yellow : palette.text, { kind: 'title' });
    if (event.effective) floatText(this.scene, slotX[event.slot], this.spriteTop(view.sprite) + 12, '¡EFECTIVO!', palette.yellow);
    view.bar.setValue(event.hp, event.maxHp);
    sfx.play('hit');
    await wait(this.scene, 450 * speed);
  }

  async playEnemyLeft(event, speed) {
    const view = this.enemyViews[event.slot];
    if (event.quote && view) this.say(slotX[event.slot], event.quote, 1100 * Math.max(speed, 0.5));
    this.addLog(event.text, event.permanent ? palette.green : palette.muted);
    if (view) {
      this.enemyViews[event.slot] = null;
      view.name.setVisible(false);
      view.bar.setVisible(false);
      view.status.setVisible(false);
      view.sprite.setFlipX(false);
      this.scene.tweens.add({ targets: view.sprite, x: gameWidth + 60, alpha: 0.2, duration: 650 * Math.max(speed, 0.5), onComplete: () => view.destroy() });
    }
    await wait(this.scene, 650 * speed);
  }

  async playEnemyAway(event, speed) {
    const view = this.enemyViews[event.slot];
    this.addLog(event.text, palette.green);
    if (view) {
      this.scene.tweens.add({ targets: view.sprite, alpha: 0.25, x: slotX[event.slot] + 24, duration: 300 * speed });
      view.status.setText('AUSENTE');
    }
    await wait(this.scene, 550 * speed);
  }

  async playEnemyReturned(event, speed) {
    const view = this.enemyViews[event.slot];
    this.addLog(event.text, palette.amber);
    if (view) {
      this.scene.tweens.add({ targets: view.sprite, alpha: 1, x: slotX[event.slot], duration: 300 * speed });
      view.status.setText('');
    }
    await wait(this.scene, 450 * speed);
  }

  async playEnemyStatus(event, speed) {
    const view = this.enemyViews[event.slot];
    if (view) {
      view.status.setText(statusInfo[event.status]?.label ?? '');
      floatText(this.scene, slotX[event.slot], this.spriteTop(view.sprite), statusInfo[event.status]?.label ?? '', palette.amber);
      this.scene.time.delayedCall(1600, () => view.status.active && view.status.text === 'ATURDIDO' && view.status.setText(''));
    }
    this.addLog(event.text, palette.green);
    await wait(this.scene, 350 * speed);
  }

  async playEnemyMove(event, speed) {
    const view = this.enemyViews[event.slot];
    const enemy = this.combat.slots[event.slot];
    if (view) {
      this.scene.tweens.add({ targets: view.sprite, x: slotX[event.slot] - 18, duration: 140 * speed, yoyo: true });
      this.say(slotX[event.slot], event.quote, 1300 * Math.max(speed, 0.5));
    }
    this.addLog(`${enemy?.archetype.name ?? '???'}: ${event.name}`, palette.amber);
    await wait(this.scene, 750 * speed);
  }

  async playPlayerHurt(event, speed) {
    this.techSprite.setTintFill(0xff5050);
    this.scene.time.delayedCall(110, () => this.techSprite.active && this.techSprite.clearTint());
    this.scene.tweens.add({ targets: this.techSprite, x: techPosition.x - 4, duration: 45, yoyo: true, repeat: 2 });
    const color = event.stat === 'patience' ? palette.red : palette.blue;
    const suffix = event.stat === 'patience' ? '' : ' FOCO';
    floatText(this.scene, techPosition.x, this.spriteTop(this.techSprite) - 4, `-${event.amount}${suffix}`, color, { kind: 'title' });
    this.refreshPlayerStats(true);
    sfx.play('hurt');
    if (event.stat === 'patience') haptic(25);
    await wait(this.scene, 400 * speed);
  }

  async playPlayerHealed(event, speed) {
    const color = event.stat === 'patience' ? palette.green : palette.blue;
    const suffix = event.stat === 'patience' ? '' : ' FOCO';
    floatText(this.scene, techPosition.x, this.spriteTop(this.techSprite) - 4, `+${event.amount}${suffix}`, color, { kind: 'title' });
    this.refreshPlayerStats(true);
    sfx.play('heal');
    await wait(this.scene, 400 * speed);
  }

  async playPlayerStatus(event, speed) {
    floatText(this.scene, techPosition.x, this.spriteTop(this.techSprite) - 4, statusInfo[event.status]?.label ?? '', palette.amber);
    this.addLog(event.text, palette.amber);
    this.refreshPlayerStats(false);
    await wait(this.scene, 450 * speed);
  }

  async playLog(event, speed) {
    this.addLog(event.text, palette.muted);
    await wait(this.scene, 520 * speed);
  }

  async playTime(event) {
    this.clockText.setText(event.clock);
    floatText(this.scene, gameWidth - 34, 20, `+${Math.round(event.minutes)}'`, palette.muted, { rise: 8, duration: 600 });
  }

  async playRadio(event, speed) {
    sfx.play('radio');
    const label = this.scene.add.text(gameWidth / 2, stageTop + 12, event.text, textStyle('body', { color: css(palette.red) })).setOrigin(0.5, 0);
    const width = Math.ceil(label.width) + 16;
    const panel = drawPanel(this.scene.add.graphics(), gameWidth / 2 - width / 2, stageTop + 8, width, 22, { fill: palette.bgDeep, border: palette.red });
    panel.setDepth(40);
    label.setDepth(41);
    this.scene.time.delayedCall(1700, () => {
      panel.destroy();
      label.destroy();
    });
    this.addLog(event.text, palette.red);
    await wait(this.scene, 800 * speed);
  }

  async playEscalated(event, speed) {
    this.updateRepair(event.progress, event.required, true);
    this.tintMachine(0xc58cff);
    this.scene.cameras.main.shake(220, 0.006);
    floatText(this.scene, machinePosition.x, groundY - 80, '¡ROTA!', palette.purple, { kind: 'title', duration: 1200 });
    this.addLog(event.text, palette.purple);
    sfx.play('alarm');
    await wait(this.scene, 900 * speed);
  }

  async playFocus() {
    this.refreshPlayerStats(true);
  }

  async playEnd(event, speed) {
    const style = outcomeStyles[event.outcome] ?? outcomeStyles.shiftOver;
    sfx.play(style.sound);
    if (event.outcome === 'repaired' && this.machineImages) {
      this.tintMachine(null);
      this.scene.tweens.killTweensOf(this.machineImages);
      this.machineImages.forEach((image) => image.setAlpha(1));
    }
    if (event.outcome === 'collapsed') this.techSprite.setAngle(90).setY(groundY - 10);
    createPanel(this.scene, gameWidth / 2 - 170, 92, 340, 74, { fill: palette.bgDeep, border: style.color, depth: 60 });
    const title = this.scene.add.text(gameWidth / 2, 114, style.title, textStyle('huge', { color: css(style.color) })).setOrigin(0.5).setDepth(61);
    this.scene.add.text(gameWidth / 2, 146, truncate(event.text, 44), textStyle('body')).setOrigin(0.5).setDepth(61);
    title.setScale(0.6);
    this.scene.tweens.add({ targets: title, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.addLog(event.text, style.color);
    await wait(this.scene, 1400 * Math.max(speed, 0.6));
  }

  async playInvalid(event) {
    this.addLog(event.text, palette.red);
  }
}
