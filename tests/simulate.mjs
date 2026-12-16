// Simulación headless de turnos completos con bots. Valida invariantes de la
// lógica y muestra números de balance. Uso: node tests/simulate.mjs [turnos]
import { ShiftSession } from '../src/systems/shiftSession.js';
import { CombatSystem } from '../src/systems/combatSystem.js';
import { computeLayout } from '../src/systems/plantLayout.js';
import { planRoute, routeLength } from '../src/systems/routePlanner.js';
import { techBalance, shiftDurationMinutes } from '../src/config/balance.js';
import { wandererPool } from '../src/data/enemies.js';

const shiftsPerConfig = Number(process.argv[2] ?? 40);
const realSecondsPerRound = 4.5;
const realSecondsPerFightOverhead = 4;

function assert(condition, message) {
  if (!condition) throw new Error(`INVARIANTE ROTO: ${message}`);
}

const bots = {
  // Juega "bien": usa habilidades solo cuando el amontonamiento lo justifica.
  estratega(combat) {
    if (combat.mustSkipTurn) return { actionId: null };
    const can = (id) => combat.getActionAvailability(id).enabled;
    const present = combat.presentEnemies();
    const find = (...ids) => present.find((enemy) => ids.includes(enemy.archetypeId));
    if (combat.session.tech.patience < 35 && can('mate')) return { actionId: 'mate' };
    if (!combat.hasRepair) {
      const target = present[0];
      if (target && target.hp > 30) return { actionId: 'huir' };
      return { actionId: 'explicar', targetSlot: target?.slot ?? null };
    }
    const remaining = combat.incident.required - combat.incident.progress;
    const jefe = find('jefe');
    if (jefe && remaining > 40 && can('facturas')) return { actionId: 'facturas', targetSlot: jefe.slot };
    if (find('operario', 'pasante') && remaining > 45 && can('candadoLoto')) return { actionId: 'candadoLoto' };
    const supervisor = find('supervisor', 'jefe');
    if (supervisor && remaining > 50 && can('pedirOt')) return { actionId: 'pedirOt', targetSlot: supervisor.slot };
    if (present.length >= 2 && remaining > 40 && can('mirada')) return { actionId: 'mirada' };
    if (can('reparar')) return { actionId: 'reparar' };
    if (present.length && can('explicar')) return { actionId: 'explicar', targetSlot: present[0].slot };
    return { actionId: 'huir' };
  },
  // Juega "a lo bruto": repara siempre, toma mate si se cae.
  bruto(combat) {
    if (combat.mustSkipTurn) return { actionId: null };
    const can = (id) => combat.getActionAvailability(id).enabled;
    if (combat.session.tech.patience < 30 && can('mate')) return { actionId: 'mate' };
    if (!combat.hasRepair) return { actionId: 'explicar', targetSlot: combat.presentEnemies()[0]?.slot ?? null };
    if (can('reparar')) return { actionId: 'reparar' };
    const present = combat.presentEnemies();
    if (present.length && can('explicar')) return { actionId: 'explicar', targetSlot: present[0].slot };
    return { actionId: 'huir' };
  },
};

function checkCombatInvariants(combat) {
  const tech = combat.session.tech;
  assert(tech.patience >= 0 && tech.patience <= tech.maxPatience, `paciencia fuera de rango: ${tech.patience}`);
  assert(combat.player.focus >= 0 && combat.player.focus <= techBalance.maxFocus, `foco fuera de rango: ${combat.player.focus}`);
  for (const enemy of combat.slots) {
    if (enemy) assert(enemy.hp >= 0 && enemy.hp <= enemy.maxHp, `hp enemigo fuera de rango: ${enemy.hp}`);
  }
  if (combat.incident) {
    const { progress, required } = combat.incident;
    assert(progress >= 0 && progress <= required, `reparación fuera de rango: ${progress}/${required}`);
  }
  for (const [item, count] of Object.entries(tech.items)) assert(count >= 0, `item negativo: ${item}`);
}

function runCombat(combat, bot) {
  const events = combat.begin();
  let rounds = 0;
  while (!combat.outcome) {
    const { actionId, targetSlot } = bot(combat);
    const turnEvents = combat.takeTurn(actionId, targetSlot ?? null);
    assert(!turnEvents.some((event) => event.type === 'invalid'), `el bot eligió algo inválido: ${actionId}`);
    events.push(...turnEvents);
    rounds++;
    assert(rounds <= 60, 'combate sin fin');
    checkCombatInvariants(combat);
  }
  assert(events.filter((event) => event.type === 'end').length === 1, 'el combate debe emitir un único evento end');
  return { rounds, outcome: combat.outcome, minutes: combat.minutesSpent, intercept: combat.isIntercept };
}

function simulateShift(seed, modeId, botName) {
  const bot = bots[botName];
  const session = new ShiftSession({ seed, modeId });
  const layout = computeLayout(session.plant);
  const rate = session.minutesPerRealSecond;
  let position = { ...layout.taller.servicePoint };
  let overworldSeconds = 0;
  const fights = [];
  let guard = 0;

  while (!session.isOver) {
    assert(guard++ < 200000, 'loop de turno sin fin');
    const target = session.incidents.sortedActive()[0];
    if (!target) {
      session.advanceMinutes(rate, 'planta');
      overworldSeconds += 1;
      continue;
    }
    const servicePoint = layout.machines.get(target.machineId).servicePoint;
    const route = planRoute(position, servicePoint, layout);
    const walkMinutes = routeLength(position, route) / techBalance.speedPxPerGameMinute;
    session.advanceMinutes(walkMinutes, 'caminando');
    overworldSeconds += walkMinutes / rate;
    position = { ...servicePoint };
    if (session.isOver) break;

    if (session.canIntercept() && session.miscRng.chance(0.25)) {
      const archetypeId = session.miscRng.weighted(wandererPool, (entry) => entry.weight).archetypeId;
      const interception = new CombatSystem({ session, interceptArchetypeId: archetypeId });
      fights.push(runCombat(interception, bot));
      if (interception.outcome === 'collapsed') {
        position = { ...layout.taller.servicePoint };
        continue;
      }
      if (session.isOver) break;
    }

    const combat = new CombatSystem({ session, incident: target });
    fights.push(runCombat(combat, bot));
    if (combat.outcome === 'collapsed') position = { ...layout.taller.servicePoint };
  }

  const report = session.buildReport();
  assert(Math.abs(session.now - shiftDurationMinutes) < 1e-6, `el turno terminó en ${session.now}`);
  assert(Number.isFinite(report.score) && report.score >= 0, 'puntaje inválido');
  assert(report.totals.produced >= 0 && report.totals.produced <= report.totals.plan / 0.85 + 1, 'producción imposible');
  const minutesTotal = Object.values(report.stats.minutesBy).reduce((sum, value) => sum + value, 0);
  assert(Math.abs(minutesTotal - shiftDurationMinutes) < 1e-3, `minutos por actividad no suman 480 (${minutesTotal})`);
  for (const line of report.lines) {
    assert(line.downtime >= 0 && line.downtime <= shiftDurationMinutes + 1, `downtime inválido ${line.id}`);
  }
  const combatSeconds = fights.reduce((sum, fight) => sum + fight.rounds * realSecondsPerRound + realSecondsPerFightOverhead, 0);
  return { report, fights, realMinutes: (overworldSeconds + combatSeconds) / 60, lineCount: session.plant.lines.length };
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function summarize(modeId, botName) {
  const results = [];
  for (let index = 0; index < shiftsPerConfig; index++) results.push(simulateShift(`TEST${index}`, modeId, botName));
  const fights = results.flatMap((result) => result.fights);
  const repairFights = fights.filter((fight) => !fight.intercept);
  const ranks = {};
  for (const result of results) ranks[result.report.rank.id] = (ranks[result.report.rank.id] ?? 0) + 1;
  const outcomes = {};
  for (const fight of fights) outcomes[fight.outcome] = (outcomes[fight.outcome] ?? 0) + 1;
  console.log(`\n=== ${modeId.toUpperCase()} · bot ${botName} · ${results.length} turnos ===`);
  console.log(`líneas prom.            ${average(results.map((r) => r.lineCount)).toFixed(1)}`);
  console.log(`fallas por turno        ${average(results.map((r) => r.report.incidents.total)).toFixed(1)}`);
  console.log(`reparadas / pendientes  ${average(results.map((r) => r.report.incidents.repaired)).toFixed(1)} / ${average(results.map((r) => r.report.incidents.pending)).toFixed(1)}`);
  console.log(`colapsos por turno      ${average(results.map((r) => r.report.stats.collapses)).toFixed(2)}`);
  console.log(`rondas por reparación   ${average(repairFights.map((f) => f.rounds)).toFixed(1)}  (min. de juego ${average(repairFights.map((f) => f.minutes)).toFixed(1)})`);
  console.log(`resultados de combate   ${JSON.stringify(outcomes)}`);
  console.log(`cumplimiento prom.      ${(average(results.map((r) => r.report.totals.compliance)) * 100).toFixed(1)}%`);
  console.log(`puntaje prom.           ${Math.round(average(results.map((r) => r.report.score)))}`);
  console.log(`rangos                  ${JSON.stringify(ranks)}`);
  console.log(`duración real estimada  ${average(results.map((r) => r.realMinutes)).toFixed(1)} min`);
}

for (const modeId of ['completo', 'expres']) {
  for (const botName of Object.keys(bots)) summarize(modeId, botName);
}
console.log('\nOK: todas las invariantes se cumplieron.');
