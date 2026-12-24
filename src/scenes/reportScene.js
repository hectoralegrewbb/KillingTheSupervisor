import { message as tr } from '../data/messages.js';
import { mixer } from '../ui/mixer.js';
import { openBook } from '../ui/betaPanel.js';
// Parte de turno: estado por línea, resumen, desglose de puntaje y rango. Cierra el
// día de la partida: con F te despiden (fin de la partida); si no, sigue el día
// siguiente en otra planta sorpresa.
// Pantalla ancha: paneles lado a lado. Angosta o vertical: todo apilado con scroll
// y los botones fijos abajo. Al rotar se rearma sin volver a registrar el día.
import { formatThousands } from '../systems/scoreSystem.js';
import { completeDay } from '../systems/runManager.js';
import { saveBestScore } from '../core/storage.js';
import { palette, textStyle, css, stateColors, stateLabels } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';
import { burst } from '../ui/juice.js';
import { onScreenResize, reducedMotion } from '../ui/screen.js';
import { transitionTo } from '../ui/transitions.js';
import { sfx } from '../ui/sfx.js';
import { gear as gearCatalog } from '../data/gear.js';

const rankColors = { S: palette.yellow, A: palette.green, B: palette.blue, C: palette.text, D: palette.amber, F: palette.red };
const singleColumnMaxLines = 8;
const stackedBelowWidth = 600;
const rowHeight = 15;
const bodyCharWidth = 7.5;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text);
const percent = (value) => `${(value * 100).toFixed(1).replace('.', ',')}%`;

export class ReportScene extends Phaser.Scene {
  constructor() {
    super('report');
  }

  init(data) {
    this.report = data.report;
    this.book = data.book;
    this.run = data.run ?? null;
    this.applied = data.applied ?? null;
  }

  create() {
    const report = this.report;
    const firstTime = !this.applied;
    this.animateIn = firstTime && !reducedMotion();
    if (firstTime) {
      const isRecord = !this.run?.seeded && saveBestScore(report.modeId, {
        score: report.score,
        rank: report.rank.id,
        seed: report.seed,
        date: new Date().toISOString().slice(0, 10),
      });
      this.applied = { isRecord, dayResult: this.run ? completeDay(this.run, report) : null };
    }
    if (firstTime && this.book) {
      const snapshot = this.book.snapshot();
      const medals = this.book.update(snapshot.shipment.pallets, report, !!this.applied.dayResult?.fired);
      if (medals.length) this.time.delayedCall(600, () => sfx.play('medal'));
    }
    this.isRecord = this.applied.isRecord;
    this.dayResult = this.applied.dayResult;
    this.leaving = false;
    const goodRank = ['S', 'A', 'B'].includes(report.rank.id);
    mixer.setState(this.dayResult?.fired ? 'fired' : goodRank ? 'approved' : 'locker');
    const { width, height } = this.scale;
    this.add.tileSprite(0, 0, width, height, 'floorTile').setOrigin(0).setScrollFactor(0);
    this.add.rectangle(0, 0, width, height, palette.bgDeep, 0.7).setOrigin(0).setScrollFactor(0);
    if (width < stackedBelowWidth) this.renderStacked();
    else this.renderWide();
    if (firstTime) sfx.play(goodRank ? 'win' : 'lose');
    onScreenResize(this, () => this.scene.restart({ report: this.report, run: this.run, applied: this.applied, book: this.book }));
  }

  renderWide() {
    const { width } = this.scale;
    const leftWidth = Math.round((width - 24) * 0.6);
    const scoreRect = { x: 16 + leftWidth, y: 52, width: width - 24 - leftWidth };
    this.drawHeader({ x: 8, y: 4, width: width - 16 }, false);
    this.drawLines({ x: 8, y: 52, width: leftWidth }, 138);
    this.drawSummary({ x: 8, y: 194, width: leftWidth }, 112);
    this.drawScore(scoreRect, 252);
    this.drawButtonsRow(314);
    if (this.dayResult?.fired) this.drawFiredStamp(scoreRect.x + scoreRect.width / 2, 170);
  }

  renderStacked() {
    const { width, height } = this.scale;
    const column = { x: 8, width: width - 16 };
    let y = 4;
    y += this.drawHeader({ ...column, y }, true) + 4;
    const scoreTop = y;
    y += this.drawScore({ ...column, y }) + 4;
    y += this.drawLines({ ...column, y }) + 4;
    y += this.drawSummary({ ...column, y }) + 4;
    const buttonsHeight = this.drawButtonsStacked();
    if (this.dayResult?.fired) this.drawFiredStamp(width / 2, scoreTop + 64);
    this.enableScroll(y + buttonsHeight, height);
  }

  // ---------- Secciones (devuelven el alto usado) ----------

  drawHeader(rect, stacked) {
    const report = this.report;
    const height = stacked ? 58 : 44;
    createPanel(this, rect.x, rect.y, rect.width, height, { fill: palette.bgDeep });
    this.add.text(rect.x + 8, rect.y + 6, tr('reportScene.header', {n: report.day}), textStyle(stacked ? 'label' : 'title'));
    const companyChars = Math.floor((stacked ? rect.width - 16 : rect.width - 170) / bodyCharWidth);
    this.add.text(rect.x + 8, rect.y + (stacked ? 18 : 24), truncate(`${report.company.name} · planta ${report.sizeLabel.toLowerCase()}`, companyChars), textStyle('body', { color: css(palette.muted) }));
    if (stacked) {
      const details = `${report.shiftLabel} · ${report.modeLabel.toLowerCase()} · planta #${report.seed}`;
      this.add.text(rect.x + 8, rect.y + 36, truncate(details, companyChars), textStyle('body', { color: css(palette.dim) }));
      return height;
    }
    const right = rect.x + rect.width - 8;
    this.add.text(right, rect.y + 6, report.shiftLabel.toUpperCase(), textStyle('label')).setOrigin(1, 0);
    this.add.text(right, rect.y + 18, report.modeLabel, textStyle('label', { color: css(palette.muted) })).setOrigin(1, 0);
    this.add.text(right, rect.y + 30, `PLANTA #${report.seed}`, textStyle('label', { color: css(palette.dim) })).setOrigin(1, 0);
    return height;
  }

  drawLines(rect, fixedHeight) {
    const lines = this.report.lines;
    const compact = lines.length > singleColumnMaxLines;
    const rows = compact ? Math.ceil(lines.length / 2) : lines.length;
    const height = fixedHeight ?? 20 + rows * rowHeight + 6;
    createPanel(this, rect.x, rect.y, rect.width, height, { fill: palette.bgDeep });
    if (compact) this.drawCompactLines(rect, lines);
    else this.drawLinesTable(rect, lines);
    return height;
  }

  drawLinesTable(rect, lines) {
    const headerStyle = textStyle('label', { color: css(palette.muted) });
    const columns = { id: rect.x + 8, product: rect.x + 36, state: rect.x + rect.width - 184, production: rect.x + rect.width - 104, downtime: rect.x + rect.width - 40 };
    const productChars = Math.max(6, Math.floor((columns.state - columns.product - 8) / bodyCharWidth));
    const top = rect.y + 6;
    this.add.text(columns.id, top, 'LÍN', headerStyle);
    this.add.text(columns.product, top, tr('reportScene.product'), headerStyle);
    this.add.text(columns.state, top, tr('reportScene.state'), headerStyle);
    this.add.text(columns.production, top, 'PLAN', headerStyle);
    this.add.text(columns.downtime, top, 'PARÓ', headerStyle);
    lines.forEach((line, index) => {
      const y = top + 12 + index * rowHeight;
      this.add.text(columns.id, y, line.id, textStyle('body', { color: css(palette.yellow) }));
      this.add.text(columns.product, y, truncate(line.productName, productChars), textStyle('body'));
      this.drawLineFigures(line, y, columns);
    });
  }

  // Plantas de más de 8 líneas: dos columnas sin el nombre del producto.
  drawCompactLines(rect, lines) {
    const headerStyle = textStyle('label', { color: css(palette.muted) });
    const rowsPerColumn = Math.ceil(lines.length / 2);
    const lefts = [rect.x + 8, rect.x + Math.round(rect.width / 2) + 2];
    const top = rect.y + 6;
    lefts.forEach((left) => {
      this.add.text(left, top, 'LÍN', headerStyle);
      this.add.text(left + 30, top, tr('reportScene.state'), headerStyle);
      this.add.text(left + 90, top, 'PLAN', headerStyle);
      this.add.text(left + 128, top, 'PARÓ', headerStyle);
    });
    lines.forEach((line, index) => {
      const left = lefts[index < rowsPerColumn ? 0 : 1];
      const y = top + 12 + (index % rowsPerColumn) * rowHeight;
      this.add.text(left, y, line.id, textStyle('body', { color: css(palette.yellow) }));
      this.drawLineFigures(line, y, { state: left + 30, production: left + 90, downtime: left + 128 });
    });
  }

  drawLineFigures(line, y, columns) {
    this.add.text(columns.state, y, stateLabels[line.state], textStyle('body', { color: css(stateColors[line.state]) }));
    const ratio = line.plan > 0 ? line.produced / line.plan : 0;
    this.add.text(columns.production, y, `${Math.round(ratio * 100)}%`, textStyle('body', { color: css(ratio >= 0.9 ? palette.green : ratio >= 0.7 ? palette.amber : palette.red) }));
    this.add.text(columns.downtime, y, `${line.downtime}'`, textStyle('body', { color: css(palette.muted) }));
  }

  drawSummary(rect, fixedHeight) {
    const { totals, incidents, stats } = this.report;
    const minutes = stats.minutesBy;
    const entries = [
      [`Producción ${formatThousands(totals.produced)} / ${formatThousands(totals.plan)} paq. (${percent(totals.compliance)})`, totals.compliance >= 0.92 ? palette.green : totals.compliance >= 0.7 ? palette.amber : palette.red],
      [`Índice de turno ${percent(totals.rankIndex ?? totals.compliance)} (rango) · reparaciones limpias suman; rotas, colapsos y parches que vuelven restan`, palette.yellow],
      [`Fallas ${incidents.total} · reparadas ${incidents.repaired} · pend. ${incidents.pending} · parches ${incidents.patches}`, palette.text],
      [`Interceptaciones ${stats.interceptions} (zafaste ${stats.interceptionsWon}) · colapsos ${stats.collapses}`, palette.muted],
      [`Reparando ${Math.round(minutes.combate)}' · caminando ${Math.round(minutes.caminando)}' · vestuario ${Math.round(minutes.vestuario)}'`, palette.muted],
      [`Mates ${stats.matesUsed} · minijuegos ${stats.minigames ?? 0} (${stats.minigamesPerfect ?? 0} perf.)${stats.helperRepairs ? ` · ayudante ${stats.helperRepairs}` : ''}`, palette.muted],
      [this.describeOficio(), palette.green],
    ];
    let y = rect.y + 6;
    entries.forEach(([text, color]) => {
      const label = this.add.text(rect.x + 8, y, text, textStyle('body', { color: css(color), wordWrap: { width: rect.width - 16 } })).setDepth(1);
      y += label.height + 1;
    });
    const height = fixedHeight ?? y - rect.y + 5;
    createPanel(this, rect.x, rect.y, rect.width, height, { fill: palette.bgDeep });
    return height;
  }

  drawScore(rect, fixedHeight) {
    const report = this.report;
    const rankColor = rankColors[report.rank.id] ?? palette.text;
    const letter = this.add.text(rect.x + 32, rect.y + 36, report.rank.id, textStyle('huge', { color: css(rankColor) })).setOrigin(0.5).setDepth(1);
    letter.setScale(this.animateIn ? 0.6 : 1.4);
    if (this.animateIn) {
      this.tweens.add({
        targets: letter, scale: 1.4, duration: 260, ease: 'Back.easeOut',
        onComplete: () => burst(this, letter.x, letter.y + 10, {
          colors: [rankColor, palette.text], count: 8, speed: [30, 65], depth: 2,
        }),
      });
    }
    this.add.text(rect.x + 60, rect.y + 10, report.rank.title, textStyle('label', { color: css(rankColor) })).setDepth(1);
    const rankText = this.add.text(rect.x + 60, rect.y + 22, report.rank.text, textStyle('body', { wordWrap: { width: rect.width - 68 }, lineSpacing: -3 })).setDepth(1);

    let y = Math.max(rect.y + 70, rankText.y + rankText.height + 6);
    const labelChars = Math.max(10, Math.floor((rect.width - 90) / bodyCharWidth));
    report.breakdown.forEach((item, index) => {
      const label = this.add.text(rect.x + 10, y, truncate(item.label, labelChars), textStyle('body', { color: css(palette.muted) })).setDepth(1);
      const points = `${item.points > 0 ? '+' : ''}${formatThousands(item.points)}`.replace('+-', '-');
      const value = this.add.text(rect.x + rect.width - 10, y, points, textStyle('body', { color: css(item.points >= 0 ? palette.text : palette.red) })).setOrigin(1, 0).setDepth(1);
      if (this.animateIn) {
        label.setAlpha(0);
        value.setAlpha(0);
        this.tweens.add({ targets: [label, value], alpha: 1, duration: 160, delay: index * 28 });
      }
      y += 13;
    });
    y += 8;
    this.add.text(rect.x + 10, y + 5, tr('reportScene.score'), textStyle('label', { color: css(palette.muted) })).setDepth(1);
    const scoreText = this.add.text(rect.x + rect.width - 10, y, formatThousands(report.score), textStyle('title')).setOrigin(1, 0).setDepth(1);
    if (this.animateIn && report.score) {
      scoreText.setText('0');
      this.tweens.addCounter({
        from: 0, to: report.score, delay: report.breakdown.length * 28, duration: 300, ease: 'Quad.easeOut',
        onUpdate: (counter) => scoreText.setText(formatThousands(Math.round(counter.getValue()))),
        onComplete: () => scoreText.setText(formatThousands(report.score)),
      });
    }
    y += 20;
    if (this.isRecord) {
      const record = this.add.text(rect.x + 10, y, tr('reportScene.record'), textStyle('label', { color: css(palette.green) })).setDepth(1);
      if (!reducedMotion()) this.tweens.add({ targets: record, alpha: 0.35, duration: 420, yoyo: true, repeat: -1 });
      y += 13;
    }
    const runText = this.add
      .text(rect.x + 10, y, this.describeRun(), textStyle('body', { color: css(this.dayResult?.fired ? palette.red : palette.blue), wordWrap: { width: rect.width - 20 }, lineSpacing: -3 }))
      .setDepth(1);
    y += runText.height;
    const height = fixedHeight ?? y - rect.y + 8;
    createPanel(this, rect.x, rect.y, rect.width, height, { fill: palette.bgDeep });
    return height;
  }

  describeOficio() {
    const oficio = this.report.oficio;
    if (!oficio) return '';
    const bonus = this.dayResult?.rankBonus ? ` · bono de rango +${this.dayResult.rankBonus}` : '';
    const lost = oficio.lost ? ` · perdido ${oficio.lost}` : '';
    if (this.dayResult?.fired) return `Oficio ganado ${oficio.earned}${lost}. Despedido: se pierde todo.`;
    return `Oficio ganado ${oficio.earned}${lost}${bonus} · para gastar ${this.dayResult ? this.dayResult.run.tech.oficio : oficio.pool}`;
  }

  describeRun() {
    if (!this.dayResult) return '';
    const { run, fired, isRecord } = this.dayResult;
    const total = formatThousands(run.totalScore);
    if (fired) return `Duraste ${run.history.length} día${run.history.length === 1 ? '' : 's'} · ${total} pts${isRecord ? ' · ¡récord!' : ''}`;
    return `Partida: ${total} pts · mañana, día ${run.day}`;
  }

  drawFiredStamp(x, y) {
    const stamp = this.add.container(Math.round(x), Math.round(y)).setDepth(50).setAngle(-12);
    const graphics = this.add.graphics();
    graphics.lineStyle(3, palette.red, 0.9);
    graphics.strokeRect(-104, -22, 208, 44);
    stamp.add([graphics, this.add.text(0, 0, tr('reportScene.fired'), textStyle('title', { color: css(palette.red) })).setOrigin(0.5)]);
    if (!this.animateIn) return;
    stamp.setScale(2).setAlpha(0);
    this.tweens.add({ targets: stamp, scale: 1, alpha: 0.92, duration: 260, delay: 450, ease: 'Back.easeOut' });
  }

  // ---------- Botones ----------

  buttonSpecs() {
    const report = this.report;
    const go = (sceneKey, data) => this.leave(() => this.scene.start(sceneKey, data), 'fade');
    const goToMenu = () => go('menu', { fromGame: true });
    if (!this.dayResult) return [{ label: tr('reportScene.menu'), onClick: goToMenu }];
    if (this.dayResult.fired) {
      return [
        { label: tr('reportScene.newGame'), sublabel: tr('reportScene.restartHint'), accent: palette.green, onClick: () => go('creator', { modeId: report.modeId }) },
        { label: tr('reportScene.menu'), sublabel: tr('reportScene.firedHint'), onClick: goToMenu },
      ];
    }
    return [
      { label: tr('reportScene.locker'), sublabel: `gastar oficio · día ${this.dayResult.run.day}`, accent: palette.green, onClick: () => go('vestuario', { run: this.dayResult.run, message: this.lockerMessage() }) },
      { label: tr('reportScene.menu'), sublabel: tr('reportScene.saved'), onClick: goToMenu },
    ];
  }

  // Lo primero que se lee en el vestuario: el premio del rango S o lo que no entró en el bolsillo.
  lockerMessage() {
    const { prize, run } = this.dayResult;
    const lost = run.tech.gear.lost.length;
    if (prize) return `Técnico del mes: te dejaron ${gearCatalog[prize].label} en el locker.`;
    if (lost) return `Tenés ${lost} en objetos perdidos. Pasá por EQUIPO Y PAÑOL antes de fichar.`;
    return undefined;
  }

  resultsButton() {
    const { goals, earned } = this.book.snapshot();
    const count = goals.filter(g => g.done).length;
    return { label: tr('reportScene.goals') + count + '/3', sublabel: earned.length + (earned.length === 1 ? ' medalla' : ' medallas') + ' · feedback',
      accent: palette.yellow, onClick: () => openBook(this, this.book, this.report) };
  }

  leave(action, kind) {
    if (this.leaving) return;
    this.leaving = true;
    sfx.unlock();
    transitionTo(this, action, { kind });
  }

  drawButtonsRow(y) {
    const { width } = this.scale;
    const specs = this.buttonSpecs();
    if (this.book) specs.splice(1, 0, this.resultsButton());
    const buttonWidth = Math.min(250, Math.floor((width - 60) / specs.length));
    const gap = 20;
    const total = specs.length * buttonWidth + (specs.length - 1) * gap;
    specs.forEach((spec, index) => {
      new PixelButton(this, { ...spec, x: Math.round(width / 2 - total / 2 + index * (buttonWidth + gap)), y, width: buttonWidth, height: 34 });
    });
  }

  drawButtonsStacked() {
    const { width, height } = this.scale;
    const specs = this.buttonSpecs();
    if (this.book) specs.splice(1, 0, this.resultsButton());
    const areaHeight = specs.length * 40 + 12;
    this.add.rectangle(0, height - areaHeight, width, areaHeight, palette.bgDeep, 0.94).setOrigin(0).setScrollFactor(0).setDepth(60);
    specs.forEach((spec, index) => {
      new PixelButton(this, { ...spec, x: 16, y: height - areaHeight + 8 + index * 40, width: width - 32, height: 34, depth: 61, fixed: true });
    });
    return areaHeight;
  }

  // Scroll vertical (arrastrar o rueda) cuando el parte no entra en la pantalla.
  enableScroll(contentHeight, viewHeight) {
    if (contentHeight <= viewHeight) return;
    const camera = this.cameras.main;
    camera.setBounds(0, 0, this.scale.width, contentHeight);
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
}
