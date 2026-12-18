import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { drawLine } from '../src/core/rotation.js';
import { plantChatter, techIdleLines } from '../src/data/dialogues.js';
import { minigames } from '../src/minigames/index.js';
import { bindRotation, minigamesByDomain, pickMinigame } from '../src/systems/minigameRules.js';
import { completeDay, createDaySession, readRun } from '../src/systems/runManager.js';
import { MedalBook } from '../src/systems/medals.js';

const session = {};
const rng = createRng('noche');
for (const pool of [...Object.values(plantChatter), techIdleLines]) {
  assert.equal(pool.length, pool === techIdleLines ? 12 : 20);
  let last;
  for (let cycle = 0; cycle < 20; cycle++) {
    const lines = new Set();
    for (let n = 0; n < pool.length; n++) {
      const line = drawLine(session, rng, pool);
      assert.notEqual(line, last);
      lines.add(line);
      last = line;
    }
    assert.equal(lines.size, pool.length);
  }
}
assert.deepEqual(Object.values(minigamesByDomain).flat().sort(), Object.keys(minigames).sort());
assert.deepEqual(bindRotation(rng, { mecanica: ['eje','eje','falso'], electrica: 'tester' }).mecanica, ['eje']);

const data = new Map();
globalThis.localStorage = {
  getItem: k => data.get(k), setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k),
};
data.set('kts.run', JSON.stringify({ day: 4, modeId: 'expres', history: [], totalScore: 12 }));
data.set('kts.medals.v1', JSON.stringify({ dates: { first: '2026-12-01' }, pallets: 70 }));
const rotation = {};
for (let day = 4; day < 40; day++) {
  const run = readRun();
  assert.equal(run.day, day);
  const turn = createDaySession(run, 'DIA' + day);
  assert.equal(new MedalBook(turn).snapshot().medals.find(v => v.name === 'Sale el primero').date, '2026-12-01');
  for (const [domain, pool] of Object.entries(minigamesByDomain)) {
    const ids = rotation[domain] ??= [];
    const next = pickMinigame({ domain }, turn.miscRng);
    assert.notEqual(next, ids.at(-1));
    ids.push(next);
    if (!(ids.length % pool.length)) assert.equal(new Set(ids.slice(-pool.length)).size, pool.length);
  }
  completeDay(run, { rank: { id: 'B' }, score: 77 });
}
completeDay(readRun(), { rank: { id: 'F' }, score: 0 });
assert.equal(readRun(), null);
assert.ok(data.has('kts.medals.v1'));
delete globalThis.localStorage;

const graphic = new Proxy({ width: 1, text: '' }, { get: (target, key) => target[key] ?? (() => graphic) });
function exercise(id, difficulty, seed, timeout) {
  const results = [];
  const scene = {
    session: { seed }, gameId: id, incidentId: 1, stepIndex: 0, input: {},
    add: { graphics: () => graphic, text: () => new Proxy({ width: 1, text: '', setText(v) { this.text = v; return this; } },
      { get: (target, key, receiver) => target[key] ?? (() => receiver) }), zone: () => graphic, container: () => graphic },
    time: { delayedCall: (_, cb) => cb() }, tweens: { killTweensOf() {}, isTweening: () => false },
  };
  const game = new minigames[id](scene, {
    area: { x: 8, y: 50, width: 344, height: 256 },
    difficulty, skill: 1, round: 0, onDone: result => results.push(result),
  });
  const press = i => game.controls[i].onClick();
  assert.ok(!game.solved());
  if (timeout) game.update(60);
  else if (id === 'masa') {
    assert.equal(new Set(game.signatures).size, game.signatures.length);
    [2, 0, 1].forEach(press);
    const bits = game.rows.reduce((mask, row, i) => mask | (row.text.endsWith('+') << i), 0);
    press(game.signatures.indexOf(bits));
  } else if (id === 'eje') {
    for (const j of [0, 1]) {
      for (let k = 0; k < 4 && game.offsets[j]; k++) press(j * 2 + Number(game.offsets[j] < 0));
    }
  } else if (id === 'encoder') {
    const shifts = game.signal.map((_, k) => k).filter(k =>
      game.reference.every((v, i) => v === game.signal[(i + k) % game.signal.length]));
    assert.equal(shifts.length, 1);
    assert.ok(shifts[0] > 0);
    press(3);
    press(1);
    for (let i = 0; i < shifts[0]; i++) press(0);
    assert.equal(game.solved(), false);
    press(2);
  } else if (id === 'rele') {
    const stuck = game.rows.map(r => r.command.some((v, i) => !v && r.contact[i]));
    assert.equal(stuck.filter(Boolean).length, 1);
    if (seed === 'error') press(stuck.indexOf(false));
    press(stuck.indexOf(true));
  } else if (id === 'reductora') {
    if (seed === 'error') press(3);
    const delta = game.goal - game.ratio;
    for (let i = 0; i < Math.abs(delta); i++) press(Number(delta > 0));
    if (game.same !== game.goalSame) press(2);
    assert.equal(game.solved(), false);
    press(3);
  } else if (id === 'acumulador') {
    let level = game.level;
    if (seed === 'error') {
      press(Number(level < game.demands[0]));
      assert.equal(game.level, level);
      assert.equal(game.step, 0);
    }
    for (const demand of game.demands) {
      const use = level >= demand;
      press(Number(use));
      level += (use ? 0 : 4) - demand;
      assert.ok(level >= 0 && level <= 6);
      assert.equal(game.level, level);
    }
  } else if (id === 'enclavamiento') {
    const blockers = game.chain.filter(v => v.required !== v.actual);
    assert.ok(blockers.length >= 2);
    if (seed === 'error') press(blockers[1].input - 1);
    press(blockers[0].input - 1);
  } else if (id === 'entrada') {
    const different = game.traces.map(bits => bits.some((bit, i) => bit !== game.pattern[i]));
    assert.equal(different.filter(Boolean).length, 1);
    press(different.indexOf(true));
  } else {
    // Seguir el gradiente sin conocer la posición de la fuga.
    for (const [forward, back] of [[3, 0], [2, 1]]) {
      while (game.controls[forward].enabled && game.signal < 100) {
        const before = game.signal;
        press(forward);
        if (game.signal < before) { press(back); break; }
      }
    }
    press(4);
  }
  press(0);
  game.update(60);
  assert.equal(results.length, 1);
  assert.equal(results[0].score, timeout ? 0.2 : seed === 'error' ? 0.85 : 1);
  if (seed === 'error') {
    assert.equal(results[0].mistakes, 1);
    assert.equal(game.timer.total - game.timer.remaining, 2);
  }
  game.destroy();
}
const additions = ['rele', 'reductora', 'acumulador', 'enclavamiento'];
for (const id of ['masa','eje','entrada','aire','encoder', ...additions]) {
  for (const difficulty of [1,2,3]) {
    exercise(id, difficulty, 'timeout', true);
    if (additions.includes(id)) exercise(id, difficulty, 'error', false);
    for (let seed = 0; seed < 100; seed++) exercise(id, difficulty, seed, false);
  }
}
console.log('OK · 132 frases, continuidad, rotación de 36 días, 2700 diagnósticos, 12 recuperaciones y 27 vencimientos');
