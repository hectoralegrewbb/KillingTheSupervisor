// IA enemiga: elige una movida al azar ponderado entre las que tienen sentido.

export function isMoveAvailable(move, enemy, context) {
  if (move.needsRepair && !context.hasRepair) return false;
  if (move.once && enemy.usedOnce.has(move.id)) return false;
  if (move.minRepairPct !== undefined && context.repairPct < move.minRepairPct) return false;
  if (move.requiresAbsent && context.isInvolved(move.requiresAbsent)) return false;
  return true;
}

export function chooseEnemyMove(enemy, context, rng) {
  const options = enemy.archetype.moves.filter((move) => isMoveAvailable(move, enemy, context));
  if (!options.length) return null;
  return rng.weighted(options, (move) => move.weight);
}
