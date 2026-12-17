import { readJson, writeJson } from '../core/storage.js';
import { dispatchSummary } from './dispatch.js';

const key = 'kts.medals.v1';
const totals = ['pallets', 'clean', 'supervisors'];
const definitions = [
  ['shift', 'Recién fichado', 'Completá el primer turno.'],
  ['clean', 'Manos de oro', 'Hacé 10 reparaciones limpias.', 10],
  ['running', 'Que no pare la planta', 'Terminá con todas las líneas andando.'],
  ['tape', 'Sin cinta aisladora', 'Terminá sin usar cinta.'],
  ['first', 'Sale el primero', 'Despachá un pallet.'],
  ['pallets', 'Expedición colapsada', 'Despachá 100 pallets.', 100],
  ['plan', 'Hoy se cobra premio', 'Superá el 105 % del plan.'],
  ['supervisors', '¿Ya está?', 'Convencé a 20 supervisores.', 20, true],
  ['mate', 'El mate es mi combustible', 'Agotá los mates del turno.', 1, true],
  ['early', 'No era mi turno', 'Colapsá antes del minuto 30.', 1, true],
  ['prev', 'Antes de que pare', 'Completá tu primera inspección.'],
  ['team', 'Buena onda', 'Ganá la confianza de tres sectores en un turno.'],
  ['share', 'De mano en mano', 'Compartí un mate en el taller.'],
  ['fired', 'RR. HH. quiere hablar con vos', 'Conseguí tu primer despido.', 1, true],
];

function readProgress() {
  const raw = readJson(key, {});
  const data = { dates: {} };
  for (const id of totals) data[id] = Number.isSafeInteger(raw?.[id]) && raw[id] > 0 ? raw[id] : 0;
  for (const [id] of definitions) {
    const date = raw?.dates?.[id];
    if (typeof date === 'string' && /^\d{4}-\d\d-\d\d$/.test(date)) data.dates[id] = date;
  }
  return data;
}

export class MedalBook {
  constructor(session) {
    this.session = session;
    this.data = readProgress();
    this.previous = { pallets: 0, clean: 0, supervisors: 0 };
    this.initialTape = session.tech.items.cinta;
    this.earned = [];
    this.saved = true;
    this.ignored = {};
  }

  update(pallets, report = null, fired = false) {
    const { stats, tech } = this.session;
    const current = { pallets, clean: stats.cleanRepairs, supervisors: stats.supervisors };
    let changed = false;
    for (const id of totals) {
      const diff = current[id] - this.previous[id];
      if (diff <= 0) continue;
      this.data[id] += diff;
      this.previous[id] = current[id];
      changed = true;
    }
    const conditions = {
      prev: this.session.quiet.protectedUntil.size > 0, team: this.session.quiet.trust.size >= 3, share: this.session.quiet.shared,
      shift: !!report, running: !!report && report.totals.running === report.lines.length,
      tape: !!report && tech.items.cinta === this.initialTape,
      first: this.data.pallets > 0, plan: report?.totals.compliance > 1.05,
      mate: stats.matesUsed > 0 && tech.items.mate === 0, early: stats.earlyCollapse, fired,
    };
    const unlocked = [];
    for (const [id, name, , goal] of definitions) {
      if (this.ignored[id] || this.data.dates[id] || !(conditions[id] ?? (this.data[id] >= goal))) continue;
      this.data.dates[id] = new Date().toISOString().slice(0, 10);
      unlocked.push(name);
    }
    this.earned.push(...unlocked);
    if (changed || unlocked.length) this.save();
    return unlocked;
  }

  save() {
    writeJson(key, this.data);
    this.saved = JSON.stringify(readJson(key, null)) === JSON.stringify(this.data);
  }

  reset() {
    this.data = { dates: {}, pallets: 0, clean: 0, supervisors: 0 };
    this.earned = [];
    this.ignored = { prev: this.session.quiet.protectedUntil.size > 0, team: this.session.quiet.trust.size >= 3, share: this.session.quiet.shared, early: this.session.stats.earlyCollapse, mate: this.session.tech.items.mate === 0 };
    this.save();
  }

  snapshot() {
    const { session, data } = this;
    const shipment = dispatchSummary(session.plant.lines.map(line => session.production.lineEntry(line.id)), session.isOver ? Infinity : this.previous.pallets);
    const target = session.plant.lines.length * 15;
    const goals = [
      ['Despachá ' + target + ' pallets', shipment.pallets, target],
      ['Hacé dos reparaciones limpias', session.stats.cleanRepairs, 2],
      ['Terminá sin colapsar', Number(session.isOver && !session.stats.collapses), 1],
    ].map(([label, value, goal]) => ({ label, value, goal, done: value >= goal }));
    const medals = definitions.map(([id, name, hint, goal, secret]) => {
      const date = data.dates[id];
      if (!date && secret) return { name: 'Medalla secreta', hint: '???' };
      return { name, date, hint: !date && goal > 1 ? hint + ' ' + data[id] + '/' + goal : hint };
    });
    return { goals, medals, shipment, saved: this.saved, earned: [...this.earned] };
  }
}
