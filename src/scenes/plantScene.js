import { message as tr } from '../data/messages.js';
import { drawLine } from '../core/rotation.js';
import { readingMs } from '../ui/reading.js';
import { mixer } from '../ui/mixer.js';
import { openQuiet, closeQuiet, openAudio } from '../ui/quietPanel.js';
import { openGear } from '../ui/gearPanel.js';
import { gear as gearCatalog } from '../data/gear.js';
import { MedalBook } from '../systems/medals.js';
import { guide, openBook, version } from '../ui/betaPanel.js';
// Escena principal del día: presentación de la planta sorpresa, reloj del turno,
// fallas, el técnico caminando por los pasillos (con cámara y minimapa si la
// planta no entra en pantalla) y cada llegada a una falla abre el combate.
// Responsive: el mundo no cambia; al rotar se recalculan cámara, HUD y minimapa.
import { computeLayout, listWanderPoints, incidentServicePoint } from '../systems/plantLayout.js';
import { planRoute } from '../systems/routePlanner.js';
import { resolutionFor } from '../systems/minigameRules.js';
import { createRng } from '../core/rng.js';
import { techBalance, interceptBalance, progressionBalance } from '../config/balance.js';
import { appearanceOptions } from '../data/techClasses.js';
import { wandererPool } from '../data/enemies.js';
import { shiftStartLines, shiftEndLines } from '../data/flavor.js';
import { plantChatter, techIdleLines } from '../data/dialogues.js';
import { reducedMotion } from '../ui/screen.js';
import { palette } from '../ui/theme.js';
import { createCardOverlay, floatText, speechBubble } from '../ui/uiKit.js';
import { generatePlayerTexture, playerTextureKey } from '../ui/pixelArt.js';
import { onScreenResize } from '../ui/screen.js';
import { transitionTo, whenRevealed } from '../ui/transitions.js';
import { sfx, haptic } from '../ui/sfx.js';
import { PlantView } from './plantView.js';
import { HudView } from './hudView.js';
import { Walker } from './walker.js';
import { CameraController, attachUiCamera } from './cameraController.js';
import { MinimapView } from './minimapView.js';
import { computePlantScreen } from './plantScreenLayout.js';
import { HelperView } from './helperView.js';
import { TutorialGuide } from './tutorialGuide.js';

const wandererSpeedFactor = 0.55;
const chatterEverySeconds = [5, 9];
const revealPanMs = 2600;

export class PlantScene extends Phaser.Scene {
  constructor() {
    super('plant');
  }

  init(data) {
    this.session = data.session;
    this.run = data.run ?? null;
    this.tutorialMode = Boolean(data.tutorial);
  }

  create() {
    const session = this.session;
    generatePlayerTexture(this, session.techProfile.appearance, appearanceOptions);
    this.quietDialog = null;
    this.gearOpen = false;
    this.soundTimer = 0;
    this.stepTimer = 0;
    this.book = new MedalBook(session);
    this.medalTimer = 0;
    this.layout = computeLayout(session.plant);
    this.screenLayout = computePlantScreen(this.scale.width, this.scale.height);
    this.plantView = new PlantView(this, session, this.layout);
    this.plantView.onMachineClick = (machineId) => this.handleMachineClick(machineId);
    this.cameraController = new CameraController(this, this.layout.world);
    this.uiCamera = attachUiCamera(this);
    this.cameraController.setViewport(this.screenLayout.map);
    this.hud = new HudView(this, session, this.screenLayout, {
      onAlarmSelected: (incident) => this.sendTechTo(incident),
      onHelperSelected: (incident) => this.sendHelperTo(incident),
      onPause: () => this.setPaused(true),
      onQuiet: role => openQuiet(this, null, role),
      onGear: () => this.openGear(),
    });
    const techSpeed = techBalance.speedPxPerGameMinute * session.minutesPerRealSecond;
    this.tech = new Walker(this, { textureKey: playerTextureKey, position: this.layout.taller.servicePoint, speedPxPerSecond: techSpeed * session.techStats.walkMult });
    this.wanderRng = createRng(`${session.seed}:pasillos`);
    this.wanderPoints = listWanderPoints(this.layout);
    this.wanderers = this.createWanderers(techSpeed * wandererSpeedFactor);
    this.minimap = new MinimapView(this, session, this.layout, this.cameraController, this.screenLayout.minimap);
    const workshop = this.layout.taller;
    this.add.zone(workshop.x, workshop.y, workshop.width, workshop.height).setOrigin(0).setDepth(7)
      .setInteractive({ useHandCursor: true }).on('pointerup', () => openQuiet(this, null, 'mate'));
    for (const person of this.wanderers) {
      person.walker.sprite.setInteractive({ useHandCursor: true }).on('pointerup', () => {
        if (session.quiet.available) openQuiet(this, null, person.archetypeId);
      });
    }
    this.helperView = session.helper ? new HelperView(this, session.helper) : null;

    this.plantView.onStainClick = () => {
      const stain = session.oficio.stain;
      if (!stain || !this.canCommand()) return;
      session.playerTargetId = this.targetIncidentId = null;
      this.tech.setRoute(planRoute(this.tech.position, stain, this.layout));
      this.cameraController.follow(this.tech.sprite);
      this.plantView.showTargetMarker(stain);
      this.checkOficioStain();
    };
    this.targetIncidentId = null;
    this.chatterRng = createRng(`${session.seed}:charlas`);
    this.chatterTimer = 3;
    this.chatterBubble = null;
    this.started = false;
    this.inCombat = false;
    this.ended = false;
    this.paused = false;
    this.overlayKind = null;
    this.overlayItems = [];

    const unsubscribers = [
      session.events.on('incidentSpawned', (incident) => this.onIncidentSpawned(incident)),
      session.events.on('incidentEscalated', (incident) => this.onIncidentEscalated(incident)),
      session.events.on('oficioEarned', ({ amount }) => this.onOficioEarned(amount)),
      session.events.on('itemFound', (find) => this.onItemFound(find)),
      session.events.on('gearChanged', () => { this.tech.speed = techSpeed * session.techStats.walkMult; }),
      session.events.on('helperAssigned', (incident) => this.onHelperEvent('assigned', { incident })),
      session.events.on('helperWorking', (payload) => this.onHelperEvent('working', payload)),
      session.events.on('helperDone', (payload) => this.onHelperEvent('done', payload)),
      session.events.on('helperReleased', (payload) => this.onHelperEvent('released', payload)),
    ];
    const onHidden = () => {
      if (this.started && !this.inCombat && !this.ended && !this.gearOpen) this.setPaused(true);
    };
    this.game.events.on('hidden', onHidden);
    this.events.once('shutdown', () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
      this.game.events.off('hidden', onHidden);
    });
    onScreenResize(this, () => this.relayout());

    this.cameraController.centerOn(this.layout.taller.servicePoint);
    this.hud.update(0, 'Esperando que fiches...');
    // La guía reemplaza la presentación: arranca con sus propias tarjetas.
    this.guide = this.tutorialMode ? new TutorialGuide(this) : null;
    if (this.guide) this.guide.start();
    else this.showIntro();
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

  // ---------- Pantalla adaptable ----------

  relayout() {
    this.screenLayout = computePlantScreen(this.scale.width, this.scale.height);
    this.uiCamera.setSize(this.scale.width, this.scale.height);
    this.cameraController.setViewport(this.screenLayout.map);
    this.hud.relayout(this.screenLayout, this.started ? this.describeTechStatus() : 'Esperando que fiches...');
    this.minimap.destroy();
    this.minimap = new MinimapView(this, this.session, this.layout, this.cameraController, this.screenLayout.minimap);
    if (this.overlayKind) this.showOverlay(this.overlayKind);
    this.guide?.relayout();
  }

  // ---------- Tarjetas (presentación, pausa, fin de turno) ----------

  showOverlay(kind) {
    this.clearOverlay();
    this.overlayKind = kind;
    const builders = { intro: () => this.buildIntroCard(), pause: () => this.buildPauseCard(), end: () => this.buildEndCard() };
    this.overlayItems = builders[kind]();
  }

  clearOverlay() {
    this.overlayItems.forEach((item) => item.destroy());
    this.overlayItems = [];
    this.overlayKind = null;
  }

  buildIntroCard() {
    const session = this.session;
    const plant = session.plant;
    const longestOven = Math.max(0, ...plant.machines.filter((machine) => machine.stage === 'horno').map((machine) => machine.modules));
    return createCardOverlay(this, {
      area: this.screenLayout.map,
      width: 390,
      shade: 0.5,
      blocks: [
        { text: `${tr('plantScene.day')} ${session.day} · BETA ${version}`, kind: 'title', color: palette.yellow },
        { text: plant.company.name, kind: 'bodyLarge', color: palette.yellow, gap: 10 },
        { text: `"${plant.company.slogan}"`, color: palette.muted, gap: 2 },
        { text: tr('plantScene.plant', {size:plant.sizeLabel,n:plant.lines.length}), kind: 'label', color: palette.blue, gap: 10 },
        { text: `${plant.shiftType.label} ${session.clock.formatRange()} · horno más largo: ${longestOven} módulos`, gap: 6 },
        { text: this.describeDifficulty(), color: session.day > 1 ? palette.amber : palette.green, gap: 4 },
      ],
      buttons: [{ label: tr('plantScene.clockIn'), labelKind: 'title', accent: palette.green, width: 200, onClick: () => guide(this, () => this.startShift()) }],
    });
  }

  buildPauseCard() {
    return createCardOverlay(this, {
      area: { x: 0, y: 0, width: this.scale.width, height: this.scale.height },
      width: 310,
      shade: 0.8,
      blocks: [
        { text: tr('plantScene.pause'), kind: 'title', color: palette.yellow },
        { text: tr('plantScene.pauseHint'), color: palette.muted, gap: 8 },
        ...(this.run ? [{ text: 'Si salís, es faltazo: repetís esta planta y perdés hasta 50 de oficio.', color: palette.amber, gap: 4 }] : []),
      ],
      buttons: [
        { label: tr('plantScene.resume'), accent: palette.green, onClick: () => this.setPaused(false) },
        { label: tr('plantScene.gear'), onClick: () => this.openGear() },
        { label: tr('plantScene.goals'), onClick: () => openBook(this, this.book) },
        { label: 'AUDIO', onClick: () => openAudio(this) },
        { label: tr('plantScene.bug'), onClick: () => openBook(this, this.book, null, 'feedback') },
        { label: tr('plantScene.quit'), accent: palette.red, onClick: () => this.exitToMenu() },
      ],
    });
  }

  buildEndCard() {
    return createCardOverlay(this, {
      area: { x: 0, y: 0, width: this.scale.width, height: this.scale.height },
      width: 420,
      shade: 0.65,
      blocks: [
        { text: tr('plantScene.shiftOver'), kind: 'huge', color: palette.yellow },
        { text: this.endLine, kind: 'bodyLarge', gap: 12 },
      ],
    });
  }

  // ---------- Presentación: la planta es sorpresa hasta acá ----------

  showIntro() {
    this.cameraController.locked = true;
    this.showOverlay('intro');
    if (!this.cameraController.enabled || reducedMotion()) return;
    // Paneo de revelación: arranca en la otra punta y vuelve al taller cuando se
    // termina la pantalla de carga (si no, se haría a escondidas debajo).
    this.cameraController.jumpToFarEnd();
    whenRevealed(this, () => {
      if (!this.started) this.cameraController.centerOn(this.layout.taller.servicePoint, revealPanMs);
    });
  }

  describeDifficulty() {
    const { failureMult } = this.session.difficulty;
    if (this.session.day <= 1) return 'Primer día. Las máquinas te miran con desconfianza.';
    return `Día más pesado: fallas +${Math.round((failureMult - 1) * 100)}% y la gente llega antes.`;
  }

  startShift() {
    this.clearOverlay();
    this.started = true;
    this.inCrisis = false;
    mixer.setState('plant', 1);
    this.cameraController.locked = false;
    sfx.unlock();
    this.hud.toast(this.wanderRng.pick(shiftStartLines), palette.yellow, 2600);
  }

  // ---------- Loop ----------

  update(time, delta) {
    const seconds = Math.min(delta, 100) / 1000;
    this.cameraController.update(seconds);
    this.minimap.update(seconds, { tech: this.tech, wanderers: this.wanderers, helper: this.session.helper });
    this.helperView?.sync(seconds);
    if (!this.started) {
      this.plantView.update(seconds);
      return;
    }
    if (this.ended || this.paused || this.inCombat) return;
    this.guide?.update(seconds);
    if (this.guide?.holdsTime) {
      this.plantView.update(seconds);
      this.hud.update(0, this.describeTechStatus());
      return;
    }
    const session = this.session;
    session.advanceMinutes(seconds * session.minutesPerRealSecond, this.tech.isMoving ? 'caminando' : 'planta');
    if (session.isOver) {
      this.endShift();
      return;
    }
    this.soundTimer -= seconds;
    if (this.soundTimer <= 0) {
      this.soundTimer = 0.25;
      const rect = this.cameraController.visibleWorldRect;
      const rows = this.layout.rows.filter(row => row.beltY > rect.y && row.beltY < rect.y + rect.height && row.endX > rect.x);
      const running = rows.filter(row => session.lineState(row.lineId) === 'running').length;
      const count = session.incidents.active.length;
      // la crisis empieza con tres fallas y afloja recién con una, para no saltar de tema a cada rato
      this.inCrisis = count >= 3 || (this.inCrisis && count === 2);
      mixer.setState(this.inCrisis ? 'crisis' : count ? 'fail' : 'plant', running / Math.max(1, rows.length));
    }
    this.stepTimer -= seconds;
    if (this.tech.isMoving && this.stepTimer <= 0) { this.stepTimer = 0.31; sfx.play('step'); }
    const arrived = this.tech.update(seconds);
    this.updateWanderers(seconds);
    this.updateChatter(seconds);
    this.plantView.update(seconds);
    this.medalTimer += seconds;
    if (this.medalTimer >= 0.25) {
      this.medalTimer = 0;
      this.updateMedals();
    }
    this.hud.update(seconds, this.describeTechStatus());
    this.checkOficioStain();
    if (arrived) this.onTechArrived();
    else this.checkInterception();
  }

  // ---------- Medio oficial ----------

  onHelperEvent(kind, { incident, crowd = 0, patched = false, reason = '' }) {
    if (!this.started || this.ended || !incident) return;
    const where = this.session.describeIncident(incident);
    if (kind === 'assigned') this.hud.toast(`Medio oficial → ${where}: ${incident.name}.`, palette.blue, 2200);
    else if (kind === 'working' && crowd > 0) this.hud.toast(`Al medio oficial lo retienen charlando (${crowd}). Va a tardar más.`, palette.blue, 2400);
    else if (kind === 'done') this.hud.toast(`El medio oficial arregló ${where}${patched ? ' (con cinta aisladora)' : ''}. Se va a tomar unos mates.`, palette.green, 2600);
    else if (kind === 'released' && reason === 'broken') this.hud.toast(`${where} se rompió más: el medio oficial te la deja a vos.`, palette.purple, 2600);
  }

  sendHelperTo(incident) {
    const helper = this.session.helper;
    if (!helper || !this.canCommand()) return;
    if (!helper.assign(incident)) {
      this.hud.toast(incident.id === this.session.playerTargetId ? 'Ya vas vos para ahí.' : 'Esa es mucho para el medio oficial.', palette.amber, 1800);
      sfx.play('deny');
    }
  }

  // ---------- Oficio ----------

  // Lo ganado en una pelea se muestra junto, en un solo número, al volver a la planta.
  onOficioEarned(amount) {
    this.pendingOficio = (this.pendingOficio ?? 0) + amount;
    if (!this.inCombat) this.flushOficioFloat();
  }

  flushOficioFloat() {
    if (!this.pendingOficio) return;
    const { x, y } = this.tech.position;
    floatText(this, x, y - 22, `+${this.pendingOficio} OFICIO`, palette.yellow, { rise: 14, duration: 1200, depth: 70 });
    this.pendingOficio = 0;
  }

  // ---------- Equipo ----------

  // El reloj de planta se detiene mientras acomodás el bolsillo.
  openGear() {
    if (!this.started || this.ended || this.inCombat || this.gearOpen) return;
    closeQuiet(this);
    const wasPaused = this.paused;
    this.gearOpen = this.paused = this.cameraController.locked = true;
    openGear(this, {
      shop: false,
      tech: () => this.session.techProfile,
      commit: (tech) => this.session.setGear(tech.gear),
    }, {
      onClose: () => {
        this.gearOpen = false;
        this.paused = this.cameraController.locked = wasPaused;
      },
    });
  }

  // Lo que aparece en una pelea se anuncia al volver a la planta.
  onItemFound(find) {
    (this.pendingFinds ??= []).push(find);
    if (!this.inCombat) this.flushFinds();
  }

  flushFinds() {
    for (const { id, stored } of this.pendingFinds ?? []) {
      const where = stored === 'pocket' ? 'Al bolsillo.' : 'No te entra: queda en objetos perdidos.';
      this.hud.toast(`Encontraste: ${gearCatalog[id].label}. ${where}`, stored === 'pocket' ? palette.green : palette.amber, 2600);
      sfx.play('ready');
    }
    this.pendingFinds = [];
  }

  checkOficioStain() {
    const stain = this.session.oficio.stain;
    if (!stain) return;
    const distance = Math.abs(this.tech.position.x - stain.x) + Math.abs(this.tech.position.y - stain.y);
    if (distance > progressionBalance.stainRadiusPx) return;
    const amount = this.session.recoverOficioStain();
    this.plantView.hideOficioStain();
    this.hud.toast(`Recuperaste ${amount} de oficio. Nadie se dio cuenta.`, palette.green, 2400);
    sfx.play('heal');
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

  // Cada tanto alguien suelta un latiguillo (o el técnico piensa en voz alta).
  updateChatter(seconds) {
    this.chatterTimer -= seconds;
    if (this.chatterTimer > 0) return;
    this.chatterTimer = this.chatterRng.range(...chatterEverySeconds);
    if (this.chatterBubble?.active || this.quietDialog?.open || this.hud.toasts.active) return;
    const { x, y, width, height } = this.cameraController.visibleWorldRect;
    const visible = sprite => sprite.x >= x + 8 && sprite.x <= x + width - 8 &&
      sprite.y >= y + 20 && sprite.y <= y + height;
    const idle = !this.tech.isMoving && !this.session.incidents.active.length;
    if (idle && visible(this.tech.sprite) && this.chatterRng.chance(0.3)) {
      this.sayInWorld(this.tech.sprite, drawLine(this.session, this.chatterRng, techIdleLines));
      return;
    }
    const speaker = this.chatterRng.pick(this.wanderers.filter(person => visible(person.walker.sprite)));
    const lines = speaker ? plantChatter[speaker.archetypeId] : null;
    if (lines) this.sayInWorld(speaker.walker.sprite, drawLine(this.session, this.chatterRng, lines));
  }

  sayInWorld(sprite, text) {
    this.chatterBubble = speechBubble(this, sprite.x, sprite.y - sprite.displayHeight - 2, text,
      { maxWidth: 190, depth: 89, clampToScreen: false, speaker: sprite });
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
      if (!this.session.miscRng.chance(interceptBalance.chance * this.session.techStats.interceptMult)) continue;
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
    else if (this.session.quiet.available) openQuiet(this, this.session.plant.machineById.get(machineId));
    else this.plantView.showMachineInfo(machineId);
  }

  sendTechTo(incident) {
    if (!this.canCommand()) return;
    const servicePoint = incidentServicePoint(this.layout, incident);
    const route = planRoute(this.tech.position, servicePoint, this.layout);
    this.targetIncidentId = incident.id;
    // Si el medio oficial estaba en esa, te la deja.
    this.session.playerTargetId = incident.id;
    this.session.helper?.release(incident.id);
    this.plantView.showTargetMarker(servicePoint);
    this.cameraController.follow(this.tech.sprite);
    this.tech.setRoute(route);
    this.guide?.onSent();
    if (!route.length) {
      this.onTechArrived();
      return;
    }
  }

  onTechArrived() {
    const incident = this.targetIncidentId ? this.session.incidents.byId(this.targetIncidentId) : null;
    this.targetIncidentId = null;
    if (incident && this.guide?.beforeRepair(incident, () => this.startCombat({ incident }))) return;
    if (incident) this.startCombat({ incident });
    else this.session.playerTargetId = null;
  }

  // Las averías por desgaste se resuelven con minijuego; el resto, peleando.
  startCombat({ incident = null, interceptArchetypeId = null }) {
    closeQuiet(this);
    this.inCombat = true;
    this.cameraController.locked = true;
    const minigame = resolutionFor(incident) === 'minigame';
    const onComplete = (result) => this.onCombatComplete(result);
    const launch = () => {
      if (minigame) this.scene.launch('minigame', { session: this.session, incidentId: incident.id, onComplete });
      else {
        this.hud.setClockVisible(false);
        this.combatShade = this.add.rectangle(0, 0, this.scale.width, this.scale.height, palette.bgDeep, 0.64)
          .setOrigin(0).setScrollFactor(0).setDepth(500);
        this.scene.launch('combat', { session: this.session, incidentId: incident ? incident.id : null, interceptArchetypeId, onComplete, coach: this.guide?.coachFor(incident) ?? null });
      }
      this.scene.pause();
    };
    const title = minigame ? '¡A LAS HERRAMIENTAS!' : incident ? '¡AVERÍA!' : '¡TE CORTAN EL PASO!';
    transitionTo(this, launch, { kind: 'wipe', title });
  }

  onCombatComplete(result) {
    if (this.combatShade) this.hud.setClockVisible(true);
    this.combatShade?.destroy();
    this.combatShade = null;
    this.inCombat = false;
    const resumeRoute = result.intercept && result.outcome !== 'collapsed' && !this.session.isOver;
    this.session.playerTargetId = resumeRoute ? this.targetIncidentId : null;
    this.cameraController.locked = false;
    if (result.outcome === 'collapsed') {
      // El oficio sin gastar queda tirado donde caíste: hay que volver a buscarlo.
      const stain = this.session.placeOficioStain(this.tech.position);
      if (stain) {
        this.plantView.showOficioStain(stain);
        this.time.delayedCall(2600, () => this.hud.toast(`Se te cayeron ${stain.amount} de oficio en el piso. Volvé a buscarlos antes de la sirena.`, palette.yellow, 3200));
      }
      this.tech.teleport(this.layout.taller.servicePoint);
      this.targetIncidentId = null;
      this.cameraController.centerOn(this.layout.taller.servicePoint);
      const lostMinutes = Math.round(techBalance.collapsePenaltyMinutes * this.session.techStats.collapseMult);
      this.hud.toast(`Vestuario: perdiste ${lostMinutes} minutos de turno.`, palette.red);
    }
    if (result.outcome === 'repaired') haptic([20, 40, 20]);
    this.time.delayedCall(350, () => this.flushOficioFloat());
    this.time.delayedCall(700, () => this.flushFinds());
    if (this.session.isOver) this.endShift();
    else {
      this.hud?.refreshAlarms();
      this.guide?.afterRepair(result);
    }
  }

  onIncidentSpawned(incident) {
    closeQuiet(this);
    if (!this.started || this.inCombat || this.ended) return;
    const where = this.session.describeIncident(incident);
    const color = incident.lineIds.length > 1 ? palette.red : palette.amber;
    this.hud.alarm(`${tr('plantScene.fault')} ${where}: ${incident.name}\n${incident.causeText}`, color, 3000);
    sfx.play('alarm');
    haptic([60, 40, 60]);
    if (!reducedMotion()) this.cameras.main.shake(120, 0.002);
  }

  onIncidentEscalated(incident) {
    if (!this.started || this.inCombat || this.ended) return;
    this.hud.alarm(`¡${this.session.describeIncident(incident)} está ROTA! Llegó el Jefe de Planta.`, palette.purple, 2800);
    sfx.play('alarm');
  }

  describeTechStatus() {
    if (this.tech.isMoving) {
      const incident = this.targetIncidentId ? this.session.incidents.byId(this.targetIncidentId) : null;
      if (!incident) return 'Caminando...';
      const machine = this.session.plant.machineById.get(incident.machineId);
      return `Yendo a ${machine.stage === 'silos' ? machine.label : machine.lineId}...`;
    }
    const stain = this.session.oficio.stain;
    if (stain) return `Buscá tu oficio (+${stain.amount})`;
    return this.session.incidents.active.length ? '¡Tocá una alarma!' : 'Mateando tranquilo.';
  }

  // ---------- Pausa y fin del día ----------

  updateMedals() {
    const unlocked = this.book.update(this.plantView.dispatch.sent);
    if (!unlocked.length) return;
    sfx.play('medal');
    this.hud.toast('MEDALLA · ' + unlocked.join(' · '), palette.yellow, 2200);
  }

  setPaused(paused) {
    if (this.ended || !this.started) return;
    this.paused = paused;
    if (paused) { closeQuiet(this); mixer.setState('pause'); }
    this.soundTimer = 0;
    this.cameraController.locked = paused;
    if (paused) { this.updateMedals(); this.showOverlay('pause'); }
    else this.clearOverlay();
  }

  exitToMenu() {
    transitionTo(this, () => this.scene.start('menu', { fromGame: true }), { kind: 'fade' });
  }

  endShift() {
    if (this.ended) return;
    closeQuiet(this);
    this.ended = true;
    if (this.guide) {
      this.guide.onShiftOver();
      return;
    }
    this.hud.update(0, this.describeTechStatus());
    this.hud.refreshAlarms();
    mixer.setState('pause');
    this.plantView.dispatch.update(0, true);
    this.cameraController.locked = true;
    sfx.play('siren');
    haptic([100, 60, 100]);
    this.endLine = this.wanderRng.pick(shiftEndLines);
    this.showOverlay('end');
    this.time.delayedCall(readingMs(this.endLine), () => {
      transitionTo(this, () => this.scene.start('report', { report: this.session.buildReport(), run: this.run, book: this.book }), { kind: 'loader', title: tr('plantScene.closing') });
    });
  }
}
