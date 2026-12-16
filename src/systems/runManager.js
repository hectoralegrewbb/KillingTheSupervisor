// Partida estilo roguelike: una sucesión de días, cada uno en una planta nueva.
// Si un día terminás con rango F te despiden y la partida se termina.
// El estado se guarda en localStorage para poder CONTINUAR desde el menú.
import { readJson, writeJson, removeKey } from '../core/storage.js';

const runKey = 'kts.run';
const bestRunsKey = 'kts.bestRuns';
export const firedRankId = 'F';

const today = () => new Date().toISOString().slice(0, 10);

export function readRun() {
  const run = readJson(runKey, null);
  return run && typeof run.day === 'number' ? run : null;
}

export function startNewRun(modeId) {
  const run = { modeId, day: 1, totalScore: 0, history: [], startedAt: today() };
  writeJson(runKey, run);
  return run;
}

// Cierra el día: suma el puntaje y avanza, o despide y guarda el récord de partida.
export function completeDay(run, report) {
  const updated = {
    ...run,
    totalScore: run.totalScore + report.score,
    history: [...run.history, { day: run.day, rank: report.rank.id, score: report.score }],
  };
  if (report.rank.id === firedRankId) {
    removeKey(runKey);
    const isRecord = saveBestRun(run.modeId, { days: run.day, totalScore: updated.totalScore, date: today() });
    return { fired: true, run: updated, isRecord };
  }
  updated.day = run.day + 1;
  writeJson(runKey, updated);
  return { fired: false, run: updated, isRecord: false };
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
