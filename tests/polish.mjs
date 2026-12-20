import assert from 'node:assert/strict';
import { CombatSystem } from '../src/systems/combatSystem.js';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { enemyArchetypes } from '../src/data/enemies.js';
import { PixelBar } from '../src/ui/uiKit.js';

// Simula un cuadro intermedio y conserva el destino real de cada animación.
const pending = new Map();
const graphics = { setDepth() { return this; }, clear() {}, fillRect() {}, fillStyle() {}, destroy() {} };
const scene = {
  add: { graphics: () => graphics },
  tweens: {
    add(tween) { assert.ok(!pending.has(tween.targets)); pending.set(tween.targets, tween); },
    isTweening: (target) => pending.has(target),
    killTweensOf: (target) => pending.delete(target),
  },
};
const bar = new PixelBar(scene, { x: 0, y: 0, width: 100 }).withTrail();
bar.setValue(100, 100, { animate: false });
bar.setValue(70, 100);
bar.ratio = 0.75;
bar.trail.ratio = 0.94;
bar.setValue(40, 100);
assert.equal(bar.trail.ratio, 0.94);
assert.equal(pending.get(bar.trail).ratio, 0.4);
assert.equal(pending.get(bar).ratio, 0.4);
bar.setValue(90, 100, { animate: false });
assert.equal(pending.size, 0);
assert.equal(bar.ratio, 0.9);
bar.setValue(60, 100, { animate: false });
const trail = pending.get(bar.trail);
assert.equal(trail.ratio, 0.6);
bar.setValue(60, 100, { animate: false });
assert.equal(pending.get(bar.trail), trail);
bar.destroy();
assert.equal(pending.size, 0);

for (const enemy of Object.values(enemyArchetypes)) {
  for (const line of enemy.leaveLines) assert.match(line, /^Se /, enemy.name + ' ' + line);
}

for (const paper of [true, false]) {
  const session = new ShiftSession({ seed: 'PRUEBA061', modeId: 'expres' });
  session.director.scheduled = [];
  const machine = session.plant.machines.find(m => m.stage === 'amasado');
  const failure = paper ? 'retencionCalidad' : 'correaCortada';
  const incident = session.incidents.create(machine, session.director.buildSpec(machine, failure), 0);
  session.techStats.actions.push('puentear', 'golpecito');
  session.tech.items.cinta = 2;
  const fight = new CombatSystem({ session, incident });
  for (const action of ['cinta', 'puentear', 'golpecito']) {
    assert.equal(fight.getActionAvailability(action).enabled, !paper);
    if (paper) assert.equal(fight.takeTurn(action)[0].type, 'invalid');
  }
  assert.ok(fight.getActionAvailability('reparar').enabled);
  assert.equal(fight.round, 0);
  assert.equal(session.tech.items.cinta, 2);
  assert.equal(session.now, 0);

  if (paper) {
    session.techStats.secondWind = true;
    fight.hurtPlayer('patience', session.tech.patience);
    assert.equal(session.tech.patience, 1);
    assert.equal(fight.takeTurn('reparar').filter(e => e.status === 'segundoAire').length, 1);
    assert.deepEqual(fight.flushSecondWind(), []);
    continue;
  }
  session.director.scheduleRecurrence(machine.id, failure, 0, 0);
  const result = { spawned: [] };
  session.spawnDueFailures(result);
  assert.equal(result.spawned.length, 0);
  assert.equal(session.director.recurrences[0].at, 15);
  session.resolveIncident(incident);
  session.clock.elapsed = 15;
  session.spawnDueFailures(result);
  session.spawnDueFailures(result);
  assert.equal(result.spawned.length, 1);
  assert.equal(result.spawned[0].failureId, failure);
  assert.equal(result.spawned[0].machineId, machine.id);
  assert.equal(session.stats.recurrences, 1);
}
console.log('OK · Rastro consecutivo, curación, trámites, diálogos, segundo aire y recurrencia');
