import { readingMs } from '../ui/reading.js';
import { productTile } from '../ui/productArt.js';
import { DispatchView } from './dispatchView.js';
// Dibuja la planta modular (piso, pasillos, silos, líneas, cintas, máquinas por
// módulos, taller) y refleja el estado: el módulo en falla titila, alarma encima,
// humo si está rota, cintas paradas y la gente amontonada alrededor.
import { reducedMotion } from '../ui/screen.js';
import { sfx } from '../ui/sfx.js';
import { palette, textStyle, css, stateLabels, stateColors } from '../ui/theme.js';
import { drawPanel, floatText } from '../ui/uiKit.js';
import { burst } from '../ui/juice.js';
import { machinePartsFor } from '../ui/pixelArt.js';
import { tileSize, incidentServicePoint } from '../systems/plantLayout.js';

const depth = { floor: 0, aisle: 1, pipe: 2, legs: 2, belt: 3, cookies: 4, machine: 5, alarm: 50, tooltip: 60 };
const blinkSeconds = 0.35;
const beltSpeed = 22;
const failTint = 0xff7a7a;
const brokenTint = 0xc58cff;
const crowdOffsetsLine = [{ x: 14, y: 0 }, { x: 26, y: 0 }, { x: -14, y: 0 }];
const crowdOffsetsSilo = [{ x: 0, y: 14 }, { x: 0, y: -14 }, { x: 0, y: 27 }];

export class PlantView {
  constructor(scene, session, layout) {
    this.scene = scene;
    this.session = session;
    this.layout = layout;
    this.plant = session.plant;
    this.onMachineClick = null;
    this.machineViews = new Map();
    this.lineBelts = new Map();
    this.crowdViews = new Map();
    this.blinkTimer = 0;
    this.blinkOn = false;
    this.smokeTimer = 0;
    this.tooltip = null;
    this.targetMarker = null;

    this.drawFloor();
    this.drawAisles();
    this.drawTaller();
    this.drawSilos();
    this.drawLines();
    this.dispatch = new DispatchView(scene, session, layout);
    this.effects = scene.add.graphics().setDepth(6);
    this.puffs = [];
    this.phase = 0;
    this.dirty = true;
    const off = ['incidentSpawned', 'incidentEscalated', 'incidentResolved'].map(name =>
      session.events.on(name, () => { this.dirty = true; }));
    scene.events.once('shutdown', () => off.forEach(remove => remove()));
  }

  // El piso sigue más allá del mundo: si la planta no llena el mapa (queda
  // centrada), alrededor se ve piso más oscuro en vez de un vacío negro.
  drawFloor() {
    const { world } = this.layout;
    const margin = 640;
    this.scene.add
      .tileSprite(world.x - margin, world.y - margin, world.width + margin * 2, world.height + margin * 2, 'floorTile')
      .setOrigin(0)
      .setDepth(depth.floor - 1)
      .setTint(0x8f96a8);
    this.scene.add.tileSprite(world.x, world.y, world.width, world.height, 'floorTile').setOrigin(0).setDepth(depth.floor);
  }

  drawAisles() {
    const graphics = this.scene.add.graphics().setDepth(depth.aisle);
    const { leftAisleX, rightAisleX, aisleYs, verticalTop, verticalBottomLeft, verticalBottomRight } = this.layout;
    const half = 5;
    graphics.fillStyle(palette.aisle, 1);
    for (const aisleY of aisleYs) graphics.fillRect(leftAisleX - half, aisleY - half, rightAisleX - leftAisleX + half * 2, half * 2);
    graphics.fillRect(leftAisleX - half, verticalTop - half, half * 2, verticalBottomLeft - verticalTop + half * 2);
    graphics.fillRect(rightAisleX - half, verticalTop - half, half * 2, verticalBottomRight - verticalTop + half * 2);
    // Franjas amarillas de seguridad (punteadas).
    graphics.fillStyle(palette.yellowDark, 1);
    for (const aisleY of aisleYs) {
      for (let x = leftAisleX + half; x < rightAisleX - half; x += 6) {
        graphics.fillRect(x, aisleY - half, 3, 1);
        graphics.fillRect(x, aisleY + half - 1, 3, 1);
      }
    }
    for (const [x, bottom] of [[leftAisleX, verticalBottomLeft], [rightAisleX, verticalBottomRight]]) {
      for (let y = verticalTop - half; y < bottom + half; y += 6) {
        graphics.fillRect(x - half, y, 1, 3);
        graphics.fillRect(x + half - 1, y, 1, 3);
      }
    }
  }

  drawTaller() {
    const { taller } = this.layout;
    const graphics = this.scene.add.graphics().setDepth(depth.machine);
    graphics.fillStyle(0x16161d, 1);
    graphics.fillRect(taller.x - 1, taller.y - 1, taller.width + 2, taller.height + 2);
    graphics.fillStyle(0x3b4252, 1);
    graphics.fillRect(taller.x, taller.y, taller.width, taller.height);
    graphics.fillStyle(0x4c5568, 1);
    graphics.fillRect(taller.x, taller.y, taller.width, 3);
    graphics.fillStyle(0x1b1b26, 1);
    graphics.fillRect(taller.x + taller.width - 16, taller.y + 10, 10, taller.height - 10);
    graphics.fillStyle(palette.yellow, 1);
    graphics.fillRect(taller.x + taller.width - 8, taller.y + 18, 1, 2);
    this.scene.add.tileSprite(taller.x, taller.y + 3, taller.width, 4, 'hazard').setOrigin(0).setDepth(depth.machine);
    this.scene.add.text(taller.x + 6, taller.y + 13, 'MTTO', textStyle('label', { color: css(palette.yellow) })).setDepth(depth.machine);
  }

  drawSilos() {
    const pipes = this.scene.add.graphics().setDepth(depth.pipe);
    for (const box of this.layout.silos) {
      const graphics = this.scene.add.graphics().setDepth(depth.machine);
      const group = this.plant.siloGroups.find((candidate) => candidate.id === box.groupId);
      const tanks = Math.min(2, group.lineIds.length);
      const tankWidth = tanks === 1 ? 30 : 26;
      const gap = 6;
      const totalWidth = tanks * tankWidth + (tanks - 1) * gap;
      let x = box.x + Math.floor((box.width - totalWidth) / 2);
      for (let index = 0; index < tanks; index++) {
        this.drawTank(graphics, x, box.y + 10, tankWidth, box.height - 12);
        x += tankWidth + gap;
      }
      this.scene.add.text(box.x + box.width / 2, box.y + 1, group.label, textStyle('label', { color: css(palette.muted) })).setOrigin(0.5, 0).setDepth(depth.machine + 1);
      pipes.fillStyle(0x5f6778, 1);
      for (const lineId of group.lineIds) {
        const row = this.layout.rowByLine.get(lineId);
        pipes.fillRect(box.x + box.width, row.machineY - 6, this.layout.lineStartX - (box.x + box.width), 2);
      }
      const zone = this.scene.add.zone(box.x, box.y, box.width, box.height).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.onMachineClick?.(group.id));
      const alarm = this.createAlarmIcon(box.x + box.width / 2, box.y + 12);
      this.machineViews.set(group.id, { images: [], graphics, alarm, alarmBaseY: box.y + 12 });
    }
  }

  drawTank(graphics, x, y, width, height) {
    graphics.fillStyle(0x16161d, 1);
    graphics.fillRect(x - 1, y - 1, width + 2, height + 2);
    graphics.fillStyle(0xc9d1dc, 1);
    graphics.fillRect(x, y, width, height - 6);
    graphics.fillStyle(0xe8edf3, 1);
    graphics.fillRect(x + 2, y, 3, height - 6);
    graphics.fillStyle(0x9aa5b4, 1);
    graphics.fillRect(x + width - 4, y, 4, height - 6);
    for (let ringY = y + 8; ringY < y + height - 8; ringY += 10) graphics.fillRect(x, ringY, width, 1);
    graphics.fillStyle(0xb4bcc8, 1);
    graphics.fillRect(x + 4, y + height - 6, width - 8, 3);
    graphics.fillStyle(0x5f6778, 1);
    graphics.fillRect(x + width / 2 - 2, y + height - 3, 4, 3);
  }

  drawLines() {
    const legs = this.scene.add.graphics().setDepth(depth.legs);
    legs.fillStyle(0x3b4252, 1);
    for (const conveyor of this.layout.conveyors) {
      for (let x = conveyor.x + 3; x < conveyor.x + conveyor.width - 1; x += 8) legs.fillRect(x, conveyor.y + 3, 2, 5);
    }
    for (const line of this.plant.lines) {
      const row = this.layout.rowByLine.get(line.id);
      const beltWidth = row.endX - row.startX;
      const belt = this.scene.add.tileSprite(row.startX, row.beltY, beltWidth, 6, 'belt').setOrigin(0, 0.5).setDepth(depth.belt);
      const products = [];
      this.lineBelts.set(line.id, { belt, products });
      this.scene.add.text(this.layout.leftAisleX + 7, row.machineY - 8, line.id, textStyle('label', { color: css(palette.yellow) })).setDepth(depth.machine);
      let x = row.startX;
      let stage = 'infeed';
      for (const segment of line.segments) {
        const width = segment.tiles * tileSize;
        if (segment.type === 'machine') {
          this.createMachine(segment.machineId);
          stage = this.plant.machineById.get(segment.machineId).stage;
        } else {
          const key = productTile(this.scene, line, stage);
          products.push(this.scene.add.tileSprite(x, row.beltY - 3, width, 10, key).setOrigin(0, 1).setDepth(depth.cookies));
        }
        x += width;
      }
    }
  }

  createMachine(machineId) {
    const machine = this.plant.machineById.get(machineId);
    const position = this.layout.machines.get(machineId);
    const images = machinePartsFor(machine.modules).map((part, index) => this.scene.add
      .image(position.x + index * tileSize, position.y, `mod_${machine.stage}_${part}`)
      .setOrigin(0, 0.5)
      .setDepth(depth.machine));
    const zone = this.scene.add.zone(position.x, position.y - position.height / 2, position.width, position.height).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.onMachineClick?.(machineId));
    const alarmBaseY = position.y - position.height / 2 - 7;
    const alarm = this.createAlarmIcon(position.x + tileSize / 2, alarmBaseY);
    this.machineViews.set(machineId, { images, graphics: null, alarm, alarmBaseY });
  }

  createAlarmIcon(x, y) {
    const alarm = this.scene.add.image(x, y, 'alarmIcon').setDepth(depth.alarm).setVisible(false);

    return alarm;
  }

  update(seconds) {
    this.blinkTimer += seconds;
    if (this.blinkTimer >= blinkSeconds) {
      this.blinkTimer = 0;
      this.blinkOn = !this.blinkOn;
    }
    if (this.dirty) {
      this.updateMachines();
      this.dirty = false;
    }
    this.phase += seconds;
    if (this.phase >= 0.1) {
      this.dispatch.update(this.phase);
      this.phase = 0;
      this.drawMotion();
      this.updateCrowds();
    }
    this.updateBelts(seconds);
    this.smokeTimer += seconds;
    if (this.smokeTimer >= 0.45) {
      this.smokeTimer = 0;
      for (const incident of this.session.incidents.active) if (incident.broken && !reducedMotion()) this.emitSmoke(incident);
    }
  }

  updateMachines() {
    for (const [machineId, view] of this.machineViews) {
      const incident = this.session.incidents.byMachine(machineId);
      const previous = view.incident;
      const wasBroken = view.broken;
      view.incident = incident;
      view.broken = Boolean(incident?.broken);
      if (previous && !incident) {
        view.restart = this.scene.time.now;
        sfx.play('restart');
        this.celebrateRestart(view);
      }
      view.alarm.setVisible(Boolean(incident));
      if (view.graphics) {
        view.graphics.setAlpha(incident ? 0.75 : 1);
        continue;
      }
      const failingIndex = incident ? Math.min(incident.moduleIndex ?? 0, view.images.length - 1) : -1;
      if (incident) view.alarm.x = view.images[failingIndex].x + tileSize / 2;
      view.images.forEach((image, index) => {
        if (index === failingIndex) image.setTint(incident.broken ? brokenTint : failTint);
        else image.clearTint();
      });
      if (incident && previous?.id !== incident.id) this.announceFailure(view, view.images[failingIndex], palette.amber);
      else if (incident?.broken && !wasBroken) this.announceFailure(view, view.images[failingIndex], palette.purple);
    }
  }

  // Falla nueva o rotura: el módulo destella, la alarma aparece de un salto y saltan chispas.
  announceFailure(view, image, color) {
    if (!image || reducedMotion()) return;
    const tint = view.broken ? brokenTint : failTint;
    image.setTintFill(0xffffff);
    this.scene.time.delayedCall(90, () => {
      if (image.active && view.incident) image.setTint(tint);
    });
    view.alarm.setScale(2.4);
    this.scene.tweens.add({ targets: view.alarm, scale: 1, duration: 320, ease: 'Back.easeOut' });
    burst(this.scene, image.x + tileSize / 2, image.y - 4, { colors: [palette.yellow, color, palette.text], count: 12, speed: [40, 100], gravity: 200, depth: depth.alarm + 1 });
  }

  // Máquina que vuelve a andar: destello, confeti verde y cartelito.
  celebrateRestart(view) {
    if (!view.images?.length) return;
    const first = view.images[0];
    const centerX = first.x + (view.images.length * tileSize) / 2;
    view.images.forEach((image) => image.setTintFill(0xffffff));
    this.scene.time.delayedCall(110, () => view.images.forEach((image) => image.active && !view.incident && image.clearTint()));
    burst(this.scene, centerX, first.y - 6, { colors: [palette.green, palette.yellow, palette.text], count: 16, speed: [50, 120], spread: Math.PI * 0.8, gravity: 220, depth: depth.alarm + 1 });
    floatText(this.scene, centerX, first.y - 16, '¡ANDA!', palette.green, { rise: 14, duration: 1000, depth: depth.tooltip });
  }

  drawMotion() {
    const g = this.effects.clear();
    const now = this.scene.time.now;
    const still = reducedMotion();
    const tick = still ? 0 : Math.floor(now / 100);
    for (const [id, view] of this.machineViews) {
      const machine = this.plant.machineById.get(id);
      const incident = view.incident;
      if (incident) {
        const x = view.alarm.x;
        const y = view.alarmBaseY + 12;
        view.alarm.y = view.alarmBaseY - (!still && this.blinkOn ? 2 : 0);
        const frame = tick % 4;
        if (incident.domain === 'electrica') {
          g.lineStyle(2, palette.yellow).beginPath().moveTo(x + frame, y - 7).lineTo(x - 3, y).lineTo(x + 3, y).lineTo(x - frame, y + 6).strokePath();
        } else if (incident.domain === 'fluidos') {
          for (let i = 0; i < 3; i++) g.fillStyle(0xbbeeff, 0.8).fillCircle(x + i * 3, y - (frame + i) % 4 * 3, 1 + i);
        } else if (incident.domain === 'mecanica') {
          for (const sign of [-1, 1]) g.fillStyle(palette.amber).fillRect(x + sign * (5 + frame), y, 2, 5);
        } else g.fillStyle(frame % 2 ? palette.red : palette.yellow).fillRect(x - 3, y, 6, 3);
        continue;
      }
      if (!view.images.length || !this.lineBelts.get(machine.lineId)?.running) continue;
      const first = view.images[0];
      const x = first.x + 8;
      const y = first.y + 2;
      if (view.restart != null && now - view.restart < 700) {
        g.lineStyle(1, palette.green).strokeRect(first.x, first.y - 12, view.images.length * tileSize, 24);
      }
      if (machine.stage === 'horno') {
        for (const [i, image] of view.images.entries()) {
          g.fillStyle(0xffbd48, 0.18 + (tick + i) % 4 * 0.1).fillRect(image.x + 3, image.y - 2, 10, 5);
          g.fillStyle(0xffebaf, 0.85).fillRect(image.x + 3 + (tick + i) % 8, image.y, 2, 1);
        }
      } else if (machine.stage === 'enfriado' || machine.stage === 'amasado') {
        const a = tick * Math.PI / 4;
        g.fillStyle(0x263346).fillCircle(x, y, 4);
        for (let i = 0; i < 3; i++) {
          const angle = a + i * Math.PI * 2 / 3;
          g.fillStyle(0xd4e4ee).fillRect(x + Math.round(2 * Math.cos(angle)) - 1, y + Math.round(2 * Math.sin(angle)) - 1, 2, 2);
        }
      } else {
        g.fillStyle(0xe1e7ef).fillRect(x - 3, y - 4 + Math.abs(tick % 8 - 4), 6, 2);
      }
    }
  }

  updateBelts(seconds) {
    for (const line of this.plant.lines) {
      const state = this.lineBelts.get(line.id);
      state.running = this.session.lineState(line.id) === 'running';
      state.speed = state.running ? Math.min(1, (state.speed ?? 1) + seconds * 1.8) : 0;
      if (state.running && !reducedMotion()) {
        state.belt.tilePositionX -= beltSpeed * state.speed * seconds;
        for (const product of state.products) product.tilePositionX = state.belt.tilePositionX;
      }
    }
  }

  updateCrowds() {
    const activeIds = new Set();
    for (const incident of this.session.incidents.active) {
      activeIds.add(incident.id);
      const members = this.session.incidents.fightRoster(incident);
      const signature = members.join(',');
      const current = this.crowdViews.get(incident.id);
      if (current && current.signature === signature) continue;
      current?.sprites.forEach((sprite) => sprite.destroy());
      this.crowdViews.set(incident.id, { signature, sprites: this.createCrowdSprites(incident, members) });
    }
    for (const [incidentId, view] of this.crowdViews) {
      if (activeIds.has(incidentId)) continue;
      view.sprites.forEach((sprite) => sprite.destroy());
      this.crowdViews.delete(incidentId);
    }
  }

  createCrowdSprites(incident, members) {
    const servicePoint = incidentServicePoint(this.layout, incident);
    const offsets = incident.stage === 'silos' ? crowdOffsetsSilo : crowdOffsetsLine;
    return members.map((archetypeId, index) => {
      const offset = offsets[index];
      const sprite = this.scene.add.sprite(servicePoint.x + offset.x, servicePoint.y + offset.y, `char_${archetypeId}`, 0).setOrigin(0.5, 1);
      sprite.setFlipX(offset.x > 0).setDepth(10 + sprite.y / 1000);
      sprite.setFrame(({ supervisor: 11, calidad: 11, seguridad: 6, jefe: 6, pasante: 11 })[archetypeId] ?? 0);
      return sprite;
    });
  }

  emitSmoke(incident) {
    const point = incidentServicePoint(this.layout, incident);
    const position = this.layout.machines.get(incident.machineId);
    const y = position.isSilo ? position.y - 10 : position.y - 6;
    let puff = this.puffs.find(item => !item.visible);
    if (!puff) {
      if (this.puffs.length >= 24) return;
      puff = this.scene.add.image(0, 0, 'puff').setDepth(depth.alarm - 1);
      this.puffs.push(puff);
    }
    puff.setPosition(point.x + Phaser.Math.Between(-6, 6), y).setVisible(true).setScale(1).setAlpha(0.8);
    this.scene.tweens.add({ targets: puff, y: puff.y - 16, alpha: 0, scale: 1.8, duration: 900, onComplete: () => puff.setVisible(false) });
  }

  showTargetMarker(point) {
    if (this.targetMarker?.active) {
      this.scene.tweens.killTweensOf(this.targetMarker);
      this.targetMarker.destroy();
    }
    const marker = this.scene.add.rectangle(point.x, point.y, 6, 6, palette.yellow).setDepth(depth.alarm).setAngle(45);
    if (reducedMotion()) this.scene.time.delayedCall(1200, () => marker.active && marker.destroy());
    else this.scene.tweens.add({ targets: marker, alpha: 0.2, duration: 300, yoyo: true, repeat: 3, onComplete: () => marker.destroy() });
    this.targetMarker = marker;
  }

  // Oficio tirado al colapsar (como las almas de Souls): un casco en el piso que
  // titila hasta que el técnico pase a buscarlo.
  showOficioStain(stain) {
    this.hideOficioStain();
    const glow = this.scene.add.ellipse(stain.x, stain.y, 22, 10, palette.yellow, 0.35).setDepth(depth.alarm - 2);
    const helmet = this.scene.add.image(stain.x, stain.y - 2, 'oficioStain').setDepth(depth.alarm - 1);
    const label = this.scene.add.text(stain.x, stain.y - 16, `${stain.amount}`, textStyle('label', { color: css(palette.yellow) })).setOrigin(0.5).setDepth(depth.alarm);
    if (!reducedMotion()) this.scene.tweens.add({ targets: glow, scaleX: 1.6, scaleY: 1.6, alpha: 0.1, duration: 600, yoyo: true, repeat: -1 });
    if (!reducedMotion()) this.scene.tweens.add({ targets: label, y: label.y - 3, duration: 500, yoyo: true, repeat: -1 });
    const zone = this.scene.add.zone(stain.x, stain.y - 6, 38, 34).setDepth(depth.alarm + 1).setInteractive({ useHandCursor: true });
    zone.on('pointerup', () => this.onStainClick?.());
    this.stainViews = [glow, helmet, label, zone];
  }

  hideOficioStain() {
    (this.stainViews ?? []).forEach((view) => {
      this.scene.tweens.killTweensOf(view);
      view.destroy();
    });
    this.stainViews = null;
  }

  showMachineInfo(machineId) {
    this.tooltip?.destroy();
    const machine = this.plant.machineById.get(machineId);
    const position = this.layout.machines.get(machineId);
    const line = machine.lineId ? this.plant.lineById.get(machine.lineId) : null;
    const ownIncident = this.session.incidents.byMachine(machineId);
    const lineState = line ? this.session.lineState(line.id) : 'running';
    const state = ownIncident ? (ownIncident.broken ? 'broken' : 'stopped') : lineState === 'running' ? 'running' : 'stopped';
    const stateText = ownIncident ? stateLabels[state] : lineState === 'running' ? 'ANDANDO' : 'Máquina OK · la línea está parada';
    const modulesText = machine.modules > 1 ? ` · ${machine.modules} módulos` : '';
    const lines = [
      `${machine.name}${modulesText}`,
      line ? `${line.id} · ${line.productName} · ${line.rate} paq/min` : `Alimenta ${machine.lineIds.join(', ')}`,
      stateText,
    ];
    const label = this.scene.add.text(6, 4, lines.join('\n'), textStyle('body', { lineSpacing: -3 }));
    const width = Math.ceil(label.width) + 12;
    const height = Math.ceil(label.height) + 8;
    const graphics = drawPanel(this.scene.add.graphics(), 0, 0, width, height, { fill: palette.bgDeep, border: stateColors[state] });
    const { world } = this.layout;
    const top = position.y - position.height / 2;
    const x = Math.max(world.x + 2, Math.min(world.x + world.width - width - 2, position.x + Math.min(position.width, 48) / 2 - width / 2));
    const y = top - height - 6 < world.y + 2 ? position.y + position.height / 2 + 6 : top - height - 6;
    this.tooltip = this.scene.add.container(x, y, [graphics, label]).setDepth(depth.tooltip);
    const tooltip = this.tooltip;
    this.scene.time.delayedCall(readingMs(label.text), () => {
      if (this.tooltip === tooltip) this.tooltip = null;
      tooltip.destroy();
    });
  }
}
