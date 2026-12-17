import { cargo, productionPoints, packagesPerPallet } from '../systems/dispatch.js';
import { labelColor } from '../ui/productArt.js';
import { reducedMotion } from '../ui/screen.js';
import { floatText } from '../ui/uiKit.js';
import { palette } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';

const ink = 0x131621;
const clamp = n => Math.min(1, Math.max(0, n));

function drawLoad(g, x, y, boxes, color, slide = 1) {
  g.fillStyle(ink).fillRect(x - 1, y, 22, 4);
  g.fillStyle(0xd49b58).fillRect(x, y, 20, 2);
  for (const dx of [0, 9, 18]) g.fillRect(x + dx, y + 2, 2, 2);
  for (let i = 0; i < boxes; i++) {
    const progress = i === boxes - 1 ? slide : 1;
    const bx = x + Math.round((i % 3 * 7 + 7) * progress) - 7;
    const by = y - 6 * (1 + Math.floor(i / 3)) - Math.round(3 * Math.sin(progress * Math.PI));
    g.fillStyle(ink).fillRect(bx - 1, by - 1, 8, 7);
    g.fillStyle(0xcd9155).fillRect(bx, by, 6, 5);
    g.fillStyle(0xffdea1).fillRect(bx + 2, by, 2, 2);
    g.fillStyle(color).fillRect(bx + 1, by + 3, 4, 2);
  }
}

function lift(g, x, y, rise) {
  g.fillStyle(ink).fillRect(x, y - 16, 3, 20).fillRect(x + 3, y - 6, 18, 9);
  g.fillStyle(0xb2bdcc).fillRect(x - 20, y + 1 - rise, 21, 1).fillRect(x, y - 14, 1, 15);
  g.fillStyle(0xffb52b).fillRect(x + 3, y - 5, 17, 6).fillRect(x + 5, y - 15, 11, 2)
    .fillRect(x + 14, y - 14, 2, 10).fillRect(x + 17, y - 7, 3, 2);
  g.fillStyle(0x5998b1).fillRect(x + 5, y - 13, 9, 7);
  g.fillStyle(0xffd1a1).fillRect(x + 8, y - 10, 4, 4);
  g.fillStyle(0xffcf35).fillRect(x + 7, y - 11, 6, 2);
  for (const dx of [6, 17]) {
    g.fillStyle(ink).fillCircle(x + dx, y + 2, 3);
    g.fillStyle(0x9fa9b4).fillRect(x + dx - 1, y + 1, 2, 2);
  }
}

export class DispatchView {
  constructor(scene, session, layout) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setDepth(6);
    this.docks = session.plant.lines.map(line => ({
      row: layout.rowByLine.get(line.id), entry: session.production.lineEntry(line.id),
      color: labelColor(line.productId), sent: 0, progress: 0,
    }));
    this.update(0);
  }

  get sent() {
    return this.docks.reduce((sum, dock) => sum + dock.sent, 0);
  }

  update(seconds, flush = false) {
    const g = this.graphics.clear();
    let total = 0;
    let reverse = false;
    for (const dock of this.docks) {
      const { row, entry, color } = dock;
      const { pallets, boxes } = cargo(entry.produced);
      const x = row.endX + 2, y = row.machineY + 1;
      const pending = pallets - dock.sent;
      g.fillStyle(0x171c28).fillRect(x - 1, y - 15, 58, 21);
      g.fillStyle(0x626e81).fillRect(x - 1, y + 5, 58, 1);
      if (!pending) {
        if (dock.boxes !== boxes) dock.slide = 0;
        dock.boxes = boxes;
        dock.slide = reducedMotion() ? 1 : clamp(dock.slide + seconds / 0.3);
        drawLoad(g, x, y, boxes, color, dock.slide);
        continue;
      }
      // Tras el combate se agrupan los retiros pendientes en una sola maniobra.
      if (!flush && dock.progress === 0) {
        const rect = this.scene.cameraController.visibleWorldRect;
        if (x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height) reverse = true;
      }
      dock.progress += seconds / 1.36;
      const t = reducedMotion() || flush ? 1 : clamp(dock.progress);
      const retreat = Math.round(15 * clamp((t - 0.55) / 0.45));
      const rise = Math.round(3 * clamp((t - 0.35) / 0.2));
      if (t < 1) {
        drawLoad(g, x + retreat, y - rise, 6, color);
        lift(g, x + 21 + retreat + Math.round(15 * clamp(1 - t / 0.35)), y, rise);
      } else {
        dock.boxes = boxes;
        dock.slide = 1;
        dock.sent = pallets;
        dock.progress = 0;
        const points = productionPoints(pending * packagesPerPallet);
        total += points;
        drawLoad(g, x, y, boxes, color);
        if (!flush) floatText(this.scene, x + 26, y - 8, '+' + points, palette.green, { rise: 10, depth: 9 });
      }
    }
    if (reverse) sfx.play('reverse');
    if (total && !flush) {
      this.scene.hud.showDispatch(total);
      sfx.play('dispatch');
    }
  }
}
