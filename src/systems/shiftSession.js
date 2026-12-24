// Fachada del turno: es el único lugar por donde avanza el tiempo de juego.
// Junta reloj, director de fallas, incidentes, producción, técnico (con sus stats
// derivados del perfil de la partida), oficio ganado y estadísticas.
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
  progressionBalance,
  helperBalance,
  gearBalance,
} from '../config/balance.js';
import { generatePlant, describeMachine } from './plantGenerator.js';
import { FailureDirector } from './failureDirector.js';
import { IncidentSystem } from './incidentSystem.js';
import { ProductionSystem } from './productionSystem.js';
import { buildShiftReport } from './scoreSystem.js';
import { createTech, deriveStats } from './techProfile.js';
import { QuietShift } from './quietShift.js';
import { HelperSystem } from './helperSystem.js';
import { Audit5s } from './audit5s.js';
import { consume, drawItem, normalizeGear, receive } from './gearBag.js';

const regenActivities = new Set(['planta', 'caminando']);

export class ShiftSession {
  constructor({ seed, modeId, day = 1, tech = null }) {
    this.seed = seed;
    this.day = day;
    this.difficulty = dayDifficulty(day);
    this.mode = shiftModes[modeId] ?? shiftModes.completo;
    this.plant = generatePlant(seed, this.mode.id);
    this.clock = new ShiftClock({ startHour: this.plant.shiftType.startHour, durationMinutes: shiftDurationMinutes });
    this.events = new EventEmitter();
    this.combatRng = createRng(`${seed}:combate`);
    this.miscRng = createRng(`${seed}:varios`);
    this.quiet = new QuietShift(this);
    this.audit = new Audit5s(this);
    this.director = new FailureDirector({
      plant: this.plant,
      mode: this.mode,
      rng: createRng(`${seed}:fallas`),
      durationMinutes: shiftDurationMinutes,
      failureMult: this.difficulty.failureMult,
      risk: id => this.quiet.risk(id),
    });
    this.incidents = new IncidentSystem({ rng: createRng(`${seed}:incidentes`), crowdFactor: this.difficulty.crowdFactor });
    this.production = new ProductionSystem(this.plant.lines);
    // El equipo cambia durante el turno: se trabaja sobre una copia y vuelve a la partida con el parte.
    const profile = tech ?? createTech();
    this.techProfile = { ...profile, gear: normalizeGear(profile.gear, profile.gear ? null : profile.classId) };
    this.findRng = createRng(`${seed}:hallazgos`);
    this.techStats = deriveStats(this.techProfile);
    this.tech = {
      patience: this.techStats.maxPatience,
      maxPatience: this.techStats.maxPatience,
      items: { ...this.techStats.items },
      secondWindUsed: false,
    };
    // Oficio sin gastar: si colapsás queda tirado donde caíste (stain) hasta que lo levantes.
    this.oficio = { pool: this.techProfile.oficio ?? 0, earned: 0, stain: null, pendingDrop: 0, lost: 0 };
    this.stats = {
      failuresSpawned: 0,
      repairs: 0,
      cleanRepairs: 0,
      patches: 0,
      recurrences: 0,
      fights: 0,
      minigames: 0,
      minigamesPerfect: 0,
      helperRepairs: 0,
      interceptions: 0,
      interceptionsWon: 0,
      enemiesConvinced: 0,
      supervisors: 0,
      earlyCollapse: false,
      collapses: 0,
      escapes: 0,
      matesUsed: 0,
      itemsFound: 0,
      minutesBy: { planta: 0, caminando: 0, combate: 0, vestuario: 0 },
    };
    this.lastInterceptAt = -Infinity;
    this.shiftOverEmitted = false;
    this.actionsInProgress = 0;
    // Falla hacia la que va el técnico (el medio oficial no la toma).
    this.playerTargetId = null;
    this.helper = this.techStats.hasHelper ? new HelperSystem(this) : null;
  }

  // ---------- Equipo ----------

  get gear() {
    return this.techProfile.gear;
  }

  // Cambiar lo puesto recalcula al técnico. Los mates y cintas de regalo se dan solo al fichar.
  setGear(gear) {
    this.techProfile = { ...this.techProfile, gear };
    this.techStats = deriveStats(this.techProfile);
    this.tech.maxPatience = this.techStats.maxPatience;
    this.tech.patience = Math.min(this.tech.patience, this.tech.maxPatience);
    this.events.emit('gearChanged', gear);
  }

  useItem(id) {
    const result = consume(this.gear, id);
    if (result.ok) this.setGear(result.gear);
    return result.ok;
  }

  // Al reparar bien, zafar o convencer al Jefe a veces aparece algo.
  tryFind(source) {
    const chance = gearBalance.findChance[source] + this.techStats.findBonus;
    if (!this.findRng.chance(chance)) return null;
    const id = drawItem(this.gear, this.findRng, this.day);
    if (!id) return null;
    const { gear, stored } = receive(this.gear, id);
    this.setGear(gear);
    this.stats.itemsFound++;
    this.events.emit('itemFound', { id, stored, source });
    return id;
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
          this.tech.patience + techBalance.patienceRegenPerMinute * this.techStats.regenMult * step,
        );
      }
      this.clock.advance(step);
      remaining -= step;
      this.spawnDueFailures(result);
      this.updateCrowds(result);
      this.helper?.update(step);
    }
    this.notifyShiftOver();
    return result;
  }

  // El parte debe ver los efectos y premios de la acción que termina con la sirena.
  settleAction(action) {
    this.actionsInProgress++;
    try {
      return action();
    } finally {
      this.actionsInProgress--;
      this.notifyShiftOver();
    }
  }

  notifyShiftOver() {
    if (!this.actionsInProgress && this.isOver && !this.shiftOverEmitted) {
      this.shiftOverEmitted = true;
      this.events.emit('shiftOver', this);
    }
  }

  spawnDueFailures(result) {
    for (const due of this.director.collectDue(this.isOver ? this.now - 1e-9 : this.now)) {
      let machine = null;
      if (due.machineId && this.incidents.isMachineFree(due.machineId)) {
        machine = this.plant.machineById.get(due.machineId);
      } else if (!due.recurrence) {
        machine = this.director.pickMachine(
          (machineId) => this.incidents.isMachineFree(machineId),
          (lineId) => this.lineState(lineId),
        );
      }
      if (!machine) {
        if (due.recurrence) this.director.scheduleRecurrence(due.machineId, due.failureId, this.now + 15, due.moduleIndex);
        continue;
      }
      const spec = this.director.buildSpec(machine, due.failureId ?? null, due.moduleIndex ?? null, due.causeId ?? null);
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
      const change = this.incidents.updateCrowd(incident, this.isOver ? this.now - 1e-9 : this.now);
      if (change.escalated) {
        result.escalated.push(incident);
        this.events.emit('incidentEscalated', incident);
      }
      if (change.joined.length) result.joined.push({ incident, archetypeIds: change.joined });
    }
  }

  resolveIncident(incident, { patched = false, byHelper = false } = {}) {
    if (!incident || this.incidents.byId(incident.id) !== incident || this.shiftOverEmitted) return false;
    this.incidents.resolve(incident, this.now, { patched });
    this.stats.repairs++;
    if (byHelper) this.stats.helperRepairs++;
    if (this.playerTargetId === incident.id) this.playerTargetId = null;
    const reward = progressionBalance.oficio;
    const oficio = reward.repairBase + reward.repairPerDifficulty * (incident.difficulty ?? 1) + (patched ? 0 : reward.cleanBonus);
    this.earnOficio(Math.round(oficio * (byHelper ? helperBalance.oficioShare : 1)), byHelper ? 'medio oficial' : 'reparación');
    if (patched) {
      this.stats.patches++;
      if (this.miscRng.chance(failureBalance.patchRecurrenceChance * this.techStats.recurrenceMult)) {
        const [minDelay, maxDelay] = failureBalance.patchRecurrenceRange;
        this.director.scheduleRecurrence(incident.machineId, incident.failureId, this.now + this.miscRng.range(minDelay, maxDelay), incident.moduleIndex);
      }
    } else {
      this.stats.cleanRepairs++;
      if (!byHelper) this.tryFind('repair');
    }
    this.events.emit('incidentResolved', incident);
    return true;
  }

  registerConvinced(incident, archetypeId) {
    this.stats.enemiesConvinced++;
    if (archetypeId === 'supervisor') this.stats.supervisors++;
    if (archetypeId === 'jefe') this.tryFind('jefe');
    this.earnOficio(progressionBalance.oficio.convinced, 'convencido');
    if (incident) this.incidents.markConvinced(incident, archetypeId);
  }

  applyCollapse() {
    this.stats.collapses++;
    if (this.now < 30) this.stats.earlyCollapse = true;
    this.dropOficio();
    this.advanceMinutes(Math.round(techBalance.collapsePenaltyMinutes * this.techStats.collapseMult), 'vestuario');
    this.tech.patience = this.techStats.freshStart ? this.tech.maxPatience : Math.min(this.tech.maxPatience, techBalance.patienceAfterCollapse);
  }

  // ---------- Oficio ----------

  earnOficio(amount, reason) {
    if (amount <= 0) return;
    amount = Math.round(amount * this.techStats.oficioMult);
    this.oficio.pool += amount;
    this.oficio.earned += amount;
    this.events.emit('oficioEarned', { amount, reason });
  }

  // Al colapsar se cae todo el oficio sin gastar; si había otro tirado, se pierde.
  dropOficio() {
    if (this.oficio.stain) {
      this.oficio.lost += this.oficio.stain.amount;
      this.oficio.stain = null;
    }
    this.oficio.pendingDrop += this.oficio.pool;
    this.oficio.pool = 0;
  }

  // La escena ubica el oficio caído donde estaba el técnico.
  placeOficioStain(point) {
    if (this.oficio.pendingDrop <= 0) return null;
    this.oficio.stain = { amount: this.oficio.pendingDrop, x: point.x, y: point.y };
    this.oficio.pendingDrop = 0;
    this.events.emit('oficioDropped', this.oficio.stain);
    return this.oficio.stain;
  }

  recoverOficioStain() {
    const stain = this.oficio.stain;
    if (!stain) return 0;
    this.oficio.stain = null;
    this.oficio.pool += stain.amount;
    this.events.emit('oficioRecovered', stain);
    return stain.amount;
  }

  // Lo que no se levantó antes de la sirena se pierde.
  get oficioSummary() {
    const unrecovered = (this.oficio.stain?.amount ?? 0) + this.oficio.pendingDrop;
    return { pool: this.oficio.pool, earned: this.oficio.earned, lost: this.oficio.lost + unrecovered };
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
