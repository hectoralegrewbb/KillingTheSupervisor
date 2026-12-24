// Faltazo, frases de salida, parches en fallas de papeles, gente encima y rango compuesto.
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
};

const { startNewRun, createDaySession, readRun, abandonInfo, abandonPenalty, completeDay } = await import('../src/systems/runManager.js');
const { enemyArchetypes } = await import('../src/data/enemies.js');
const { CombatSystem } = await import('../src/systems/combatSystem.js');
const { ShiftSession } = await import('../src/systems/shiftSession.js');
const { shiftIndex } = await import('../src/systems/scoreSystem.js');

// Faltazo: salir sin parte repite la planta y descuenta oficio una sola vez.
const run = startNewRun('expres');
run.tech = { ...run.tech, oficio: 120 };
const first = createDaySession(run);
const resumed = readRun();
assert.equal(resumed.inProgress.seed, first.seed);
assert.equal(resumed.tech.oficio, 120 - abandonPenalty);
assert.deepEqual(abandonInfo(resumed), { abandons: 1, penalty: abandonPenalty });
assert.equal(readRun().tech.oficio, 120 - abandonPenalty, 'el descuento no se repite al releer');
const second = createDaySession(resumed);
assert.equal(second.seed, first.seed, 'misma planta al retomar');
const result = completeDay(resumed, second.buildReport());
assert.equal(result.run.inProgress, undefined);
if (!result.fired) assert.notEqual(createDaySession(readRun()).seed, first.seed);

// Las frases de salida se arman como "Nombre se fue...": todas deben empezar con "Se ".
for (const archetype of Object.values(enemyArchetypes)) {
  for (const line of archetype.leaveLines) assert.match(line, /^Se /, `${archetype.id}: ${line}`);
}

// Fallas de papeles: sin parches. Fallas comunes: la gente encima resta reparación.
const session = new ShiftSession({ seed: 'REGLAS1', modeId: 'expres' });
const machine = session.plant.machines.find((candidate) => candidate.stage !== 'silos');
const paper = session.incidents.create(machine, session.director.buildSpec(machine, 'retencionCalidad'), 0);
session.tech.items.cinta = 2;
const paperFight = new CombatSystem({ session, incident: paper });
assert.equal(paperFight.getActionAvailability('cinta').enabled, false);
assert.equal(paperFight.getActionAvailability('reparar').enabled, true);
const watching = paperFight.presentEnemies().length;
assert.ok(watching >= 1);
assert.ok(Math.abs(paperFight.crowdRepairFactor() - (1 - 0.1 * watching)) < 1e-9);
paperFight.presentEnemies().forEach((enemy) => { enemy.stunned = 1; });
assert.equal(paperFight.crowdRepairFactor(), 1, 'aturdidos no molestan');

// Rango: el cumplimiento se ajusta por cómo quedó la planta, con tope de castigo.
assert.ok(Math.abs(shiftIndex(1, 0, { cleanRepairs: 10 }) - 1.03) < 1e-9);
assert.ok(Math.abs(shiftIndex(0.9, 9, { collapses: 5 }) - 0.8) < 1e-9);

console.log('OK · Faltazo, frases de salida, parches de papeles, gente encima y rango compuesto');
