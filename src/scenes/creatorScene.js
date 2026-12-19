// Creación del técnico en dos pasos: OFICIO (clase estilo Souls con sus
// atributos de arranque) y PINTA (apariencia y nombre). Al fichar arranca la
// partida nueva. Si cambia el tamaño de pantalla se rearma con el borrador.
import { attributes, attributeOrder, techClasses, classOrder, appearanceOptions, appearanceOrder, appearanceLabels, maxNameLength } from '../data/techClasses.js';
import { createTech, defaultAppearance, randomAppearance, randomName, sanitizeName } from '../systems/techProfile.js';
import { startNewRun, createDaySession } from '../systems/runManager.js';
import { generatePlayerTexture } from '../ui/pixelArt.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { createTextLink, createArrowSelector } from '../ui/textMenu.js';
import { promptText } from '../ui/domPrompt.js';
import { screenInfo, onScreenResize } from '../ui/screen.js';
import { transitionTo } from '../ui/transitions.js';
import { sfx } from '../ui/sfx.js';
import { reducedMotion } from '../ui/screen.js';
import { burst, staggerIn } from '../ui/juice.js';

const previewKey = 'char_preview';
const barSegments = 10;

export class CreatorScene extends Phaser.Scene {
  constructor() {
    super('creator');
  }

  init(data) {
    this.modeId = data.modeId ?? 'completo';
    this.forcedSeed = data.forcedSeed ?? null;
    this.step = data.step ?? 'oficio';
    this.draft = data.draft ?? { classId: 'todero', appearance: defaultAppearance('todero'), customLook: false, name: randomName() };
    this.starting = false;
  }

  create() {
    this.screen = screenInfo(this);
    this.items = [];
    this.walkTimer = null;
    this.drawBackground();
    this.render();
    this.bindKeyboard();
    onScreenResize(this, () => this.scene.restart({ modeId: this.modeId, forcedSeed: this.forcedSeed, step: this.step, draft: this.draft }));
  }

  drawBackground() {
    const { width, height } = this.screen;
    this.add.tileSprite(0, 0, width, height, 'floorTile').setOrigin(0);
    this.add.rectangle(0, 0, width, height, palette.bgDeep, 0.72).setOrigin(0);
    this.add.tileSprite(0, 0, width, 4, 'hazard').setOrigin(0);
    this.add.tileSprite(0, height - 4, width, 4, 'hazard').setOrigin(0);
  }

  // PC: ← → cambian el oficio, Enter avanza y Esc vuelve. No actúa mientras el
  // diálogo del nombre está abierto.
  bindKeyboard() {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const handler = (event) => {
      if (this.starting || document.querySelector('dialog[open]') || !this.input.enabled) return;
      const code = event.code;
      if (this.step === 'oficio' && (code === 'ArrowLeft' || code === 'KeyA')) { sfx.play('tick'); this.cycleClass(-1, -1); }
      else if (this.step === 'oficio' && (code === 'ArrowRight' || code === 'KeyD')) { sfx.play('tick'); this.cycleClass(1, 1); }
      else if (code === 'Enter' || code === 'NumpadEnter') {
        sfx.play('click');
        if (this.step === 'oficio') this.goToStep('pinta');
        else this.startGame();
      } else if (code === 'Escape') {
        sfx.play('click');
        if (this.step === 'pinta') this.goToStep('oficio');
        else this.backToMenu();
      }
    };
    keyboard.on('keydown', handler);
    this.events.once('shutdown', () => keyboard.off('keydown', handler));
  }

  keep(object) {
    this.items.push(object);
    return object;
  }

  // Columnas: horizontal → muñeco a la izquierda y opciones a la derecha;
  // vertical → muñeco arriba y opciones abajo.
  get frame() {
    const { width, height, portrait } = this.screen;
    if (portrait) {
      // En pantallas altas las filas respiran y el bloque se centra en el espacio
      // libre (antes quedaba medio celular vacío abajo).
      const room = Math.max(0, height - 58 - 412);
      const rowExtra = Math.min(8, Math.floor(room / 21));
      const shift = Math.round(Math.min(110, (room - rowExtra * 7) / 2));
      return { portrait, preview: { x: Math.round(width / 2), y: 150 + shift, scale: 6 }, panel: { x: 16, y: 176 + shift, width: width - 32 }, rowHeight: 22 + rowExtra, bottomY: height - 28 };
    }
    const leftWidth = Math.round(width * 0.36);
    return { portrait, preview: { x: Math.round(leftWidth / 2), y: 214, scale: 7 }, panel: { x: leftWidth + 8, y: 54, width: width - leftWidth - 24 }, bottomY: height - 22 };
  }

  render({ hop = false, direction = 0 } = {}) {
    this.items.forEach((item) => item.destroy());
    this.items = [];
    this.walkTimer?.remove();
    this.drawPreview(hop);
    if (this.step === 'pinta') this.renderLook();
    else this.renderClass(direction);
  }

  drawPreview(hop = false) {
    const { preview } = this.frame;
    generatePlayerTexture(this, this.draft.appearance, appearanceOptions, previewKey);
    const shadow = this.keep(this.add.ellipse(preview.x, preview.y + 2, 18 * preview.scale * 0.6, 10, 0x000000, 0.35));
    shadow.setDepth(1);
    const sprite = this.keep(this.add.sprite(preview.x, preview.y, previewKey, 0).setOrigin(0.5, 1).setScale(preview.scale).setDepth(2));
    // Saltito con polvo al cambiar de oficio o de pinta.
    if (hop && !reducedMotion()) {
      sprite.setY(preview.y - 14);
      this.tweens.add({ targets: sprite, y: preview.y, duration: 320, ease: 'Bounce.easeOut' });
      this.time.delayedCall(170, () => burst(this, preview.x, preview.y, { colors: [palette.muted, palette.borderLight], count: 10, speed: [25, 70], spread: Math.PI * 0.9, gravity: 120, depth: 3 }));
    }
    let frame = 0;
    this.walkTimer = this.time.addEvent({
      delay: 420,
      loop: true,
      callback: () => {
        frame = 1 - frame;
        if (sprite.active) sprite.setFrame(frame);
      },
    });
  }

  // ---------- Paso 1: oficio ----------

  renderClass(direction = 0) {
    const { width, centerX } = this.screen;
    const { panel, bottomY, portrait, rowHeight } = this.frame;
    const techClass = techClasses[this.draft.classId];
    this.keep(this.add.text(centerX, portrait ? 22 : 16, 'ELEGÍ TU OFICIO', textStyle('title', { color: css(palette.yellow) })).setOrigin(0.5, 0));
    const selector = this.keep(createArrowSelector(this, {
      x: panel.x,
      y: panel.y + 8,
      width: panel.width,
      value: techClass.label,
      kind: 'title',
      color: techClass.hard ? palette.red : palette.text,
      onChange: (step) => this.cycleClass(step),
    }));
    selector.container.setDepth(5);
    const firstNew = this.items.length;
    let y = panel.y + 26;
    if (techClass.hard) {
      this.keep(this.add.text(panel.x + panel.width / 2, y, 'MODO DIFÍCIL', textStyle('label', { color: css(palette.red) })).setOrigin(0.5, 0));
      y += 14;
    }
    const blurb = this.keep(this.add.text(panel.x + panel.width / 2, y, techClass.blurb, textStyle('body', { color: css(palette.muted), align: 'center', wordWrap: { width: panel.width } })).setOrigin(0.5, 0));
    y += blurb.height + 10;
    y = this.drawAttributeBars(panel.x, y, panel.width, techClass.attributes, rowHeight);
    const items = techClass.items;
    const itemsLine = this.keep(this.add
      .text(panel.x + panel.width / 2, y + 6, `Arranca con mate x${items.mate} · cinta x${items.cinta} · facturas x${items.facturas}`, textStyle('body', { color: css(palette.muted), align: 'center', wordWrap: { width: panel.width } }))
      .setOrigin(0.5, 0));
    // El nombre del oficio entra desde el lado de la flecha; el resto sube.
    if (direction) staggerIn(this, [selector.container], { offsetX: direction * 18, offsetY: 0, duration: 200 });
    const texts = this.items.slice(firstNew).filter((item) => item.type === 'Text' && item.originX !== 0 && item !== itemsLine);
    staggerIn(this, [...texts, itemsLine], { step: 0, offsetY: 4, duration: 180 });
    this.keep(createTextLink(this, { x: 14, y: bottomY, originY: 0.5, text: '< VOLVER', onClick: () => this.backToMenu() }));
    this.keep(createTextLink(this, { x: width - 14, y: bottomY, originX: 1, originY: 0.5, kind: 'title', color: palette.yellow, hover: palette.green, text: 'SIGUIENTE >', onClick: () => this.goToStep('pinta') }));
  }

  // Barras segmentadas que se llenan de a una, fila por fila, al cambiar de oficio.
  drawAttributeBars(x, top, width, values, rowHeight = 22) {
    const barWidth = barSegments * 7;
    const graphics = this.keep(this.add.graphics());
    const barX = x + width - barWidth - 26;
    const rows = attributeOrder.map((id, index) => {
      const y = top + index * rowHeight;
      const attribute = attributes[id];
      const value = values[id];
      this.keep(this.add.text(x, y, attribute.label, textStyle('body')));
      this.keep(this.add.text(x + width, y + 10, String(value), textStyle('label', { color: css(value >= 7 ? palette.yellow : value <= 3 ? palette.red : palette.text) })).setOrigin(1, 0.5));
      return { y, value, color: attribute.color };
    });
    const paint = (progress) => {
      if (!graphics.active) return;
      graphics.clear();
      rows.forEach((row, index) => {
        const rowProgress = Math.max(0, Math.min(1, progress * 1.6 - index * 0.09));
        const filled = Math.round(row.value * rowProgress);
        for (let segment = 0; segment < barSegments; segment++) {
          graphics.fillStyle(segment < filled ? row.color : palette.panelLight, 1);
          graphics.fillRect(barX + segment * 7, row.y + 6, 6, 8);
          if (segment === filled - 1 && rowProgress < 1) {
            graphics.fillStyle(0xffffff, 0.6);
            graphics.fillRect(barX + segment * 7, row.y + 6, 6, 2);
          }
        }
      });
    };
    if (reducedMotion()) paint(1);
    else {
      paint(0);
      const fill = this.tweens.addCounter({ from: 0, to: 1, duration: 520, ease: 'Quad.easeOut', onUpdate: (tween) => paint(tween.getValue()), onComplete: () => paint(1) });
      graphics.once('destroy', () => fill.remove());
    }
    return top + attributeOrder.length * rowHeight;
  }

  cycleClass(step, direction = step) {
    const index = classOrder.indexOf(this.draft.classId);
    const classId = classOrder[(index + step + classOrder.length) % classOrder.length];
    this.draft.classId = classId;
    if (!this.draft.customLook) this.draft.appearance = { ...defaultAppearance(classId), skin: this.draft.appearance.skin };
    this.render({ hop: true, direction });
  }

  // ---------- Paso 2: pinta ----------

  renderLook() {
    const { width, centerX } = this.screen;
    const { panel, preview, bottomY, portrait } = this.frame;
    this.keep(this.add.text(centerX, portrait ? 22 : 16, 'TU PINTA', textStyle('title', { color: css(palette.yellow) })).setOrigin(0.5, 0));
    const nameY = preview.y + 10;
    const nameWidth = portrait ? width - 32 : Math.round(width * 0.36) - 16;
    this.keep(this.add.text(preview.x, nameY, this.draft.name.toUpperCase(), textStyle('label', { color: css(palette.yellow), align: 'center', wordWrap: { width: nameWidth } })).setOrigin(0.5, 0));
    const linkY = nameY + 22;
    this.keep(createTextLink(this, { x: preview.x - 6, y: linkY, originX: 1, text: 'OTRO NOMBRE', onClick: () => this.rerollName() }));
    this.keep(createTextLink(this, { x: preview.x + 6, y: linkY, text: 'ESCRIBIR', onClick: () => this.editName() }));

    const top = portrait ? linkY + 34 : panel.y + 6;
    const rowHeight = portrait ? 30 : 32;
    appearanceOrder.forEach((key, index) => {
      const option = appearanceOptions[key].find((entry) => entry.id === this.draft.appearance[key]) ?? appearanceOptions[key][0];
      const disabled = key === 'hatColor' && this.draft.appearance.headwear === 'cofia';
      this.keep(createArrowSelector(this, {
        x: panel.x,
        y: top + index * rowHeight + 8,
        width: panel.width,
        label: appearanceLabels[key],
        labelWidth: Math.min(110, Math.round(panel.width * 0.36)),
        value: disabled ? 'BLANCA' : option.label,
        color: disabled ? palette.dim : palette.text,
        onChange: (step) => this.cycleAppearance(key, step),
      }));
    });
    const randomY = top + appearanceOrder.length * rowHeight + 10;
    this.keep(createTextLink(this, { x: panel.x + panel.width / 2, y: randomY, originX: 0.5, text: 'TODO AL AZAR', color: palette.blue, onClick: () => this.randomizeLook() }));
    this.keep(createTextLink(this, { x: 14, y: bottomY, originY: 0.5, text: '< OFICIO', onClick: () => this.goToStep('oficio') }));
    this.keep(createTextLink(this, { x: width - 14, y: bottomY, originX: 1, originY: 0.5, kind: 'title', color: palette.green, hover: palette.yellow, text: '¡A FICHAR!', onClick: () => this.startGame() }));
  }

  cycleAppearance(key, step) {
    const options = appearanceOptions[key];
    const index = Math.max(0, options.findIndex((option) => option.id === this.draft.appearance[key]));
    this.draft.appearance = { ...this.draft.appearance, [key]: options[(index + step + options.length) % options.length].id };
    this.draft.customLook = true;
    this.render({ hop: true });
  }

  randomizeLook() {
    this.draft.appearance = randomAppearance();
    this.draft.customLook = true;
    this.render({ hop: true });
  }

  rerollName() {
    this.draft.name = randomName();
    this.render();
  }

  editName() {
    this.input.enabled = false;
    promptText({
      title: 'NOMBRE DEL TÉCNICO',
      value: this.draft.name,
      maxLength: maxNameLength,
      onDone: (value) => {
        this.input.enabled = true;
        if (value === null) return;
        this.draft.name = sanitizeName(value);
        this.render();
      },
    });
  }

  // ---------- Navegación ----------

  goToStep(step) {
    this.step = step;
    this.render({ hop: true });
    const fresh = this.items.filter((item) => item.type === 'Text' || item.container);
    staggerIn(this, fresh.map((item) => item.container ?? item), { step: 18, offsetY: 6, duration: 200 });
  }

  backToMenu() {
    transitionTo(this, () => this.scene.start('menu', { fromGame: true, view: 'mode' }), { kind: 'fade' });
  }

  startGame() {
    if (this.starting) return;
    this.starting = true;
    sfx.unlock();
    const tech = createTech({ name: this.draft.name, classId: this.draft.classId, appearance: this.draft.appearance });
    const run = startNewRun(this.modeId, tech);
    const session = createDaySession(run, this.forcedSeed);
    transitionTo(this, () => this.scene.start('plant', { session, run }), { kind: 'loader', title: 'FICHANDO' });
  }
}
