import { createRng } from '../core/rng.js';

import { enemyArchetypes } from '../data/enemies.js';

export const inspections = {
  vibracion: 'Vibración',
  termografia: 'Termografía',
  lubricacion: 'Lubricación',
  sensores: 'Sensores',
};

const station = { silos: 'sensores', amasado: 'vibracion', horno: 'termografia',
  encremado: 'lubricacion', enfriado: 'vibracion', envasado: 'sensores', empaque: 'lubricacion' };

export class QuietShift {
  constructor(session) {
    this.session = session;
    this.rng = createRng(session.seed + ':guardia');
    this.protectedUntil = new Map();
    this.trust = new Set();
    this.mates = 0;
    this.shared = false;
    this.supervisorVisited = false;
  }

  get available() {
    return !this.session.isOver && this.session.incidents.active.length === 0;
  }

  type(machine) { return station[machine.stage]; }

  canInspect(machine) {
    return !!machine && !!this.type(machine) && this.available && this.protectedUntil.size < 4 &&
      this.session.plant.machineById.get(machine.id) === machine && !this.protectedUntil.has(machine.id);
  }

  risk(id) {
    return this.protectedUntil.get(id) > this.session.now ? 0.45 : 1;
  }

  inspect(machine, correct) {
    if (!this.canInspect(machine) || correct !== true) return false;
    this.protectedUntil.set(machine.id, this.session.now + 90);
    this.session.earnOficio(10, 'preventivo');
    return true;
  }

  validRole(role) {
    return typeof role === 'string' && (role === 'helper' ? !!this.session.helper : Object.hasOwn(enemyArchetypes, role));
  }

  talk(role) {
    if (!this.available || !this.validRole(role) || this.trust.has(role)) return false;
    this.trust.add(role);
    return true;
  }

  drink(quality, role = null) {
    const { tech, stats } = this.session;
    if (!this.available || !tech.items.mate || this.mates >= 2) return null;
    if (typeof quality !== 'boolean' || (role !== null && !this.validRole(role))) return null;
    this.mates++;
    tech.items.mate--;
    stats.matesUsed++;
    const before = tech.patience;
    tech.patience = Math.min(tech.maxPatience, before + (quality ? 25 : 7));
    if (role) {
      this.talk(role);
      this.shared = true;
    }
    const visit = !this.supervisorVisited && !this.trust.has('supervisor') && this.rng.chance(0.3);
    if (visit) this.supervisorVisited = true;
    return { visit, healed: Math.round(tech.patience - before) };
  }
}
