import { readingMs, recordMessage } from '../ui/reading.js';
// Vista del combate: escenario, técnico, máquina, enemigos, barras y log.
// Cada evento de CombatSystem tiene su animación; playEvent devuelve una promesa.
// Todas las posiciones salen de combatLayout (horizontal o vertical).
import { reducedMotion } from '../ui/screen.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { PixelBar, createPanel, floatText, speechBubble, wait, drawPanel } from '../ui/uiKit.js';
import { sfx, haptic } from '../ui/sfx.js';
import { burst, confetti, edgePulse, hitStop, screenFlash } from '../ui/juice.js';
import { statusInfo } from '../data/playerActions.js';
import { enemyArchetypes } from '../data/enemies.js';
import { machinePartsFor, moduleSize, playerTextureKey } from '../ui/pixelArt.js';

const maxLogEntries = 30;
const labelCharWidth = 8;
const bodyCharWidth = 7.5;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text);

const outcomeStyles = {
  repaired: { title: '¡REPARADO!', color: palette.green, sound: 'win' },
  won: { title: '¡ZAFASTE!', color: palette.green, sound: 'win' },
  escaped: { title: 'TE FUISTE', color: palette.amber, sound: 'click' },
  collapsed: { title: 'COLAPSO', color: palette.red, sound: 'lose' },
  shiftOver: { title: 'SIRENA', color: palette.yellow, sound: 'siren' },
};

export class CombatView {
  constructor(scene, combat, layout) {
    this.scene = scene;
    this.combat = combat;
    this.layout = layout;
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
    this.displayStats = { patience: this.session.tech.patience, focus: combat.player.focus, statuses: [] };
    this.refreshPlayerStats(false);

    this.scene.time.addEvent({ delay: 3000, loop: true, callback: () => {
      if (!this.scene.playing && !this.scene.finished && !reducedMotion()) this.pose(this.techSprite, 2, 120);
    } });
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

  pose(sprite, frame, duration) {
    sprite.poseTimer?.remove();
    sprite.setFrame(frame);
    sprite.poseTimer = this.scene.time.delayedCall(duration, () => {
      if (sprite.active) sprite.setFrame(0);
    });
  }

  async playEvent(event, speed) {
    const handler = this.handlers[event.type];
    if (handler) await handler.call(this, event, speed);
  }

  slot(slotIndex) {
    return this.layout.slots[slotIndex];
  }

  // ---------- Construcción ----------

  drawBackdrop() {
    const scene = this.scene;
    const { width, height, stageTop, stageBottom } = this.layout;
    scene.add.rectangle(0, 0, width, height, palette.bgDeep, 0.94).setOrigin(0).setInteractive();
    createPanel(scene, 8, stageTop, width - 16, stageBottom - stageTop, { fill: palette.bg });
    scene.add.tileSprite(10, stageTop + 60, width - 20, stageBottom - stageTop - 62, 'floorTile').setOrigin(0);
    const wall = scene.add.graphics();
    wall.fillStyle(0x23283a, 1);
    wall.fillRect(10, stageTop + 2, width - 20, 58);
    wall.fillStyle(0x2c3247, 1);
    for (let x = 10; x < width - 10; x += 32) wall.fillRect(x, stageTop + 2, 1, 58);
    wall.fillStyle(0x5f6778, 1);
    wall.fillRect(10, stageTop + 34, width - 20, 3);
    wall.fillRect(10, stageTop + 42, width - 20, 2);
    scene.add.tileSprite(10, stageTop + 56, width - 20, 4, 'hazard').setOrigin(0);
  }

  drawHeader() {
    const scene = this.scene;
    const { header, width, portrait } = this.layout;
    createPanel(scene, header.x, header.y, header.width, header.height, { fill: palette.bgDeep });
    const titleChars = Math.floor((portrait ? header.width - 80 : header.width - 230) / labelCharWidth);
    const causeChars = Math.floor((portrait ? header.width - 20 : header.width - 230) / bodyCharWidth);
    if (this.incident) {
      const where = this.session.describeIncident(this.incident);
      recordMessage(this.session, 'Falla', `${where} — ${this.incident.name}\n${this.incident.causeText}`);
      scene.add.text(16, 10, truncate(`${where} — ${this.incident.name}`.toUpperCase(), titleChars), textStyle('label', { color: css(palette.yellow) }));
      scene.add.text(16, 22, truncate(this.incident.causeText, causeChars), textStyle('body', { color: css(palette.muted) }));
      const repairX = portrait ? 16 : width - 216;
      const repairY = portrait ? 42 : 10;
      const barX = portrait ? 108 : repairX;
      const barY = portrait ? 42 : 25;
      const barWidth = portrait ? width - 108 - 64 : 136;
      this.repairLabel = scene.add.text(repairX, repairY, 'REPARACIÓN', textStyle('label', { color: css(palette.green) }));
      this.repairBar = new PixelBar(scene, { x: barX, y: barY, width: barWidth, height: 8, color: palette.green });
      this.repairText = scene.add.text(width - 14, portrait ? 38 : 21, '', textStyle('body')).setOrigin(1, 0);
      this.updateRepair(this.incident.progress, this.incident.required, false);
    } else {
      scene.add.text(16, 10, '¡TE INTERCEPTARON!', textStyle('label', { color: css(palette.red) }));
      scene.add.text(16, 22, 'Sacátelo de encima o escapá. Acá no hay nada que reparar.', textStyle('body', { color: css(palette.muted), wordWrap: { width: header.width - 20 } }));
    }
    this.clockText = scene.add.text(width - 14, 10, this.session.timeText, textStyle('label')).setOrigin(1, 0);
  }

  drawPlayer() {
    const scene = this.scene;
    const { techPosition, spriteScale, stageTop } = this.layout;
    this.techSprite = scene.add.sprite(techPosition.x, techPosition.y, playerTextureKey, 0).setOrigin(0.5, 1).setScale(spriteScale).setDepth(10);
    createPanel(scene, 14, stageTop + 4, 138, 52, { fill: palette.bgDeep, alpha: 0.92 });
    this.patienceLabel = scene.add.text(20, stageTop + 9, '', textStyle('label'));
    this.patienceBar = new PixelBar(scene, { x: 20, y: stageTop + 20, width: 126, height: 6, color: palette.green });
    this.focusLabel = scene.add.text(20, stageTop + 31, '', textStyle('label', { color: css(palette.blue) }));
    this.focusBar = new PixelBar(scene, { x: 20, y: stageTop + 42, width: 126, height: 6, color: palette.blue });
    this.statusText = scene.add.text(14, stageTop + 60, '', textStyle('label', { color: css(palette.amber) }));
  }

  drawMachine() {
    if (!this.incident) return;
    // La máquina se arma con sus módulos (los que entren a la vista); el que falla titila.
    const { machinePosition, maxModules } = this.layout;
    const machine = this.session.plant.machineById.get(this.incident.machineId);
    this.machineGroup = this.scene.add.container(machinePosition.x, machinePosition.y).setDepth(5);
    if (machine.stage === 'silos') {
      this.machineImages = [this.scene.add.image(0, 0, 'machine_silos').setOrigin(0.5, 1).setScale(3)];
      this.machineTopY = machinePosition.y - 38 * 3;
    } else {
      const scale = 2;
      const parts = machinePartsFor(machine.modules, maxModules);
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
      if (!reducedMotion()) this.scene.tweens.add({ targets: failing, alpha: 0.55, duration: 260, yoyo: true, repeat: -1 });
    }
    this.machineGroup.add(this.machineImages);
    if (this.incident.broken) this.tintMachine(0xc58cff);
  }

  drawLogBox() {
    const { logBox } = this.layout;
    createPanel(this.scene, logBox.x, logBox.y, logBox.width, logBox.height, { fill: palette.bgDeep });
  }

  createEnemyView(slotIndex, archetypeId) {
    const scene = this.scene;
    const { x, y } = this.slot(slotIndex);
    const depth = y < this.layout.groundY ? 8 : 10;
    const archetype = enemyArchetypes[archetypeId];
    const sprite = scene.add.sprite(x, y, `char_${archetypeId}`, 0).setOrigin(0.5, 1).setScale(this.layout.spriteScale).setFlipX(true).setDepth(depth);
    const name = scene.add.text(x, y - 92, archetype.shortName, textStyle('label')).setOrigin(0.5).setDepth(11);
    const bar = new PixelBar(scene, { x: x - 28, y: y - 84, width: 56, height: 5, color: palette.red, depth: 11 });
    const status = scene.add.text(x, y + 4, '', textStyle('label', { color: css(palette.amber) })).setOrigin(0.5, 0).setDepth(11);
    const zone = scene.add.zone(x - 32, y - 100, 64, 104).setOrigin(0).setDepth(12);
    return {
      slot: slotIndex,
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
    recordMessage(this.session, 'Combate', text);
    this.logEntries.push({ text, color });
    if (this.logEntries.length > maxLogEntries) this.logEntries.shift();
    this.renderLog();
  }

  renderLog() {
    const { logBox } = this.layout;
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
    const patience = Math.round(this.displayStats.patience);
    const focus = Math.round(this.displayStats.focus);
    const patienceColor = patience > 60 ? palette.green : patience > 30 ? palette.amber : palette.red;
    this.patienceLabel.setText(`PACIENCIA ${patience}`);
    this.patienceBar.setValue(patience, this.session.tech.maxPatience, { animate, color: patienceColor });
    this.focusLabel.setText(`FOCO ${focus}`);
    this.focusBar.setValue(focus, this.combat.stats.maxFocus, { animate });
    const statuses = this.displayStats.statuses
      .map((status) => statusInfo[status]?.label ?? status);
    this.statusText.setText(statuses.join(' · '));
  }

  updateRepair(progress, required, animate = true) {
    if (!this.incident) return;
    const broken = this.displayBroken ?? this.incident.broken;
    this.repairBar.setValue(progress, required, { animate, color: broken ? palette.purple : palette.green });
    this.repairText.setText(`${Math.round(progress)}/${required}`);
    this.repairLabel.setText(broken ? 'ROTA' : 'REPARACIÓN').setColor(css(broken ? palette.purple : palette.green));
  }

  setClock(text) {
    this.clockText.setText(text);
  }

  enableTargeting(slots, onPick) {
    this.disableTargeting();
    for (const slotIndex of slots) {
      const view = this.enemyViews[slotIndex];
      if (!view) continue;
      const { x, y } = this.slot(slotIndex);
      const marker = this.scene.add.graphics().setDepth(20);
      marker.fillStyle(palette.yellow, 1);
      marker.fillTriangle(x - 6, y - 112, x + 6, y - 112, x, y - 104);
      if (!reducedMotion()) this.scene.tweens.add({ targets: marker, y: 3, duration: 260, yoyo: true, repeat: -1 });
      this.targetMarkers.push(marker);
      view.sprite.setTint(0xfff3a0);
      view.zone.setInteractive({ useHandCursor: true });
      view.zone.once('pointerup', () => {
        this.disableTargeting();
        onPick(slotIndex);
      });
    }
  }

  disableTargeting() {
    this.targetMarkers.forEach((marker) => { this.scene.tweens.killTweensOf(marker); marker.destroy(); });
    this.targetMarkers = [];
    for (const view of this.enemyViews) {
      if (!view) continue;
      if (view.previousStatus !== undefined) {
        view.status.setText(view.previousStatus);
        delete view.previousStatus;
      }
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

  // Compensa la velocidad de Exprés. El avance rápido voluntario sigue disponible.
  readTime(text) {
    return readingMs(text) * (this.session.mode.combatSpeed ?? 1);
  }

  // Un solo globo de diálogo a la vez para que no se pisen.
  say(x, text, duration, groundY = this.layout.groundY) {
    if (this.activeBubble?.active) this.activeBubble.destroy();
    this.activeBubble = speechBubble(this.scene, x, groundY - 100, text, { maxWidth: 212, duration: Math.max(duration, this.readTime(text)) });
  }

  // ---------- Animaciones por evento ----------

  async playEnemyJoined(event, speed) {
    this.enemyViews[event.slot]?.destroy();
    const view = this.createEnemyView(event.slot, event.archetypeId);
    this.enemyViews[event.slot] = view;
    view.bar.setValue(event.hp, event.hp, { animate: false });
    const { x: targetX, y } = this.slot(event.slot);
    view.sprite.x = reducedMotion() ? targetX : this.layout.width + 40;
    this.scene.tweens.add({ targets: view.sprite, x: targetX, duration: 380 * speed, ease: 'Quad.easeOut' });
    this.say(targetX, event.quote, 1300 * Math.max(speed, 0.5), y);
    this.addLog(event.text, palette.muted);
    await wait(this.scene, event.quote ? this.readTime(event.quote) : 650 * speed);
  }

  async playPlayerAction(event, speed) {
    this.displayStats.focus = event.focus;
    this.refreshPlayerStats(false);
    this.addLog(`${event.label}: ${event.text}`, palette.text);
    const action = event.actionId;
    const pose = action === 'mate' ? 9 : ['reparar', 'cinta', 'golpecito', 'purgar', 'puentear', 'candadoLoto'].includes(action) ? 5 : action === 'mandarMail' ? 11 : 6;
    this.pose(this.techSprite, pose, 460);
    if (!reducedMotion()) this.scene.tweens.add({ targets: this.techSprite, x: this.layout.techPosition.x + 16, duration: 140 * speed, yoyo: true });
    await wait(this.scene, 520 * speed);
  }

  async playRepair(event, speed) {
    this.displayBroken = event.type === 'escalated' || event.broken;
    this.updateRepair(event.progress, event.required, true);
    const { machinePosition, groundY } = this.layout;
    const x = machinePosition.x;
    const y = this.machineGroup ? this.machineTopY : groundY - 60;
    if (event.amount > 0) {
      floatText(this.scene, x, y, `+${Math.round(event.amount)}`, palette.green, { kind: 'title' });
      burst(this.scene, x, y + 8, { colors: [palette.green, palette.yellow], count: 8, speed: [40, 90], spread: Math.PI * 0.8, depth: 31 });
      if (!reducedMotion()) for (let index = 0; index < 6; index++) {
        const spark = this.scene.add.image(x + Phaser.Math.Between(-30, 30), groundY - Phaser.Math.Between(10, 50), 'spark').setDepth(30).setScale(2);
        this.scene.tweens.add({ targets: spark, y: spark.y - Phaser.Math.Between(8, 22), alpha: 0, duration: 400, onComplete: () => spark.destroy() });
      }
      sfx.play('repair');
    } else if (event.amount < 0) {
      floatText(this.scene, x, y, `${Math.round(event.amount)}`, palette.red, { kind: 'title' });
      if (this.machineGroup && !reducedMotion()) this.scene.tweens.add({ targets: this.machineGroup, x: x + 4, duration: 50, yoyo: true, repeat: 3 });
      sfx.play('hurt');
    }
    await wait(this.scene, 450 * speed);
  }

  async playEnemyDamaged(event, speed) {
    const view = this.enemyViews[event.slot];
    if (!view) return;
    const { x } = this.slot(event.slot);
    view.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => view.sprite.active && view.sprite.clearTint());
    if (!reducedMotion()) this.scene.tweens.add({ targets: view.sprite, x: x + 4, duration: 45, yoyo: true, repeat: 2 });
    floatText(this.scene, x, this.spriteTop(view.sprite) - 6, `-${Math.round(event.amount)}`, event.effective ? palette.yellow : palette.text, { kind: 'title' });
    if (event.effective) floatText(this.scene, x, this.spriteTop(view.sprite) + 12, '¡EFECTIVO!', palette.yellow);
    view.bar.setValue(event.hp, event.maxHp);
    burst(this.scene, x, this.spriteTop(view.sprite) + 14, { colors: event.effective ? [palette.yellow, palette.orange, palette.text] : [palette.text, palette.borderLight], count: event.effective ? 12 : 6, speed: [40, event.effective ? 120 : 80], depth: 31 });
    if (event.effective) {
      hitStop(this.scene, 70);
      if (!reducedMotion()) this.scene.cameras.main.shake(110, 0.004);
      haptic(15);
    }
    sfx.play('hit');
    await wait(this.scene, 450 * speed);
  }

  async playEnemyLeft(event, speed) {
    const view = this.enemyViews[event.slot];
    const { x, y } = this.slot(event.slot);
    if (event.quote && view) this.say(x, event.quote, 1100 * Math.max(speed, 0.5), y);
    this.addLog(event.text, event.permanent ? palette.green : palette.muted);
    if (view) {
      this.enemyViews[event.slot] = null;
      view.name.setVisible(false);
      view.bar.setVisible(false);
      view.status.setVisible(false);
      view.sprite.setFlipX(false);
      this.scene.tweens.add({ targets: view.sprite, x: reducedMotion() ? x : this.layout.width + 60, alpha: 0.2, duration: 650 * Math.max(speed, 0.5), onComplete: () => view.destroy() });
    }
    await wait(this.scene, event.quote ? this.readTime(event.quote) : 650 * speed);
  }

  async playEnemyAway(event, speed) {
    const view = this.enemyViews[event.slot];
    this.addLog(event.text, palette.green);
    if (view) {
      this.scene.tweens.add({ targets: view.sprite, alpha: 0.25, x: this.slot(event.slot).x + 24, duration: 300 * speed });
      view.status.setText('AUSENTE');
    }
    await wait(this.scene, 550 * speed);
  }

  async playEnemyReturned(event, speed) {
    const view = this.enemyViews[event.slot];
    this.addLog(event.text, palette.amber);
    if (view) {
      this.scene.tweens.add({ targets: view.sprite, alpha: 1, x: this.slot(event.slot).x, duration: 300 * speed });
      view.status.setText('');
    }
    await wait(this.scene, 450 * speed);
  }

  async playEnemyStatus(event, speed) {
    const view = this.enemyViews[event.slot];
    if (view) {
      view.status.setText(statusInfo[event.status]?.label ?? '');
      floatText(this.scene, this.slot(event.slot).x, this.spriteTop(view.sprite), statusInfo[event.status]?.label ?? '', palette.amber);
      this.scene.time.delayedCall(1600, () => view.status.active && view.status.text === 'ATURDIDO' && view.status.setText(''));
    }
    this.addLog(event.text, palette.green);
    await wait(this.scene, 350 * speed);
  }

  async playEnemyMove(event, speed) {
    const view = this.enemyViews[event.slot];
    if (view) {
      const { x, y } = this.slot(event.slot);
      const cue = { patience: 'PAC', focus: 'FOCO', repairDelta: 'REP', playerStatus: 'ESTADO' };
      view.status.setText(cue[event.intent] ?? '¡OJO!').setColor(css(palette.red));
      sfx.play('tick');
      await wait(this.scene, 210);
      if (!view.sprite.active) return;
      view.status.setText('').setColor(css(palette.amber));
      const pose = { supervisor: 11, calidad: 11, seguridad: 6, jefe: 6, operario: 5, pasante: 11 };
      this.pose(view.sprite, pose[event.archetypeId] ?? 6, 580);
      if (!reducedMotion()) this.scene.tweens.add({ targets: view.sprite, x: x - 18, duration: 140 * speed, yoyo: true });
      this.say(x, event.quote, 1300 * Math.max(speed, 0.5), y);
    }
    this.addLog(`${event.actor}: ${event.name}`, palette.amber);
    await wait(this.scene, event.quote ? this.readTime(event.quote) : 750 * speed);
  }

  async playPlayerHurt(event, speed) {
    const { techPosition } = this.layout;
    this.pose(this.techSprite, 7, 270);
    this.techSprite.setTintFill(0xff5050);
    this.scene.time.delayedCall(110, () => this.techSprite.active && this.techSprite.clearTint());
    if (!reducedMotion()) this.scene.tweens.add({ targets: this.techSprite, x: techPosition.x - 4, duration: 45, yoyo: true, repeat: 2 });
    const color = event.stat === 'patience' ? palette.red : palette.blue;
    const suffix = event.stat === 'patience' ? '' : ' FOCO';
    floatText(this.scene, techPosition.x, this.spriteTop(this.techSprite) - 4, `-${Math.round(event.amount)}${suffix}`, color, { kind: 'title' });
    this.displayStats[event.stat] = event.value;
    this.refreshPlayerStats(true);
    sfx.play('hurt');
    if (event.stat === 'patience') {
      haptic(25);
      edgePulse(this.scene, palette.red, { repeat: 0, thickness: 3, alpha: 0.6, duration: 160, depth: 70 });
      burst(this.scene, techPosition.x, this.spriteTop(this.techSprite) + 10, { colors: [palette.red, palette.text], count: 6, speed: [30, 70], depth: 31 });
    }
    await wait(this.scene, 400 * speed);
  }

  async playPlayerHealed(event, speed) {
    const color = event.stat === 'patience' ? palette.green : palette.blue;
    const suffix = event.stat === 'patience' ? '' : ' FOCO';
    floatText(this.scene, this.layout.techPosition.x, this.spriteTop(this.techSprite) - 4, `+${Math.round(event.amount)}${suffix}`, color, { kind: 'title' });
    this.displayStats[event.stat] = event.value;
    this.refreshPlayerStats(true);
    sfx.play('heal');
    await wait(this.scene, 400 * speed);
  }

  async playPlayerStatus(event, speed) {
    if (event.status !== 'segundoAire' && !this.displayStats.statuses.includes(event.status)) this.displayStats.statuses.push(event.status);
    floatText(this.scene, this.layout.techPosition.x, this.spriteTop(this.techSprite) - 4, statusInfo[event.status]?.label ?? '', palette.amber);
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
    floatText(this.scene, this.layout.width - 34, 20, `+${Math.round(event.minutes)}'`, palette.muted, { rise: 8, duration: 600 });
  }

  async playRadio(event, speed) {
    const { width, stageTop } = this.layout;
    sfx.play('radio');
    const label = this.scene.add
      .text(width / 2, stageTop + 12, event.text, textStyle('body', { color: css(palette.red), align: 'center', wordWrap: { width: width - 40 } }))
      .setOrigin(0.5, 0);
    const panelWidth = Math.ceil(label.width) + 16;
    const panel = drawPanel(this.scene.add.graphics(), width / 2 - panelWidth / 2, stageTop + 8, panelWidth, label.height + 8, { fill: palette.bgDeep, border: palette.red });
    panel.setDepth(40);
    label.setDepth(41);
    this.scene.time.delayedCall(this.readTime(event.text), () => {
      panel.destroy();
      label.destroy();
    });
    this.addLog(event.text, palette.red);
    await wait(this.scene, this.readTime(event.text));
  }

  async playEscalated(event, speed) {
    this.displayBroken = event.type === 'escalated' || event.broken;
    this.updateRepair(event.progress, event.required, true);
    this.tintMachine(0xc58cff);
    if (!reducedMotion()) this.scene.cameras.main.shake(220, 0.006);
    edgePulse(this.scene, palette.purple, { repeat: 1, thickness: 4, depth: 70 });
    floatText(this.scene, this.layout.machinePosition.x, this.layout.groundY - 80, '¡ROTA!', palette.purple, { kind: 'title', duration: 1200 });
    this.addLog(event.text, palette.purple);
    sfx.play('alarm');
    await wait(this.scene, 900 * speed);
  }

  async playFocus(event) {
    this.displayStats.focus = event.value;
    this.displayStats.statuses = event.statuses;
    this.refreshPlayerStats(true);
  }

  async playEnd(event, speed) {
    const { width, stageTop, groundY } = this.layout;
    const style = outcomeStyles[event.outcome] ?? outcomeStyles.shiftOver;
    sfx.play(style.sound);
    if (event.outcome === 'repaired' && this.machineImages) {
      this.tintMachine(null);
      this.scene.tweens.killTweensOf(this.machineImages);
      this.machineImages.forEach((image) => image.setAlpha(1));
    }
    this.activeBubble?.destroy();
    if (event.outcome === 'collapsed') {
      this.techSprite.setFrame(10);
      if (!reducedMotion()) this.scene.tweens.add({ targets: this.techSprite, angle: -65, duration: 280, ease: 'Quad.easeIn' });
    } else if (['repaired', 'won'].includes(event.outcome)) this.techSprite.setFrame(8);
    const panelWidth = Math.min(340, width - 16);
    createPanel(this.scene, width / 2 - panelWidth / 2, stageTop + 42, panelWidth, 90, { fill: palette.bgDeep, border: style.color, depth: 60 });
    const title = this.scene.add.text(width / 2, stageTop + 64, style.title, textStyle('huge', { color: css(style.color) })).setOrigin(0.5).setDepth(61);
    this.scene.add.text(width / 2, stageTop + 96, event.text, textStyle('body', { align: 'center', wordWrap: { width: panelWidth - 16 } })).setOrigin(0.5).setDepth(61);
    title.setScale(0.6);
    this.scene.tweens.add({ targets: title, scale: Math.min(1, (panelWidth - 16) / title.width), duration: 220, ease: 'Back.easeOut' });
    // Victoria: destello y confeti; colapso: la pantalla se tiñe de rojo.
    if (['repaired', 'won'].includes(event.outcome)) {
      screenFlash(this.scene, palette.text, { alpha: 0.35, duration: 260, depth: 59 });
      confetti(this.scene, width / 2, stageTop + 50, { depth: 62 });
      if (event.outcome === 'won') haptic([20, 40, 20]);
    } else if (event.outcome === 'collapsed') {
      screenFlash(this.scene, palette.red, { alpha: 0.4, duration: 520, depth: 59 });
      if (!reducedMotion()) this.scene.cameras.main.shake(260, 0.006);
    }
    this.addLog(event.text, style.color);
    await wait(this.scene, this.readTime(event.text));
  }

  async playInvalid(event) {
    this.addLog(event.text, palette.red);
  }
}
