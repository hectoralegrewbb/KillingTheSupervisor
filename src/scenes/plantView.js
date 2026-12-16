// Dibuja la planta modular (piso, pasillos, silos, líneas, cintas, máquinas por
// módulos, taller) y refleja el estado: el módulo en falla titila, alarma encima,
// humo si está rota, cintas paradas y la gente amontonada alrededor.
import { palette, textStyle, css, stateLabels, stateColors } from '../ui/theme.js';
import { drawPanel } from '../ui/uiKit.js';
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
      const cookies = this.scene.add.tileSprite(row.startX, row.beltY, beltWidth, 6, 'cookies').setOrigin(0, 0.5).setDepth(depth.cookies).setTint(line.color);
      this.lineBelts.set(line.id, { belt, cookies });
      this.scene.add.text(this.layout.leftAisleX + 7, row.machineY - 8, line.id, textStyle('label', { color: css(palette.yellow) })).setDepth(depth.machine);
      this.drawPallet(row.endX + 1, row.machineY + 1);
      for (const segment of line.segments) {
        if (segment.type === 'machine') this.createMachine(segment.machineId);
      }
    }
  }

  drawPallet(x, y) {
    const graphics = this.scene.add.graphics().setDepth(depth.machine);
    graphics.fillStyle(0x16161d, 1);
    graphics.fillRect(x - 1, y - 9, 10, 12);
    graphics.fillStyle(0x8b5a2b, 1);
    graphics.fillRect(x, y, 8, 2);
    graphics.fillStyle(0xc49a6c, 1);
    graphics.fillRect(x, y - 8, 8, 8);
    graphics.fillStyle(0xe8d5a8, 1);
    graphics.fillRect(x, y - 4, 8, 1);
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
    this.scene.tweens.add({ targets: alarm, y: y - 3, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return alarm;
  }

  update(seconds) {
    this.blinkTimer += seconds;
    if (this.blinkTimer >= blinkSeconds) {
      this.blinkTimer = 0;
      this.blinkOn = !this.blinkOn;
    }
    this.updateMachines();
    this.updateBelts(seconds);
    this.updateCrowds();
    this.smokeTimer += seconds;
    if (this.smokeTimer >= 0.45) {
      this.smokeTimer = 0;
      for (const incident of this.session.incidents.active) if (incident.broken) this.emitSmoke(incident);
    }
  }

  updateMachines() {
    for (const [machineId, view] of this.machineViews) {
      const incident = this.session.incidents.byMachine(machineId);
      view.alarm.setVisible(Boolean(incident));
      if (view.graphics) {
        view.graphics.setAlpha(incident && this.blinkOn ? 0.75 : 1);
        continue;
      }
      const failingIndex = incident ? Math.min(incident.moduleIndex ?? 0, view.images.length - 1) : -1;
      if (incident) view.alarm.x = view.images[failingIndex].x + tileSize / 2;
      view.images.forEach((image, index) => {
        if (index === failingIndex && this.blinkOn) image.setTint(incident.broken ? brokenTint : failTint);
        else image.clearTint();
      });
    }
  }

  updateBelts(seconds) {
    for (const line of this.plant.lines) {
      if (this.session.lineState(line.id) !== 'running') continue;
      const { belt, cookies } = this.lineBelts.get(line.id);
      belt.tilePositionX -= beltSpeed * seconds;
      cookies.tilePositionX -= beltSpeed * seconds;
    }
  }

  updateCrowds() {
    const activeIds = new Set();
    for (const incident of this.session.incidents.active) {
      activeIds.add(incident.id);
      const members = incident.crowd.filter((id) => !incident.convinced.includes(id)).slice(0, 3);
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
      this.scene.tweens.add({ targets: sprite, y: sprite.y - 1, duration: 260 + index * 40, yoyo: true, repeat: -1 });
      return sprite;
    });
  }

  emitSmoke(incident) {
    const point = incidentServicePoint(this.layout, incident);
    const position = this.layout.machines.get(incident.machineId);
    const y = position.isSilo ? position.y - 10 : position.y - 6;
    const puff = this.scene.add.image(point.x + Phaser.Math.Between(-6, 6), y, 'puff').setDepth(depth.alarm - 1).setAlpha(0.8);
    this.scene.tweens.add({ targets: puff, y: puff.y - 16, alpha: 0, scale: 1.8, duration: 900, onComplete: () => puff.destroy() });
  }

  showTargetMarker(point) {
    this.targetMarker?.destroy();
    const marker = this.scene.add.rectangle(point.x, point.y, 6, 6, palette.yellow).setDepth(depth.alarm).setAngle(45);
    this.scene.tweens.add({ targets: marker, alpha: 0.2, duration: 300, yoyo: true, repeat: 3, onComplete: () => marker.destroy() });
    this.targetMarker = marker;
  }

  // Oficio tirado al colapsar (como las almas de Souls): un casco en el piso que
  // titila hasta que el técnico pase a buscarlo.
  showOficioStain(stain) {
    this.hideOficioStain();
    const glow = this.scene.add.ellipse(stain.x, stain.y, 22, 10, palette.yellow, 0.35).setDepth(depth.alarm - 2);
    const helmet = this.scene.add.image(stain.x, stain.y - 2, 'oficioStain').setDepth(depth.alarm - 1);
    const label = this.scene.add.text(stain.x, stain.y - 16, `${stain.amount}`, textStyle('label', { color: css(palette.yellow) })).setOrigin(0.5).setDepth(depth.alarm);
    this.scene.tweens.add({ targets: glow, scaleX: 1.6, scaleY: 1.6, alpha: 0.1, duration: 600, yoyo: true, repeat: -1 });
    this.scene.tweens.add({ targets: label, y: label.y - 3, duration: 500, yoyo: true, repeat: -1 });
    this.stainViews = [glow, helmet, label];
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
    this.scene.time.delayedCall(2400, () => {
      if (this.tooltip === tooltip) this.tooltip = null;
      tooltip.destroy();
    });
  }
}
