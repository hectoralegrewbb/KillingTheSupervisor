import { message as tr } from '../data/messages.js';
import { drawLine } from '../core/rotation.js';
// Combate "Reparar bajo presión". Lógica pura: recibe la acción del jugador y
// devuelve una lista de eventos que la escena reproduce como animaciones.
// Ronda = acción del jugador → acción de cada enemigo presente → fin de ronda.
import { combatBalance, crowdBalance, interceptBalance, clockRunsDuringCombat, progressionBalance } from '../config/balance.js';
import { enemyArchetypes } from '../data/enemies.js';
import { playerActions, statusInfo } from '../data/playerActions.js';
import { radioLines, collapseLines, autoFinishLine } from '../data/flavor.js';
import { chooseEnemyMove } from './enemyAi.js';
import { playerEffectHandlers, enemyEffectHandlers } from './combatEffects.js';

const lowerFirst = (text) => text.charAt(0).toLowerCase() + text.slice(1);
const isPatchAction = (action) => action.effects.some((effect) => effect.patch || effect.type === 'repairGamble');

export class CombatSystem {
  constructor({ session, incident = null, interceptArchetypeId = null }) {
    this.session = session;
    this.rng = session.combatRng;
    this.incident = incident;
    this.isIntercept = !incident;
    this.timeMode = clockRunsDuringCombat ? 'realtime' : 'perAction';
    this.player = { focus: this.stats.startFocus, statuses: {} };
    this.slots = new Array(crowdBalance.maxEnemies).fill(null);
    this.round = 0;
    this.outcome = null;
    this.pendingOutcome = null;
    this.patchedThisFight = false;
    this.autoFinished = false;
    this.minutesSpent = 0;
    this.nextUid = 1;
    this.introEvents = [];

    session.stats.fights++;
    if (incident) {
      for (const archetypeId of session.incidents.fightRoster(incident)) {
        const joined = this.addEnemy(archetypeId);
        if (joined) this.introEvents.push(joined);
      }
    } else {
      session.registerIntercept();
      const joined = this.addEnemy(interceptArchetypeId, { intercept: true });
      if (joined) this.introEvents.push(joined);
    }
  }

  // Eventos de entrada. Si no hay nadie molestando, la reparación se resuelve sola.
  begin() {
    if (this.outcome) return [];
    const events = [...this.introEvents];
    if (!this.activeEnemies().length) this.session.settleAction(() => this.checkOutcome(events));
    return events;
  }

  // ---------- Consultas ----------

  get stats() {
    return this.session.techStats;
  }

  get hasRepair() {
    return Boolean(this.incident);
  }

  get repairPct() {
    return this.incident ? this.incident.progress / this.incident.required : 0;
  }

  get mustSkipTurn() {
    return this.hasPlayerStatus('pierdeTurno');
  }

  presentEnemies() {
    return this.slots.filter((enemy) => enemy && !enemy.gone && enemy.awayRounds === 0);
  }

  activeEnemies() {
    return this.slots.filter((enemy) => enemy && !enemy.gone);
  }

  isInvolved(archetypeId) {
    if (this.activeEnemies().some((enemy) => enemy.archetypeId === archetypeId)) return true;
    return this.incident ? this.session.incidents.isInvolved(this.incident, archetypeId) : false;
  }

  hasPlayerStatus(status) {
    return (this.player.statuses[status]?.rounds ?? 0) > 0;
  }

  // Las técnicas del árbol solo existen si el técnico las compró.
  isActionUnlocked(actionId) {
    const action = playerActions[actionId];
    if (action?.pocketItem) return this.session.gear.pocket.includes(action.pocketItem);
    return Boolean(action) && (!action.perkAction || this.stats.actions.includes(actionId));
  }

  repairMultiplier() {
    return this.stats.repairMult[this.incident?.domain] ?? 1;
  }

  // Trabajar con gente encima rinde menos: cada persona presente y despierta resta.
  // Sacárselos de encima (o aturdirlos) vuelve a valer la pena.
  crowdRepairFactor() {
    const watching = this.presentEnemies().filter((enemy) => !enemy.stunned).length;
    return Math.max(combatBalance.crowdRepairFloor, 1 - combatBalance.crowdRepairPenalty * watching);
  }

  persuasionMultiplier() {
    return this.stats.persuasionMult;
  }

  getActionAvailability(actionId) {
    const action = playerActions[actionId];
    if (!action) return { enabled: false, reason: 'Acción desconocida.' };
    if (!this.isActionUnlocked(actionId)) return { enabled: false, reason: 'Esa técnica se compra en el vestuario.' };
    if (action.needsRepair && !this.incident) return { enabled: false, reason: 'No hay nada que reparar... todavía.' };
    const blocking = (action.blockedBy ?? []).find((status) => this.hasPlayerStatus(status));
    if (blocking) return { enabled: false, reason: statusInfo[blocking].text };
    if (action.focusCost > this.player.focus) return { enabled: false, reason: `Necesitás ${action.focusCost} de foco.` };
    if (action.item && (this.session.tech.items[action.item] ?? 0) <= 0) return { enabled: false, reason: 'No te quedan.' };
    if (action.pocketItem && !this.session.gear.pocket.includes(action.pocketItem)) return { enabled: false, reason: 'No te queda.' };
    if (action.target === 'enemy' && !this.presentEnemies().length) return { enabled: false, reason: 'No hay nadie a quien apuntar.' };
    if (action.id === 'candadoLoto' && this.hasPlayerStatus('loto')) return { enabled: false, reason: 'El candado ya está puesto.' };
    if (this.incident?.domain === 'labia' && isPatchAction(action)) return { enabled: false, reason: tr('combatSystem.paperwork') };
    return { enabled: true, reason: '' };
  }

  // ---------- Turno ----------

  takeTurn(actionId, targetSlot = null) {
    if (this.outcome) return [];
    return this.session.settleAction(() => this.resolveTurn(actionId, targetSlot));
  }

  resolveTurn(actionId, targetSlot) {
    const skipping = this.mustSkipTurn;
    if (!skipping) {
      const availability = this.getActionAvailability(actionId);
      if (!availability.enabled) return [{ type: 'invalid', text: availability.reason }];
    }
    const cost = skipping ? combatBalance.skipTurnMinutes : playerActions[actionId].minutes;
    if (this.session.isOver || (this.timeMode === 'perAction' && !this.session.clock.canFinish(cost))) {
      const events = this.advanceTime(this.session.clock.remaining, { syncCrowd: false });
      return events.concat(this.finish('shiftOver'));
    }
    this.round += 1;
    const events = [];
    if (skipping) {
      events.push({ type: 'log', text: 'Perdés el turno acomodándote el EPP y la cofia.' });
      events.push(...this.spendMinutes(combatBalance.skipTurnMinutes));
    } else {
      events.push(...this.executePlayerAction(actionId, targetSlot));
    }
    events.push(...this.flushSecondWind());
    this.tickPlayerStatuses();
    if (this.checkOutcome(events)) return events;

    events.push(...this.enemyPhase());
    if (this.checkOutcome(events)) return events;

    this.player.focus = Math.min(this.stats.maxFocus, this.player.focus + this.stats.focusPerRound);
    events.push({ type: 'focus', statuses: Object.keys(this.player.statuses), value: this.player.focus });
    if (this.round >= combatBalance.maxRounds) {
      for (const enemy of this.activeEnemies()) {
        enemy.gone = true;
        events.push({ type: 'enemyLeft', slot: enemy.slot, text: `${enemy.archetype.name} se aburrió y se fue.`, permanent: false });
      }
      this.checkOutcome(events);
    }
    return events;
  }

  // Solo para el modo con reloj en tiempo real durante el combate.
  tickRealTime(seconds) {
    if (this.timeMode !== 'realtime' || this.outcome) return [];
    const events = this.advanceTime(seconds * this.session.minutesPerRealSecond, { announce: false });
    if (this.session.isOver) this.checkOutcome(events);
    return events;
  }

  executePlayerAction(actionId, targetSlot) {
    const action = playerActions[actionId];
    this.player.focus -= action.focusCost;
    if (action.item) {
      this.session.tech.items[action.item] -= 1;
      if (action.item === 'mate') this.session.stats.matesUsed++;
    }
    if (action.pocketItem) this.session.useItem(action.pocketItem);
    const target = action.target === 'enemy' ? this.resolveTarget(targetSlot) : null;
    const events = [{
      type: 'playerAction',
      actionId,
      focus: this.player.focus,
      label: action.fullName,
      text: drawLine(this.session, this.rng, action.lines),
      targetSlot: target ? target.slot : null,
    }];
    for (const effect of action.effects) {
      const handler = playerEffectHandlers[effect.type];
      if (handler) events.push(...handler(this, effect, target, action));
    }
    events.push(...this.answerBonus(actionId, action, target));
    events.push(...this.spendMinutes(action.minutes));
    return events;
  }

  // Combate con respuesta: cada persona tiene una acción que la frena más.
  // Acertarla convence una parte fija de su paciencia y lo deja callado una ronda.
  answerBonus(actionId, action, target) {
    const affected = action.target === 'enemy' ? [target].filter(Boolean) : this.presentEnemies();
    const events = [];
    for (const enemy of affected) {
      const answer = enemy.archetype.answer;
      if (enemy.gone || answer?.action !== actionId) continue;
      this.answersHit = (this.answersHit ?? 0) + 1;
      events.push({ type: 'log', text: `¡Respuesta justa! ${enemy.archetype.name}: ${answer.line}` });
      events.push(...this.damageEnemy(enemy, Math.round(enemy.maxHp * combatBalance.answerConvincePct * this.persuasionMultiplier()), true));
      if (!enemy.gone && enemy.awayRounds === 0) {
        enemy.stunned = 1;
        events.push({ type: 'enemyStatus', slot: enemy.slot, status: 'aturdido', text: `${enemy.archetype.name} se queda callado una ronda.` });
      }
    }
    return events;
  }

  // La acción que pide alguien presente, si la hay (para resaltarla en el menú).
  answerFor(actionId) {
    return this.presentEnemies().find((enemy) => enemy.archetype.answer?.action === actionId) ?? null;
  }

  enemyPhase() {
    const events = [];
    for (const enemy of [...this.slots]) {
      if (!enemy || enemy.gone) continue;
      if (enemy.awayRounds > 0) {
        enemy.awayRounds -= 1;
        if (enemy.awayRounds === 0) {
          events.push({ type: 'enemyReturned', slot: enemy.slot, text: `${enemy.archetype.name}: ${drawLine(this.session, this.rng, enemy.archetype.returnLines)}` });
        }
        continue;
      }
      if (enemy.stunned > 0) {
        enemy.stunned = 0;
        events.push({ type: 'log', text: `${enemy.archetype.name} sigue procesando lo que le dijiste.` });
        continue;
      }
      const move = chooseEnemyMove(enemy, this, this.rng);
      if (!move) continue;
      enemy.useCount[move.id] = (enemy.useCount[move.id] ?? 0) + 1;
      if (move.once) enemy.usedOnce.add(move.id);
      events.push({ type: 'enemyMove', intent: move.effects[0]?.stat ?? move.effects[0]?.type, actor: enemy.archetype.name, archetypeId: enemy.archetypeId, slot: enemy.slot, name: move.name, quote: drawLine(this.session, this.rng, move.quotes) });
      for (const effect of move.effects) {
        const handler = enemyEffectHandlers[effect.type];
        if (handler) events.push(...handler(this, effect, enemy, move));
      }
      events.push(...this.flushSecondWind());
      if (this.session.tech.patience <= 0 || this.session.isOver) break;
    }
    return events;
  }

  flushSecondWind() {
    if (!this.pendingSecondWind) return [];
    this.pendingSecondWind = false;
    return [{ type: 'playerStatus', status: 'segundoAire', text: '¡Segundo aire! Respirás hondo y seguís en pie con 1 de paciencia.' }];
  }

  checkOutcome(events) {
    let outcome = null;
    if (this.incident && this.incident.progress >= this.incident.required) outcome = 'repaired';
    else if (this.session.tech.patience <= 0) outcome = 'collapsed';
    else if (this.pendingOutcome) outcome = this.pendingOutcome;
    else if (!this.activeEnemies().length) outcome = this.incident ? 'cleared' : 'won';
    else if (this.session.isOver) outcome = 'shiftOver';
    if (!outcome) return false;
    events.push(...this.finish(outcome));
    return true;
  }

  finish(outcome) {
    const events = [];
    let finalOutcome = outcome;
    if (finalOutcome === 'cleared') finalOutcome = this.autoFinishRepair(events);

    switch (finalOutcome) {
      case 'repaired': {
        const earnedBefore = this.session.oficio.earned;
        this.session.resolveIncident(this.incident, { patched: this.patchedThisFight });
        this.oficioGained = this.session.oficio.earned - earnedBefore;
        for (const enemy of this.activeEnemies()) {
          enemy.gone = true;
          events.push({ type: 'enemyLeft', slot: enemy.slot, quote: drawLine(this.session, this.rng, enemy.archetype.winLines), text: `${enemy.archetype.name} se va como si nada.`, permanent: false });
        }
        const stopped = this.incident.lineIds.some(id => this.session.lineState(id) !== 'running');
        const base = (this.patchedThisFight ? '¡EMPARCHADO! ' : '¡REPARADO! ') +
          (stopped ? 'Queda otra falla en la línea.' : 'Vuelve la producción.');
        events.push({ type: 'end', outcome: finalOutcome, text: `${base} +${this.oficioGained} de oficio.` });
        break;
      }
      case 'won':
        this.session.stats.interceptionsWon++;
        this.session.earnOficio(progressionBalance.oficio.interceptWon, 'interceptación');
        this.session.tryFind('intercept');
        events.push({ type: 'end', outcome: finalOutcome, text: '¡Te lo sacaste de encima!' });
        break;
      case 'escaped':
        this.session.stats.escapes++;
        events.push({ type: 'end', outcome: finalOutcome, text: this.incident ? 'Te fuiste. La falla sigue ahí.' : 'Zafaste.' });
        break;
      case 'collapsed':
        this.session.applyCollapse();
        events.push({ type: 'end', outcome: finalOutcome, text: drawLine(this.session, this.rng, collapseLines) });
        break;
      default:
        finalOutcome = 'shiftOver';
        events.push({ type: 'end', outcome: finalOutcome, text: '¡Sonó la sirena! Fin del turno.' });
    }
    this.outcome = finalOutcome;
    return events;
  }

  autoFinishRepair(events) {
    if (this.session.isOver) return 'shiftOver';
    const remaining = this.incident.required - this.incident.progress;
    const rounds = Math.max(1, Math.ceil(remaining / combatBalance.autoFinishRepairPerRound));
    const minutes = rounds * combatBalance.autoFinishMinutesPerRound;
    const fits = this.session.clock.canFinish(minutes);
    events.push(...this.advanceTime(minutes, { syncCrowd: false }));
    if (!fits) return 'shiftOver';
    events.push({ type: 'log', text: autoFinishLine.replace('{minutes}', String(minutes)) });
    events.push(this.changeRepair(this.incident.required, 'auto', false));
    this.autoFinished = true;
    return 'repaired';
  }

  // ---------- Mutadores usados por los handlers de efectos ----------

  resolveTarget(slot) {
    const present = this.presentEnemies();
    return present.find((enemy) => enemy.slot === slot) ?? present[0] ?? null;
  }

  changeRepair(amount, source, patch) {
    const before = this.incident.progress;
    this.incident.progress = Math.max(0, Math.min(this.incident.required, before + amount));
    return {
      type: 'repair', broken: this.incident.broken,
      amount: this.incident.progress - before,
      progress: this.incident.progress,
      required: this.incident.required,
      source,
      patch,
    };
  }

  damageEnemy(enemy, amount, effective) {
    enemy.hp = Math.max(0, enemy.hp - amount);
    const events = [{ type: 'enemyDamaged', slot: enemy.slot, amount, hp: enemy.hp, maxHp: enemy.maxHp, effective }];
    if (enemy.hp <= 0) {
      events.push(...this.removeEnemy(enemy, `${enemy.archetype.name} ${lowerFirst(drawLine(this.session, this.rng, enemy.archetype.leaveLines))}`));
    }
    return events;
  }

  removeEnemy(enemy, text) {
    enemy.gone = true;
    enemy.hp = 0;
    this.session.registerConvinced(this.incident, enemy.archetypeId);
    return [{ type: 'enemyLeft', slot: enemy.slot, text, permanent: true }];
  }

  hurtPlayer(stat, amount) {
    if (stat === 'patience') {
      const tech = this.session.tech;
      const before = tech.patience;
      tech.patience = Math.max(0, tech.patience - amount);
      // Segundo aire (árbol, Aguante 10): una vez por turno no colapsás.
      if (tech.patience <= 0 && this.stats.secondWind && !tech.secondWindUsed) {
        tech.secondWindUsed = true;
        tech.patience = 1;
        this.pendingSecondWind = true;
      }
      return { type: 'playerHurt', stat, amount: before - tech.patience, value: tech.patience };
    }
    amount = Math.min(amount, this.player.focus);
    this.player.focus = Math.max(0, this.player.focus - amount);
    return { type: 'playerHurt', stat: 'focus', amount, value: this.player.focus };
  }

  healPlayer(stat, amount) {
    if (stat === 'patience') {
      const tech = this.session.tech;
      const before = tech.patience;
      tech.patience = Math.min(tech.maxPatience, tech.patience + amount);
      return { type: 'playerHealed', stat, amount: tech.patience - before, value: tech.patience };
    }
    const before = this.player.focus;
    this.player.focus = Math.min(this.stats.maxFocus, this.player.focus + amount);
    return { type: 'playerHealed', stat: 'focus', amount: this.player.focus - before, value: this.player.focus };
  }

  setPlayerStatus(status, rounds, fresh) {
    const current = this.player.statuses[status];
    this.player.statuses[status] = {
      rounds: Math.max(current?.rounds ?? 0, rounds),
      fresh: fresh || Boolean(current?.fresh),
    };
  }

  // Los estados propios recién puestos no se descuentan en el mismo turno.
  tickPlayerStatuses() {
    for (const [status, state] of Object.entries(this.player.statuses)) {
      if (state.fresh) {
        state.fresh = false;
        continue;
      }
      state.rounds -= 1;
      if (state.rounds <= 0) delete this.player.statuses[status];
    }
  }

  summon(archetypeId) {
    if (!this.incident) return [];
    this.session.incidents.addToCrowd(this.incident, archetypeId);
    const events = this.syncCrowd();
    if (!events.length) events.push({ type: 'log', text: `${enemyArchetypes[archetypeId].title} viene en camino...` });
    return events;
  }

  addEnemy(archetypeId, { intercept = false } = {}) {
    const slot = this.slots.findIndex((enemy) => !enemy || enemy.gone);
    const archetype = enemyArchetypes[archetypeId];
    if (slot < 0 || !archetype) return null;
    const hpMult = this.session.mode.enemyHpMult * this.session.difficulty.enemyHpMult * (intercept ? interceptBalance.hpMult : 1) * this.stats.enemyHpMult;
    const maxHp = Math.max(8, Math.round(archetype.hp * hpMult));
    this.slots[slot] = {
      uid: this.nextUid++,
      slot,
      archetypeId,
      archetype,
      hp: maxHp,
      maxHp,
      stunned: 0,
      awayRounds: 0,
      gone: false,
      useCount: {},
      usedOnce: new Set(),
    };
    const quotes = intercept ? archetype.interceptLines : archetype.introLines;
    return { type: 'enemyJoined', hp: maxHp, slot, archetypeId, quote: drawLine(this.session, this.rng, quotes), text: `Llegó: ${archetype.title}.${archetype.answer ? ` ${archetype.answer.hint}` : ''}` };
  }

  syncCrowd() {
    if (!this.incident) return [];
    const inFight = new Set(this.activeEnemies().map((enemy) => enemy.archetypeId));
    const waiting = this.session.incidents.fightRoster(this.incident, 99).filter((id) => !inFight.has(id));
    const events = [];
    for (const archetypeId of waiting) {
      const joined = this.addEnemy(archetypeId);
      if (!joined) break;
      events.push(joined);
    }
    return events;
  }

  spendMinutes(minutes) {
    if (this.timeMode === 'realtime') return [];
    return this.advanceTime(minutes);
  }

  advanceTime(minutes, { syncCrowd = true, announce = true } = {}) {
    if (minutes <= 0) return [];
    minutes = Math.min(minutes, this.session.clock.remaining);
    const wasBroken = this.incident?.broken ?? false;
    const result = this.session.advanceMinutes(minutes, 'combate');
    this.minutesSpent += minutes;
    const events = [];
    if (announce) events.push({ type: 'time', minutes, clock: this.session.timeText });
    for (const spawned of result.spawned) {
      events.push({ type: 'radio', text: drawLine(this.session, this.rng, radioLines).replace('{where}', this.session.describeIncident(spawned)) });
    }
    if (this.incident && !wasBroken && this.incident.broken) {
      events.push({ type: 'escalated', required: this.incident.required, progress: this.incident.progress, text: '¡Se rompió más! Ahora está ROTA.' });
    }
    if (syncCrowd) events.push(...this.syncCrowd());
    return events;
  }
}
