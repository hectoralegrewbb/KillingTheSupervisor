import { productionPoints } from './dispatch.js';
// Arma el "Parte de turno": producción vs plan, estado por línea, desglose de
// puntaje y rango. Datos puros, la escena solo los dibuja.
import { productionBalance, scoreBalance, shiftDurationMinutes } from '../config/balance.js';
import { rankTexts } from '../data/flavor.js';

export function buildShiftReport(session) {
  const { plant, stats } = session;
  const lines = plant.lines.map((line) => {
    const entry = session.production.lineEntry(line.id);
    const plan = line.rate * shiftDurationMinutes * productionBalance.planEfficiency;
    return {
      id: line.id,
      productName: line.productName,
      state: session.lineState(line.id),
      produced: Math.round(entry.produced),
      plan: Math.round(plan),
      downtime: Math.round(entry.downtime),
      availability: Math.max(0, 1 - entry.downtime / shiftDurationMinutes),
    };
  });

  const totalProduced = lines.reduce((sum, line) => sum + line.produced, 0);
  const totalPlan = lines.reduce((sum, line) => sum + line.plan, 0);
  const compliance = totalPlan > 0 ? totalProduced / totalPlan : 0;
  const countByState = (state) => lines.filter((line) => line.state === state).length;
  const running = countByState('running');
  const stopped = countByState('stopped');
  const broken = countByState('broken');

  const breakdown = [
    { label: `Producción (${formatThousands(totalProduced)} paq.)`, points: productionPoints(totalProduced) },
    { label: `Reparaciones (${stats.repairs})`, points: stats.repairs * scoreBalance.perRepair + stats.cleanRepairs * scoreBalance.cleanRepairBonus },
    { label: `Interceptaciones zafadas (${stats.interceptionsWon})`, points: stats.interceptionsWon * scoreBalance.perInterception },
    { label: `Gente convencida (${stats.enemiesConvinced})`, points: stats.enemiesConvinced * scoreBalance.perEnemyConvinced },
    { label: `Líneas andando (${running})`, points: running * scoreBalance.perLineRunning },
    { label: `Líneas paradas (${stopped})`, points: stopped * scoreBalance.perLineStopped },
    { label: `Líneas rotas (${broken})`, points: broken * scoreBalance.perLineBroken },
    { label: `Colapsos (${stats.collapses})`, points: stats.collapses * scoreBalance.perCollapse },
    { label: `Mates (${stats.matesUsed})`, points: stats.matesUsed * scoreBalance.perMate },
  ].filter((item) => item.points !== 0);

  const score = Math.max(0, breakdown.reduce((sum, item) => sum + item.points, 0));
  const rankIndex = shiftIndex(compliance, broken, stats);
  const rankId = scoreBalance.rankThresholds.find((threshold) => rankIndex >= threshold.min).id;

  return {
    seed: session.seed,
    day: session.day,
    modeId: session.mode.id,
    modeLabel: session.mode.label,
    company: plant.company,
    sizeLabel: plant.sizeLabel,
    shiftLabel: `${plant.shiftType.label} ${session.clock.formatRange()}`,
    lines,
    totals: {
      produced: totalProduced,
      plan: totalPlan,
      compliance,
      rankIndex,
      downtime: Math.round(session.production.totalDowntime),
      running,
      stopped,
      broken,
    },
    incidents: {
      total: stats.failuresSpawned,
      repaired: stats.repairs,
      pending: session.incidents.active.length,
      patches: stats.patches,
      recurrences: stats.recurrences,
    },
    stats: { ...stats, minutesBy: { ...stats.minutesBy } },
    gear: session.gear,
    breakdown,
    score,
    rank: { id: rankId, ...rankTexts[rankId] },
    oficio: session.oficioSummary,
    techName: session.techProfile.name,
  };
}

// Índice de turno: cumplimiento ± cómo dejaste la planta (líneas rotas, colapsos,
// parches que volvieron y reparaciones limpias). Define el rango y el despido.
export function shiftIndex(compliance, brokenLines, stats) {
  const adjust = scoreBalance.rankAdjust;
  const clean = Math.min(adjust.maxCleanBonus, adjust.perCleanRepair * (stats.cleanRepairs ?? 0));
  const penalty = adjust.perBrokenLine * brokenLines + adjust.perCollapse * (stats.collapses ?? 0) +
    adjust.perRecurrence * (stats.recurrences ?? 0);
  return compliance + Math.max(-adjust.maxPenalty, penalty) + clean;
}

export function formatThousands(value) {
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
