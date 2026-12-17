// Reglas de los minijuegos (lógica pura). Las averías por desgaste no tienen
// culpable: son vos contra la máquina y se resuelven con un minijuego técnico que
// elige el dominio de la falla. Las demás causas (negligencia, sabotaje, presión,
// papeles) siguen siendo pelea. La gente que se juntó, salvo el operario de la
// línea, suma fases de presión tipo Undertale (esquivar sus frases).
import { failureBalance, minigameBalance, progressionBalance } from '../config/balance.js';

export const minigamesByDomain = {
  electrica: ['bornera', 'tester'],
  mecanica: ['ajuste'],
  fluidos: ['canerias'],
  automatizacion: ['rearme', 'tester'],
};

export function resolutionFor(incident) {
  if (!incident) return 'combat';
  return incident.causeId === 'desgaste' && minigamesByDomain[incident.domain] ? 'minigame' : 'combat';
}

export function pickMinigame(incident, rng) {
  return rng.pick(minigamesByDomain[incident.domain]);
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
  const clamped = Math.max(0, Math.min(1, score));
  const minutes = minigameMinutes(incident, clamped);
  const earnedBefore = session.oficio.earned;
  session.stats.minigames++;
  session.advanceMinutes(minutes, 'combate');
  if (session.isOver) return { outcome: 'shiftOver', minutes, score: clamped, patched: false, oficio: 0 };
  const patched = clamped < minigameBalance.patchBelow;
  session.resolveIncident(incident, { patched });
  if (clamped >= minigameBalance.perfectFrom) {
    session.stats.minigamesPerfect++;
    session.earnOficio(progressionBalance.oficio.minigamePerfect, 'minijuego perfecto');
  }
  return { outcome: 'repaired', minutes, score: clamped, patched, oficio: session.oficio.earned - earnedBefore };
}
