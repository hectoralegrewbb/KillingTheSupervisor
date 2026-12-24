import { message as tr } from '../data/messages.js';
import { actionName, actionHint } from '../data/localeCatalog.js';
// Menú de acciones del combate: principal, habilidades, items, selección de
// objetivo y "perdés el turno". Solo arma botones; la lógica vive en CombatSystem.
// El área sale de combatLayout (en vertical los botones son más altos).
import { playerActions, actionMenus } from '../data/playerActions.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';

const buttonsTop = 15;
const gap = 4;
const maxButtonHeight = 106;

const captions = {
  main: tr('combatMenu.turn'),
  skills: tr('combatMenu.skills'),
  items: 'ITEMS',
  tecnicas: tr('combatMenu.techniques'),
  bolsillo: tr('combatMenu.pocket'),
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
    const keyboard = scene.input.keyboard;
    const handled = new WeakSet();
    const handle = event => {
      if (handled.has(event)) return;
      handled.add(event);
      if (event.repeat || !this.buttons.length || scene.playing || scene.finished) return;
      const key = event.key;
      if (key === 'Escape') { this.show(); return; }
      const entries = this.targets ?? this.buttons;
      const stride = this.targets ? 1 : this.columns;
      const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -stride, ArrowDown: stride }[key];
      if (typeof delta === 'number') {
        this.cursor = (this.cursor + delta + entries.length * 2) % entries.length;
        if (this.targets) this.targets.forEach((enemy, i) => this.view.enemyViews[enemy.slot].sprite.setTint(i === this.cursor ? 0xffcc44 : 0xffffff));
        else this.buttons.forEach((btn, i) => btn.setSelected(i === this.cursor));
      } else if (key === 'Enter' || key === ' ') {
        if (this.targets) return this.pickTarget(entries[this.cursor].slot);
        const btn = entries[this.cursor];
        if (btn.enabled) btn.onClick();
        else btn.onDisabledClick?.();
      }
    };
    keyboard?.on('keydown', handle);
    scene.events.once('shutdown', () => keyboard?.off('keydown', handle));
    createPanel(scene, area.x, area.y, area.width, area.height, { fill: palette.bgDeep });
    this.caption = scene.add.text(area.x + 8, area.y + 5, '', textStyle('label', { color: css(palette.muted) }));
    // En una interceptación no hay nada que reparar: EXPLICAR ocupa ese lugar.
    // TÉCNICAS aparece solo si el técnico compró alguna en el vestuario.
    const base = combat.isIntercept ? ['explicar', 'skills', 'items', 'huir'] : [...actionMenus.main];
    if (actionMenus.tecnicas.some((id) => combat.isActionUnlocked(id))) base.splice(2, 0, 'tecnicas');
    this.mainMenu = base;
  }

  clear() {
    this.targets = null;
    this.cursor = 0;
    this.columns = 1;
    this.buttons.forEach((button) => button.destroy());
    this.buttons = [];
    this.view.disableTargeting();
  }

  hide() {
    this.clear();
    this.caption.setText(tr('combatMenu.fast'));
  }

  show() {
    if (this.combat.mustSkipTurn) this.renderSkip();
    else this.render('main');
  }

  render(menuId) {
    this.clear();
    const ids = menuId === 'main' ? [...this.mainMenu] : actionMenus[menuId].filter((id) => this.combat.isActionUnlocked(id));
    if (menuId === 'items' && this.pocketCount()) ids.push('bolsillo');
    if (menuId !== 'main') ids.push('volver');
    const showFocus = menuId === 'skills' || menuId === 'tecnicas';
    const caption = showFocus ? `${captions[menuId]} · ${tr('combatMenu.focus')} ${Math.round(this.combat.player.focus)}` : captions[menuId];
    this.caption.setText(caption);
    const area = this.area;
    this.columns = ids.length > 4 && area.height < 172 && area.width >= 300 ? 3 : 2;
    const rows = Math.ceil(ids.length / this.columns);
    const width = Math.floor((area.width - 16 - gap * (this.columns - 1)) / this.columns);
    const height = Math.min(maxButtonHeight, Math.floor((area.height - buttonsTop - 5 - gap * (rows - 1)) / rows));
    ids.forEach((id, index) => {
      const column = index % this.columns;
      const row = Math.floor(index / this.columns);
      const config = this.coachConfig(id, this.buttonConfig(id));
      this.buttons.push(new PixelButton(this.scene, {
        x: area.x + 8 + column * (width + gap),
        y: area.y + buttonsTop + row * (height + gap),
        width,
        height,
        labelKind: 'bodyLarge',
        ...config,
      }));
    });
    // En la guía, el cursor arranca en el botón que hay que tocar.
    const first = this.scene.coach ? this.buttons.findIndex((button) => button.enabled) : -1;
    if (first > 0) {
      this.cursor = first;
      this.buttons.forEach((button, i) => button.setSelected(i === first));
    }
  }

  // En la guía, lo que todavía no toca queda bloqueado y explica por qué.
  coachConfig(id, config) {
    const reason = this.scene.coach?.lockReason(id);
    if (!reason) return config;
    return { ...config, enabled: false, onDisabledClick: () => this.onInfo(reason) };
  }

  // Cosas de un solo uso que lleva en el bolsillo.
  pocketCount() {
    return this.session.gear.pocket.filter((id) => actionMenus.bolsillo.includes(id)).length;
  }

  buttonConfig(id) {
    const items = this.session.tech.items;
    if (id === 'skills') {
      const hasAnswer = actionMenus.skills.some((skill) => this.combat.answerFor(skill));
      const focus = `${tr('combatMenu.focusLabel')} ${Math.round(this.combat.player.focus)}`;
      return { label: tr('combatMenu.skills'), sublabel: hasAnswer ? `${focus} · ${tr('combatMenu.hasAnswer')}` : focus, accent: hasAnswer ? palette.green : palette.yellow, onClick: () => this.render('skills') };
    }
    if (id === 'tecnicas') return { label: tr('combatMenu.tech'), sublabel: tr('combatMenu.skillTree'), accent: palette.orange, onClick: () => this.render('tecnicas') };
    if (id === 'bolsillo') return { label: tr('combatMenu.pocket'), sublabel: tr('combatMenu.pocketHint', { n: this.pocketCount() }), accent: palette.blue, onClick: () => this.render('bolsillo') };
    if (id === 'items') return { label: 'ITEMS', sublabel: `mate x${items.mate} · ${this.pocketCount() ? `${tr('combatMenu.pocket').toLowerCase()} x${this.pocketCount()}` : `${tr('combatMenu.tape')} x${items.cinta}`}`, onClick: () => this.render('items') };
    if (id === 'volver') return { label: tr('combatMenu.back'), sublabel: '', accent: palette.muted, onClick: () => this.render('main') };
    const action = playerActions[id];
    const availability = this.combat.getActionAvailability(id);
    const held = action.pocketItem ? this.session.gear.pocket.filter((item) => item === action.pocketItem).length : 0;
    const count = action.item ? ` x${items[action.item]}` : held > 1 ? ` x${held}` : '';
    const cost = `${action.minutes}'${action.focusCost ? ` ${action.focusCost}F` : ''}`;
    const asker = this.combat.answerFor(id);
    return {
      label: `${actionName(action)}${count}`,
      sublabel: asker ? `${cost} · ${tr('combatMenu.answer', { name: asker.archetype.shortName })}` : `${cost} · ${actionHint(action)}`,
      enabled: availability.enabled,
      accent: id === 'reparar' || asker ? palette.green : palette.yellow,
      onClick: () => this.choose(id),
      onDisabledClick: () => this.onInfo(availability.reason),
    };
  }

  confirmEscape() {
    this.clear();
    this.caption.setText(tr('combatMenu.fleePrompt'));
    const { x, y, width, height } = this.area;
    const h = Math.min(maxButtonHeight, Math.floor((height - buttonsTop - 5 - gap) / 2));
    const common = { x: x + 8, width: width - 16, height: h, labelKind: 'bodyLarge' };
    // HUIR está en la última fila, aun con técnicas. Un segundo toque ahí cancela.
    const stay = new PixelButton(this.scene, {
      ...common, y: y + buttonsTop + h + gap, label: tr('combatMenu.stay'), sublabel: tr('combatMenu.stayHint'),
      accent: palette.green, onClick: () => this.show(),
    });
    const attempt = new PixelButton(this.scene, {
      ...common, y: y + buttonsTop, label: tr('combatMenu.flee'),
      sublabel: tr('combatMenu.fleeHint', {min: playerActions.huir.minutes}),
      accent: palette.orange, onClick: () => {
        if (!this.buttons.includes(attempt)) return;
        this.hide();
        this.onAction('huir', null);
      },
    });
    this.buttons.push(stay, attempt);
    stay.setSelected(true);
  }

  choose(actionId) {
    if (actionId === 'huir') return this.confirmEscape();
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
    this.caption.setText(`${actionName(playerActions[actionId])} · ${tr('combatMenu.pick')}`);
    this.buttons.push(new PixelButton(this.scene, {
      x: area.x + 8,
      y: area.y + area.height - 60,
      width: area.width - 16,
      height: 52,
      labelKind: 'bodyLarge',
      label: tr('combatMenu.back'),
      accent: palette.muted,
      onClick: () => this.render('main'),
    }));
    this.targets = present;
    this.pickTarget = (slot) => {
      this.hide();
      this.onAction(actionId, slot);
    };
    this.view.enableTargeting(present.map(enemy => enemy.slot), this.pickTarget);
    const effect = playerActions[actionId].effects.find(e => e.vs || e.chanceBy);
    present.forEach(({ slot, archetypeId }, i) => {
      const view = this.view.enemyViews[slot];
      view.sprite.setTint(i ? 0xffffff : 0xffcc44);
      if (!effect) return;
      view.previousStatus = view.status.text;
      view.status.setText(effect.vs ? '×' + (effect.vs[archetypeId] ?? 1) : Math.round(100 * (effect.chanceBy[archetypeId] ?? 0.5)) + '%');
    });
  }

  renderSkip() {
    this.clear();
    const area = this.area;
    this.caption.setText(tr('combatMenu.blocked'));
    this.buttons.push(new PixelButton(this.scene, {
      x: area.x + 8,
      y: area.y + buttonsTop,
      width: area.width - 16,
      height: Math.min(maxButtonHeight + 16, area.height - buttonsTop - 6),
      label: tr('combatMenu.next'), labelKind: 'bodyLarge',
      sublabel: tr('combatMenu.skipped'),
      accent: palette.amber,
      onClick: () => {
        this.hide();
        this.onAction(null, null);
      },
    }));
  }
}
