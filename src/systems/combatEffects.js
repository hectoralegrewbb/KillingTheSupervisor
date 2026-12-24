// Handlers de efectos de combate. Agregar una mecánica nueva = agregar un handler
// acá y usarlo desde los datos (playerActions.js / enemies.js).
// Cada handler recibe (combat, effect, target|enemy, source) y devuelve eventos.
import { combatBalance, interceptBalance } from '../config/balance.js';
import { statusInfo } from '../data/playerActions.js';
import { escapeFailLines } from '../data/flavor.js';

export const playerEffectHandlers = {
  // El dominio de la falla y los atributos del técnico escalan la reparación.
  repair(combat, effect) {
    if (!combat.incident) return [];
    let amount = combat.rng.int(effect.min, effect.max) * combat.repairMultiplier() * combat.crowdRepairFactor();
    if (combat.hasPlayerStatus('retencion') && !effect.patch && !effect.ignoreRetention) amount *= 0.6;
    if (effect.patch) combat.patchedThisFight = true;
    return [combat.changeRepair(Math.round(amount), 'player', Boolean(effect.patch))];
  },

  repairGamble(combat, effect) {
    if (!combat.incident) return [];
    const lucky = combat.rng.chance(effect.chance);
    const [min, max] = lucky ? effect.success : effect.fail;
    let amount = combat.rng.int(min, max) * combat.repairMultiplier() * combat.crowdRepairFactor();
    if (combat.hasPlayerStatus('retencion')) amount *= 0.6;
    const events = [{ type: 'log', text: lucky ? '¡Le pegaste justo donde había que pegarle!' : 'Sonó feo. Algo se acomodó, poco.' }];
    events.push(combat.changeRepair(Math.round(amount), 'player', false));
    return events;
  },

  damage(combat, effect, target) {
    if (!target) return [];
    const multiplier = effect.vs?.[target.archetypeId] ?? 1;
    const amount = Math.round(combat.rng.int(effect.min, effect.max) * multiplier * combat.persuasionMultiplier() * combat.session.techStats.persuasionVs(target.archetypeId));
    return combat.damageEnemy(target, amount, multiplier > 1);
  },

  damageAll(combat, effect) {
    const events = [];
    for (const enemy of combat.presentEnemies()) {
      events.push(...combat.damageEnemy(enemy, Math.round(combat.rng.int(effect.min, effect.max) * combat.persuasionMultiplier() * combat.session.techStats.persuasionVs(enemy.archetypeId)), false));
    }
    return events;
  },

  stun(combat, effect, target) {
    if (!target || target.gone || target.awayRounds > 0) return [];
    if (!combat.rng.chance(effect.chance)) return [];
    target.stunned = 1;
    return [{ type: 'enemyStatus', slot: target.slot, status: 'aturdido', text: `${target.archetype.name} se quedó en blanco.` }];
  },

  stunAll(combat, effect) {
    const events = [];
    for (const enemy of combat.presentEnemies()) {
      if (!combat.rng.chance(effect.chance)) continue;
      enemy.stunned = 1;
      events.push({ type: 'enemyStatus', slot: enemy.slot, status: 'aturdido', text: `${enemy.archetype.name} se quedó mirando la línea.` });
    }
    if (!events.length) events.push({ type: 'log', text: 'Nadie se impresionó. Mal día.' });
    return events;
  },

  sendAway(combat, effect, target) {
    if (!target || target.gone) return [];
    const chance = effect.chanceBy?.[target.archetypeId] ?? 0.5;
    if (!effect.sure && !combat.rng.chance(chance)) {
      return [{ type: 'log', text: `${target.archetype.name}: "Eso no existe. ¿Me estás cargando?"` }];
    }
    target.awayRounds = effect.rounds;
    target.stunned = 0;
    return [{ type: 'enemyAway', slot: target.slot, text: `${target.archetype.name} ${effect.text ?? 'se fue al pañol a buscarla.'}` }];
  },

  bribe(combat, effect, target) {
    if (!target) return [];
    return combat.removeEnemy(target, `${target.archetype.name} ${effect.text ?? 'se fue feliz con dos medialunas.'}`);
  },

  heal(combat, effect) {
    return [combat.healPlayer(effect.stat, effect.amount)];
  },

  // Lo que cuesta tomarse un café de máquina: no puede hacerte colapsar.
  strain(combat, effect) {
    return [combat.hurtPlayer('patience', Math.min(effect.amount, Math.max(0, combat.session.tech.patience - 1)))];
  },

  escapeSure(combat) {
    combat.pendingOutcome = 'escaped';
    return [{ type: 'log', text: 'Te abren paso. Hasta te desean que te mejores.' }];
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
    chance = Math.min(1, chance + combat.session.techStats.escapeBonus);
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
    if (combat.session.quiet.trust.has(enemy.archetypeId)) amount = Math.max(1, amount - 1);
    if (effect.stat === 'patience') amount = Math.max(1, Math.round(amount * combat.session.techStats.hurtMult(enemy.archetypeId)));
    const events = [combat.hurtPlayer(effect.stat, amount)];
    const { stunOnHurt } = combat.session.techStats;
    if (stunOnHurt && effect.stat === 'patience' && !enemy.stunned && combat.rng.chance(stunOnHurt)) {
      enemy.stunned = 1;
      events.push({ type: 'enemyStatus', slot: enemy.slot, status: 'aturdido', text: `El pollo chilla. ${enemy.archetype.name} se olvida de lo que venía a decir.` });
    }
    return events;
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
    const shield = combat.session.techStats.immune[effect.status];
    if (shield) return [{ type: 'log', text: `${shield}: con eso no te pueden decir nada.` }];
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
