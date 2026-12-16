// Escena principal del día: presentación de la planta sorpresa, reloj del turno,
// fallas, el técnico caminando por los pasillos (con cámara y minimapa si la
// planta no entra en pantalla) y cada llegada a una falla abre el combate.
import { computeLayout, listWanderPoints, incidentServicePoint } from '../systems/plantLayout.js';
import { planRoute } from '../systems/routePlanner.js';
import { createRng } from '../core/rng.js';
import { techBalance, interceptBalance } from '../config/balance.js';
import { wandererPool } from '../data/enemies.js';
import { shiftStartLines, shiftEndLines } from '../data/flavor.js';
import { palette, textStyle, css, gameWidth, gameHeight } from '../ui/theme.js';
import { PixelButton, createPanel, fixToCamera } from '../ui/uiKit.js';
import { sfx, haptic } from '../ui/sfx.js';
import { PlantView } from './plantView.js';
import { HudView } from './hudView.js';
import { Walker } from './walker.js';
import { CameraController } from './cameraController.js';
import { MinimapView } from './minimapView.js';

const wandererSpeedFactor = 0.55;
const revealPanMs = 2600;

export class PlantScene extends Phaser.Scene {
  constructor() {
    super('plant');
  }

  init(data) {
    this.session = data.session;
    this.run = data.run ?? null;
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
    this.cameraController = new CameraController(this, this.layout);
    this.minimap = new MinimapView(this, session, this.layout, this.cameraController);

    this.targetIncidentId = null;
    this.started = false;
    this.inCombat = false;
    this.ended = false;
    this.paused = false;
    this.overlayItems = [];

    const unsubscribers = [
      session.events.on('incidentSpawned', (incident) => this.onIncidentSpawned(incident)),
      session.events.on('incidentEscalated', (incident) => this.onIncidentEscalated(incident)),
    ];
    const onHidden = () => {
      if (this.started && !this.inCombat && !this.ended) this.setPaused(true);
    };
    this.game.events.on('hidden', onHidden);
    this.events.once('shutdown', () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      this.game.events.off('hidden', onHidden);
    });

    this.cameraController.centerOn(this.layout.taller.servicePoint);
    this.hud.update(0, 'Esperando que fiches...');
    this.showIntro();
  }

  createWanderers(speed) {
    const lineCount = this.session.plant.lines.length;
    const count = lineCount <= 5 ? 2 : lineCount <= 8 ? 3 : 4;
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

  // ---------- Presentación: la planta es sorpresa hasta acá ----------

  showIntro() {
    const session = this.session;
    const plant = session.plant;
    const longestOven = Math.max(0, ...plant.machines.filter((machine) => machine.stage === 'horno').map((machine) => machine.modules));
    const centerX = this.layout.viewport.x + this.layout.viewport.width / 2;
    this.cameraController.locked = true;
    this.overlayItems = [
      fixToCamera(this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.5).setOrigin(0).setDepth(200).setInteractive()),
      createPanel(this, centerX - 195, 62, 390, 230, { depth: 201, fixed: true }),
      fixToCamera(this.add.text(centerX, 92, `DÍA ${session.day}`, textStyle('huge')).setOrigin(0.5).setDepth(202)),
      fixToCamera(this.add.text(centerX, 126, plant.company.name, textStyle('bodyLarge', { color: css(palette.yellow) })).setOrigin(0.5).setDepth(202)),
      fixToCamera(this.add.text(centerX, 147, `"${plant.company.slogan}"`, textStyle('body', { color: css(palette.muted) })).setOrigin(0.5).setDepth(202)),
      fixToCamera(this.add.text(centerX, 172, `PLANTA ${plant.sizeLabel} · ${plant.lines.length} LÍNEAS`, textStyle('label', { color: css(palette.blue) })).setOrigin(0.5).setDepth(202)),
      fixToCamera(this.add.text(centerX, 190, `${plant.shiftType.label} ${session.clock.formatRange()} · horno más largo: ${longestOven} módulos`, textStyle('body')).setOrigin(0.5).setDepth(202)),
      fixToCamera(this.add.text(centerX, 210, this.describeDifficulty(), textStyle('body', { color: css(session.day > 1 ? palette.amber : palette.green) })).setOrigin(0.5).setDepth(202)),
      new PixelButton(this, { x: centerX - 100, y: 236, width: 200, height: 36, label: '¡A FICHAR!', labelKind: 'title', accent: palette.green, depth: 203, fixed: true, onClick: () => this.startShift() }),
    ];
    if (this.layout.scrollable) {
      // Paneo de revelación: arranca en la otra punta de la planta y vuelve al taller.
      this.cameras.main.setScroll(this.layout.cameraBounds.width, 0);
      this.cameraController.centerOn(this.layout.taller.servicePoint, revealPanMs);
    }
  }

  describeDifficulty() {
    const { failureMult } = this.session.difficulty;
    if (this.session.day <= 1) return 'Primer día. Las máquinas te miran con desconfianza.';
    return `Día más pesado: fallas +${Math.round((failureMult - 1) * 100)}% y la gente llega antes.`;
  }

  startShift() {
    this.clearOverlay();
    this.started = true;
    this.cameraController.locked = false;
    sfx.unlock();
    this.hud.toast(this.wanderRng.pick(shiftStartLines), palette.yellow, 2600);
  }

  clearOverlay() {
    this.overlayItems.forEach((item) => item.destroy());
    this.overlayItems = [];
  }

  // ---------- Loop ----------

  update(time, delta) {
    const seconds = Math.min(delta, 100) / 1000;
    this.cameraController.update(seconds);
    this.minimap.update(seconds, { tech: this.tech, wanderers: this.wanderers });
    if (!this.started) {
      this.plantView.update(seconds);
      return;
    }
    if (this.ended || this.paused || this.inCombat) return;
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

  // ---------- Órdenes del jugador ----------

  canCommand() {
    return this.started && !this.paused && !this.ended && !this.inCombat && !this.cameraController.isDragging;
  }

  handleMachineClick(machineId) {
    if (!this.canCommand()) return;
    const incident = this.session.incidents.byMachine(machineId);
    if (incident) this.sendTechTo(incident);
    else this.plantView.showMachineInfo(machineId);
  }

  sendTechTo(incident) {
    if (!this.canCommand()) return;
    const servicePoint = incidentServicePoint(this.layout, incident);
    const route = planRoute(this.tech.position, servicePoint, this.layout);
    this.targetIncidentId = incident.id;
    this.plantView.showTargetMarker(servicePoint);
    this.cameraController.follow(this.tech.sprite);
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
    this.cameraController.locked = true;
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
    this.cameraController.locked = false;
    if (result.outcome === 'collapsed') {
      this.tech.teleport(this.layout.taller.servicePoint);
      this.targetIncidentId = null;
      this.cameraController.centerOn(this.layout.taller.servicePoint);
      this.hud.toast('Vestuario: perdiste 30 minutos de turno.', palette.red);
    }
    if (result.outcome === 'repaired') haptic([20, 40, 20]);
    if (this.session.isOver) this.endShift();
  }

  onIncidentSpawned(incident) {
    if (!this.started || this.inCombat || this.ended) return;
    const where = this.session.describeIncident(incident);
    const color = incident.lineIds.length > 1 ? palette.red : palette.amber;
    this.hud.toast(`¡FALLA! ${where}: ${incident.name}\n${incident.causeText}`, color, 3000);
    sfx.play('alarm');
    haptic([60, 40, 60]);
    this.cameras.main.shake(120, 0.002);
  }

  onIncidentEscalated(incident) {
    if (!this.started || this.inCombat || this.ended) return;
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

  // ---------- Pausa y fin del día ----------

  setPaused(paused) {
    if (this.ended || !this.started) return;
    this.paused = paused;
    this.cameraController.locked = paused;
    this.clearOverlay();
    if (!paused) return;
    const centerX = gameWidth / 2;
    this.overlayItems = [
      fixToCamera(this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.8).setOrigin(0).setDepth(200).setInteractive()),
      createPanel(this, centerX - 130, 110, 260, 140, { depth: 201, fixed: true }),
      fixToCamera(this.add.text(centerX, 130, 'PAUSA', textStyle('title')).setOrigin(0.5).setDepth(202)),
      fixToCamera(this.add.text(centerX, 152, 'El supervisor no sabe que paraste.', textStyle('body', { color: css(palette.muted) })).setOrigin(0.5).setDepth(202)),
      new PixelButton(this, { x: centerX - 110, y: 176, width: 220, height: 28, label: 'SEGUIR', accent: palette.green, depth: 203, fixed: true, onClick: () => this.setPaused(false) }),
      new PixelButton(this, { x: centerX - 110, y: 212, width: 220, height: 28, label: 'SALIR AL MENÚ', sublabel: '', accent: palette.red, depth: 203, fixed: true, onClick: () => this.scene.start('menu', { fromGame: true }) }),
    ];
  }

  endShift() {
    if (this.ended) return;
    this.ended = true;
    this.cameraController.locked = true;
    sfx.play('siren');
    haptic([100, 60, 100]);
    fixToCamera(this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.65).setOrigin(0).setDepth(200));
    fixToCamera(this.add.text(gameWidth / 2, gameHeight / 2 - 14, '¡FIN DEL TURNO!', textStyle('huge')).setOrigin(0.5).setDepth(201));
    fixToCamera(this.add.text(gameWidth / 2, gameHeight / 2 + 18, this.wanderRng.pick(shiftEndLines), textStyle('bodyLarge')).setOrigin(0.5).setDepth(201));
    this.time.delayedCall(2000, () => this.scene.start('report', { report: this.session.buildReport(), run: this.run }));
  }
}
