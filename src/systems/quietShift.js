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
    this.orderRng = createRng(session.seed + ':pedidos');
    this.orders = 0;
    this.order = null;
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
    return this.protectedUntil.get(id) > this.session.now ? 0.3 : 1;
  }

  inspect(machine, correct) {
    if (!this.canInspect(machine) || correct !== true) return false;
    this.protectedUntil.set(machine.id, this.session.now + 150);
    this.session.earnOficio(10, 'preventivo');
    return true;
  }

  // La secuencia se mantiene al cerrar el panel. No altera los envíos ni el RNG de fallas.
  nextOrder() {
    if (!this.available) return null;
    if (!this.order) {
      const choices = this.orderRng.shuffle(this.session.plant.lines.map(l => l.id)).slice(0, 4);
      const sequence = [];
      while (sequence.length < Math.min(6, 3 + this.orders)) {
        sequence.push(this.orderRng.pick(choices.filter(id => id !== sequence.at(-1))));
      }
      this.order = { choices, sequence, index: 0 };
    }
    return this.order;
  }

  loadBox(order, id) {
    if (!this.available || !order || order !== this.order || !order.choices.includes(id)) return null;
    if (order.sequence[order.index] !== id) {
      order.index = 0;
      return { correct: false };
    }
    if (++order.index < order.sequence.length) return { correct: true, done: false };
    this.order = null;
    const reward = ++this.orders <= 2 ? 5 : 0;
    if (reward) this.session.earnOficio(reward, 'pedido de guardia');
    return { correct: true, done: true, reward };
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
