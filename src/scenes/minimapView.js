// Minimapa (fijo a la cámara) para plantas más grandes que el mapa visible: líneas
// coloreadas por estado, fallas titilando, técnico, gente en los pasillos y el
// recuadro de lo que se está viendo. Tocarlo o arrastrarlo mueve la cámara.
// Se ubica en el rectángulo que le pasa la escena y se rearma al rotar.
import { palette, stateColors } from '../ui/theme.js';
import { createPanel, fixToCamera } from '../ui/uiKit.js';
import { incidentServicePoint } from '../systems/plantLayout.js';

const padding = 4;
const redrawSeconds = 0.12;

export class MinimapView {
  constructor(scene, session, layout, cameraController, box) {
    this.scene = scene;
    this.session = session;
    this.layout = layout;
    this.cameraController = cameraController;
    this.enabled = cameraController.enabled;
    this.timer = redrawSeconds;
    this.blink = false;
    this.objects = [];
    if (!this.enabled) return;

    const { world } = layout;
    const innerWidth = box.width - padding * 2;
    const innerHeight = box.height - padding * 2;
    this.scale = Math.min(innerWidth / world.width, innerHeight / world.height);
    this.origin = {
      x: box.x + padding + (innerWidth - world.width * this.scale) / 2,
      y: box.y + padding + (innerHeight - world.height * this.scale) / 2,
    };
    this.objects.push(createPanel(scene, box.x, box.y, box.width, box.height, { fill: palette.bgDeep, alpha: 0.88, depth: 70, fixed: true }));
    this.graphics = fixToCamera(scene.add.graphics().setDepth(71));
    const zone = fixToCamera(scene.add.zone(box.x, box.y, box.width, box.height).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(72));
    this.objects.push(this.graphics, zone);
    const navigate = (pointer, localX, localY, event) => {
      event?.stopPropagation();
      if (this.cameraController.locked) return;
      this.cameraController.centerOn(this.toWorld(pointer.x, pointer.y));
    };
    zone.on('pointerdown', navigate);
    zone.on('pointermove', (pointer, localX, localY, event) => {
      if (pointer.isDown) navigate(pointer, localX, localY, event);
    });
  }

  toMini(x, y) {
    return { x: this.origin.x + (x - this.layout.world.x) * this.scale, y: this.origin.y + (y - this.layout.world.y) * this.scale };
  }

  toWorld(x, y) {
    return { x: this.layout.world.x + (x - this.origin.x) / this.scale, y: this.layout.world.y + (y - this.origin.y) / this.scale };
  }

  update(seconds, { tech, wanderers, helper = null }) {
    if (!this.enabled) return;
    this.timer += seconds;
    if (this.timer < redrawSeconds) return;
    this.timer = 0;
    this.blink = !this.blink;
    const graphics = this.graphics;
    graphics.clear();

    for (const row of this.layout.rows) {
      const start = this.toMini(row.startX, row.beltY);
      const end = this.toMini(row.endX, row.beltY);
      graphics.fillStyle(stateColors[this.session.lineState(row.lineId)], 0.9);
      graphics.fillRect(start.x, start.y - 1, Math.max(1, end.x - start.x), 2);
    }
    for (const silo of this.layout.silos) {
      const corner = this.toMini(silo.x, silo.y);
      graphics.fillStyle(palette.muted, 0.7);
      graphics.fillRect(corner.x, corner.y, Math.max(2, silo.width * this.scale * 0.5), Math.max(2, silo.height * this.scale));
    }
    for (const incident of this.session.incidents.active) {
      const point = this.toMini(incidentServicePoint(this.layout, incident).x, this.layout.machines.get(incident.machineId).y);
      graphics.fillStyle(incident.broken ? palette.purple : palette.red, this.blink ? 1 : 0.45);
      graphics.fillRect(point.x - 2, point.y - 2, 4, 4);
    }
    for (const wanderer of wanderers) {
      const point = this.toMini(wanderer.walker.position.x, wanderer.walker.position.y);
      graphics.fillStyle(palette.dim, 1);
      graphics.fillRect(point.x - 1, point.y - 1, 2, 2);
    }
    const stain = this.session.oficio.stain;
    if (stain && this.blink) {
      const point = this.toMini(stain.x, stain.y);
      graphics.fillStyle(palette.yellow, 0.8);
      graphics.fillRect(point.x - 2, point.y - 2, 4, 4);
    }
    if (helper) {
      const point = this.toMini(helper.position.x, helper.position.y);
      graphics.fillStyle(palette.orange, 1);
      graphics.fillRect(point.x - 1, point.y - 1, 3, 3);
    }
    const techPoint = this.toMini(tech.position.x, tech.position.y);
    graphics.fillStyle(palette.yellow, 1);
    graphics.fillRect(techPoint.x - 1.5, techPoint.y - 1.5, 3, 3);

    // Recuadro de lo visible, recortado al mundo (la vista puede ser más alta que la planta).
    const view = this.cameraController.visibleWorldRect;
    const { world } = this.layout;
    const left = Math.max(world.x, view.x);
    const top = Math.max(world.y, view.y);
    const right = Math.min(world.x + world.width, view.x + view.width);
    const bottom = Math.min(world.y + world.height, view.y + view.height);
    const topLeft = this.toMini(left, top);
    graphics.lineStyle(1, palette.text, 0.8);
    graphics.strokeRect(topLeft.x, topLeft.y, Math.max(1, (right - left) * this.scale), Math.max(1, (bottom - top) * this.scale));
  }

  destroy() {
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
    this.enabled = false;
  }
}
