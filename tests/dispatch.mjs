import assert from 'node:assert/strict';
import { cargo, dispatchSummary } from '../src/systems/dispatch.js';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { MedalBook } from '../src/systems/medals.js';
import { computeLayout } from '../src/systems/plantLayout.js';
import { ProductionSystem } from '../src/systems/productionSystem.js';

assert.deepEqual(cargo(39.9), { pallets: 0, boxes: 0 });
assert.deepEqual(cargo(40), { pallets: 0, boxes: 1 });
assert.deepEqual(cargo(239.99), { pallets: 0, boxes: 5 });
assert.deepEqual(cargo(240), { pallets: 1, boxes: 0 });
assert.deepEqual(cargo(520), { pallets: 2, boxes: 1 });
assert.equal(dispatchSummary([{ produced: 240 }], 0).remainder, 24);
const production = new ProductionSystem([{ id: 'L1', rate: 20 }]);
production.accumulate(7, () => 'running');
production.accumulate(40, () => 'broken');
assert.equal(production.totalProduced, 140);
production.accumulate(5, () => 'running');
assert.equal(cargo(production.totalProduced).pallets, 1);

const products = new Set();
for (const modeId of ['expres', 'completo']) {
  for (let i = 0; i < 40; i++) {
    const session = new ShiftSession({ seed: 'PALLET' + i, modeId });
    const layout = computeLayout(session.plant);
    for (const line of session.plant.lines) {
      products.add(line.productId);
      assert.ok(layout.rowByLine.get(line.id).endX + 60 <= layout.rightAisleX - 8);
    }
    for (const minutes of [0.13, 4.2, 19.75, 180, 480]) {
      session.advanceMinutes(minutes);
      const result = dispatchSummary(session.plant.lines.map(line => session.production.lineEntry(line.id)));
      assert.equal(result.shipped + result.remainder, session.buildReport().breakdown.find(item => item.label.startsWith('Producción'))?.points ?? 0);
      assert.ok(result.remainder >= 0);
    }
  }
}
assert.equal(products.size, 8);

const cache = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: key => cache.get(key), setItem: (key, value) => cache.set(key, value),
} });
const session = new ShiftSession({ seed: 'MEDALLA', modeId: 'completo' });
const book = new MedalBook(session);
assert.deepEqual(book.update(1), ['Sale el primero']);
assert.deepEqual(book.update(1), []);
session.stats.cleanRepairs = 9;
session.stats.supervisors = 19;
book.update(99);
const next = new ShiftSession({ seed: 'MEDALLA2', modeId: 'expres' });
const continued = new MedalBook(next);
next.stats.cleanRepairs = 1;
next.registerConvinced(null, 'supervisor');
assert.equal(continued.update(1).length, 3);
next.applyCollapse();
next.tech.items.mate = 0;
next.stats.matesUsed = 3;
assert.equal(continued.update(1).length, 2);
const report = next.buildReport();
report.totals.compliance = 1.05;
report.totals.running = report.lines.length;
assert.equal(continued.update(1, report, false).length, 3);
report.totals.compliance = 1.051;
assert.equal(continued.update(1, report, true).length, 2);
assert.equal(continued.snapshot().medals.filter(m => m.date).length, 11);
assert.deepEqual(continued.update(1, report, true), []);
continued.reset();
assert.ok(new MedalBook(next).snapshot().medals.every(m => !m.date));
delete globalThis.localStorage;
const ephemeral = new MedalBook(next);
ephemeral.update(1);
assert.equal(ephemeral.saved, false);
console.log('Expedición, 8 productos, 80 plantas, 11 medallas y almacenamiento OK');
