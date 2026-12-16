// Fuente de verdad de los números del juego. Tocar acá para balancear.

export const shiftDurationMinutes = 480;

// Si es true, el reloj de juego sigue corriendo en tiempo real durante el combate
// (duración exacta 10/5 min). Si es false, el combate pausa el reloj real y cada
// acción consume sus minutos de turno (diseño actual).
export const clockRunsDuringCombat = false;

export const shiftModes = {
  completo: {
    id: 'completo',
    label: 'TURNO COMPLETO',
    realMinutes: 10,
    lineRange: [4, 8],
    failureRateMult: 1,
    repairMult: 1,
    enemyHpMult: 1,
    combatSpeed: 1,
  },
  expres: {
    id: 'expres',
    label: 'TURNO EXPRÉS',
    realMinutes: 5,
    lineRange: [3, 5],
    failureRateMult: 0.95,
    repairMult: 0.9,
    enemyHpMult: 0.9,
    combatSpeed: 1.4,
  },
};

export const shiftTypes = [
  { id: 'manana', label: 'Turno mañana', startHour: 6 },
  { id: 'tarde', label: 'Turno tarde', startHour: 14 },
  { id: 'noche', label: 'Turno noche', startHour: 22 },
];

export const failureBalance = {
  baseCount: 3.5,
  countPerLine: 1.15,
  gapJitter: [0.4, 1.6],
  firstFailureRange: [8, 20],
  rushHourFactor: 0.3,
  runningLineWeight: 4,
  stoppedLineWeight: 1,
  siloWeight: 1.5,
  adminFailureChance: 0.12,
  repairByDifficulty: { 1: 60, 2: 85, 3: 115 },
  brokenRepairMult: 1.4,
  patchRecurrenceChance: 0.55,
  patchRecurrenceRange: [40, 120],
};

export const crowdBalance = {
  supervisorAt: 18,
  specialistAt: 40,
  brokenAt: 80,
  maxEnemies: 3,
};

export const techBalance = {
  maxPatience: 100,
  startFocus: 40,
  maxFocus: 100,
  focusPerRound: 12,
  patienceRegenPerMinute: 0.4,
  collapsePenaltyMinutes: 30,
  patienceAfterCollapse: 70,
  speedPxPerGameMinute: 75,
  startItems: { mate: 5, cinta: 2, facturas: 1 },
};

export const interceptBalance = {
  radiusPx: 14,
  chance: 0.6,
  globalCooldown: 45,
  npcCooldown: 90,
  hpMult: 0.6,
  escapeChance: 0.75,
  firstAllowedAt: 20,
};

export const combatBalance = {
  escapeBase: 0.45,
  escapePerExtraEnemy: 0.1,
  escapeMin: 0.15,
  skipTurnMinutes: 2,
  autoFinishRepairPerRound: 24,
  autoFinishMinutesPerRound: 5,
  maxRounds: 40,
};

export const productionBalance = {
  planEfficiency: 0.9,
};

export const scoreBalance = {
  packagesPerPoint: 10,
  perRepair: 150,
  cleanRepairBonus: 50,
  perInterception: 40,
  perEnemyConvinced: 25,
  perLineRunning: 100,
  perLineStopped: -100,
  perLineBroken: -250,
  perCollapse: -150,
  perMate: 5,
  rankThresholds: [
    { id: 'S', min: 1.0 },
    { id: 'A', min: 0.92 },
    { id: 'B', min: 0.82 },
    { id: 'C', min: 0.7 },
    { id: 'D', min: 0.55 },
    { id: 'F', min: 0 },
  ],
};

export function gameMinutesPerRealSecond(mode) {
  return shiftDurationMinutes / (mode.realMinutes * 60);
}
