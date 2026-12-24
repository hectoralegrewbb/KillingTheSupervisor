// Guía dentro del combate. Un paso por vez: dice qué tocar, deja habilitado solo
// eso y explica por qué lo demás no se puede todavía. Tapa el log con un cartel.
import { palette, textStyle, css } from '../ui/theme.js';
import { drawPanel } from '../ui/uiKit.js';
import { createTextLink } from '../ui/textMenu.js';
import { actionMenus } from '../data/playerActions.js';

const freeActions = ['reparar', 'skills', 'items', 'bolsillo', ...actionMenus.skills, ...actionMenus.items, ...actionMenus.bolsillo];

const steps = {
  reparar: {
    title: 'PASO 1 DE 4 · REPARAR',
    text: 'La barra verde es el arreglo: cuando se llena, la línea arranca. Tocá REPARAR. El número con \' son los minutos que gasta.',
    allow: ['reparar'],
    wrong: 'Todavía no. Primero tocá REPARAR.',
  },
  respuesta: {
    title: 'PASO 2 DE 4 · SU RESPUESTA',
    text: 'Con alguien encima reparás 10% más lento. Arriba de cada uno dice qué lo frena: al operario, MIRADA. Abrí HABILIDADES y tocá MIRADA MTTO.',
    allow: ['skills', 'mirada'],
    wrong: 'Todavía no. Abrí HABILIDADES y tocá MIRADA MTTO.',
  },
  llave: {
    title: 'PASO 3 DE 4 · SACARLO',
    text: 'Si sigue ahí, puede deshacerte el arreglo. LLAVE ZURDA gasta 20 de FOCO y lo saca 3 rondas. Tocala en HABILIDADES.',
    allow: ['skills', 'llaveZurda'],
    wrong: 'Todavía no. En HABILIDADES, tocá LLAVE ZURDA.',
  },
  libre: {
    title: 'PASO 4 DE 4 · TERMINAR',
    text: 'Sin nadie encima reparás más rápido. Terminá con REPARAR. Ya podés usar todo: EXPLICAR sirve con cualquiera y el MATE recupera paciencia.',
    allow: freeActions,
    wrong: 'Eso no se puede en la guía.',
  },
};

const fleeReason = 'En la guía no se huye. En el juego, HUIR te saca, pero la falla queda rota y la línea parada.';

export class CombatCoach {
  constructor({ onSkip }) {
    this.onSkip = onSkip;
    this.step = 'reparar';
    this.prefix = '';
    this.items = [];
  }

  attach(scene, layout) {
    this.scene = scene;
    this.box = layout.logBox;
    this.render();
    scene.events.once('shutdown', () => this.clear());
  }

  // Motivo por el que un botón está bloqueado en este paso, o null si se puede usar.
  lockReason(id) {
    if (id === 'volver') return null;
    if (id === 'huir') return fleeReason;
    return steps[this.step].allow.includes(id) ? null : steps[this.step].wrong;
  }

  // Después de cada turno decide si se pasa al paso siguiente.
  afterTurn(combat, actionId) {
    if (combat.outcome) return;
    const someone = combat.presentEnemies().length > 0;
    const previous = this.step;
    this.prefix = '';
    if (this.step === 'reparar' && actionId === 'reparar') this.step = someone ? 'respuesta' : 'libre';
    else if (this.step === 'respuesta' && actionId === 'mirada') {
      if (!someone) this.prefix = '¡Se fue convencido! ';
      this.step = someone && combat.player.focus >= 20 ? 'llave' : 'libre';
    } else if (this.step === 'llave' && actionId === 'llaveZurda') this.step = 'libre';
    if (this.step !== previous) this.render();
  }

  // Aviso corto en rojo (botón bloqueado o acción inválida); después vuelve el paso.
  notice(text) {
    this.render(text);
    this.scene.time.removeEvent(this.noticeTimer);
    this.noticeTimer = this.scene.time.delayedCall(2600, () => this.render());
  }

  render(alert = null) {
    this.clear();
    const scene = this.scene;
    const { x, y, width, height } = this.box;
    const step = steps[this.step];
    const panel = drawPanel(scene.add.graphics().setDepth(60), x, y, width, height, { fill: palette.bgDeep, border: alert ? palette.red : palette.yellow, alpha: 1 });
    const title = scene.add.text(x + 8, y + 5, step.title, textStyle('label', { color: css(palette.yellow) })).setDepth(61);
    const skip = createTextLink(scene, { x: x + width - 6, y: y + 3, originX: 1, text: 'SALTAR GUÍA', depth: 61, onClick: () => this.onSkip?.() });
    const body = alert ?? `${this.prefix}${step.text}`;
    // Si el título no deja lugar, SALTAR GUÍA baja a la esquina de abajo.
    if (title.width + skip.width + 12 > width) skip.setPosition(x + width - 6, y + height - 2).setOrigin(1, 1);
    const text = scene.add.text(x + 8, y + 20, body, textStyle('body', { color: css(alert ? palette.red : palette.text), wordWrap: { width: width - 16 }, lineSpacing: -3 })).setDepth(61);
    this.items = [panel, title, skip, text];
  }

  clear() {
    this.items.forEach((item) => item.destroy());
    this.items = [];
  }
}
