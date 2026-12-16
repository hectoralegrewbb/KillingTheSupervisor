// Handlers de efectos de combate. Agregar una mecánica nueva = agregar un handler
// acá y usarlo desde los datos (playerActions.js / enemies.js).
// Cada handler recibe (combat, effect, target|enemy, source) y devuelve eventos.
import { combatBalance, interceptBalance } from '../config/balance.js';
import { statusInfo } from '../data/playerActions.js';
import { escapeFailLines } from '../data/flavor.js';

export const playerEffectHandlers = {
  repair(combat, effect) {
    if (!combat.incident) return [];
    let amount = combat.rng.int(effect.min, effect.max);
    if (combat.hasPlayerStatus('retencion') && !effect.patch) amount = Math.round(amount * 0.6);
    if (effect.patch) combat.patchedThisFight = true;
    return [combat.changeRepair(amount, 'player', Boolean(effect.patch))];
  },

  damage(combat, effect, target) {
    if (!target) return [];
    const multiplier = effect.vs?.[target.archetypeId] ?? 1;
    const amount = Math.round(combat.rng.int(effect.min, effect.max) * multiplier);
    return combat.damageEnemy(target, amount, multiplier > 1);
  },

  damageAll(combat, effect) {
    const events = [];
    for (const enemy of combat.presentEnemies()) {
      events.push(...combat.damageEnemy(enemy, combat.rng.int(effect.min, effect.max), false));
    }
    return events;
  },

  stun(combat, effect, target) {
    if (!target || target.gone || target.awayRounds > 0) return [];
    if (!combat.rng.chance(effect.chance)) return [];
    target.stunned = 1;
    return [{ type: 'enemyStatus', slot: target.slot, status: 'aturdido', text: `${target.archetype.name} quedó aturdido.` }];
  },

  sendAway(combat, effect, target) {
    if (!target || target.gone) return [];
    const chance = effect.chanceBy?.[target.archetypeId] ?? 0.5;
    if (!combat.rng.chance(chance)) {
      return [{ type: 'log', text: `${target.archetype.name}: "Eso no existe. ¿Me estás cargando?"` }];
    }
    target.awayRounds = effect.rounds;
    target.stunned = 0;
    return [{ type: 'enemyAway', slot: target.slot, text: `${target.archetype.name} se fue al pañol a buscarla.` }];
  },

  bribe(combat, effect, target) {
    if (!target) return [];
    return combat.removeEnemy(target, `${target.archetype.name} se fue contento con dos medialunas.`);
  },

  heal(combat, effect) {
    return [combat.healPlayer(effect.stat, effect.amount)];
  },

  selfStatus(combat, effect) {
    combat.setPlayerStatus(effect.status, effect.rounds, true);
    return [{ type: 'playerStatus', status: effect.status, text: statusInfo[effect.status]?.text ?? '' }];
  },

  escape(combat) {
    const present = combat.presentEnemies().length;
    let chance;
    if (present === 0) chance = 1;
    else if (!combat.incident) chance = interceptBalance.escapeChance;
    else chance = Math.max(combatBalance.escapeMin, combatBalance.escapeBase - combatBalance.escapePerExtraEnemy * (present - 1));
    if (combat.rng.chance(chance)) {
      combat.pendingOutcome = 'escaped';
      return [{ type: 'log', text: 'Te escabullís por el pasillo.' }];
    }
    return [{ type: 'log', text: combat.rng.pick(escapeFailLines) }];
  },
};

export const enemyEffectHandlers = {
  hurtPlayer(combat, effect, enemy, move) {
    let amount = combat.rng.int(effect.min, effect.max);
    if (effect.growPerUse) {
      const uses = enemy.useCount[move.id] ?? 1;
      amount += Math.min(effect.growCap ?? Infinity, effect.growPerUse * (uses - 1));
    }
    return [combat.hurtPlayer(effect.stat, amount)];
  },

  repairDelta(combat, effect) {
    if (!combat.incident) return [];
    const amount = combat.rng.int(effect.min, effect.max);
    if (amount < 0 && combat.hasPlayerStatus('loto')) {
      return [{ type: 'log', text: 'El candado LOTO lo frena: no puede tocar nada.' }];
    }
    return [combat.changeRepair(amount, 'enemy', false)];
  },

  playerStatus(combat, effect) {
    combat.setPlayerStatus(effect.status, effect.rounds, false);
    return [{ type: 'playerStatus', status: effect.status, text: statusInfo[effect.status]?.text ?? '' }];
  },

  summon(combat, effect) {
    return combat.summon(effect.archetypeId);
  },

  extraMinutes(combat, effect) {
    return [{ type: 'log', text: `La charla duró ${effect.minutes} minutos más de lo prometido.` }, ...combat.spendMinutes(effect.minutes)];
  },
};
