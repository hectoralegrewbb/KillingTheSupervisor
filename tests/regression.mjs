import assert from 'node:assert/strict';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { CombatSystem } from '../src/systems/combatSystem.js';
import { HelperSystem } from '../src/systems/helperSystem.js';
import { MinigameBase } from '../src/minigames/minigameKit.js';
import { computeLayout, incidentServicePoint } from '../src/systems/plantLayout.js';

const session = new ShiftSession({ seed: 'PERF49', modeId: 'completo' });
session.advanceMinutes(100);
const incident = session.incidents.active[0];
const combat = new CombatSystem({ session, incident });
const joined = combat.begin().filter(e => e.type === 'enemyJoined');
assert.ok(joined.length);
for (const e of joined) assert.equal(e.hp, combat.slots[e.slot].maxHp);
combat.player.focus = 3;
assert.equal(combat.hurtPlayer('focus', 12).amount, 3);
session.tech.patience = 2;
assert.equal(combat.hurtPlayer('patience', 10).amount, 2);
assert.equal(combat.healPlayer('patience', 1).value, 1);

const helper = new HelperSystem(session);
const simple = { ...incident, broken: false, domain: 'electrica', difficulty: 1 };
assert.ok(helper.canTake(simple));
helper.state = 'break';
assert.equal(helper.assign(simple), false);
helper.state = 'working';
helper.incidentId = incident.id;
incident.broken = true;
helper.update(0);
assert.notEqual(helper.incidentId, incident.id);
assert.ok(session.incidents.byId(incident.id));

const sample = stepIndex => new MinigameBase({ session, incidentId: incident.id, gameId: 'tester', stepIndex }, { round: 1 }).rng.next();
assert.equal(sample(1), sample(1));
assert.notEqual(sample(1), sample(2));

globalThis.Phaser = { Scene: class {} };
const { PlantScene } = await import('../src/scenes/plantScene.js');
const layout = computeLayout(session.plant);
const scene = Object.assign(Object.create(PlantScene.prototype), {
  session, layout, started: true, targetIncidentId: incident.id,
  cameraController: { follow() {} }, time: { delayedCall() {} },
  plantView: { showTargetMarker() {} },
  tech: { position: incidentServicePoint(layout, incident), route: [layout.taller.servicePoint],
    setRoute(points) { this.route = points; } },
  startCombat({ incident }) { this.startedIncident = incident; },
});
scene.onCombatComplete({ intercept: true, outcome: 'escaped' });
assert.equal(session.playerTargetId, incident.id);
assert.equal(helper.canTake(simple), false);
scene.sendTechTo(incident);
assert.deepEqual(scene.tech.route, []);
assert.equal(scene.startedIncident, incident);
scene.onCombatComplete({ intercept: false, outcome: 'escaped' });
assert.equal(session.playerTargetId, null);
console.log('Regresiones de combate, ayudante, semillas y rutas OK');
