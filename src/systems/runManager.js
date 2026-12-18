import { bindRotation } from './minigameRules.js';
// Partida estilo roguelike: una sucesión de días, cada uno en una planta nueva,
// con el mismo técnico que va subiendo de nivel. Si un día terminás con rango F
// te despiden y la partida se termina (se pierde todo, técnico incluido).
// El estado se guarda en localStorage para poder CONTINUAR desde el menú.
import { readJson, writeJson, removeKey } from '../core/storage.js';
import { createTech } from './techProfile.js';
import { ShiftSession } from './shiftSession.js';
import { randomSeedCode } from '../core/rng.js';
import { progressionBalance } from '../config/balance.js';

const runKey = 'kts.run';
const bestRunsKey = 'kts.bestRuns';
export const firedRankId = 'F';

const today = () => new Date().toISOString().slice(0, 10);

export function readRun() {
  const run = readJson(runKey, null);
  if (!run || typeof run.day !== 'number') return null;
  // Partidas de la v0.2 (sin técnico): se les asigna un todero por defecto.
  if (!run.tech) run.tech = createTech();
  return run;
}

export function saveRun(run) {
  writeJson(runKey, run);
  return run;
}

// Turno del día actual de la partida, con su técnico (planta nueva salvo semilla fija).
export function createDaySession(run, seed = null) {
  const session = new ShiftSession({ seed: seed ?? randomSeedCode(), modeId: run.modeId, day: run.day, tech: run.tech });
  run.rotation = bindRotation(session.miscRng, run.rotation);
  return session;
}

export function startNewRun(modeId, tech = createTech()) {
  return saveRun({ modeId, day: 1, totalScore: 0, history: [], startedAt: today(), tech });
}

// Cierra el día: suma el puntaje y el oficio, y avanza; o despide y guarda el récord.
export function completeDay(run, report) {
  const rankBonus = progressionBalance.oficio.rankBonus[report.rank.id] ?? 0;
  const oficio = (report.oficio?.pool ?? run.tech?.oficio ?? 0) + rankBonus;
  const updated = {
    ...run,
    totalScore: run.totalScore + report.score,
    history: [...run.history, { day: run.day, rank: report.rank.id, score: report.score }],
    tech: { ...run.tech, oficio },
  };
  if (report.rank.id === firedRankId) {
    removeKey(runKey);
    const isRecord = saveBestRun(run.modeId, { days: run.day, totalScore: updated.totalScore, date: today() });
    return { fired: true, run: updated, isRecord, rankBonus: 0 };
  }
  updated.day = run.day + 1;
  saveRun(updated);
  return { fired: false, run: updated, isRecord: false, rankBonus };
}

export function readBestRun(modeId) {
  return readJson(bestRunsKey, {})[modeId] ?? null;
}

function saveBestRun(modeId, entry) {
  const all = readJson(bestRunsKey, {});
  const current = all[modeId];
  const better = !current || entry.days > current.days || (entry.days === current.days && entry.totalScore > current.totalScore);
  if (!better) return false;
  all[modeId] = entry;
  writeJson(bestRunsKey, all);
  return true;
}
