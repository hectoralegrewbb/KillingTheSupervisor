// Guía de juego: un turno exprés con planta fija y fallas guionadas, sin
// fallas al azar ni interceptaciones. Lógica pura: la escena (scenes/tutorialGuide.js)
// decide cuándo pedir cada falla.
import { ShiftSession } from './shiftSession.js';

export const tutorialSeed = 'GUIA02';

// Primera falla: pelea con un culpable. Segunda: desgaste, se arregla con minijuego.
const scriptedFailures = {
  fight: { stage: 'amasado', failureId: 'recetaMal', causeId: 'negligencia', moduleIndex: 0 },
  minigame: { stage: 'envasado', failureId: 'mordaza', causeId: 'desgaste', moduleIndex: 0 },
};

export function buildTutorialSession() {
  const session = new ShiftSession({ seed: tutorialSeed, modeId: 'expres', day: 1 });
  session.director.scheduled = [];
  session.lastInterceptAt = Infinity;
  session.tutorial = true;
  return session;
}

// Encola la falla para que aparezca en el próximo paso de reloj.
export function queueTutorialFailure(session, kind) {
  const plan = scriptedFailures[kind];
  const machine = session.plant.machines.find((entry) => entry.stage === plan.stage && session.incidents.isMachineFree(entry.id));
  if (!machine) return false;
  session.director.scheduled.unshift({ at: session.now, machineId: machine.id, failureId: plan.failureId, causeId: plan.causeId, moduleIndex: plan.moduleIndex });
  return true;
}
