// Fachada del turno: es el único lugar por donde avanza el tiempo de juego.
// Junta reloj, director de fallas, incidentes, producción, técnico y estadísticas.
import { createRng } from '../core/rng.js';
import { EventEmitter } from '../core/eventEmitter.js';
import { ShiftClock } from '../core/shiftClock.js';
import {
  shiftModes,
  shiftDurationMinutes,
  techBalance,
  failureBalance,
  interceptBalance,
  gameMinutesPerRealSecond,
  dayDifficulty,
} from '../config/balance.js';
import { generatePlant, describeMachine } from './plantGenerator.js';
import { FailureDirector } from './failureDirector.js';
import { IncidentSystem } from './incidentSystem.js';
import { ProductionSystem } from './productionSystem.js';
import { buildShiftReport } from './scoreSystem.js';

const regenActivities = new Set(['planta', 'caminando']);

export class ShiftSession {
  constructor({ seed, modeId, day = 1 }) {
    this.seed = seed;
    this.day = day;
    this.difficulty = dayDifficulty(day);
    this.mode = shiftModes[modeId] ?? shiftModes.completo;
    this.plant = generatePlant(seed, this.mode.id);
    this.clock = new ShiftClock({ startHour: this.plant.shiftType.startHour, durationMinutes: shiftDurationMinutes });
    this.events = new EventEmitter();
    this.combatRng = createRng(`${seed}:combate`);
    this.miscRng = createRng(`${seed}:varios`);
    this.director = new FailureDirector({
      plant: this.plant,
      mode: this.mode,
      rng: createRng(`${seed}:fallas`),
      durationMinutes: shiftDurationMinutes,
      failureMult: this.difficulty.failureMult,
    });
    this.incidents = new IncidentSystem({ rng: createRng(`${seed}:incidentes`), crowdFactor: this.difficulty.crowdFactor });
    this.production = new ProductionSystem(this.plant.lines);
    this.tech = {
      patience: techBalance.maxPatience,
      maxPatience: techBalance.maxPatience,
      items: { ...techBalance.startItems },
    };
    this.stats = {
      failuresSpawned: 0,
      repairs: 0,
      cleanRepairs: 0,
      patches: 0,
      recurrences: 0,
      fights: 0,
      interceptions: 0,
      interceptionsWon: 0,
      enemiesConvinced: 0,
      collapses: 0,
      escapes: 0,
      matesUsed: 0,
      minutesBy: { planta: 0, caminando: 0, combate: 0, vestuario: 0 },
    };
    this.lastInterceptAt = -Infinity;
    this.shiftOverEmitted = false;
  }

  get now() {
    return this.clock.elapsed;
  }

  get isOver() {
    return this.clock.isOver;
  }

  get timeText() {
    return this.clock.formatTime();
  }

  get minutesPerRealSecond() {
    return gameMinutesPerRealSecond(this.mode);
  }

  lineState(lineId) {
    return this.incidents.lineState(lineId);
  }

  describeIncident(incident) {
    return describeMachine(this.plant, incident.machineId, incident.moduleIndex);
  }

  // Avanza el turno. Se parte en pasos de 1 minuto para que producción, fallas
  // y amontonamiento queden bien ordenados aunque se avancen muchos minutos juntos.
  advanceMinutes(minutes, activity = 'planta') {
    const result = { spawned: [], escalated: [], joined: [] };
    let remaining = Math.max(0, minutes);
    while (remaining > 1e-9 && !this.isOver) {
      const step = Math.min(1, remaining, this.clock.remaining);
      this.production.accumulate(step, (lineId) => this.lineState(lineId));
      this.stats.minutesBy[activity] = (this.stats.minutesBy[activity] ?? 0) + step;
      if (regenActivities.has(activity)) {
        this.tech.patience = Math.min(
          this.tech.maxPatience,
          this.tech.patience + techBalance.patienceRegenPerMinute * step,
        );
      }
      this.clock.advance(step);
      remaining -= step;
      this.spawnDueFailures(result);
      this.updateCrowds(result);
    }
    if (this.isOver && !this.shiftOverEmitted) {
      this.shiftOverEmitted = true;
      this.events.emit('shiftOver', this);
    }
    return result;
  }

  spawnDueFailures(result) {
    for (const due of this.director.collectDue(this.now)) {
      let machine = null;
      if (due.machineId && this.incidents.isMachineFree(due.machineId)) {
        machine = this.plant.machineById.get(due.machineId);
      } else if (!due.recurrence) {
        machine = this.director.pickMachine(
          (machineId) => this.incidents.isMachineFree(machineId),
          (lineId) => this.lineState(lineId),
        );
      }
      if (!machine) continue;
      const spec = this.director.buildSpec(machine, due.failureId ?? null, due.moduleIndex ?? null);
      if (due.recurrence) {
        spec.recurrence = true;
        spec.causeText = 'Volvió a fallar: la cinta aisladora no aguantó.';
        this.stats.recurrences++;
      }
      const incident = this.incidents.create(machine, spec, this.now);
      this.stats.failuresSpawned++;
      result.spawned.push(incident);
      this.events.emit('incidentSpawned', incident);
    }
  }

  updateCrowds(result) {
    for (const incident of this.incidents.active) {
      const change = this.incidents.updateCrowd(incident, this.now);
      if (change.escalated) {
        result.escalated.push(incident);
        this.events.emit('incidentEscalated', incident);
      }
      if (change.joined.length) result.joined.push({ incident, archetypeIds: change.joined });
    }
  }

  resolveIncident(incident, { patched = false } = {}) {
    this.incidents.resolve(incident, this.now, { patched });
    this.stats.repairs++;
    if (patched) {
      this.stats.patches++;
      if (this.miscRng.chance(failureBalance.patchRecurrenceChance)) {
        const [minDelay, maxDelay] = failureBalance.patchRecurrenceRange;
        this.director.scheduleRecurrence(incident.machineId, incident.failureId, this.now + this.miscRng.range(minDelay, maxDelay), incident.moduleIndex);
      }
    } else {
      this.stats.cleanRepairs++;
    }
    this.events.emit('incidentResolved', incident);
  }

  registerConvinced(incident, archetypeId) {
    this.stats.enemiesConvinced++;
    if (incident) this.incidents.markConvinced(incident, archetypeId);
  }

  applyCollapse() {
    this.stats.collapses++;
    this.advanceMinutes(techBalance.collapsePenaltyMinutes, 'vestuario');
    this.tech.patience = techBalance.patienceAfterCollapse;
  }

  canIntercept() {
    return this.now >= interceptBalance.firstAllowedAt && this.now - this.lastInterceptAt >= interceptBalance.globalCooldown;
  }

  registerIntercept() {
    this.lastInterceptAt = this.now;
    this.stats.interceptions++;
  }

  buildReport() {
    return buildShiftReport(this);
  }
}
