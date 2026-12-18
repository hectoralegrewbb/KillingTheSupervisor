// Medio oficial (ventaja del árbol): un ayudante que atiende solo fallas simples
// (dificultad 1-2, no rotas, nada de papeles). Camina más lento que vos, tarda
// más, a veces deja parches, si hay gente alrededor lo retienen charlando y después
// de cada arreglo se toma unos mates.
// Lógica pura: la sesión lo avanza en minutos de juego (también durante las
// peleas, porque ahí también corre el reloj del turno).
import { computeLayout, incidentServicePoint } from './plantLayout.js';
import { planRoute } from './routePlanner.js';
import { helperBalance, techBalance } from '../config/balance.js';

export class HelperSystem {
  constructor(session) {
    this.session = session;
    this.layout = computeLayout(session.plant);
    this.position = { ...this.layout.taller.servicePoint };
    this.route = [];
    this.state = 'idle';
    this.incidentId = null;
    this.workTotal = 0;
    this.workRemaining = 0;
    this.breakRemaining = 0;
    this.facing = 1;
    this.speed = techBalance.speedPxPerGameMinute * helperBalance.speedFactor;
  }

  get incident() {
    return this.incidentId ? this.session.incidents.byId(this.incidentId) : null;
  }

  get progress() {
    return this.state === 'working' && this.workTotal > 0 ? 1 - this.workRemaining / this.workTotal : 0;
  }

  isEligible(incident) {
    return Boolean(incident) && !incident.broken && incident.domain !== 'labia' && incident.difficulty <= helperBalance.maxDifficulty;
  }

  canTake(incident) {
    return this.state !== 'break' && this.isEligible(incident) && incident.id !== this.session.playerTargetId && incident.id !== this.incidentId;
  }

  // El jugador lo manda a una falla puntual (botón AYU de la alarma).
  assign(incident) {
    if (!this.canTake(incident)) return false;
    this.start(incident);
    return true;
  }

  // El jugador va él mismo a la falla que tenía el ayudante: se la deja.
  release(incidentId, reason = 'player') {
    if (this.incidentId !== incidentId) return;
    const incident = this.incident;
    this.incidentId = null;
    this.state = 'idle';
    this.route = [];
    this.session.events.emit('helperReleased', { incident, reason });
  }

  start(incident) {
    if (this.incidentId) this.release(this.incidentId, 'reassigned');
    this.incidentId = incident.id;
    this.route = planRoute(this.position, incidentServicePoint(this.layout, incident), this.layout);
    this.state = 'walking';
    this.session.events.emit('helperAssigned', incident);
    if (!this.route.length) this.beginWork(incident);
  }

  beginWork(incident) {
    const crowd = this.session.incidents.fightRoster(incident, 99).filter((archetypeId) => archetypeId !== 'operario').length;
    this.workTotal = helperBalance.minutesByDifficulty[incident.difficulty] + helperBalance.crowdDelayMinutes * crowd;
    this.workRemaining = this.workTotal;
    this.state = 'working';
    this.session.events.emit('helperWorking', { incident, crowd });
  }

  update(minutes) {
    if (this.incidentId) {
      const incident = this.incident;
      if (!incident) {
        // La resolvió el jugador (o se cerró de otra forma): queda libre.
        this.incidentId = null;
        this.state = 'idle';
        this.route = [];
      } else if (incident.broken) {
        this.release(incident.id, 'broken');
      }
    }
    // Después de cada arreglo se toma unos mates antes de agarrar otra.
    if (this.state === 'break') {
      this.breakRemaining -= minutes;
      if (this.breakRemaining > 0) return;
      this.state = 'idle';
    }
    if (this.state === 'idle') {
      const next = this.session.incidents.sortedActive().find((incident) => this.canTake(incident));
      if (!next) return;
      this.start(next);
    }
    if (this.state === 'walking') this.walk(this.speed * minutes);
    else if (this.state === 'working') {
      this.workRemaining -= minutes;
      if (this.workRemaining <= 1e-9) this.finish();
    }
  }

  walk(distance) {
    let left = distance;
    while (left > 0 && this.route.length) {
      const target = this.route[0];
      const dx = target.x - this.position.x;
      const dy = target.y - this.position.y;
      const length = Math.abs(dx) + Math.abs(dy);
      if (dx !== 0) this.facing = Math.sign(dx);
      if (length <= left) {
        this.position = { x: target.x, y: target.y };
        this.route.shift();
        left -= length;
      } else {
        this.position = { x: this.position.x + Math.sign(dx) * Math.min(Math.abs(dx), left), y: this.position.y + (dx === 0 ? Math.sign(dy) * left : 0) };
        left = 0;
      }
    }
    if (!this.route.length && this.incident) this.beginWork(this.incident);
  }

  finish() {
    const incident = this.incident;
    this.incidentId = null;
    this.state = 'break';
    this.breakRemaining = helperBalance.breakMinutes;
    if (!incident) return;
    const patched = this.session.miscRng.chance(helperBalance.patchChance);
    this.session.resolveIncident(incident, { patched, byHelper: true });
    this.session.events.emit('helperDone', { incident, patched });
  }
}
