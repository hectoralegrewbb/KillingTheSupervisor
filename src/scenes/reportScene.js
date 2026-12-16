// Parte de turno: estado por línea, resumen, desglose de puntaje y rango.
import { ShiftSession } from '../systems/shiftSession.js';
import { formatThousands } from '../systems/scoreSystem.js';
import { randomSeedCode } from '../core/rng.js';
import { saveBestScore } from '../core/storage.js';
import { palette, textStyle, css, gameWidth, gameHeight, stateColors, stateLabels } from '../ui/theme.js';
import { PixelButton, createPanel } from '../ui/uiKit.js';
import { sfx } from '../ui/sfx.js';

const rankColors = { S: palette.yellow, A: palette.green, B: palette.blue, C: palette.text, D: palette.amber, F: palette.red };

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const percent = (value) => `${(value * 100).toFixed(1).replace('.', ',')}%`;

export class ReportScene extends Phaser.Scene {
  constructor() {
    super('report');
  }

  init(data) {
    this.report = data.report;
  }

  create() {
    const report = this.report;
    this.isRecord = saveBestScore(report.modeId, {
      score: report.score,
      rank: report.rank.id,
      seed: report.seed,
      date: new Date().toISOString().slice(0, 10),
    });
    this.add.tileSprite(0, 0, gameWidth, gameHeight, 'floorTile').setOrigin(0);
    this.add.rectangle(0, 0, gameWidth, gameHeight, palette.bgDeep, 0.7).setOrigin(0);
    this.drawHeader();
    this.drawLines();
    this.drawSummary();
    this.drawScore();
    this.drawButtons();
    sfx.play(['S', 'A', 'B'].includes(report.rank.id) ? 'win' : 'lose');
  }

  drawHeader() {
    const report = this.report;
    createPanel(this, 8, 4, gameWidth - 16, 44, { fill: palette.bgDeep });
    this.add.text(16, 10, 'PARTE DE TURNO', textStyle('title'));
    this.add.text(16, 28, truncate(report.company.name, 44), textStyle('body', { color: css(palette.muted) }));
    this.add.text(gameWidth - 16, 10, report.shiftLabel.toUpperCase(), textStyle('label')).setOrigin(1, 0);
    this.add.text(gameWidth - 16, 22, report.modeLabel, textStyle('label', { color: css(palette.muted) })).setOrigin(1, 0);
    this.add.text(gameWidth - 16, 34, `PLANTA #${report.seed}`, textStyle('label', { color: css(palette.dim) })).setOrigin(1, 0);
  }

  drawLines() {
    const report = this.report;
    createPanel(this, 8, 52, 372, 152, { fill: palette.bgDeep });
    const headerStyle = textStyle('label', { color: css(palette.muted) });
    const columns = { id: 16, product: 44, state: 188, production: 268, downtime: 332 };
    this.add.text(columns.id, 58, 'LÍN', headerStyle);
    this.add.text(columns.product, 58, 'PRODUCTO', headerStyle);
    this.add.text(columns.state, 58, 'ESTADO', headerStyle);
    this.add.text(columns.production, 58, 'PLAN', headerStyle);
    this.add.text(columns.downtime, 58, 'PARÓ', headerStyle);
    report.lines.forEach((line, index) => {
      const y = 70 + index * 16;
      this.add.text(columns.id, y, line.id, textStyle('body', { color: css(palette.yellow) }));
      this.add.text(columns.product, y, truncate(line.productName, 18), textStyle('body'));
      this.add.text(columns.state, y, stateLabels[line.state], textStyle('body', { color: css(stateColors[line.state]) }));
      const ratio = line.plan > 0 ? line.produced / line.plan : 0;
      this.add.text(columns.production, y, `${Math.round(ratio * 100)}%`, textStyle('body', { color: css(ratio >= 0.9 ? palette.green : ratio >= 0.7 ? palette.amber : palette.red) }));
      this.add.text(columns.downtime, y, `${line.downtime}'`, textStyle('body', { color: css(palette.muted) }));
    });
  }

  drawSummary() {
    const { totals, incidents, stats } = this.report;
    createPanel(this, 8, 208, 372, 96, { fill: palette.bgDeep });
    const minutes = stats.minutesBy;
    const lines = [
      [`Producción ${formatThousands(totals.produced)} / ${formatThousands(totals.plan)} paq.`, palette.text],
      [`Cumplimiento del plan: ${percent(totals.compliance)}`, totals.compliance >= 0.92 ? palette.green : totals.compliance >= 0.7 ? palette.amber : palette.red],
      [`Fallas ${incidents.total} · reparadas ${incidents.repaired} · pendientes ${incidents.pending} · parches ${incidents.patches}`, palette.text],
      [`Interceptaciones ${stats.interceptions} (zafaste ${stats.interceptionsWon}) · colapsos ${stats.collapses} · mates ${stats.matesUsed}`, palette.muted],
      [`Tiempo: reparando ${Math.round(minutes.combate)}' · caminando ${Math.round(minutes.caminando)}' · vestuario ${Math.round(minutes.vestuario)}'`, palette.muted],
    ];
    lines.forEach(([text, color], index) => {
      this.add.text(16, 214 + index * 17, text, textStyle('body', { color: css(color), wordWrap: { width: 356 } }));
    });
  }

  drawScore() {
    const report = this.report;
    createPanel(this, 388, 52, 244, 252, { fill: palette.bgDeep });
    const rankColor = rankColors[report.rank.id] ?? palette.text;
    const letter = this.add.text(420, 88, report.rank.id, textStyle('huge', { color: css(rankColor) })).setOrigin(0.5);
    letter.setScale(0.3);
    this.tweens.add({ targets: letter, scale: 1.4, duration: 500, ease: 'Back.easeOut' });
    this.add.text(448, 62, report.rank.title, textStyle('label', { color: css(rankColor) }));
    this.add.text(448, 74, report.rank.text, textStyle('body', { wordWrap: { width: 176 }, lineSpacing: -3 }));

    report.breakdown.forEach((item, index) => {
      const y = 126 + index * 15;
      this.add.text(398, y, truncate(item.label, 26), textStyle('body', { color: css(palette.muted) }));
      this.add.text(622, y, `${item.points > 0 ? '+' : ''}${formatThousands(item.points)}`.replace('+-', '-'), textStyle('body', { color: css(item.points >= 0 ? palette.text : palette.red) })).setOrigin(1, 0);
    });
    this.add.text(398, 272, 'PUNTAJE', textStyle('label', { color: css(palette.muted) }));
    this.add.text(622, 266, formatThousands(report.score), textStyle('title')).setOrigin(1, 0);
    if (this.isRecord) {
      const record = this.add.text(398, 286, '¡NUEVO RÉCORD!', textStyle('label', { color: css(palette.green) }));
      this.tweens.add({ targets: record, alpha: 0.3, duration: 400, yoyo: true, repeat: -1 });
    }
  }

  drawButtons() {
    const report = this.report;
    const startShift = (seed) => {
      sfx.unlock();
      this.scene.start('plant', { session: new ShiftSession({ seed, modeId: report.modeId }) });
    };
    new PixelButton(this, { x: 20, y: 314, width: 192, height: 34, label: 'OTRO TURNO', sublabel: 'planta nueva', accent: palette.green, onClick: () => startShift(randomSeedCode()) });
    new PixelButton(this, { x: 224, y: 314, width: 192, height: 34, label: 'REPETIR PLANTA', sublabel: `#${report.seed}`, onClick: () => startShift(report.seed) });
    new PixelButton(this, { x: 428, y: 314, width: 192, height: 34, label: 'MENÚ', sublabel: 'cambiar modo', onClick: () => this.scene.start('menu', { modeId: report.modeId, fromReport: true }) });
  }
}
