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
