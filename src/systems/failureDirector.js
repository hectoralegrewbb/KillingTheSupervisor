// Decide CUÁNDO y DÓNDE falla algo. Precalcula el cronograma del turno con la
// seed y elige máquina, falla y causa en el momento en que vence cada evento.
import { failureBalance } from '../config/balance.js';
import { failures, adminFailures, causes } from '../data/failures.js';

const allFailures = [...failures, ...adminFailures];

export class FailureDirector {
  constructor({ plant, mode, rng, durationMinutes, failureMult = 1, risk = () => 1 }) {
    this.plant = plant;
    this.risk = risk;
    this.mode = mode;
    this.failureMult = failureMult;
    this.rng = rng;
    this.durationMinutes = durationMinutes;
    this.scheduled = this.buildSchedule();
    this.recurrences = [];
  }

  get plannedCount() {
    return this.scheduled.length;
  }

  buildSchedule() {
    const lineCount = this.plant.lines.length;
    const expected = (failureBalance.baseCount + failureBalance.countPerLine * lineCount) * this.mode.failureRateMult * this.failureMult;
    const meanGap = this.durationMinutes / expected;
    const [jitterMin, jitterMax] = failureBalance.gapJitter;
    const schedule = [];
    let time = this.rng.range(...failureBalance.firstFailureRange);
    while (time < this.durationMinutes - 10) {
      schedule.push({ at: time });
      const progress = time / this.durationMinutes;
      // Hora pico: el intervalo arranca un poco más largo y termina más corto.
      const rush = 1 + failureBalance.rushHourFactor / 2 - failureBalance.rushHourFactor * progress;
      time += meanGap * this.rng.range(jitterMin, jitterMax) * rush;
    }
    return schedule;
  }

  scheduleRecurrence(machineId, failureId, at, moduleIndex = 0) {
    this.recurrences.push({ at, machineId, failureId, moduleIndex, recurrence: true });
    this.recurrences.sort((a, b) => a.at - b.at);
  }

  // Devuelve (y saca de la cola) los eventos vencidos hasta "now".
  collectDue(now) {
    const due = [];
    while (this.scheduled.length && this.scheduled[0].at <= now) due.push(this.scheduled.shift());
    while (this.recurrences.length && this.recurrences[0].at <= now) due.push(this.recurrences.shift());
    return due.sort((a, b) => a.at - b.at);
  }

  pickMachine(isMachineFree, lineStateOf) {
    const candidates = this.plant.machines.filter((machine) => isMachineFree(machine.id));
    if (!candidates.length) return null;
    return this.rng.weighted(candidates, (machine) => this.machineWeight(machine, lineStateOf) * this.risk(machine.id));
  }

  // Las máquinas más largas (más módulos) fallan más seguido.
  machineWeight(machine, lineStateOf) {
    if (machine.stage === 'silos') return failureBalance.siloWeight;
    const moduleFactor = 1 + failureBalance.moduleWeight * ((machine.modules ?? 1) - 1);
    const stateWeight = lineStateOf(machine.lineId) === 'running'
      ? failureBalance.runningLineWeight
      : failureBalance.stoppedLineWeight;
    return stateWeight * moduleFactor;
  }

  buildSpec(machine, forcedFailureId = null, forcedModuleIndex = null, forcedCauseId = null) {
    const failure = this.pickFailure(machine, forcedFailureId);
    const moduleIndex = forcedModuleIndex ?? this.rng.int(0, Math.max(0, (machine.modules ?? 1) - 1));
    const causeId = failure.causes[forcedCauseId] ? forcedCauseId : this.rng.weighted(Object.keys(failure.causes), (id) => failure.causes[id]);
    const cause = causes[causeId];
    const culprits = failure.culprits ? [...failure.culprits] : [this.rng.pick(cause.culprits)];
    const causeText = this.rng.pick(failure.lines ?? cause.lines);
    const baseRepair = failureBalance.repairByDifficulty[failure.difficulty];
    return {
      failure,
      causeId,
      causeText,
      culprits,
      moduleIndex,
      required: Math.round(baseRepair * this.mode.repairMult),
    };
  }

  pickFailure(machine, forcedFailureId) {
    if (forcedFailureId) {
      const forced = allFailures.find((failure) => failure.id === forcedFailureId);
      if (forced) return forced;
    }
    if (machine.stage !== 'silos' && this.rng.chance(failureBalance.adminFailureChance)) {
      return this.rng.pick(adminFailures);
    }
    return this.rng.pick(failures.filter((failure) => failure.stage === machine.stage));
  }
}
