// Nivel guía: enseña a jugar sobre un turno real con fallas guionadas, un paso por
// vez. Las tarjetas explican (el reloj se detiene) y los pasos de acción esperan a
// que el jugador haga lo que dice el cartel. En el combate manda CombatCoach.
// Se puede saltar en cualquier momento.
import { palette, textStyle, css } from '../ui/theme.js';
import { createCardOverlay, drawPanel, fixToCamera } from '../ui/uiKit.js';
import { createTextLink } from '../ui/textMenu.js';
import { reducedMotion } from '../ui/screen.js';
import { transitionTo } from '../ui/transitions.js';
import { markGuideSeen } from '../ui/betaPanel.js';
import { queueTutorialFailure } from '../systems/tutorialScript.js';
import { sfx } from '../ui/sfx.js';
import { CombatCoach } from './combatCoach.js';

const cards = {
  welcome: {
    title: 'GUÍA DE MANTENIMIENTO',
    lines: ['Sos el técnico de turno. Las máquinas fallan y tu trabajo es que las líneas no paren hasta la sirena.', 'Te voy a pedir una cosa por vez. Acá no se pierde nada.'],
    button: 'EMPEZAR',
  },
  map: {
    title: 'LA PLANTA',
    lines: ['Cada línea hace galletitas, de los silos al empaque. Si una máquina falla, la línea entera se para.', 'Primero, aprendé a mirar el mapa.'],
    button: 'SIGUIENTE',
  },
  hud: {
    title: 'TU PANTALLA',
    lines: ['Arriba está el reloj del turno. En el panel de ALARMAS aparecen las fallas y en el de TÉCNICO, su estado.', 'Si su PACIENCIA llega a cero, colapsa: pierde minutos y oficio.'],
    button: 'SIGUIENTE',
  },
  fight: {
    title: 'FALLA POR DESCUIDO',
    lines: ['Esta máquina la rompió alguien, y ese alguien está al lado mirando.', 'Se arregla en un combate por turnos. Te digo qué tocar en cada paso y lo demás queda bloqueado.'],
    button: 'A REPARAR',
  },
  repaired: {
    title: '¡LÍNEA EN MARCHA!',
    lines: ['Cada reparación suma OFICIO, que se gasta en el vestuario para mejorar al técnico.', 'Ahora va a fallar otra máquina.'],
    button: 'SIGUIENTE',
  },
  minigame: {
    title: 'FALLA POR DESGASTE',
    lines: ['Esta máquina se gastó con el uso: no hay a quién convencer ni combate.', 'Se arregla en el taller con un minijuego. Leé la consigna antes de tocar: equivocarte cuesta tiempo.'],
    button: 'AL TALLER',
  },
  quiet: {
    title: 'SIN ALARMAS',
    lines: ['Sin fallas, el tiempo también cuenta: lo bueno es adelantarse.', 'En ACTIVIDADES, la inspección baja el riesgo de que una máquina falle, la radio avisa qué se viene y el mate recupera paciencia.'],
    button: 'SIGUIENTE',
  },
  limits: {
    title: 'LO QUE NO SE PUEDE',
    lines: [
      'No se repara a distancia: el técnico tiene que llegar caminando.',
      'Huir de un combate deja la falla rota y la línea parada.',
      'Salir a mitad de turno es faltazo: repetís la planta y perdés oficio.',
    ],
    button: 'SIGUIENTE',
  },
  done: {
    title: 'LISTO PARA FICHAR',
    lines: ['Al final suena la sirena y el parte te pone nota de S a F. Con F te despiden.', 'La guía queda en el menú por si querés repasar.'],
    button: 'PARTIDA NUEVA',
  },
};

const hints = {
  look: 'PASO · Mové el mapa: arrastrá con el dedo o el mouse, o hacé zoom (pellizcá, o + y − en PC).',
  alarm: 'PASO · ¡Falló una máquina! Tocá la alarma que titila en el panel.',
  walking: 'El técnico camina solo hasta la máquina. No podés apurarlo y el reloj sigue corriendo.',
  retry: 'La falla sigue ahí. Tocá su alarma para volver.',
  second: 'PASO · Otra alarma. Tocala para ir.',
  activities: 'PASO · Tocá ACTIVIDADES, en el panel de ALARMAS.',
  pick: 'PASO · Elegí una actividad o cerrá el panel para seguir.',
};

const lookThreshold = 24;
const lookFallbackSeconds = 8;

export class TutorialGuide {
  constructor(scene) {
    this.scene = scene;
    this.step = 'welcome';
    this.holdsTime = true;
    this.cardItems = [];
    this.bannerItems = [];
    this.highlight = null;
  }

  start() {
    const { world } = this.scene.layout;
    this.scene.cameraController.centerOn({ x: world.x + world.width / 2, y: world.y + world.height / 2 });
    this.showCard('welcome', () => {
      this.scene.startShift();
      this.showCard('map', () => this.startLooking());
    });
  }

  // La planta lo llama en cada cuadro: los pasos de acción esperan acá.
  update(seconds) {
    if (this.step === 'look' && !this.currentCard) this.checkLooking(seconds);
    if (this.step === 'activities') this.checkActivities();
  }

  // ---------- Paso: mirar el mapa (reloj detenido) ----------

  startLooking() {
    this.step = 'look';
    this.holdsTime = true;
    const camera = this.scene.cameraController.camera;
    this.lookStart = { x: camera.scrollX, y: camera.scrollY, zoom: camera.zoom };
    this.lookTime = 0;
    this.showBanner(hints.look);
  }

  checkLooking(seconds) {
    const camera = this.scene.cameraController.camera;
    const start = this.lookStart;
    const moved = Math.hypot(camera.scrollX - start.x, camera.scrollY - start.y) > lookThreshold || Math.abs(camera.zoom - start.zoom) > 0.01;
    this.lookTime += seconds;
    if (moved) {
      this.finishLooking();
      return;
    }
    // Si el gesto no anda en ese dispositivo, aparece SEGUIR para no trabar la guía.
    if (this.lookTime >= lookFallbackSeconds && !this.lookOffered) {
      this.lookOffered = true;
      this.showBanner(hints.look, { label: 'SEGUIR', onClick: () => this.finishLooking() });
    }
  }

  finishLooking() {
    if (this.step !== 'look') return;
    this.step = 'hud';
    sfx.play('ready');
    this.showCard('hud', () => this.requestFailure('fight', hints.alarm));
  }

  // ---------- Pasos: fallas (el reloj corre) ----------

  requestFailure(kind, hint) {
    this.step = kind;
    queueTutorialFailure(this.scene.session, kind);
    this.holdsTime = false;
    this.showBanner(hint);
    this.scene.time.delayedCall(400, () => this.pointAtAlarm());
  }

  onSent() {
    if (this.holdsTime) return;
    this.clearHighlight();
    this.showBanner(hints.walking);
  }

  // Al llegar a la falla, antes de reparar, se explica qué hacer. Devuelve true si toma el control.
  beforeRepair(incident, startRepair) {
    const card = incident.causeId === 'desgaste' ? 'minigame' : 'fight';
    if (this.explained?.[card]) return false;
    this.explained = { ...this.explained, [card]: true };
    this.showCard(card, startRepair);
    return true;
  }

  // El combate de la guía lleva su propio entrenador.
  coachFor(incident) {
    if (!incident || incident.causeId === 'desgaste') return null;
    return new CombatCoach({ onSkip: () => this.scene.scene.get('combat')?.leaveGuide(() => this.skip()) });
  }

  afterRepair() {
    const session = this.scene.session;
    if (session.incidents.active.length) {
      this.showBanner(hints.retry);
      this.pointAtAlarm();
      return;
    }
    if (this.step === 'fight') this.showCard('repaired', () => this.requestFailure('minigame', hints.second));
    else this.showCard('quiet', () => this.startActivities());
  }

  // ---------- Paso: actividades sin alarmas (el reloj corre) ----------

  startActivities() {
    this.step = 'activities';
    this.holdsTime = false;
    this.activitiesOpened = false;
    this.showBanner(hints.activities);
    this.pointAt(this.scene.hud?.emptyText);
  }

  checkActivities() {
    const open = Boolean(this.scene.quietDialog);
    if (open && !this.activitiesOpened) {
      this.activitiesOpened = true;
      this.clearHighlight();
      this.showBanner(hints.pick);
      return;
    }
    if (!open && this.activitiesOpened) {
      this.step = 'limits';
      this.showCard('limits', () => this.showDone());
    }
  }

  showDone() {
    this.step = 'done';
    this.showCard('done', () => this.leave('mode'), { secondary: 'MENÚ', onSecondary: () => this.leave('main') });
  }

  // La sirena no debería sonar en la guía; si suena, se cierra igual.
  onShiftOver() {
    this.showDone();
  }

  skip() {
    sfx.play('click');
    this.leave('main');
  }

  leave(view) {
    if (this.leaving) return;
    this.leaving = true;
    markGuideSeen();
    this.clearCard();
    this.clearBanner();
    this.clearHighlight();
    transitionTo(this.scene, () => this.scene.scene.start('menu', { fromGame: true, view }), { kind: 'fade' });
  }

  // ---------- Tarjetas (el reloj se detiene) ----------

  showCard(id, onContinue, options = {}) {
    const { secondary = null, onSecondary = null } = options;
    const card = cards[id];
    this.holdsTime = true;
    this.clearCard();
    this.currentCard = { id, onContinue, options };
    this.clearBanner();
    this.clearHighlight();
    const scene = this.scene;
    const buttons = [{ label: card.button, labelKind: 'title', accent: palette.green, width: 220, onClick: () => { this.clearCard(); onContinue(); } }];
    if (secondary) buttons.push({ label: secondary, onClick: () => { this.clearCard(); onSecondary(); } });
    else buttons.push({ label: 'SALTAR GUÍA', accent: palette.muted, onClick: () => this.skip() });
    this.cardItems = createCardOverlay(scene, {
      area: scene.screenLayout.map,
      width: 360,
      shade: 0.55,
      blocks: [
        { text: card.title, kind: 'title', color: palette.yellow },
        ...card.lines.map((text, index) => ({ text, gap: index ? 6 : 10, color: index ? palette.muted : palette.text })),
      ],
      buttons,
    });
  }

  clearCard() {
    this.cardItems.forEach((item) => item.destroy());
    this.cardItems = [];
    this.currentCard = null;
  }

  // ---------- Cartel de acción ----------

  showBanner(text, extra = null) {
    this.clearBanner();
    this.bannerState = { text, extra };
    const scene = this.scene;
    const { map, minimap } = scene.screenLayout;
    const width = Math.max(180, minimap.x - map.x - 12);
    const x = map.x + 6;
    const label = scene.add.text(x + 8, 0, text, textStyle('body', { color: css(palette.text), wordWrap: { width: width - 16 }, lineSpacing: -3 })).setDepth(152);
    const skip = createTextLink(scene, { x: x + width - 4, y: 0, originX: 1, text: 'SALTAR GUÍA', depth: 152, onClick: () => this.skip() });
    const items = [label, skip];
    if (extra) items.push(createTextLink(scene, { x: x + 2, y: 0, text: extra.label, color: palette.green, depth: 152, onClick: extra.onClick }));
    const height = Math.ceil(label.height) + 26;
    const y = map.y + map.height - height - 6;
    label.setY(y + 5);
    items.slice(1).forEach((item) => item.setY(y + height - 22));
    const panel = drawPanel(scene.add.graphics().setDepth(151), x, y, width, height, { fill: palette.bgDeep, border: palette.blue, alpha: 0.95 });
    this.bannerItems = [panel, ...items].map((item) => fixToCamera(item));
    if (!reducedMotion()) {
      this.bannerItems.forEach((item) => {
        const finalY = item.y;
        item.setY(finalY + 12).setAlpha(0);
        scene.tweens.add({ targets: item, y: finalY, alpha: 1, duration: 220, ease: 'Back.easeOut' });
      });
    }
  }

  clearBanner() {
    this.bannerItems.forEach((item) => item.destroy());
    this.bannerItems = [];
    this.bannerState = null;
  }

  // ---------- Marco que late sobre lo que hay que tocar ----------

  pointAtAlarm() {
    const hud = this.scene.hud;
    const entry = hud?.entries?.[0];
    if (!entry?.incident) return;
    this.drawHighlight({ x: entry.x, y: entry.y, width: entry.width, height: hud.entryHeight - 1 });
    this.pointing = 'alarm';
  }

  pointAt(button) {
    if (!button?.container) return;
    this.drawHighlight({ x: button.container.x, y: button.container.y, width: button.width, height: button.height });
    this.pointing = 'button';
  }

  drawHighlight({ x, y, width, height }) {
    this.clearHighlight();
    const graphics = fixToCamera(this.scene.add.graphics().setDepth(90));
    graphics.lineStyle(2, palette.yellow, 1).strokeRect(x - 2, y - 2, width + 4, height + 4);
    this.highlight = graphics;
    this.scene.tweens.add({ targets: graphics, alpha: 0.2, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  clearHighlight() {
    this.highlight?.destroy();
    this.highlight = null;
    this.pointing = null;
  }

  // Al rotar la pantalla se redibuja lo que estaba a la vista.
  relayout() {
    if (this.currentCard) {
      const { id, onContinue, options } = this.currentCard;
      this.showCard(id, onContinue, options);
      return;
    }
    const pointing = this.pointing;
    if (this.bannerState) this.showBanner(this.bannerState.text, this.bannerState.extra);
    if (pointing === 'alarm') this.pointAtAlarm();
    if (pointing === 'button') this.pointAt(this.scene.hud?.emptyText);
  }
}
