import { drawFromPool } from '../core/rotation.js';
// Reglas de los minijuegos (lógica pura). Las averías por desgaste no tienen
// culpable: son vos contra la máquina y se resuelven con un minijuego técnico que
// elige el dominio de la falla. Las demás causas (negligencia, sabotaje, presión,
// papeles) siguen siendo pelea. La gente que se juntó, salvo el operario de la
// línea, suma fases de presión tipo Undertale (esquivar sus frases).
import { failureBalance, minigameBalance, progressionBalance } from '../config/balance.js';

export const minigamesByDomain = {
  electrica: ['bornera', 'tester', 'masa', 'rele', 'cargas', 'bobinado', 'corte', 'plano', 'caliente', 'reserva'],
  mecanica: ['ajuste', 'poleas', 'eje', 'reductora', 'rodamiento', 'correa', 'formato', 'desbalance', 'trabado', 'leva'],
  fluidos: ['canerias', 'caudal', 'aire', 'acumulador', 'pistones', 'tanque', 'filtro', 'mezclador', 'burbuja', 'derivacion'],
  automatizacion: ['rearme', 'entrada', 'encoder', 'enclavamiento', 'rechazo', 'vision', 'bus', 'receta', 'rebote', 'cuello'],
};

export function resolutionFor(incident) {
  if (!incident) return 'combat';
  return incident.causeId === 'desgaste' && minigamesByDomain[incident.domain] ? 'minigame' : 'combat';
}

// Historial aislado por generador de turno. Una sola extracción conserva la secuencia de la sesión.
const rotations = new WeakMap();

// Valida únicamente IDs de catálogo. Las partidas antiguas empiezan con bolsas vacías.
export function bindRotation(rng, saved) {
  const history = {};
  for (const [domain, pool] of Object.entries(minigamesByDomain)) {
    const raw = saved?.[domain];
    history[domain] = Array.isArray(raw) && raw.length <= pool.length
      ? [...new Set(raw.filter(id => pool.includes(id)))] : [];
  }
  rotations.set(rng, history);
  return history;
}

export function pickMinigame(incident, rng) {
  const history = rotations.get(rng) ?? bindRotation(rng);
  const domain = incident.domain;
  return drawFromPool(minigamesByDomain[domain], rng, history[domain]);
}

export function pressureRoster(session, incident) {
  return session.incidents
    .fightRoster(incident, 99)
    .filter((archetypeId) => archetypeId !== 'operario')
    .slice(0, minigameBalance.maxPressurePhases);
}

// Rondas del juego con fases de presión intercaladas antes de cada ronda; si hay
// más presión que rondas, las que sobran van todas al principio.
export function buildSteps(rounds, pressure) {
  const steps = [];
  const extra = Math.max(0, pressure.length - rounds);
  let next = 0;
  for (; next < extra; next++) steps.push({ type: 'dodge', archetypeId: pressure[next] });
  for (let round = 0; round < rounds; round++) {
    if (next < pressure.length) steps.push({ type: 'dodge', archetypeId: pressure[next++] });
    steps.push({ type: 'round', index: round });
  }
  return steps;
}

export function minigameMinutes(incident, score) {
  const base = minigameBalance.minutesByDifficulty[incident.difficulty] ?? 17;
  const broken = incident.broken ? failureBalance.brokenRepairMult : 1;
  return Math.round(base * broken * (1 + minigameBalance.badScoreExtra * (1 - score)));
}

// Aplica el resultado: corre el reloj lo que tardó y resuelve la falla (emparchada
// si salió mal). Si la sirena suena antes, la falla queda pendiente.
export function applyMinigameResult(session, incident, score) {
  if (!incident || session.incidents.byId(incident.id) !== incident || session.isOver || !Number.isFinite(score)) {
    return { outcome: session.isOver ? 'shiftOver' : 'invalid', minutes: 0, score: 0, patched: false, oficio: 0 };
  }
  return session.settleAction(() => completeRepair(session, incident, score));
}

function completeRepair(session, incident, score) {
  const clamped = Math.max(0, Math.min(1, score));
  const minutes = minigameMinutes(incident, clamped);
  const earnedBefore = session.oficio.earned;
  const fits = session.clock.canFinish(minutes);
  session.stats.minigames++;
  session.advanceMinutes(minutes, 'combate');
  if (!fits) return { outcome: 'shiftOver', minutes, score: clamped, patched: false, oficio: 0 };
  const patched = clamped < minigameBalance.patchBelow;
  if (!session.resolveIncident(incident, { patched })) {
    return { outcome: 'invalid', minutes, score: clamped, patched: false, oficio: 0 };
  }
  if (clamped >= minigameBalance.perfectFrom) {
    session.stats.minigamesPerfect++;
    session.earnOficio(progressionBalance.oficio.minigamePerfect, 'minijuego perfecto');
  }
  return { outcome: 'repaired', minutes, score: clamped, patched, oficio: session.oficio.earned - earnedBefore };
}
