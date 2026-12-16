// Escena principal del turno: el reloj corre, las máquinas fallan, el técnico
// camina por los pasillos y cada llegada a una falla abre el combate.
import { computeLayout, listWanderPoints } from '../systems/plantLayout.js';
import { planRoute } from '../systems/routePlanner.js';
import { createRng } from '../core/rng.js';
import { techBalance, interceptBalance } from '../config/balance.js';
import { wandererPool } from '../data/enemies.js';
import { shiftStartLines, shiftEndLines } from '../data/flavor.js';
import { palette, textStyle, css, gameWidth, gameHeight } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';
import { sfx, haptic } from '../ui/sfx.js';
import { PlantView } from './plantView.js';
import { HudView } from './hudView.js';
import { Walker } from './walker.js';

const wandererSpeedFactor = 0.55;

export class PlantScene extends Phaser.Scene {
  constructor() {
    super('plant');
  }

  init(data) {
    this.session = data.session;
  }

  create() {
    const session = this.session;
    this.layout = computeLayout(session.plant);
    this.plantView = new PlantView(this, session, this.layout);
    this.plantView.onMachineClick = (machineId) => this.handleMachineClick(machineId);
    this.hud = new HudView(this, session, {
      onAlarmSelected: (incident) => this.sendTechTo(incident),
      onPause: () => this.setPaused(true),
    });
    const techSpeed = techBalance.speedPxPerGameMinute * session.minutesPerRealSecond;
    this.tech = new Walker(this, { textureKey: 'char_tecnico', position: this.layout.taller.servicePoint, speedPxPerSecond: techSpeed });
    this.wanderRng = createRng(`${session.seed}:pasillos`);
    this.wanderPoints = listWanderPoints(this.layout);
    this.wanderers = this.createWanderers(techSpeed * wandererSpeedFactor);

    this.targetIncidentId = null;
    this.inCombat = false;
    this.ended = false;
    this.paused = false;
    this.pauseItems = [];

    const unsubscribers = [
      session.events.on('incidentSpawned', (incident) => this.onIncidentSpawned(incident)),
      session.events.on('incidentEscalated', (incident) => this.onIncidentEscalated(incident)),
    ];
    const onHidden = () => {
      if (!this.inCombat && !this.ended) this.setPaused(true);
    };
    this.game.events.on('hidden', onHidden);
    this.events.once('shutdown', () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      this.game.events.off('hidden', onHidden);
    });

    this.hud.toast(this.wanderRng.pick(shiftStartLines), palette.yellow, 2600);
  }

  createWanderers(speed) {
    const count = this.session.plant.lines.length >= 6 ? 3 : 2;
    const pool = [...wandererPool];
    const wanderers = [];
    for (let index = 0; index < count && pool.length; index++) {
      const choice = this.wanderRng.weighted(pool, (entry) => entry.weight);
      pool.splice(pool.indexOf(choice), 1);
      const walker = new Walker(this, { textureKey: `char_${choice.archetypeId}`, position: this.wanderRng.pick(this.wanderPoints), speedPxPerSecond: speed });
      wanderers.push({ walker, archetypeId: choice.archetypeId, cooldownUntil: 0, waitTimer: this.wanderRng.range(0.5, 2.5), rolledNear: false });
    }
    return wanderers;
  }

  update(time, delta) {
    if (this.ended || this.paused || this.inCombat) return;
    const seconds = Math.min(delta, 100) / 1000;
    const session = this.session;
    session.advanceMinutes(seconds * session.minutesPerRealSecond, this.tech.isMoving ? 'caminando' : 'planta');
    if (session.isOver) {
      this.endShift();
      return;
    }
    const arrived = this.tech.update(seconds);
    this.updateWanderers(seconds);
    this.plantView.update(seconds);
    this.hud.update(seconds, this.describeTechStatus());
    if (arrived) this.onTechArrived();
    else this.checkInterception();
  }

  updateWanderers(seconds) {
    for (const wanderer of this.wanderers) {
      if (wanderer.walker.isMoving) {
        wanderer.walker.update(seconds);
      } else {
        wanderer.waitTimer -= seconds;
        if (wanderer.waitTimer <= 0) {
          const target = this.wanderRng.pick(this.wanderPoints);
          wanderer.walker.setRoute(planRoute(wanderer.walker.position, target, this.layout));
          wanderer.waitTimer = this.wanderRng.range(1, 3.5);
        }
      }
      wanderer.walker.sprite.setAlpha(this.session.now < wanderer.cooldownUntil ? 0.5 : 1);
    }
  }

  checkInterception() {
    if (!this.tech.isMoving || !this.session.canIntercept()) return;
    for (const wanderer of this.wanderers) {
      const near = this.tech.distanceTo(wanderer.walker) < interceptBalance.radiusPx;
      if (!near) {
        wanderer.rolledNear = false;
        continue;
      }
      if (wanderer.rolledNear || this.session.now < wanderer.cooldownUntil) continue;
      wanderer.rolledNear = true;
      if (!this.session.miscRng.chance(interceptBalance.chance)) continue;
      wanderer.cooldownUntil = this.session.now + interceptBalance.npcCooldown;
      this.startCombat({ interceptArchetypeId: wanderer.archetypeId });
      return;
    }
  }

  handleMachineClick(machineId) {
    if (this.paused || this.ended || this.inCombat) return;
    const incident = this.session.incidents.byMachine(machineId);
    if (incident) this.sendTechTo(incident);
    else this.plantView.showMachineInfo(machineId);
  }

  sendTechTo(incident) {
    if (this.paused || this.ended || this.inCombat) return;
    const servicePoint = this.layout.machines.get(incident.machineId).servicePoint;
    const route = planRoute(this.tech.position, servicePoint, this.layout);
    this.targetIncidentId = incident.id;
    this.plantView.showTargetMarker(servicePoint);
    if (!route.length) {
      this.onTechArrived();
      return;
    }
    this.tech.setRoute(route);
  }

  onTechArrived() {
    const incident = this.targetIncidentId ? this.session.incidents.byId(this.targetIncidentId) : null;
    this.targetIncidentId = null;
    if (incident) this.startCombat({ incident });
  }

  startCombat({ incident = null, interceptArchetypeId = null }) {
    this.inCombat = true;
    this.scene.launch('combat', {
      session: this.session,
      incidentId: incident ? incident.id : null,
      interceptArchetypeId,
      onComplete: (result) => this.onCombatComplete(result),
    });
    this.scene.pause();
  }

  onCombatComplete(result) {
    this.inCombat = false;
    if (result.outcome === 'collapsed') {
      this.tech.teleport(this.layout.taller.servicePoint);
      this.targetIncidentId = null;
      this.hud.toast('Vestuario: perdiste 30 minutos de turno.', palette.red);
    }
    if (result.outcome === 'repaired') haptic([20, 40, 20]);
    if (this.session.isOver) this.endShift();
  }

  onIncidentSpawned(incident) {
    if (this.inCombat || this.ended) return;
    const where = this.session.describeIncident(incident);
    const color = incident.lineIds.length > 1 ? palette.red : palette.amber;
    this.hud.toast(`¡FALLA! ${where}: ${incident.name}\n${incident.causeText}`, color, 3000);
    sfx.play('alarm');
    haptic([60, 40, 60]);
    this.cameras.main.shake(120, 0.002);
  }

  onIncidentEscalated(incident) {
    if (this.inCombat || this.ended) return;
    this.hud.toast(`¡${this.session.describeIncident(incident)} está ROTA! Llegó el Jefe de Planta.`, palette.purple, 2800);
    sfx.play('alarm');
  }

  describeTechStatus() {
    if (this.tech.isMoving) {
      const incident = this.targetIncidentId ? this.session.incidents.byId(this.targetIncidentId) : null;
      if (!incident) return 'Caminando...';
      const machine = this.session.plant.machineById.get(incident.machineId);
      return `Yendo a ${machine.stage === 'silos' ? machine.label : machine.lineId}...`;
    }
    return this.session.incidents.active.length ? '¡Tocá una alarma!' : 'Mateando tranquilo.';
  }

  setPaused(paused) {
    if (this.ended) return;
    this.paused = paused;
    this.pauseItems.forEach((item) => item.destroy());
    this.pauseItems = [];
    if (!paused) return;
    const overlay = this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.8).setOrigin(0).setDepth(200).setInteractive();
    const panel = createPanel(this, gameWidth / 2 - 130, 110, 260, 140, { depth: 201 });
    const title = this.add.text(gameWidth / 2, 130, 'PAUSA', textStyle('title')).setOrigin(0.5).setDepth(202);
    const hint = this.add.text(gameWidth / 2, 152, 'El supervisor no sabe que paraste.', textStyle('body', { color: css(palette.muted) })).setOrigin(0.5).setDepth(202);
    const resume = new PixelButton(this, { x: gameWidth / 2 - 110, y: 176, width: 220, height: 28, label: 'SEGUIR', accent: palette.green, depth: 203, onClick: () => this.setPaused(false) });
    const quit = new PixelButton(this, { x: gameWidth / 2 - 110, y: 212, width: 220, height: 28, label: 'ABANDONAR TURNO', accent: palette.red, depth: 203, onClick: () => this.scene.start('menu', { seed: this.session.seed, modeId: this.session.mode.id, fromReport: true }) });
    this.pauseItems = [overlay, panel, title, hint, resume, quit];
  }

  endShift() {
    if (this.ended) return;
    this.ended = true;
    sfx.play('siren');
    haptic([100, 60, 100]);
    this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.65).setOrigin(0).setDepth(200);
    this.add.text(gameWidth / 2, gameHeight / 2 - 14, '¡FIN DEL TURNO!', textStyle('huge')).setOrigin(0.5).setDepth(201);
    this.add.text(gameWidth / 2, gameHeight / 2 + 18, this.wanderRng.pick(shiftEndLines), textStyle('bodyLarge')).setOrigin(0.5).setDepth(201);
    this.time.delayedCall(2000, () => this.scene.start('report', { report: this.session.buildReport() }));
  }
}
