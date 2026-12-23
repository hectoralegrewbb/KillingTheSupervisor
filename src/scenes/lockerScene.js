// Vestuario entre días (la "hoguera" de esta partida): se gasta el oficio en subir
// atributos y comprar ventajas del árbol; cada cambio se guarda al instante.
// Después, a fichar en la planta nueva. Horizontal: técnico a la izquierda y
// atributos a la derecha. Vertical: todo apilado (con scroll si no entra).
import { attributes, attributeOrder, techClasses, appearanceOptions } from '../data/techClasses.js';
import { perksByBranch, helperNode } from '../data/skillTree.js';
import { levelCost, levelUpState, levelUp, perkState, buyPerk, totalLevel, attributeEffectText } from '../systems/techProfile.js';
import { saveRun, createDaySession } from '../systems/runManager.js';
import { generatePlayerTexture, playerTextureKey } from '../ui/pixelArt.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { createTextLink } from '../ui/textMenu.js';
import { screenInfo, onScreenResize } from '../ui/screen.js';
import { transitionTo } from '../ui/transitions.js';
import { sfx } from '../ui/sfx.js';
import { mixer } from '../ui/mixer.js';
import { message as tr } from '../data/messages.js';
import { openGear } from '../ui/gearPanel.js';
import { PixelButton } from '../ui/uiKit.js';
import { openShop, pocketSize } from '../systems/gearBag.js';
import { formatThousands } from '../systems/scoreSystem.js';

export class LockerScene extends Phaser.Scene {
  constructor() {
    super('vestuario');
  }

  init(data) {
    this.run = data.run;
    this.changed = null;
    this.message = data.message ?? 'Gastá tu oficio. Los niveles se pierden si te despiden.';
    this.messageColor = data.messageColor ?? palette.muted;
    this.starting = false;
    this.gearOpen = false;
  }

  create() {
    mixer.setState('locker');
    this.screen = screenInfo(this);
    this.items = [];
    const { width, height } = this.screen;
    this.add.tileSprite(0, 0, width, height, 'floorTile').setOrigin(0).setScrollFactor(0);
    this.add.rectangle(0, 0, width, height, palette.bgDeep, 0.78).setOrigin(0).setScrollFactor(0);
    this.commitTech({ ...this.run.tech, gear: openShop(this.run.tech.gear, this.run.day) });
    generatePlayerTexture(this, this.run.tech.appearance, appearanceOptions);
    this.render();
    onScreenResize(this, () => this.scene.restart({ run: this.run, message: this.message, messageColor: this.messageColor }));
  }

  keep(object) {
    this.items.push(object);
    return object;
  }

  render() {
    this.items.forEach((item) => item.destroy());
    this.items = [];
    const { portrait } = this.screen;
    const listTop = this.drawHeader();
    const listRect = portrait
      ? { x: 12, y: listTop, width: this.screen.width - 24 }
      : { x: Math.round(this.screen.width * 0.3), y: listTop, width: Math.round(this.screen.width * 0.7) - 14 };
    if (!portrait) this.drawTechCard({ x: 0, y: listTop, width: listRect.x - 8 });
    const bottom = this.drawAttributeRows(listRect);
    this.drawFooter(bottom, portrait ? null : { x: 0, width: listRect.x - 8 });
  }

  drawHeader() {
    const { width, portrait, centerX } = this.screen;
    const tech = this.run.tech;
    this.keep(this.add.text(portrait ? centerX : 12, 10, `VESTUARIO · DÍA ${this.run.day}`, textStyle('title', { color: css(palette.yellow) })).setOrigin(portrait ? 0.5 : 0, 0));
    const oficioText = `OFICIO ${formatThousands(tech.oficio)} · próximo nivel ${levelCost(tech)}`;
    if (!portrait) {
      this.keep(this.add.text(width - 12, 12, oficioText, textStyle('body', { color: css(palette.green) })).setOrigin(1, 0));
      return 40;
    }
    this.keep(this.add.text(centerX, 32, oficioText, textStyle('body', { color: css(palette.green) })).setOrigin(0.5, 0));
    // En vertical el técnico va en una franja arriba de la lista.
    this.drawTechCard({ x: 0, y: 54, width }, true);
    return 128;
  }

  drawTechCard(rect, compact = false) {
    const tech = this.run.tech;
    const techClass = techClasses[tech.classId];
    const scale = compact ? 3 : 6;
    const spriteX = compact ? rect.x + 40 : rect.x + rect.width / 2;
    const spriteY = compact ? rect.y + 62 : rect.y + 130;
    this.keep(this.add.ellipse(spriteX, spriteY + 2, 50, 8, 0x000000, 0.35));
    this.keep(this.add.sprite(spriteX, spriteY, playerTextureKey, 0).setOrigin(0.5, 1).setScale(scale));
    const textX = compact ? rect.x + 76 : rect.x + rect.width / 2;
    const originX = compact ? 0 : 0.5;
    const top = compact ? rect.y + 8 : spriteY + 10;
    const wrap = compact ? rect.width - 90 : rect.width - 16;
    this.keep(this.add.text(textX, top, tech.name.toUpperCase(), textStyle('label', { color: css(palette.yellow), align: compact ? 'left' : 'center', wordWrap: { width: wrap } })).setOrigin(originX, 0));
    this.keep(this.add.text(textX, top + 16, techClass.label, textStyle('label', { color: css(palette.muted) })).setOrigin(originX, 0));
    const plural = (count, singular, pluralForm) => `${count} ${count === 1 ? singular : pluralForm}`;
    const owned = tech.perks.length ? plural(tech.perks.length, 'ventaja', 'ventajas') : 'sin ventajas';
    const detail = `Nivel ${totalLevel(tech)} · ${plural(tech.levelsBought, 'nivel comprado', 'niveles comprados')} · ${owned}`;
    this.keep(this.add.text(textX, top + 28, detail, textStyle('body', { color: css(palette.muted), align: compact ? 'left' : 'center', wordWrap: { width: wrap } })).setOrigin(originX, 0));
  }

  // Cada atributo: nombre, nivel, efecto, botón SUBIR y sus dos ventajas del árbol.
  drawAttributeRows(rect) {
    const { portrait } = this.screen;
    const tech = this.run.tech;
    const rowHeight = portrait ? 62 : 52;
    attributeOrder.forEach((id, index) => {
      const y = rect.y + index * rowHeight;
      const attribute = attributes[id];
      const level = tech.attributes[id];
      const active = this.changed === id;
      if (active) this.keep(this.add.rectangle(rect.x - 4, y - 5, rect.width + 8, rowHeight - 2, 0x183929).setOrigin(0));
      const gauge = this.keep(this.add.graphics());
      for (let n = 0; n < 20; n++) {
        gauge.fillStyle(n < level ? attribute.color : palette.border).fillRect(rect.x + 8 * n, y + 12, 6, 3);
      }
      const state = levelUpState(tech, id);
      this.keep(this.add.text(rect.x, y, attribute.label.toUpperCase(), textStyle('label', { color: css(attribute.color) })));
      this.keep(this.add.text(rect.x + 124, y, String(level) + (active ? ' +1' : ''), textStyle('label', { color: css(active ? palette.green : palette.text) })));
      const effectX = rect.x;
      const effectY = y + 16;
      this.keep(this.add.text(effectX, effectY, attributeEffectText(tech, id), textStyle('body', { color: css(palette.muted) })));
      this.keep(createTextLink(this, {
        x: rect.x + rect.width,
        y: y - 6,
        originX: 1,
        text: '+ SUBIR',
        color: state.enabled ? palette.green : palette.dim,
        hover: state.enabled ? palette.yellow : palette.dim,
        onClick: () => this.tryLevelUp(id),
      }));
      const chipY = y + 34;
      (perksByBranch[id] ?? []).forEach((perk, perkIndex) => this.drawPerkChip(perk, rect.x + perkIndex * Math.round(rect.width / 2), chipY));
    });
    const helperY = rect.y + attributeOrder.length * rowHeight + 2;
    this.drawPerkChip(helperNode, rect.x, helperY, helperNode.available ? null : `${helperNode.label} · ${helperNode.soonText}`);
    return helperY + 22;
  }

  drawPerkChip(perk, x, y, overrideText = null) {
    const state = perkState(this.run.tech, perk.id);
    let text;
    let color;
    if (state.owned) {
      text = `${perk.label} · LISTA`;
      color = palette.green;
    } else if (state.enabled) {
      text = `${perk.label} (${state.cost})`;
      color = palette.yellow;
    } else {
      text = perk.requires ? `${perk.label} · nv ${perk.requires}` : `${perk.label} · ${perk.requiresLevelsBought} niveles comprados (${perk.cost})`;
      color = palette.dim;
    }
    this.keep(createTextLink(this, {
      x: x - 6,
      y: y - 6,
      kind: 'body',
      text: overrideText ?? text,
      color,
      hover: state.enabled ? palette.green : color,
      onClick: () => this.tryBuyPerk(perk),
    }));
  }

  // En horizontal el mensaje va en la columna del técnico; en vertical, arriba de los botones.
  drawFooter(contentBottom, messageColumn = null) {
    const { width, height } = this.screen;
    // En vertical el botón de equipo va debajo de la lista; en horizontal, en la columna del técnico.
    const footerY = Math.max(contentBottom + (messageColumn ? 30 : 96), height - 22);
    if (messageColumn) {
      this.keep(this.add
        .text(messageColumn.x + messageColumn.width / 2, 250, this.message, textStyle('body', { color: css(this.messageColor), align: 'center', wordWrap: { width: messageColumn.width - 16 } }))
        .setOrigin(0.5, 0));
      // Siempre a la vista, sin tener que bajar hasta el final de la lista.
      this.drawGearButton(messageColumn.x + 8, height - 58, messageColumn.width - 16);
    } else {
      this.drawGearButton(12, contentBottom + 6, width - 24, false);
      this.keep(this.add.text(width / 2, footerY - 26, this.message, textStyle('body', { color: css(this.messageColor), align: 'center', wordWrap: { width: width - 32 } })).setOrigin(0.5, 1));
    }
    this.keep(createTextLink(this, { x: 12, y: footerY, originY: 0.5, text: 'MENÚ', onClick: () => this.goToMenu() }));
    this.keep(createTextLink(this, { x: width - 12, y: footerY, originX: 1, originY: 0.5, kind: 'title', color: palette.green, hover: palette.yellow, text: '¡A FICHAR!', onClick: () => this.startDay() }));
    this.enableScroll(footerY + 20);
  }

  drawGearButton(x, y, width, fixed = true) {
    const { gear } = this.run.tech;
    this.keep(new PixelButton(this, {
      x, y, width, height: 34, label: tr('lockerScene.gear'), labelKind: 'body', accent: palette.yellow, fixed, depth: 20,
      sublabel: gear.lost.length ? `${gear.lost.length} en objetos perdidos` : `bolsillo ${gear.pocket.length}/${pocketSize(gear)}`,
      onClick: () => this.openGear(),
    }));
  }

  enableScroll(contentHeight) {
    const camera = this.cameras.main;
    if (contentHeight <= this.screen.height || this.scrollBound) {
      if (contentHeight > this.screen.height) camera.setBounds(0, 0, this.screen.width, contentHeight);
      return;
    }
    this.scrollBound = true;
    camera.setBounds(0, 0, this.screen.width, contentHeight);
    let drag = null;
    this.input.on('pointerdown', (pointer) => {
      drag = { y: pointer.y, scroll: camera.scrollY };
    });
    this.input.on('pointermove', (pointer) => {
      if (drag && pointer.isDown) camera.scrollY = drag.scroll - (pointer.y - drag.y);
    });
    this.input.on('pointerup', () => {
      drag = null;
    });
    this.input.on('wheel', (pointer, objects, deltaX, deltaY) => {
      camera.scrollY += deltaY * 0.5;
    });
  }

  // ---------- Acciones ----------

  setMessage(text, color) {
    this.message = text;
    this.messageColor = color;
  }

  tryLevelUp(attributeId) {
    this.changed = null;
    const state = levelUpState(this.run.tech, attributeId);
    if (!state.enabled) {
      sfx.play('deny');
      this.setMessage(state.reason, palette.amber);
    } else {
      this.changed = attributeId;
      this.run.tech = levelUp(this.run.tech, attributeId);
      saveRun(this.run);
      sfx.play('heal');
      this.setMessage(`${attributes[attributeId].label} sube a ${this.run.tech.attributes[attributeId]}: ${attributeEffectText(this.run.tech, attributeId)}.`, palette.green);
    }
    this.render();
  }

  tryBuyPerk(perk) {
    this.changed = null;
    const state = perkState(this.run.tech, perk.id);
    if (!state.enabled) {
      sfx.play('deny');
      this.setMessage(state.owned ? `${perk.label}: ${perk.text}` : `${perk.label}: ${perk.text} ${state.reason}`, state.owned ? palette.green : palette.amber);
    } else {
      this.run.tech = buyPerk(this.run.tech, perk.id);
      saveRun(this.run);
      sfx.play('win');
      this.setMessage(`¡${perk.label}! ${perk.text}`, palette.green);
    }
    this.render();
  }

  commitTech(tech) {
    this.run.tech = tech;
    saveRun(this.run);
  }

  openGear() {
    if (this.gearOpen || this.starting) return;
    this.gearOpen = true;
    openGear(this, { shop: true, tech: () => this.run.tech, commit: (tech) => this.commitTech(tech) }, {
      onClose: () => {
        this.gearOpen = false;
        this.changed = null;
        this.render();
      },
    });
  }

  goToMenu() {
    transitionTo(this, () => this.scene.start('menu', { fromGame: true }), { kind: 'fade' });
  }

  startDay() {
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    // Lo que quedó en objetos perdidos ya no vuelve.
    this.commitTech({ ...this.run.tech, gear: { ...this.run.tech.gear, lost: [] } });
    const session = createDaySession(this.run);
    transitionTo(this, () => this.scene.start('plant', { session, run: this.run }), { kind: 'loader', title: 'FICHANDO' });
  }
}
