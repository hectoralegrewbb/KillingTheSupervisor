import assert from 'node:assert/strict';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { MedalBook } from '../src/systems/medals.js';
import { enemyEffectHandlers } from '../src/systems/combatEffects.js';
import { createTech, levelUp, levelCost, buyPerk } from '../src/systems/techProfile.js';
import { perks } from '../src/data/skillTree.js';
import { saveRun, readRun } from '../src/systems/runManager.js';

const data = new Map();
globalThis.localStorage = { setItem: (k, v) => data.set(k, v), getItem: k => data.get(k) };
let tech = { ...createTech(), oficio: 1000000 };
assert.equal(levelUp(tech, 'invalid'), tech);
for (const id of Object.keys(tech.attributes)) {
  for (let i = 0; i < 10; i++) {
    const expected = { ...tech.attributes, [id]: tech.attributes[id] + 1 };
    const balance = tech.oficio - levelCost(tech);
    saveRun({ day: 1, tech: levelUp(tech, id) });
    tech = readRun().tech;
    assert.equal(tech.oficio, balance);
    assert.deepEqual(tech.attributes, expected);
  }
}
for (const id of Object.keys(perks)) {
  const next = buyPerk(tech, id);
  assert.deepEqual(next.perks, [...tech.perks, id]);
  assert.deepEqual(next.attributes, tech.attributes);
  assert.equal(buyPerk(next, id), next);
  tech = next;
}
const session = new ShiftSession({ seed: 'PERF49', modeId: 'completo' });
const { quiet, plant } = session;
const book = new MedalBook(session);
const first = plant.machines[0];
assert.equal(quiet.inspect(null, true), false);
assert.equal(quiet.inspect(first, false), false);
for (const machine of plant.machines.slice(0, 4)) {
  assert.ok(quiet.inspect(machine, true));
  assert.equal(quiet.inspect(machine, true), false);
}
assert.equal(quiet.inspect(plant.machines[4], true), false);
assert.equal(session.oficio.earned, 40);
assert.equal(session.director.risk(first.id), 0.3);
session.clock.elapsed = 150;
assert.equal(quiet.risk(first.id), 1);
assert.equal(quiet.talk('invalid'), false);
assert.ok(quiet.talk('operario'));
assert.equal(quiet.talk('operario'), false);
const combat = { session, rng: { int: () => 5 }, hurtPlayer: (_, amount) => amount };
const damage = archetypeId => enemyEffectHandlers.hurtPlayer(combat, {}, { archetypeId })[0];
assert.equal(damage('operario'), 4);
assert.equal(damage('jefe'), 5);
session.tech.items.mate = 3;
session.tech.patience = 10;
assert.equal(quiet.drink(true, 'invalid'), null);
assert.equal(quiet.drink(true, 'calidad').healed, 25);
assert.equal(quiet.drink(false, 'seguridad').healed, 7);
assert.equal(quiet.drink(true), null);
assert.equal(session.tech.items.mate, 1);
assert.equal(book.update(0).length, 3);
assert.equal(new MedalBook(session).update(0).length, 0);
const alarm = new ShiftSession({ seed: 'PERF49', modeId: 'completo' });
alarm.advanceMinutes(100);
assert.ok(alarm.incidents.active.length);
assert.equal(alarm.quiet.drink(true), null);
assert.equal(alarm.quiet.inspect(alarm.plant.machines[0], true), false);
assert.equal(alarm.quiet.talk('jefe'), false);
console.log('OK · Vestuario, actividades, confianza y medallas');

for (const modeId of ['expres', 'completo']) {
  const s = new ShiftSession({ seed: 'PEDIDOS', modeId });
  const q = s.quiet;
  const before = s.oficio.earned;
  for (let round = 0; round < 6; round++) {
    const order = q.nextOrder();
    assert.equal(order.sequence.length, Math.min(6, 3 + round));
    assert.ok(order.choices.every(id => s.plant.lineById.has(id)));
    assert.equal(q.loadBox(order, 'desconocida'), null);
    const wrong = order.choices.find(id => id !== order.sequence[0]);
    assert.equal(q.loadBox(order, wrong).correct, false);
    assert.equal(q.loadBox(order, order.sequence[0]).done, false);
    const machine = s.plant.machines.find(m => m.stage === 'amasado');
    const inc = s.incidents.create(machine, s.director.buildSpec(machine), s.now);
    assert.equal(q.nextOrder(), null);
    assert.equal(q.loadBox(order, order.sequence[1]), null);
    s.incidents.resolve(inc, s.now, { patched: false });
    assert.equal(q.nextOrder(), order);
    assert.equal(order.index, 1);
    for (const id of order.sequence.slice(1)) assert.equal(q.loadBox(order, id).correct, true);
    assert.equal(q.loadBox(order, order.sequence.at(-1)), null);
    assert.equal(q.orders, round + 1);
    assert.equal(s.oficio.earned - before, Math.min(2, round + 1) * 5);
  }
  assert.equal(s.now, 0);
  assert.equal(s.production.totalProduced, 0);
  s.clock.elapsed = s.clock.durationMinutes;
  assert.equal(q.nextOrder(), null);
}
console.log('OK · Pedidos, interrupción, reanudación y tope de oficio');
