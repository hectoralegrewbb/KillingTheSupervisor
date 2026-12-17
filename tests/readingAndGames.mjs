import assert from 'node:assert/strict';
import { createRng } from '../src/core/rng.js';
import { minigamesByDomain, pickMinigame } from '../src/systems/minigameRules.js';
import { minigames } from '../src/minigames/index.js';
import { readingMs, recordMessage, recentMessages } from '../src/ui/reading.js';

assert.equal(readingMs('Listo'), 3000);
assert.ok(readingMs('Se te cayó el oficio en la planta. Volvé a buscarlo.') > 5000);
assert.equal(readingMs('palabra '.repeat(50)), 10000);
const session = { timeText: '06:00' };
for (let i = 1; i <= 70; i++) recordMessage(session, 'Aviso', String(i));
assert.equal(recentMessages(session).length, 60);
assert.equal(recentMessages(session)[0].text, '70');
assert.equal(recentMessages(session).at(-1).text, '11');
assert.deepEqual(recentMessages({}), []);

for (const [domain, pool] of Object.entries(minigamesByDomain)) {
  const rng = createRng(domain);
  const other = createRng(domain);
  let last;
  for (let i = 0; i < 100; i++) {
    const game = pickMinigame({ domain }, rng);
    assert.ok(pool.includes(game) && minigames[game]);
    assert.notEqual(game, last);
    assert.equal(game, pickMinigame({ domain }, other));
    last = game;
  }
}
const rng = createRng('rotacion');
let previous;
for (let i = 0; i < 100; i++) {
  const id = pickMinigame({ domain: i % 2 ? 'electrica' : 'automatizacion' }, rng);
  assert.notEqual(id, previous);
  previous = id;
}

// Se ejecuta el juego real sin canvas, sustituyendo solo las primitivas gráficas.
const graphic = new Proxy({ width: 1, text: '' }, { get: (target, key) => target[key] ?? (() => graphic) });
function exercise(gameId, difficulty, seed, timeout = false) {
  const results = [];
  const scene = {
    session: { seed }, gameId, incidentId: 1, stepIndex: 0, input: {}, instructionText: graphic,
    add: { graphics: () => graphic, text: () => graphic, zone: () => graphic, container: () => graphic },
    time: { delayedCall: (_, cb) => cb() }, tweens: { killTweensOf() {}, isTweening: () => false },
  };
  const game = new minigames[gameId](scene, {
    area: { x: 8, y: 50, width: 344, height: 256 },
    difficulty, skill: 1, round: 0, onDone: result => results.push(result),
  });
  assert.ok(!game.solved());
  if (timeout) {
    game.update(60);
  } else if (gameId === 'poleas') {
    for (let i = 0; i < 2 * game.teeth && !game.finished; i++) game.controls[game.left ? 0 : 1].onClick();
  } else {
    let best = null;
    for (let mask = 1; mask < 2 ** game.rates.length; mask++) {
      const ids = game.rates.map((_, i) => i).filter(i => mask & (1 << i));
      if (ids.reduce((sum, i) => sum + game.rates[i], 0) === game.target && (!best || ids.length < best.length)) best = ids;
    }
    assert.ok(best && best.length >= 2);
    best.forEach(i => game.controls[i].onClick());
  }
  game.controls[0].onClick();
  game.update(60);
  assert.equal(results.length, 1);
  assert.equal(results[0].score, timeout ? 0.2 : 1);
  if (!timeout) assert.equal(game.moves, game.minimum);
  game.destroy();
}
for (const id of ['poleas', 'caudal']) {
  for (const difficulty of [1, 2, 3]) {
    exercise(id, difficulty, 'timeout', true);
    for (let seed = 0; seed < 100; seed++) exercise(id, difficulty, seed);
  }
}
console.log('OK · Lectura, historial, rotación, 600 desafíos y 6 vencimientos');
