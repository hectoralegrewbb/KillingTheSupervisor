// Menú de acciones del combate: principal, habilidades, items, selección de
// objetivo y "perdés el turno". Solo arma botones; la lógica vive en CombatSystem.
// El área sale de combatLayout (en vertical los botones son más altos).
import { playerActions, actionMenus } from '../data/playerActions.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';

const buttonsTop = 15;
const gap = 4;
const maxButtonHeight = 64;

const captions = {
  main: 'TU TURNO',
  skills: 'HABILIDADES',
  items: 'ITEMS',
  tecnicas: 'TÉCNICAS DEL OFICIO',
};

export class CombatMenu {
  constructor(scene, combat, { onAction, onInfo, view, area }) {
    this.scene = scene;
    this.area = area;
    this.combat = combat;
    this.session = combat.session;
    this.onAction = onAction;
    this.onInfo = onInfo;
    this.view = view;
    this.buttons = [];
    createPanel(scene, area.x, area.y, area.width, area.height, { fill: palette.bgDeep });
    this.caption = scene.add.text(area.x + 8, area.y + 5, '', textStyle('label', { color: css(palette.muted) }));
    // En una interceptación no hay nada que reparar: EXPLICAR ocupa ese lugar.
    // TÉCNICAS aparece solo si el técnico compró alguna en el vestuario.
    const base = combat.isIntercept ? ['explicar', 'skills', 'items', 'huir'] : [...actionMenus.main];
    if (actionMenus.tecnicas.some((id) => combat.isActionUnlocked(id))) base.splice(2, 0, 'tecnicas');
    this.mainMenu = base;
  }

  clear() {
    this.buttons.forEach((button) => button.destroy());
    this.buttons = [];
    this.view.disableTargeting();
  }

  hide() {
    this.clear();
    this.caption.setText('TOCÁ LA PANTALLA PARA ACELERAR >>');
  }

  show() {
    if (this.combat.mustSkipTurn) this.renderSkip();
    else this.render('main');
  }

  render(menuId) {
    this.clear();
    const ids = menuId === 'main' ? [...this.mainMenu] : actionMenus[menuId].filter((id) => this.combat.isActionUnlocked(id));
    if (menuId !== 'main') ids.push('volver');
    const showFocus = menuId === 'skills' || menuId === 'tecnicas';
    const caption = showFocus ? `${captions[menuId]} · FOCO ${Math.round(this.combat.player.focus)}` : captions[menuId];
    this.caption.setText(caption);
    const area = this.area;
    const rows = Math.ceil(ids.length / 2);
    const width = Math.floor((area.width - 16 - gap) / 2);
    const height = Math.min(maxButtonHeight, Math.floor((area.height - buttonsTop - 5 - gap * (rows - 1)) / rows));
    ids.forEach((id, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const config = this.buttonConfig(id);
      this.buttons.push(new PixelButton(this.scene, {
        x: area.x + 8 + column * (width + gap),
        y: area.y + buttonsTop + row * (height + gap),
        width,
        height,
        ...config,
      }));
    });
  }

  buttonConfig(id) {
    const items = this.session.tech.items;
    if (id === 'skills') return { label: 'HABILIDADES', sublabel: `foco ${Math.round(this.combat.player.focus)}`, onClick: () => this.render('skills') };
    if (id === 'tecnicas') return { label: 'TÉCNICAS', sublabel: 'del árbol', accent: palette.orange, onClick: () => this.render('tecnicas') };
    if (id === 'items') return { label: 'ITEMS', sublabel: `mate x${items.mate} · cinta x${items.cinta}`, onClick: () => this.render('items') };
    if (id === 'volver') return { label: 'VOLVER', sublabel: '', accent: palette.muted, onClick: () => this.render('main') };
    const action = playerActions[id];
    const availability = this.combat.getActionAvailability(id);
    const count = action.item ? ` x${items[action.item]}` : '';
    const cost = `${action.minutes}'${action.focusCost ? ` ${action.focusCost}F` : ''}`;
    return {
      label: `${action.label}${count}`,
      sublabel: `${cost} · ${action.hint}`,
      enabled: availability.enabled,
      accent: id === 'reparar' ? palette.green : palette.yellow,
      onClick: () => this.choose(id),
      onDisabledClick: () => this.onInfo(availability.reason),
    };
  }

  choose(actionId) {
    const action = playerActions[actionId];
    const present = this.combat.presentEnemies();
    if (action.target === 'enemy' && present.length > 1) {
      this.startTargeting(actionId, present);
      return;
    }
    const targetSlot = action.target === 'enemy' && present.length ? present[0].slot : null;
    this.hide();
    this.onAction(actionId, targetSlot);
  }

  startTargeting(actionId, present) {
    this.clear();
    const area = this.area;
    this.caption.setText(`${playerActions[actionId].label}: TOCÁ A QUIÉN`);
    this.buttons.push(new PixelButton(this.scene, {
      x: area.x + 8,
      y: area.y + area.height - 34,
      width: area.width - 16,
      height: 26,
      label: 'VOLVER',
      accent: palette.muted,
      onClick: () => this.render('main'),
    }));
    this.view.enableTargeting(present.map((enemy) => enemy.slot), (slot) => {
      this.hide();
      this.onAction(actionId, slot);
    });
  }

  renderSkip() {
    this.clear();
    const area = this.area;
    this.caption.setText('NO PODÉS ACTUAR');
    this.buttons.push(new PixelButton(this.scene, {
      x: area.x + 8,
      y: area.y + buttonsTop,
      width: area.width - 16,
      height: Math.min(maxButtonHeight + 16, area.height - buttonsTop - 6),
      label: 'CONTINUAR',
      sublabel: 'Perdés el turno (2 minutos)',
      accent: palette.amber,
      onClick: () => {
        this.hide();
        this.onAction(null, null);
      },
    }));
  }
}
