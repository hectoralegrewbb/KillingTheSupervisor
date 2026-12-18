import assert from 'node:assert/strict';
import { ShiftSession } from '../src/systems/shiftSession.js';
import { CombatSystem } from '../src/systems/combatSystem.js';
import { HelperSystem } from '../src/systems/helperSystem.js';
import { buildShiftReport } from '../src/systems/scoreSystem.js';
import { minigameMinutes, applyMinigameResult } from '../src/systems/minigameRules.js';
import { combatBalance } from '../src/config/balance.js';
import { playerActions } from '../src/data/playerActions.js';

function close(mode, margin, other = false) {
  const s = new ShiftSession({ seed: 'SIRENA', modeId: 'completo' });
  s.director.scheduled = [];
  const m = s.plant.machines.find(x => x.stage === 'amasado');
  const spec = s.director.buildSpec(m, 'correaCortada');
  const inc = s.incidents.create(m, { ...spec, culprits: mode === 'manual' ? ['operario'] : [] }, 0);
  inc.progress = inc.required - 1;
  const score = mode === 'patch' ? 0.2 : 1;
  const minutes = { manual: playerActions.reparar.minutes, auto: combatBalance.autoFinishMinutesPerRound,
    helper: 2.3 }[mode] ?? minigameMinutes(inc, score);
  s.clock.elapsed = s.clock.durationMinutes - minutes - margin;
  inc.spawnedAt = s.now;
  if (other) {
    const oven = s.plant.machines.find(x => x.lineId === m.lineId && x.stage === 'horno');
    s.incidents.create(oven, s.director.buildSpec(oven), s.now);
  }
  const reports = [];
  s.events.on('shiftOver', () => reports.push(buildShiftReport(s)));
  if (mode === 'helper') {
    s.helper = new HelperSystem(s);
    s.helper.incidentId = inc.id;
    s.helper.beginWork(inc);
    s.helper.workRemaining = minutes;
    s.advanceMinutes(minutes);
  } else if (mode === 'manual' || mode === 'auto') {
    const c = new CombatSystem({ session: s, incident: inc });
    c.begin();
    if (mode === 'manual') c.takeTurn('reparar');
    assert.equal(c.outcome, margin >= 0 ? 'repaired' : 'shiftOver');
    assert.deepEqual(c.begin(), []);
  } else {
    const result = applyMinigameResult(s, inc, score);
    assert.equal(result.outcome, margin >= 0 ? 'repaired' : 'shiftOver');
    assert.equal(applyMinigameResult(s, inc, score).oficio, 0);
  }
  assert.equal(reports.length, Number(margin <= 0));
  s.advanceMinutes(1);
  s.advanceMinutes(1);
  assert.equal(reports.length, 1);
  const r = reports[0];
  const line = r.lines.find(l => l.id === m.lineId);
  assert.equal(line.state, margin < 0 || other ? 'stopped' : 'running', mode);
  assert.equal(line.downtime, Math.round(minutes));
  assert.equal(r.incidents.repaired, Number(margin >= 0));
  assert.equal(r.incidents.pending, Number(margin < 0) + Number(other));
  assert.equal(r.incidents.patches, Number((mode === 'patch' || (mode === 'helper' && inc.patched)) && margin >= 0));
  assert.equal(r.stats.minigamesPerfect, Number(mode === 'mini' && margin >= 0));
  assert.equal(r.stats.helperRepairs, Number(mode === 'helper' && margin >= 0));
  assert.equal(s.resolveIncident(inc), false);
  assert.deepEqual(buildShiftReport(s), r);
}
for (const mode of ['mini', 'patch', 'manual', 'auto', 'helper']) {
  for (const margin of [-0.01, 0, 0.01]) close(mode, margin);
  close(mode, 0, true);
}
console.log('OK · 20 cierres, sirena única, parte, tiempos y premios');
