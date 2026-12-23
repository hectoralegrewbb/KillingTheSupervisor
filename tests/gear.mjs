// Equipo, bolsillo, pañol y auditoría 5S.
import assert from 'node:assert/strict';
import { gear as catalog, gearSets } from '../src/data/gear.js';
import { gearActions } from '../src/data/gearActions.js';
import { gearBalance as gb } from '../src/config/balance.js';
import * as bag from '../src/systems/gearBag.js';
import { createTech, deriveStats } from '../src/systems/techProfile.js';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { CombatSystem } from '../src/systems/combatSystem.js';
import { enemyEffectHandlers } from '../src/systems/combatEffects.js';
import { completeDay, readRun, saveRun, startNewRun } from '../src/systems/runManager.js';
import { createRng } from '../src/core/rng.js';

const data = new Map();
globalThis.localStorage = { setItem: (k, v) => data.set(k, v), getItem: (k) => data.get(k) ?? null, removeItem: (k) => data.delete(k) };

// ---------- Catálogo ----------
for (const item of Object.values(catalog)) {
  assert.ok(item.label && item.text && item.flavor, item.id);
  assert.equal(item.kind === 'use', Object.hasOwn(gearActions, item.id), `acción de ${item.id}`);
  if (item.set) assert.ok(gearSets[item.set]);
}
// Cada pieza cambia algo de verdad.
const plain = (stats) => JSON.stringify({ ...stats, hurt: ['supervisor', 'jefe', 'calidad', 'seguridad', 'operario'].map(stats.hurtMult), vs: ['supervisor', 'jefe', 'operario'].map(stats.persuasionVs) });
const naked = (equipped = []) => ({ ...createTech(), gear: { ...bag.createGear(), equipped: [...equipped, null, null, null, null].slice(0, 4) } });
for (const item of Object.values(catalog).filter((entry) => entry.kind === 'worn')) {
  assert.notEqual(plain(deriveStats(naked([item.id]))), plain(deriveStats(naked())), `${item.id} no hace nada`);
}
const epp = deriveStats(naked(['casco', 'lentes', 'botines']));
assert.equal(epp.maxPatience, deriveStats(naked()).maxPatience + 12 + 15);
assert.equal(epp.hurtMult('seguridad'), 0.5);

// ---------- Ponerse y guardar ----------
let gear = bag.createGear('mecanico');
assert.deepEqual(gear.equipped, ['faja', null, null, null]);
for (const id of ['casco', 'lentes', 'termo']) gear = bag.receive(gear, id).gear;
assert.equal(bag.pocketRoom(gear), 0);
const spill = bag.receive(gear, 'alfajor');
assert.equal(spill.stored, 'lost');
assert.equal(bag.unequip(gear, 0).ok, false, 'sin lugar no te lo podés sacar');
for (let i = 0; i < 3; i++) gear = bag.equip(gear, 0).gear;
assert.deepEqual(gear.equipped, ['faja', 'casco', 'lentes', 'termo']);
gear = bag.receive(gear, 'silla').gear;
assert.equal(bag.equip(gear, 0).ok, false, 'con las cuatro ocupadas hay que elegir');
gear = bag.equip(gear, 0, 1).gear;
assert.deepEqual([gear.equipped, gear.pocket], [['faja', 'silla', 'lentes', 'termo'], ['casco']]);
gear = bag.receive(gear, 'alfajor').gear;
assert.equal(bag.equip(gear, 1).ok, false, 'un alfajor no se viste');
gear = bag.leave(gear, 1).gear;
assert.deepEqual(gear.lost, ['alfajor']);
gear = bag.recover(gear, 0).gear;
assert.deepEqual([gear.pocket, gear.lost], [['casco', 'alfajor'], []]);

// Con cualquier secuencia nada se duplica ni se pasa del lugar.
const rng = createRng('equipo');
for (let run = 0; run < 300; run++) {
  let g = bag.createGear('todero', `S${run}`);
  let day = 1;
  for (let i = 0; i < 60; i++) {
    const roll = rng.int(0, 6);
    if (roll === 0) g = bag.receive(g, bag.drawItem(g, rng, day)).gear;
    if (roll === 1) g = bag.equip(g, rng.int(0, 4), rng.chance(0.5) ? rng.int(0, 3) : null).gear;
    if (roll === 2) g = bag.unequip(g, rng.int(0, 3)).gear;
    if (roll === 3) g = bag.leave(g, rng.int(0, 4)).gear;
    if (roll === 4) g = bag.recover(g, rng.int(0, 2)).gear;
    if (roll === 5) g = bag.passAudit(g).gear;
    if (roll === 6) g = bag.openShop(g, ++day);
    assert.ok(g.pocket.length <= bag.pocketSize(g) && g.equipped.length === 4);
    const pieces = [...g.equipped, ...g.pocket, ...g.lost].filter((id) => id && catalog[id].kind === 'worn');
    assert.equal(new Set(pieces).size, pieces.length, 'pieza repetida');
    assert.deepEqual(bag.normalizeGear(JSON.parse(JSON.stringify(g))), g);
  }
}
assert.equal(bag.pocketSize({ ...gear, pocketsBought: 2, audits: 99 }), 8);
assert.deepEqual(bag.normalizeGear({ equipped: ['nada', 'alfajor'], pocket: ['x', 'cafe'], audits: -4 }).equipped, [null, null, null, null]);

// ---------- Pañol ----------
let tech = { ...createTech({ classId: 'electricista' }), oficio: 1000 };
tech.gear = bag.openShop({ ...tech.gear, seed: 'PANOL' }, 2);
assert.equal(bag.openShop(tech.gear, 2), tech.gear, 'el mismo día no cambia');
const first = tech.gear.shop.items[0].id;
let bought = bag.buyItem(tech, 0);
assert.ok(bought.ok && bought.tech.gear.pocket.includes(first));
assert.equal(bought.tech.oficio, 1000 - bag.priceOf(first));
assert.equal(bag.buyItem(bought.tech, 0).ok, false, 'vendido');
assert.equal(bag.buyItem({ ...tech, oficio: 0 }, 0).ok, false);
assert.equal(bag.sellItem(bought.tech, 0).tech.oficio, 1000 - bag.priceOf(first) + bag.refundOf(first));
tech = bag.buyPocket(bag.buyPocket(tech).tech).tech;
assert.equal(tech.oficio, 1000 - gb.pocketPrices[0] - gb.pocketPrices[1]);
assert.equal(bag.pocketSize(tech.gear), 5);
assert.equal(bag.buyPocket(tech).ok, false);

// ---------- Combate ----------
function fight(equipped, pocket, archetypeId = 'jefe') {
  const profile = naked(equipped);
  profile.gear.pocket = pocket;
  const session = new ShiftSession({ seed: 'EQUIPO', modeId: 'completo', tech: profile });
  const combat = new CombatSystem({ session, interceptArchetypeId: archetypeId });
  combat.begin();
  return { session, combat, enemy: combat.presentEnemies()[0] };
}
{
  const { session, combat } = fight([], ['alfajor', 'alfajor', 'certificado24']);
  session.tech.patience = 20;
  assert.equal(combat.isActionUnlocked('silbato'), false);
  combat.enemyPhase = () => [];
  combat.takeTurn('alfajor');
  assert.equal(session.tech.patience, 50);
  assert.deepEqual(session.gear.pocket, ['alfajor', 'certificado24']);
  combat.takeTurn('certificado24');
  assert.equal(combat.outcome, 'escaped');
}
{
  const { combat, enemy } = fight(['lentes'], ['porteria', 'silbato', 'panDulce']);
  assert.equal(enemyEffectHandlers.playerStatus(combat, { status: 'pierdeTurno', rounds: 1 })[0].type, 'log');
  assert.equal(combat.mustSkipTurn, false);
  enemyEffectHandlers.playerStatus(combat, { status: 'sinPermiso', rounds: 1 });
  assert.ok(combat.hasPlayerStatus('sinPermiso'));
  combat.takeTurn('porteria', enemy.slot);
  assert.ok(enemy.awayRounds > 0, 'nadie se resiste a portería');
  enemy.awayRounds = 0;
  combat.takeTurn('panDulce', enemy.slot);
  assert.ok(enemy.gone);
}
{
  const { session, combat } = fight([], ['cafe']);
  session.tech.patience = 3;
  combat.enemyPhase = () => [];
  combat.takeTurn('cafe');
  assert.equal(combat.outcome, null, 'un café no te hace colapsar');
}
{
  const hurt = (equipped) => {
    const { combat, enemy } = fight(equipped, []);
    return enemyEffectHandlers.hurtPlayer(combat, { stat: 'patience', min: 10, max: 10 }, enemy, { id: 'x' })[0].amount;
  };
  assert.deepEqual([hurt([]), hurt(['auditivos'])], [10, 7]);
}

// ---------- Hallazgos y vuelta a la partida ----------
{
  const run = startNewRun('completo', createTech({ classId: 'mecanico' }));
  const session = new ShiftSession({ seed: 'HALLAZGO', modeId: 'completo', tech: run.tech });
  const found = [];
  session.events.on('itemFound', (event) => found.push(event));
  for (let i = 0; i < 40; i++) session.tryFind('repair');
  assert.ok(found.length >= 3 && found.some((event) => event.stored === 'lost'));
  assert.equal(session.stats.itemsFound, found.length);
  assert.deepEqual(run.tech.gear.pocket, [], 'la partida guardada no se toca hasta el parte');
  const report = { ...session.buildReport(), rank: { id: 'S' } };
  const result = completeDay(run, report);
  assert.ok(catalog[result.prize].rarity !== 'comun');
  assert.equal(readRun().tech.gear.pocket.length, 3);
}
{
  const { gear: _, ...old } = createTech({ classId: 'pasante' });
  saveRun({ modeId: 'completo', day: 3, tech: old, history: [], totalScore: 0 });
  assert.equal(readRun().tech.gear.equipped[0], 'altaMedica', 'una partida vieja recibe su equipo');
  new ShiftSession({ seed: 'VIEJA', modeId: 'completo', tech: old });
}

// ---------- Auditoría 5S ----------
function audit(answers, seed = 'S5') {
  const session = new ShiftSession({ seed, modeId: 'completo', tech: naked() });
  let last;
  for (const good of answers) {
    const step = session.audit.step();
    assert.equal(session.audit.step(), step, 'al retomar es la misma prueba');
    const right = { limpiar: true, sostener: true }[step.id] ?? step.answer;
    const wrong = { clasificar: [], ordenar: 'x', limpiar: false, estandarizar: -1, sostener: false }[step.id];
    last = session.audit.answer(step, good ? right : wrong);
    assert.equal(last.correct, good);
    assert.equal(session.audit.answer(step, right), null, 'no se responde dos veces');
  }
  return { session, last };
}
{
  const { session, last } = audit([1, 1, 0, 1, 1].map(Boolean));
  assert.deepEqual(last.finished, { passed: true, score: 4, grew: true });
  assert.equal(bag.pocketSize(session.gear), gb.pocketBase + 1);
  assert.equal(session.oficio.earned, gb.auditOficio);
  assert.equal(session.audit.step(), null, 'una por turno');
  const failed = audit([1, 0, 0, 1, 1].map(Boolean));
  assert.equal(failed.last.finished.passed, false);
  assert.equal(failed.session.gear.audits, 0);
}
for (let i = 0; i < 500; i++) {
  const session = new ShiftSession({ seed: `V${i}`, modeId: 'expres', tech: naked() });
  for (let n = 0; n < 5; n++) {
    const step = session.audit.step();
    if (step.id === 'clasificar') assert.equal(new Set(step.options).size, 8);
    if (step.id === 'estandarizar') {
      const same = step.options.filter((o) => ['word', 'color', 'shape'].every((key) => o[key] === step.standard[key]));
      assert.equal(same.length, 1);
      assert.equal(new Set(step.options.map((o) => JSON.stringify(o))).size, 4);
    }
    if (step.id === 'limpiar') assert.ok(step.tiles.reduce((a, b) => a + b) <= 18);
    session.audit.answer(step, null);
  }
}
console.log(`OK · ${Object.keys(catalog).length} ítems, 18000 movimientos del bolsillo, pañol, hallazgos, partidas viejas y 500 auditorías`);
