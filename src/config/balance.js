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
    lineRange: [6, 12],
    moduleScale: 1,
    failureRateMult: 1,
    repairMult: 1,
    enemyHpMult: 1,
    combatSpeed: 1,
  },
  expres: {
    id: 'expres',
    label: 'TURNO EXPRÉS',
    realMinutes: 5,
    lineRange: [2, 5],
    moduleScale: 0.6,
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
  baseCount: 4,
  countPerLine: 0.65,
  gapJitter: [0.4, 1.6],
  firstFailureRange: [8, 20],
  rushHourFactor: 0.3,
  runningLineWeight: 4,
  stoppedLineWeight: 1,
  siloWeight: 1.5,
  moduleWeight: 0.12,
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
  speedPxPerGameMinute: 90,
  startItems: { mate: 6, cinta: 2, facturas: 1 },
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
  // Cada persona mirando (presente y no aturdida) resta este % a la reparación.
  crowdRepairPenalty: 0.1,
  crowdRepairFloor: 0.65,
  // Combate con respuesta: acertar la acción que pide cada persona convence este % de su paciencia.
  answerConvincePct: 0.35,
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
  // El rango sale del índice de turno: cumplimiento ajustado por cómo quedó la planta.
  rankAdjust: {
    perBrokenLine: -0.02,
    perCollapse: -0.02,
    perRecurrence: -0.01,
    perCleanRepair: 0.005,
    maxCleanBonus: 0.03,
    maxPenalty: 0.1,
  },
  rankThresholds: [
    { id: 'S', min: 1.0 },
    { id: 'A', min: 0.92 },
    { id: 'B', min: 0.82 },
    { id: 'C', min: 0.7 },
    { id: 'D', min: 0.55 },
    { id: 'F', min: 0 },
  ],
};

// Cada día de la partida es más difícil: más fallas, la gente llega antes a la
// máquina parada y el plantel aguanta más. Día 1 = valores base.
export const runDifficulty = {
  failurePerDay: 0.1,
  maxFailureMult: 2.4,
  crowdSpeedPerDay: 0.045,
  minCrowdFactor: 0.55,
  enemyHpPerDay: 0.04,
  maxEnemyHpMult: 1.6,
};

export function dayDifficulty(day = 1) {
  const extraDays = Math.max(0, day - 1);
  return {
    failureMult: Math.min(runDifficulty.maxFailureMult, 1 + runDifficulty.failurePerDay * extraDays),
    crowdFactor: Math.max(runDifficulty.minCrowdFactor, 1 - runDifficulty.crowdSpeedPerDay * extraDays),
    enemyHpMult: Math.min(runDifficulty.maxEnemyHpMult, 1 + runDifficulty.enemyHpPerDay * extraDays),
  };
}

export function gameMinutesPerRealSecond(mode) {
  return shiftDurationMinutes / (mode.realMinutes * 60);
}

// Progresión del técnico (por partida, estilo Souls). Los atributos valen 5 de base:
// cada nivel por encima (o por debajo) mueve los números según estas tasas.
export const progressionBalance = {
  baseAttribute: 5,
  maxAttribute: 20,
  repairPerLevel: 0.06,
  persuasionPerLevel: 0.06,
  escapePerLevel: 0.015,
  patiencePerLevel: 6,
  focusPerRoundPerLevel: 1,
  startFocusPerLevel: 3,
  walkPerLevel: 0.03,
  levelCostBase: 100,
  levelCostStep: 20,
  oficio: {
    repairBase: 20,
    repairPerDifficulty: 10,
    cleanBonus: 10,
    convinced: 5,
    interceptWon: 10,
    minigamePerfect: 15,
    rankBonus: { S: 100, A: 75, B: 50, C: 30, D: 15, F: 0 },
  },
  stainRadiusPx: 16,
};

// Minijuegos (averías por desgaste). El puntaje 0..1 define cuánto tarda la
// reparación y si queda emparchada; la gente que se juntó suma fases de presión.
export const minigameBalance = {
  minutesByDifficulty: { 1: 16, 2: 22, 3: 30 },
  badScoreExtra: 0.8,
  patchBelow: 0.35,
  perfectFrom: 0.9,
  maxPressurePhases: 3,
  dodgeSeconds: 4.5,
  invulnerableSeconds: 0.8,
  hitDamage: { pasante: 3, operario: 4, calidad: 5, seguridad: 5, supervisor: 6, jefe: 8 },
};

// Medio oficial (ventaja del árbol): atiende solo fallas simples, más lento que vos.
export const helperBalance = {
  speedFactor: 0.8,
  maxDifficulty: 2,
  minutesByDifficulty: { 1: 28, 2: 40 },
  crowdDelayMinutes: 6,
  patchChance: 0.45,
  oficioShare: 0.5,
  breakMinutes: 20,
};

// Equipo: 4 ranuras puestas y un bolsillo que crece comprando (pañol) o aprobando auditorías 5S.
export const gearBalance = {
  slots: 4,
  pocketBase: 3,
  pocketPrices: [110, 220],
  auditMilestones: [1, 3, 5],
  auditPass: 4,
  auditOficio: 20,
  shopKinds: ['worn', 'worn', 'use', 'use'],
  refund: 0.3,
  rarityWeight: { comun: 6, raro: 2.5, insolito: 0.5 },
  rarityWeightPerDay: { comun: 0, raro: 0.5, insolito: 0.3 },
  // Probabilidad de encontrar algo según de dónde sale.
  findChance: { repair: 0.2, intercept: 0.25, jefe: 0.6 },
};
