// Incidentes activos: una falla en una máquina, con su avance de reparación y la
// gente que se va amontonando alrededor mientras la línea está parada.
import { crowdBalance, failureBalance } from '../config/balance.js';
import { enemyArchetypes } from '../data/enemies.js';

const rankOf = (archetypeId) => enemyArchetypes[archetypeId]?.rank ?? 0;

export class IncidentSystem {
  constructor({ rng, crowdFactor = 1 }) {
    this.rng = rng;
    this.crowdFactor = crowdFactor;
    this.active = [];
    this.resolved = [];
    this.nextId = 1;
  }

  isMachineFree(machineId) {
    return !this.active.some((incident) => incident.machineId === machineId);
  }

  byMachine(machineId) {
    return this.active.find((incident) => incident.machineId === machineId) ?? null;
  }

  byId(incidentId) {
    return this.active.find((incident) => incident.id === incidentId) ?? null;
  }

  create(machine, spec, now) {
    const culprits = [...new Set(spec.culprits)];
    const specialistOptions = ['calidad', 'seguridad'].filter((id) => !culprits.includes(id));
    const incident = {
      id: this.nextId++,
      machineId: machine.id,
      moduleIndex: spec.moduleIndex ?? 0,
      stage: machine.stage,
      lineIds: [...machine.lineIds],
      failureId: spec.failure.id,
      name: spec.failure.name,
      domain: spec.failure.domain ?? 'mecanica',
      difficulty: spec.failure.difficulty,
      causeId: spec.causeId,
      causeText: spec.causeText,
      required: spec.required,
      progress: 0,
      spawnedAt: now,
      broken: false,
      crowd: culprits,
      convinced: [],
      specialist: this.rng.pick(specialistOptions),
      recurrence: Boolean(spec.recurrence),
      patched: false,
      resolvedAt: null,
    };
    this.active.push(incident);
    return incident;
  }

  // Suma gente según el tiempo de parada y escala a ROTA. Devuelve qué cambió.
  updateCrowd(incident, now) {
    // crowdFactor < 1 hace que la gente llegue antes (días avanzados de la partida).
    const downtime = (now - incident.spawnedAt) / this.crowdFactor;
    const joined = [];
    let escalated = false;
    if (!incident.broken && downtime >= crowdBalance.brokenAt) {
      incident.broken = true;
      incident.required = Math.round(incident.required * failureBalance.brokenRepairMult);
      escalated = true;
    }
    const wanted = [];
    if (downtime >= crowdBalance.supervisorAt) wanted.push('supervisor');
    if (downtime >= crowdBalance.specialistAt) wanted.push(incident.specialist);
    if (incident.broken) wanted.push('jefe');
    for (const archetypeId of wanted) {
      if (this.addToCrowd(incident, archetypeId)) joined.push(archetypeId);
    }
    return { joined, escalated };
  }

  addToCrowd(incident, archetypeId) {
    if (incident.crowd.includes(archetypeId) || incident.convinced.includes(archetypeId)) return false;
    incident.crowd.push(archetypeId);
    return true;
  }

  markConvinced(incident, archetypeId) {
    incident.crowd = incident.crowd.filter((id) => id !== archetypeId);
    if (!incident.convinced.includes(archetypeId)) incident.convinced.push(archetypeId);
  }

  isInvolved(incident, archetypeId) {
    return incident.crowd.includes(archetypeId) || incident.convinced.includes(archetypeId);
  }

  // Quiénes pelean: los de mayor jerarquía primero, hasta el máximo de slots.
  fightRoster(incident, maxEnemies = crowdBalance.maxEnemies) {
    return [...incident.crowd]
      .filter((id) => !incident.convinced.includes(id))
      .sort((a, b) => rankOf(b) - rankOf(a))
      .slice(0, maxEnemies);
  }

  resolve(incident, now, { patched }) {
    this.active = this.active.filter((candidate) => candidate !== incident);
    incident.resolvedAt = now;
    incident.patched = patched;
    incident.progress = incident.required;
    this.resolved.push(incident);
  }

  lineState(lineId) {
    const affecting = this.active.filter((incident) => incident.lineIds.includes(lineId));
    if (!affecting.length) return 'running';
    return affecting.some((incident) => incident.broken) ? 'broken' : 'stopped';
  }

  // Orden de prioridad para el panel de alarmas.
  sortedActive() {
    return [...this.active].sort((a, b) => {
      if (a.broken !== b.broken) return a.broken ? -1 : 1;
      if (a.lineIds.length !== b.lineIds.length) return b.lineIds.length - a.lineIds.length;
      return a.spawnedAt - b.spawnedAt;
    });
  }
}
