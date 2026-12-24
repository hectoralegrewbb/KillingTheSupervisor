// Simulación headless con bots. Valida invariantes de la lógica y muestra números de balance.
// Uso: node tests/simulate.mjs [turnos]      → turnos sueltos (día 1)
//      node tests/simulate.mjs runs [partidas] → partidas completas hasta que te despiden
import { ShiftSession } from '../src/systems/shiftSession.js';
import { CombatSystem } from '../src/systems/combatSystem.js';
import { computeLayout, incidentServicePoint, moduleServicePoint } from '../src/systems/plantLayout.js';
import { planRoute, routeLength } from '../src/systems/routePlanner.js';
import { techBalance, shiftDurationMinutes, progressionBalance, minigameBalance } from '../src/config/balance.js';
import { createTech, spendGreedy, totalLevel } from '../src/systems/techProfile.js';
import { gear as gearCatalog } from '../src/data/gear.js';
import * as bag from '../src/systems/gearBag.js';
import { classOrder } from '../src/data/techClasses.js';
import { resolutionFor, applyMinigameResult, buildSteps, pressureRoster } from '../src/systems/minigameRules.js';
import { createRng } from '../src/core/rng.js';
import { wandererPool } from '../src/data/enemies.js';
import { computeGameSize } from '../src/ui/screen.js';
import { computePlantScreen } from '../src/scenes/plantScreenLayout.js';
import { combatViewport, computeCombatLayout } from '../src/scenes/combatLayout.js';

const realSecondsPerRound = 4.5;
const realSecondsPerFightOverhead = 4;

function assert(condition, message) {
  if (!condition) throw new Error(`INVARIANTE ROTO: ${message}`);
}

const withGear = !process.argv.includes('sin-equipo');

// Se pone lo que encuentra, junta lo perdido y compra si le sobra oficio.
function dressUp(tech, day) {
  let current = { ...tech, gear: bag.openShop(tech.gear, day) };
  const wear = () => {
    for (let i = current.gear.pocket.length - 1; i >= 0; i--) {
      if (current.gear.equipped.includes(null)) current = { ...current, gear: bag.equip(current.gear, i).gear };
    }
  };
  wear();
  while (current.gear.lost.length && bag.pocketRoom(current.gear) > 0) current = { ...current, gear: bag.recover(current.gear, 0).gear };
  wear();
  current.gear.shop.items.forEach((entry, index) => {
    const useful = gearCatalog[entry.id].kind === 'use' || current.gear.equipped.includes(null);
    if (useful && current.oficio > 2 * bag.priceOf(entry.id)) current = bag.buyItem(current, index).tech;
  });
  wear();
  return { ...current, gear: { ...current.gear, lost: [] } };
}

const bots = {
  // Juega "bien": usa habilidades solo cuando el amontonamiento lo justifica.
  estratega(combat) {
    if (combat.mustSkipTurn) return { actionId: null };
    const can = (id) => combat.getActionAvailability(id).enabled;
    const present = combat.presentEnemies();
    const find = (...ids) => present.find((enemy) => ids.includes(enemy.archetypeId));
    const pocket = combat.session.gear.pocket;
    if (combat.session.tech.patience < 45 && pocket.includes('te') && can('te')) return { actionId: 'te' };
    if (combat.session.tech.patience < 45 && can('alfajor')) return { actionId: 'alfajor' };
    if (combat.hasRepair && can('aflojatodo')) return { actionId: 'aflojatodo' };
    if (present.length >= 2 && can('milanesa')) return { actionId: 'milanesa' };
    if (combat.session.tech.patience < 35 && can('mate')) return { actionId: 'mate' };
    if (!combat.hasRepair) {
      const target = present[0];
      if (target && target.hp > 30) return { actionId: 'huir' };
      return { actionId: 'explicar', targetSlot: target?.slot ?? null };
    }
    const remaining = combat.incident.required - combat.incident.progress;
    // Combate con respuesta: si alguien tiene la suya a mano, se la da.
    const asker = present.find((enemy) => enemy.archetype.answer && enemy.hp > enemy.maxHp * 0.25 && can(enemy.archetype.answer.action));
    if (asker && remaining > 30) return { actionId: asker.archetype.answer.action, targetSlot: asker.slot };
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

function checkLayoutInvariants(plant, layout) {
  const { world } = layout;
  const inside = (point) => point.x >= world.x && point.x <= world.x + world.width && point.y >= world.y && point.y <= world.y + world.height;
  const start = layout.taller.servicePoint;
  for (const machine of plant.machines) {
    for (let moduleIndex = 0; moduleIndex < machine.modules; moduleIndex++) {
      const target = moduleServicePoint(layout, machine.id, moduleIndex);
      assert(inside(target), `punto de servicio fuera del mundo: ${machine.id}[${moduleIndex}]`);
      const route = planRoute(start, target, layout);
      const end = route.length ? route[route.length - 1] : start;
      assert(end.x === target.x && end.y === target.y, `ruta que no llega: ${machine.id}[${moduleIndex}]`);
      let previous = start;
      for (const point of route) {
        assert(point.x === previous.x || point.y === previous.y, `tramo diagonal hacia ${machine.id}`);
        previous = point;
      }
    }
  }
  for (const line of plant.lines) {
    assert(line.lengthTiles === line.segments.reduce((sum, segment) => sum + segment.tiles, 0), `largo de línea inconsistente ${line.id}`);
  }
}

function simulateShift(seed, modeId, botName, day = 1, tech = null) {
  const bot = bots[botName];
  const session = new ShiftSession({ seed, modeId, day, tech });
  const layout = computeLayout(session.plant);
  checkLayoutInvariants(session.plant, layout);
  const rate = session.minutesPerRealSecond;
  let position = { ...layout.taller.servicePoint };
  let overworldSeconds = 0;
  const fights = [];
  const minigameRng = createRng(`${seed}:bot-minijuegos`);
  let minigames = 0;
  let guard = 0;

  while (!session.isOver) {
    assert(guard++ < 200000, 'loop de turno sin fin');
    // El bot no le saca la falla al medio oficial (si lo tiene).
    const active = session.incidents.sortedActive();
    const target = active.find((incident) => incident.id !== session.helper?.incidentId) ?? active[0];
    if (target) {
      session.playerTargetId = target.id;
      if (session.helper?.incidentId === target.id) session.helper.release(target.id);
    }
    if (!target) {
      // Una de cada dos auditorías sale bien.
      if (withGear && session.now > 60 && !session.audit.outcome) {
        const passes = minigameRng.chance(0.5);
        for (let step = session.audit.step(); step; step = session.audit.step()) {
          session.audit.answer(step, passes ? { limpiar: true, sostener: true }[step.id] ?? step.answer : null);
        }
      }
      session.advanceMinutes(rate, 'planta');
      overworldSeconds += 1;
      continue;
    }
    const servicePoint = incidentServicePoint(layout, target);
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

    // Desgaste → minijuego: el bot saca un puntaje entre 0,45 y 1 (mejor con más nivel).
    if (resolutionFor(target) === 'minigame') {
      const skill = session.techStats.repairMult[target.domain] ?? 1;
      const score = Math.min(1, minigameRng.range(0.45, 0.95) * skill);
      // Fases de presión: ~1,5 golpes por persona que se juntó.
      for (const archetypeId of pressureRoster(session, target)) {
        session.tech.patience = Math.max(0, session.tech.patience - Math.round(1.5 * minigameBalance.hitDamage[archetypeId]));
      }
      if (session.tech.patience <= 0) {
        session.applyCollapse();
        position = { ...layout.taller.servicePoint };
        continue;
      }
      const result = applyMinigameResult(session, target, score);
      assert(['repaired', 'shiftOver'].includes(result.outcome), 'resultado de minijuego inválido');
      minigames++;
      continue;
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
  return {
    report,
    fights,
    minigames,
    realMinutes: (overworldSeconds + combatSeconds + minigames * 25) / 60,
    lineCount: session.plant.lines.length,
    worldSize: [layout.world.width, layout.world.height],
    walkMinutes: report.stats.minutesBy.caminando,
  };
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function summarize(modeId, botName, shiftsPerConfig) {
  const results = [];
  for (let index = 0; index < shiftsPerConfig; index++) results.push(simulateShift(`TEST${index}`, modeId, botName));
  const fights = results.flatMap((result) => result.fights);
  const repairFights = fights.filter((fight) => !fight.intercept);
  const ranks = {};
  for (const result of results) ranks[result.report.rank.id] = (ranks[result.report.rank.id] ?? 0) + 1;
  const outcomes = {};
  for (const fight of fights) outcomes[fight.outcome] = (outcomes[fight.outcome] ?? 0) + 1;
  console.log(`\n=== ${modeId.toUpperCase()} · bot ${botName} · ${results.length} turnos ===`);
  console.log(`líneas prom. (rango)    ${average(results.map((r) => r.lineCount)).toFixed(1)} (${Math.min(...results.map((r) => r.lineCount))}-${Math.max(...results.map((r) => r.lineCount))})`);
  console.log(`mundo prom. px          ${Math.round(average(results.map((r) => r.worldSize[0])))} x ${Math.round(average(results.map((r) => r.worldSize[1])))} (máx ${Math.max(...results.map((r) => r.worldSize[0]))} x ${Math.max(...results.map((r) => r.worldSize[1]))})`);
  console.log(`min. caminando/turno    ${average(results.map((r) => r.walkMinutes)).toFixed(0)}`);
  console.log(`fallas por turno        ${average(results.map((r) => r.report.incidents.total)).toFixed(1)}`);
  console.log(`reparadas / pendientes  ${average(results.map((r) => r.report.incidents.repaired)).toFixed(1)} / ${average(results.map((r) => r.report.incidents.pending)).toFixed(1)}`);
  console.log(`colapsos por turno      ${average(results.map((r) => r.report.stats.collapses)).toFixed(2)}`);
  console.log(`rondas por reparación   ${average(repairFights.map((f) => f.rounds)).toFixed(1)}  (min. de juego ${average(repairFights.map((f) => f.minutes)).toFixed(1)})`);
  console.log(`resultados de combate   ${JSON.stringify(outcomes)}`);
  console.log(`minijuegos por turno    ${average(results.map((r) => r.minigames)).toFixed(1)} (perfectos ${average(results.map((r) => r.report.stats.minigamesPerfect)).toFixed(1)})`);
  console.log(`arreglos del ayudante   ${average(results.map((r) => r.report.stats.helperRepairs)).toFixed(1)}`);
  console.log(`cumplimiento prom.      ${(average(results.map((r) => r.report.totals.compliance)) * 100).toFixed(1)}%`);
  console.log(`puntaje prom.           ${Math.round(average(results.map((r) => r.report.score)))}`);
  console.log(`rangos                  ${JSON.stringify(ranks)}`);
  console.log(`duración real estimada  ${average(results.map((r) => r.realMinutes)).toFixed(1)} min`);
}

const classPriorities = {
  electricista: ['electrica', 'paciencia', 'automatizacion', 'labia'],
  mecanico: ['mecanica', 'paciencia', 'fluidos', 'labia'],
  automatista: ['automatizacion', 'paciencia', 'electrica', 'labia'],
  todero: ['paciencia', 'labia', 'mecanica', 'fluidos', 'electrica', 'automatizacion'],
  pasante: ['paciencia', 'labia', 'mecanica', 'electrica'],
};

// Partida completa: el técnico gana oficio, lo gasta entre días (bot codicioso) y sigue.
function simulateRun(modeId, botName, runIndex, maxDays, classId = classOrder[runIndex % classOrder.length]) {
  const ranks = [];
  let tech = createTech({ name: `Bot ${runIndex}`, classId });
  let oficioEarned = 0;
  let helperDays = 0;
  let found = 0;
  for (let day = 1; day <= maxDays; day++) {
    const { report } = simulateShift(`RUN${runIndex}D${day}`, modeId, botName, day, tech);
    ranks.push(report.rank.id);
    assert(report.oficio.pool >= 0 && report.oficio.lost >= 0, 'oficio negativo');
    oficioEarned += report.oficio.earned;
    if (tech.perks.includes('medioOficial')) helperDays = (helperDays ?? 0) + 1;
    if (report.rank.id === 'F') return { found, gear: tech.gear, days: day, fired: true, ranks, classId, level: totalLevel(tech), perks: tech.perks.length, oficioEarned, helperDays: helperDays ?? 0 };
    tech = { ...tech, gear: withGear ? report.gear : tech.gear, oficio: report.oficio.pool + progressionBalance.oficio.rankBonus[report.rank.id] };
    if (withGear) tech = dressUp(tech, day + 1);
    found += report.stats.itemsFound;
    tech = spendGreedy(tech, classPriorities[classId]);
  }
  return { found, gear: tech.gear, days: maxDays, fired: false, ranks, classId, level: totalLevel(tech), perks: tech.perks.length, oficioEarned, helperDays: helperDays ?? 0 };
}

function summarizeRuns(modeId, botName, runCount, maxDays = 14) {
  const runs = [];
  for (let index = 0; index < runCount; index++) runs.push(simulateRun(modeId, botName, index, maxDays));
  const days = runs.map((run) => run.days);
  console.log(`\n=== PARTIDAS ${modeId.toUpperCase()} · bot ${botName} · ${runCount} partidas (tope ${maxDays} días) ===`);
  console.log(`días aguantados prom.   ${average(days).toFixed(1)} (mín ${Math.min(...days)}, máx ${Math.max(...days)})`);
  console.log(`llegaron al tope        ${runs.filter((run) => !run.fired).length}`);
  console.log(`ejemplo de rangos       ${runs.slice(0, 3).map((run) => run.ranks.join('')).join(' | ')}`);
  console.log(`días con ayudante      ${average(runs.map((run) => run.helperDays)).toFixed(1)} por partida`);
  console.log(`equipo al final         ${average(runs.map((run) => run.gear.equipped.filter(Boolean).length)).toFixed(1)} puestos · bolsillo ${average(runs.map((run) => bag.pocketSize(run.gear))).toFixed(1)} · ${average(runs.map((run) => run.found / run.days)).toFixed(1)} hallazgos por día`);
  for (const classId of classOrder) {
    const ofClass = runs.filter((run) => run.classId === classId);
    if (!ofClass.length) continue;
    console.log(`  ${classId.padEnd(13)} días ${average(ofClass.map((run) => run.days)).toFixed(1)} · nivel final ${average(ofClass.map((run) => run.level)).toFixed(0)} · ventajas ${average(ofClass.map((run) => run.perks)).toFixed(1)} · oficio/día ${Math.round(average(ofClass.map((run) => run.oficioEarned / run.days)))}`);
  }
}

// Pantallas reales (CSS px): PC, notebooks, celulares y tablets en ambas orientaciones.
const sampleWindows = [
  [1920, 1080], [1366, 768], [1440, 900], [2560, 1080], [1024, 768], [800, 800],
  [844, 390], [390, 844], [915, 412], [412, 915], [667, 375], [375, 667], [1180, 820], [820, 1180], [360, 640], [640, 360],
];

function checkScreenLayouts() {
  const insideScreen = (rect, size) => rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= size.width && rect.y + rect.height <= size.height;
  const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  for (const [windowWidth, windowHeight] of sampleWindows) {
    const size = computeGameSize(windowWidth, windowHeight);
    const label = `${windowWidth}x${windowHeight} -> ${size.width}x${size.height}`;
    assert(Math.min(size.width, size.height) === 360, `lado corto distinto de 360 (${label})`);
    assert(size.width % 2 === 0 && size.height % 2 === 0, `tamaño impar (${label})`);
    assert((size.height > size.width) === (windowHeight > windowWidth), `orientación cambiada (${label})`);

    const plant = computePlantScreen(size.width, size.height);
    for (const key of ['topBar', 'map', 'panel', 'minimap']) assert(insideScreen(plant[key], size), `planta: ${key} fuera de pantalla (${label})`);
    assert(!overlaps(plant.map, plant.panel), `planta: mapa y panel se pisan (${label})`);
    assert(!overlaps(plant.topBar, plant.map) && !overlaps(plant.topBar, plant.panel), `planta: barra pisa el mapa (${label})`);
    assert(plant.map.width >= 240 && plant.map.height >= 200, `planta: mapa demasiado chico (${label})`);

    const frame = combatViewport(size.width, size.height);
    assert(insideScreen(frame, size) && frame.width * frame.height < size.width * size.height, 'combate sin margen');
    const combat = computeCombatLayout(frame.width, frame.height);
    for (const key of ['header', 'logBox', 'menuArea']) assert(insideScreen(combat[key], frame), `combate: ${key} fuera de pantalla (${label})`);
    assert(!overlaps(combat.logBox, combat.menuArea), `combate: log y menú se pisan (${label})`);
    assert(combat.menuArea.height >= 100 && combat.menuArea.width >= 200, `combate: menú chico (${label})`);
    const half = 28;
    const spans = [
      [combat.techPosition.x - half, combat.techPosition.x + half],
      [combat.machinePosition.x - combat.maxModules * 16, combat.machinePosition.x + combat.maxModules * 16],
      ...combat.slots.filter((slot) => slot.y === combat.groundY).map((slot) => [slot.x - half, slot.x + half]),
    ];
    spans.sort((a, b) => a[0] - b[0]);
    for (let index = 1; index < spans.length; index++) assert(spans[index][0] >= spans[index - 1][1], `combate: personajes encimados (${label})`);
    assert(spans[0][0] >= 8 && spans[spans.length - 1][1] <= frame.width - 8, `combate: personaje fuera del escenario (${label})`);
  }
  console.log(`Pantallas: ${sampleWindows.length} tamaños OK (planta y combate).`);
}

checkScreenLayouts();

function checkMinigameSteps() {
  const cases = [[3, []], [3, ['supervisor']], [2, ['supervisor', 'calidad', 'jefe']], [1, ['supervisor', 'calidad']]];
  for (const [rounds, pressure] of cases) {
    const steps = buildSteps(rounds, pressure);
    assert(steps.filter((step) => step.type === 'round').length === rounds, 'buildSteps: rondas');
    assert(steps.filter((step) => step.type === 'dodge').length === pressure.length, 'buildSteps: presión');
    assert(steps[steps.length - 1].type === 'round', 'buildSteps: termina en ronda');
  }
}
checkMinigameSteps();

const [firstArg, secondArg] = process.argv.slice(2);
if (firstArg === 'runs') {
  const runCount = Number(secondArg ?? 10);
  for (const modeId of ['completo', 'expres']) {
    for (const botName of Object.keys(bots)) summarizeRuns(modeId, botName, runCount);
  }
} else {
  const shiftsPerConfig = Number(firstArg ?? 40);
  for (const modeId of ['completo', 'expres']) {
    for (const botName of Object.keys(bots)) summarize(modeId, botName, shiftsPerConfig);
  }
}
console.log('\nOK: todas las invariantes se cumplieron.');
