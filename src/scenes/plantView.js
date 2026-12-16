// Dibuja la planta (piso, pasillos, silos, líneas, cintas, máquinas, taller) y
// refleja el estado: alarmas titilando, humo en máquinas rotas, cintas paradas
// y la gente amontonada alrededor de cada falla.
import { palette, textStyle, css, stateLabels, stateColors } from '../ui/theme.js';
import { drawPanel } from '../ui/uiKit.js';

const depth = { floor: 0, aisle: 1, pipe: 2, belt: 3, cookies: 4, machine: 5, alarm: 50, tooltip: 120 };
const blinkSeconds = 0.35;
const beltSpeed = 22;
const crowdOffsetsLine = [{ x: 14, y: 0 }, { x: 25, y: 0 }, { x: -14, y: 0 }];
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

  drawFloor() {
    const { rect } = this.layout;
    this.scene.add.tileSprite(rect.x, rect.y, rect.width, rect.height, 'floorTile').setOrigin(0).setDepth(depth.floor);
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
      // Cañerías a cada amasadora que alimenta.
      pipes.fillStyle(0x5f6778, 1);
      for (const lineId of group.lineIds) {
        const row = this.layout.rowByLine.get(lineId);
        const pipeY = row.machineY - 6;
        pipes.fillRect(box.x + box.width, pipeY, this.layout.columns.amasado - 16 - (box.x + box.width), 2);
      }
      const zone = this.scene.add.zone(box.x, box.y, box.width, box.height).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerup', () => this.onMachineClick?.(group.id));
      const alarm = this.createAlarmIcon(box.x + box.width / 2, box.y + 12);
      this.machineViews.set(group.id, { image: null, alarm, tintTarget: graphics, siloBox: box });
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
    for (const line of this.plant.lines) {
      const row = this.layout.rowByLine.get(line.id);
      const beltWidth = this.layout.beltEndX - this.layout.beltStartX;
      const belt = this.scene.add.tileSprite(this.layout.beltStartX, row.beltY, beltWidth, 6, 'belt').setOrigin(0, 0.5).setDepth(depth.belt);
      const cookies = this.scene.add.tileSprite(this.layout.beltStartX, row.beltY, beltWidth, 6, 'cookies').setOrigin(0, 0.5).setDepth(depth.cookies).setTint(line.color);
      this.lineBelts.set(line.id, { belt, cookies });
      this.scene.add.text(this.layout.leftAisleX + 7, row.machineY - 8, line.id, textStyle('label', { color: css(palette.yellow) })).setDepth(depth.machine);

      for (const stageId of line.stages) {
        const machineId = `${line.id}-${stageId}`;
        const position = this.layout.machines.get(machineId);
        const image = this.scene.add.image(position.x, position.y, `machine_${stageId}`).setDepth(depth.machine).setInteractive({ useHandCursor: true });
        image.on('pointerup', () => this.onMachineClick?.(machineId));
        const alarm = this.createAlarmIcon(position.x, position.y - position.height / 2 - 7);
        this.machineViews.set(machineId, { image, alarm, tintTarget: image, siloBox: null });
      }
    }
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
      for (const incident of this.session.incidents.active) if (incident.broken) this.emitSmoke(incident.machineId);
    }
  }

  updateMachines() {
    for (const [machineId, view] of this.machineViews) {
      const incident = this.session.incidents.byMachine(machineId);
      view.alarm.setVisible(Boolean(incident));
      if (!view.image) {
        view.tintTarget.setAlpha(incident && this.blinkOn ? 0.75 : 1);
        continue;
      }
      if (incident && this.blinkOn) view.image.setTint(incident.broken ? 0xc58cff : 0xff7a7a);
      else view.image.clearTint();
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
    const servicePoint = this.layout.machines.get(incident.machineId).servicePoint;
    const offsets = incident.stage === 'silos' ? crowdOffsetsSilo : crowdOffsetsLine;
    return members.map((archetypeId, index) => {
      const offset = offsets[index];
      const sprite = this.scene.add.sprite(servicePoint.x + offset.x, servicePoint.y + offset.y, `char_${archetypeId}`, 0).setOrigin(0.5, 1);
      sprite.setFlipX(offset.x > 0).setDepth(10 + sprite.y / 1000);
      this.scene.tweens.add({ targets: sprite, y: sprite.y - 1, duration: 260 + index * 40, yoyo: true, repeat: -1 });
      return sprite;
    });
  }

  emitSmoke(machineId) {
    const position = this.layout.machines.get(machineId);
    const puff = this.scene.add.image(position.x + Phaser.Math.Between(-8, 8), position.y - 6, 'puff').setDepth(depth.alarm - 1).setAlpha(0.8);
    this.scene.tweens.add({ targets: puff, y: puff.y - 16, alpha: 0, scale: 1.8, duration: 900, onComplete: () => puff.destroy() });
  }

  showTargetMarker(point) {
    this.targetMarker?.destroy();
    const marker = this.scene.add.rectangle(point.x, point.y, 6, 6, palette.yellow).setDepth(depth.alarm).setAngle(45);
    this.scene.tweens.add({ targets: marker, alpha: 0.2, duration: 300, yoyo: true, repeat: 3, onComplete: () => marker.destroy() });
    this.targetMarker = marker;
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
    const lines = [
      machine.name,
      line ? `${line.id} · ${line.productName} · ${line.rate} paq/min` : `Alimenta ${machine.lineIds.join(', ')}`,
      stateText,
    ];
    const label = this.scene.add.text(6, 4, lines.join('\n'), textStyle('body', { lineSpacing: -3 }));
    const width = Math.ceil(label.width) + 12;
    const height = Math.ceil(label.height) + 8;
    const graphics = drawPanel(this.scene.add.graphics(), 0, 0, width, height, { fill: palette.bgDeep, border: stateColors[state] });
    const { rect } = this.layout;
    const x = Math.max(rect.x + 2, Math.min(rect.x + rect.width - width - 2, position.x - width / 2));
    const y = position.y - position.height / 2 - height - 6 < rect.y + 2 ? position.y + position.height / 2 + 6 : position.y - position.height / 2 - height - 6;
    this.tooltip = this.scene.add.container(x, y, [graphics, label]).setDepth(depth.tooltip);
    const tooltip = this.tooltip;
    this.scene.time.delayedCall(2200, () => {
      if (this.tooltip === tooltip) this.tooltip = null;
      tooltip.destroy();
    });
  }
}
