// Nivel guía: enseña a jugar sobre un turno real con fallas guionadas. Alterna
// tarjetas de lectura (el reloj se detiene) con pasos de acción (el reloj corre y
// un cartel abajo del mapa dice qué hacer). Se puede saltar en cualquier momento.
import { palette, textStyle, css } from '../ui/theme.js';
import { createCardOverlay, drawPanel, fixToCamera } from '../ui/uiKit.js';
import { createTextLink } from '../ui/textMenu.js';
import { reducedMotion } from '../ui/screen.js';
import { transitionTo } from '../ui/transitions.js';
import { markGuideSeen } from '../ui/betaPanel.js';
import { queueTutorialFailure } from '../systems/tutorialScript.js';
import { sfx } from '../ui/sfx.js';

const cards = {
  welcome: {
    title: 'GUÍA DE MANTENIMIENTO',
    lines: ['Durante el turno las máquinas fallan. Tu trabajo es que las líneas no paren.', 'Son dos fallas de práctica. Acá no se pierde nada.'],
    button: 'EMPEZAR',
  },
  map: {
    title: 'LA PLANTA',
    lines: ['Cada línea hace galletitas, de los silos al empaque. Si una máquina falla, la línea se para.', 'Arrastrá para mover el mapa. Pellizcá, o usá + y − en PC, para el zoom.'],
    button: 'SIGUIENTE',
  },
  fight: {
    title: 'GENTE ENCIMA',
    lines: ['REPARAR llena la barra verde. Cada persona presente la frena un 10%.', 'En HABILIDADES, EXPLICAR convence a uno y LLAVE ZURDA lo manda lejos un rato. Cuidá tu PACIENCIA: si llega a cero, colapsás.'],
    button: 'A REPARAR',
  },
  repaired: {
    title: '¡LÍNEA EN MARCHA!',
    lines: ['Cada reparación suma OFICIO, que se gasta en el vestuario para mejorar al técnico.', 'Ahora viene otra falla.'],
    button: 'SIGUIENTE',
  },
  minigame: {
    title: 'SIN CULPABLES',
    lines: ['Las fallas por desgaste no tienen a quién convencer: se arreglan con un minijuego técnico.', 'Leé la consigna y resolvelo antes de que se termine el tiempo.'],
    button: 'AL TALLER',
  },
  quiet: {
    title: 'SIN ALARMAS',
    lines: ['Cuando no hay fallas, tocá ACTIVIDADES: revisar equipos baja el riesgo de que fallen, la radio avisa qué se viene y el mate recupera paciencia.'],
    button: 'SIGUIENTE',
  },
  done: {
    title: 'LISTO PARA FICHAR',
    lines: ['Al final suena la sirena y el parte te pone nota de S a F. Con F te despiden.', 'Si te vas a mitad de turno es faltazo: repetís la planta y perdés oficio.'],
    button: 'PARTIDA NUEVA',
  },
};

const hints = {
  alarm: '¡Falló una máquina! Tocá la alarma del panel o la máquina que titila.',
  walking: 'El técnico camina solo hasta la falla. Mientras tanto, el reloj corre.',
  retry: 'La falla sigue ahí. Tocá la alarma para volver.',
  minigame: 'Otra falla, esta vez por desgaste. Andá a verla.',
};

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
      this.showCard('map', () => this.requestFailure('fight', hints.alarm));
    });
  }

  // ---------- Pasos ----------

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

  // Al llegar a la falla, antes de pelear, se explica qué hacer. Devuelve true si toma el control.
  beforeRepair(incident, startRepair) {
    const card = incident.causeId === 'desgaste' ? 'minigame' : 'fight';
    if (this.explained?.[card]) return false;
    this.explained = { ...this.explained, [card]: true };
    this.showCard(card, startRepair);
    return true;
  }

  afterRepair(result) {
    const session = this.scene.session;
    if (session.incidents.active.length) {
      this.showBanner(hints.retry);
      this.pointAtAlarm();
      return;
    }
    if (this.step === 'fight') this.showCard('repaired', () => this.requestFailure('minigame', hints.minigame));
    else this.showCard('quiet', () => this.showCard('done', () => this.leave('mode'), { secondary: 'MENÚ', onSecondary: () => this.leave('main') }));
  }

  // La sirena no debería sonar en la guía; si suena, se cierra igual.
  onShiftOver() {
    this.showCard('done', () => this.leave('mode'), { secondary: 'MENÚ', onSecondary: () => this.leave('main') });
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

  // ---------- Cartel de acción (el reloj corre) ----------

  showBanner(text) {
    this.clearBanner();
    const scene = this.scene;
    const { map, minimap } = scene.screenLayout;
    const width = Math.max(180, minimap.x - map.x - 12);
    const x = map.x + 6;
    const label = scene.add.text(x + 8, 0, text, textStyle('body', { color: css(palette.text), wordWrap: { width: width - 16 }, lineSpacing: -3 })).setDepth(152);
    const skip = createTextLink(scene, { x: x + width - 4, y: 0, originX: 1, text: 'SALTAR GUÍA', depth: 152, onClick: () => this.skip() });
    const height = Math.ceil(label.height) + 26;
    const y = map.y + map.height - height - 6;
    label.setY(y + 5);
    skip.setY(y + height - 22);
    const panel = drawPanel(scene.add.graphics().setDepth(151), x, y, width, height, { fill: palette.bgDeep, border: palette.blue, alpha: 0.95 });
    this.bannerItems = [panel, label, skip].map((item) => fixToCamera(item));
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
  }

  // Marco que late sobre la primera alarma del panel.
  pointAtAlarm() {
    this.clearHighlight();
    const hud = this.scene.hud;
    const entry = hud?.entries?.[0];
    if (!entry?.incident) return;
    const graphics = fixToCamera(this.scene.add.graphics().setDepth(90));
    graphics.lineStyle(2, palette.yellow, 1).strokeRect(entry.x - 2, entry.y - 2, entry.width + 4, hud.entryHeight + 1);
    this.highlight = graphics;
    this.scene.tweens.add({ targets: graphics, alpha: 0.2, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  clearHighlight() {
    this.highlight?.destroy();
    this.highlight = null;
  }

  // Al rotar la pantalla se redibuja lo que estaba a la vista.
  relayout() {
    if (this.currentCard) {
      const { id, onContinue, options } = this.currentCard;
      this.showCard(id, onContinue, options);
      return;
    }
    if (this.bannerItems.length) this.showBanner(this.bannerItems[1].text);
    if (this.highlight) this.pointAtAlarm();
  }
}
