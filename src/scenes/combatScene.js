import { mixer } from '../ui/mixer.js';
// Escena de combate (overlay sobre la planta pausada). Conecta CombatSystem
// (lógica) con CombatView (animaciones) y CombatMenu (input). Mientras dura, el
// cambio de tamaño de pantalla queda en espera (se aplica al volver a la planta).
import { CombatSystem } from '../systems/combatSystem.js';
import { palette } from '../ui/theme.js';
import { holdResize } from '../ui/screen.js';
import { transitionTo, whenRevealed } from '../ui/transitions.js';
import { CombatView } from './combatView.js';
import { CombatMenu } from './combatMenu.js';
import { combatViewport, computeCombatLayout } from './combatLayout.js';

const fastForwardFactor = 0.25;

export class CombatScene extends Phaser.Scene {
  constructor() {
    super('combat');
  }

  init(data) {
    this.session = data.session;
    this.incidentId = data.incidentId ?? null;
    this.interceptArchetypeId = data.interceptArchetypeId ?? null;
    this.onComplete = data.onComplete;
    this.coach = data.coach ?? null;
  }

  create() {
    holdResize(this);
    const incident = this.incidentId ? this.session.incidents.byId(this.incidentId) : null;
    const frame = combatViewport(this.scale.width, this.scale.height);
    this.cameras.main.setViewport(frame.x, frame.y, frame.width, frame.height);
    const layout = computeCombatLayout(frame.width, frame.height);
    this.combat = new CombatSystem({ session: this.session, incident, interceptArchetypeId: this.interceptArchetypeId });
    this.updateMusic();
    this.view = new CombatView(this, this.combat, layout);
    this.menu = new CombatMenu(this, this.combat, {
      view: this.view,
      area: layout.menuArea,
      onAction: (actionId, targetSlot) => this.playTurn(actionId, targetSlot),
      onInfo: (text) => (this.coach ? this.coach.notice(text) : this.view.addLog(text, palette.red)),
    });
    this.coach?.attach(this, layout);
    this.playing = true;
    this.fastForward = false;
    this.time.timeScale = this.tweens.timeScale = 1 / this.speedFactor();
    this.finished = false;
    this.alive = true;
    this.events.once('shutdown', () => {
      this.alive = false;
    });
    this.input.on('pointerdown', () => {
      if (this.playing && !this.waitingForReveal) {
        this.fastForward = true;
        this.time.timeScale = this.tweens.timeScale = 1 / this.speedFactor();
      }
    });
    this.waitingForReveal = true;
    whenRevealed(this, () => {
      this.waitingForReveal = false;
      this.runEvents(this.combat.begin());
    });
  }

  // El Jefe de Planta entra con su propia marcha.
  updateMusic() {
    const bossIsHere = this.combat.activeEnemies().some((enemy) => enemy.archetypeId === 'jefe');
    mixer.setState(bossIsHere ? 'boss' : 'combat');
  }

  speedFactor() {
    const base = 1 / (this.session.mode.combatSpeed ?? 1);
    return this.fastForward ? base * fastForwardFactor : base;
  }

  async runEvents(events) {
    this.playing = true;
    this.menu.hide();
    for (const event of events) {
      // Ojo: durante create() la escena todavía no está "activa", por eso se usa un flag propio.
      if (!this.alive) return;
      if (event.type === 'enemyJoined') this.updateMusic();
      await this.view.playEvent(event, 1);
    }
    if (!this.alive) return;
    this.playing = false;
    this.fastForward = false;
    this.time.timeScale = this.tweens.timeScale = 1 / this.speedFactor();
    if (this.combat.outcome) this.finish();
    else {
      this.coach?.afterTurn(this.combat, this.lastActionId);
      this.menu.show();
    }
  }

  playTurn(actionId, targetSlot) {
    if (this.playing || this.finished) return;
    const events = this.combat.takeTurn(actionId, targetSlot);
    if (events.length === 1 && events[0].type === 'invalid') {
      this.menu.onInfo(events[0].text);
      this.menu.show();
      return;
    }
    this.lastActionId = actionId;
    this.runEvents(events);
  }

  // Solo si clockRunsDuringCombat está activo en balance.js.
  update(time, delta) {
    if (this.combat.timeMode !== 'realtime' || this.playing || this.finished || this.combat.outcome) return;
    const events = this.combat.tickRealTime(Math.min(delta, 100) / 1000);
    this.view.setClock(this.session.timeText);
    if (events.length) this.runEvents(events);
  }

  // La guía se salta desde el combate: se cierra y la planta vuelve al menú.
  leaveGuide(onLeave) {
    if (this.finished) return;
    this.finished = true;
    this.scene.resume('plant');
    this.scene.stop();
    onLeave?.();
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    const result = { outcome: this.combat.outcome, incidentId: this.incidentId, intercept: this.combat.isIntercept };
    this.time.delayedCall(200, () => {
      transitionTo(this, () => {
        this.onComplete?.(result);
        this.scene.resume('plant');
        this.scene.stop();
      }, { kind: 'wipe' });
    });
  }
}
