import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { CombatMenu } from '../src/scenes/combatMenu.js';
import { combatViewport, computeCombatLayout } from '../src/scenes/combatLayout.js';
import { computeGameSize } from '../src/ui/screen.js';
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
// El menú usa los controles de producción. Solo se reemplaza el dibujo de Phaser.
function checkEscape(width, height, intercept, techniques, succeeds) {
  const s = new ShiftSession({ seed: 'HUIR', modeId: 'completo' });
  s.advanceMinutes(100);
  if (techniques) s.techStats.actions.push('puentear');
  const fight = new CombatSystem({ session: s, incident: intercept ? null : s.incidents.active[0], interceptArchetypeId: 'operario' });
  fight.begin();
  fight.rng.chance = () => succeeds;
  const { width: w, height: h } = computeGameSize(width, height);
  const frame = combatViewport(w, h);
  const keyboard = new EventEmitter();
  const events = new EventEmitter();
  const shape = () => {
    const obj = new Proxy({ width: 1 }, { get: (o, key) => o[key] ?? (() => obj) });
    return obj;
  };
  const add = { text: shape, graphics: shape, zone: shape, container: (x, y) => Object.assign(shape(), { x, y }) };
  const calls = [];
  const menu = new CombatMenu({ add, input: { keyboard }, events }, fight, {
    view: { disableTargeting() {} },
    area: computeCombatLayout(frame.width, frame.height).menuArea,
    onAction(id, slot) { calls.push([id, slot]); fight.takeTurn(id, slot); },
  });
  const key = (key, repeat = false) => keyboard.emit('keydown', { key, repeat });
  const original = [s.now, s.tech.patience, fight.player.focus, fight.incident?.progress];
  menu.show();
  const escape = menu.buttons.at(-1);
  assert.equal(menu.buttons.length, techniques ? 5 : 4);
  escape.onClick();
  assert.equal(menu.buttons.length, 2);
  const [stay, attempt] = menu.buttons;
  assert.ok(stay.selected && !attempt.selected);
  assert.ok(attempt.container.y + attempt.height <= escape.container.y);
  key('Escape');
  attempt.onClick(); // Evento tardío del diálogo descartado.
  key('ArrowLeft');
  key('Enter');
  key('Enter', true);
  assert.equal(menu.buttons.length, 2);
  key('Enter');
  assert.equal(menu.buttons.length, menu.mainMenu.length);
  assert.deepEqual(calls, []);
  assert.equal(fight.round, 0);
  assert.deepEqual([s.now, s.tech.patience, fight.player.focus, fight.incident?.progress], original);
  menu.buttons.at(-1).onClick();
  const confirm = menu.buttons[1];
  key('ArrowUp');
  key(' ');
  confirm.onClick();
  assert.deepEqual(calls, [['huir', null]]);
  assert.equal(fight.minutesSpent, 1);
  assert.equal(fight.round, 1);
  assert.equal(fight.outcome === 'escaped', succeeds);
  events.emit('shutdown');
  assert.equal(keyboard.listenerCount('keydown'), 0);
}
for (const [width, height] of [[320, 640], [640, 320], [768, 1024], [1024, 768]]) {
  for (const intercept of [true, false]) for (const techniques of [true, false]) {
    for (const success of [true, false]) checkEscape(width, height, intercept, techniques, success);
  }
}
console.log('Regresiones de combate, 32 casos de huida, ayudante, semillas y rutas OK');
