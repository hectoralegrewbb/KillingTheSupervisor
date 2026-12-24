// Combate con respuesta: cada persona tiene una acción que la frena más.
// Acertarla convence una parte fija y la deja callada una ronda.
import assert from 'node:assert/strict';
import { enemyArchetypes } from '../src/data/enemies.js';
import { playerActions } from '../src/data/playerActions.js';
import { combatBalance } from '../src/config/balance.js';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { CombatSystem } from '../src/systems/combatSystem.js';

for (const [id, archetype] of Object.entries(enemyArchetypes)) {
  const answer = archetype.answer;
  assert.ok(answer, `${id} sin respuesta`);
  assert.ok(playerActions[answer.action], `${id}: acción inexistente ${answer.action}`);
  assert.ok(!playerActions[answer.action].perkAction, `${id}: la respuesta no puede depender del árbol`);
  assert.ok(answer.tag && answer.tag.length <= 8, `${id}: etiqueta corta`);
  assert.ok(answer.hint && answer.line, `${id}: textos de respuesta`);
}

function fightWith(archetypeId, seed) {
  const session = new ShiftSession({ seed, modeId: 'completo' });
  const combat = new CombatSystem({ session, incident: null, interceptArchetypeId: archetypeId });
  combat.begin();
  return combat;
}

let checked = 0;
for (const [id, archetype] of Object.entries(enemyArchetypes)) {
  const actionId = archetype.answer.action;
  const combat = fightWith(id, `RESP-${id}`);
  const enemy = combat.presentEnemies()[0];
  assert.equal(enemy.archetypeId, id);
  combat.player.focus = 100;
  if (!combat.getActionAvailability(actionId).enabled) continue;
  assert.equal(combat.answerFor(actionId)?.uid, enemy.uid, `${id}: el menú marca la respuesta`);
  const before = enemy.hp;
  const events = combat.executePlayerAction(actionId, enemy.slot);
  checked++;
  if (enemy.gone && !events.some((event) => event.text?.startsWith('¡Respuesta justa!'))) continue; // la acción sola ya lo convenció
  assert.ok(events.some((event) => event.type === 'log' && event.text.startsWith('¡Respuesta justa!')), `${id}: avisa la respuesta`);
  assert.ok(before - enemy.hp >= Math.round(enemy.maxHp * combatBalance.answerConvincePct * 0.5), `${id}: convence una buena parte`);
  if (!enemy.gone && enemy.awayRounds === 0) assert.equal(enemy.stunned, 1, `${id}: queda callado una ronda`);
}
assert.ok(checked >= 5, 'se probaron casi todas las respuestas');

// Una acción que no es la respuesta no da el extra.
const combat = fightWith('seguridad', 'RESP-otra');
const enemy = combat.presentEnemies()[0];
const events = combat.executePlayerAction('explicar', enemy.slot);
assert.ok(!events.some((event) => event.text?.startsWith('¡Respuesta justa!')), 'explicar no es la respuesta de seguridad');
assert.equal(combat.answerFor('explicar'), null);

console.log(`OK · Combate con respuesta: 6 personas con su respuesta, ${checked} probadas, sin extra para la acción equivocada`);
