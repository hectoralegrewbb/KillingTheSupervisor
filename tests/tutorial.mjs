// Guía: planta fija, sin fallas al azar ni interceptaciones, y las dos fallas
// guionadas llevan a pelea y a minijuego.
import assert from 'node:assert/strict';
import { buildTutorialSession, queueTutorialFailure, tutorialSeed } from '../src/systems/tutorialScript.js';
import { resolutionFor } from '../src/systems/minigameRules.js';

const session = buildTutorialSession();
assert.equal(session.seed, tutorialSeed);
assert.equal(session.director.scheduled.length, 0, 'sin fallas al azar');
assert.equal(session.canIntercept(), false, 'sin interceptaciones');

assert.ok(queueTutorialFailure(session, 'fight'));
session.advanceMinutes(1);
const fight = session.incidents.active[0];
assert.ok(fight, 'aparece la falla de pelea');
assert.equal(resolutionFor(fight), 'combat');
assert.ok(fight.crowd.length >= 1, 'hay alguien a quien convencer');

assert.ok(queueTutorialFailure(session, 'minigame'));
session.advanceMinutes(1);
const wear = session.incidents.active.find((incident) => incident.id !== fight.id);
assert.ok(wear, 'aparece la falla de desgaste');
assert.equal(resolutionFor(wear), 'minigame');

session.advanceMinutes(400);
assert.equal(session.incidents.active.length, 2, 'no aparecen fallas extra en todo el turno');
assert.equal(session.stats.interceptions, 0);

console.log('OK · Guía: planta fija, 2 fallas guionadas (pelea y minijuego), sin fallas extra ni interceptaciones');

// Combate de la guía: un paso por vez, lo demás bloqueado y HUIR siempre bloqueado.
const { CombatCoach } = await import('../src/scenes/combatCoach.js');
const coach = new CombatCoach({});
coach.render = () => {};
const fake = (present, focus = 40) => ({ outcome: null, presentEnemies: () => Array(present).fill({}), player: { focus } });
assert.equal(coach.lockReason('reparar'), null);
assert.ok(coach.lockReason('skills'), 'en el paso 1 solo se repara');
assert.ok(coach.lockReason('huir'), 'huir bloqueado');
assert.equal(coach.lockReason('volver'), null);
coach.afterTurn(fake(1), 'skills');
assert.equal(coach.step, 'reparar', 'no avanza sin hacer lo pedido');
coach.afterTurn(fake(1), 'reparar');
assert.equal(coach.step, 'respuesta');
assert.equal(coach.lockReason('mirada'), null);
assert.ok(coach.lockReason('explicar'), 'en el paso 2 se usa la respuesta del operario');
assert.ok(coach.lockReason('reparar'));
coach.afterTurn(fake(1), 'mirada');
assert.equal(coach.step, 'llave');
coach.afterTurn(fake(0), 'llaveZurda');
assert.equal(coach.step, 'libre');
assert.equal(coach.lockReason('mate'), null);
assert.ok(coach.lockReason('huir'));
const convinced = new CombatCoach({});
convinced.render = () => {};
convinced.afterTurn(fake(1), 'reparar');
convinced.afterTurn(fake(0), 'mirada');
assert.equal(convinced.step, 'libre', 'si lo convenció, salta la llave zurda');

console.log('OK · Combate de la guía: 4 pasos en orden, botones bloqueados y sin huir');
