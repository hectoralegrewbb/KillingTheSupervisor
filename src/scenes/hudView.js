// HUD de planta (fijo a la cámara): barra superior (empresa, reloj, producción),
// panel de alarmas estilo HMI (tocar una alarma manda al técnico) y estado del técnico.
import { palette, textStyle, css, gameWidth, gameHeight } from '../ui/theme.js';
import { createPanel, PixelBar, PixelButton, ToastQueue, fixToCamera } from '../ui/uiKit.js';
import { formatThousands } from '../systems/scoreSystem.js';
import { stages } from '../data/plantData.js';

const panelX = 500;
const topBarHeight = 24;
const entryTop = 44;
const entryHeight = 34;
const maxEntries = 6;
const refreshSeconds = 0.25;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

export class HudView {
  constructor(scene, session, { onAlarmSelected, onPause }) {
    this.scene = scene;
    this.session = session;
    this.onAlarmSelected = onAlarmSelected;
    this.refreshTimer = 0;
    this.blink = false;

    this.blockInputUnderPanels();
    this.drawTopBar(onPause);
    this.drawAlarmPanel();
    this.drawTechPanel();
    this.toasts = new ToastQueue(scene, { x: 60, y: 30, width: 380, fixed: true });
    this.refreshAlarms();
  }

  fixed(gameObject) {
    return fixToCamera(gameObject);
  }

  // Evita que un toque sobre los paneles llegue al mapa que scrollea por debajo.
  blockInputUnderPanels() {
    const scene = this.scene;
    this.fixed(scene.add.zone(0, 0, gameWidth, topBarHeight).setOrigin(0).setInteractive().setDepth(79));
    this.fixed(scene.add.zone(panelX, 0, gameWidth - panelX, gameHeight).setOrigin(0).setInteractive().setDepth(79));
  }

  drawTopBar(onPause) {
    const scene = this.scene;
    const graphics = this.fixed(scene.add.graphics().setDepth(90));
    graphics.fillStyle(palette.bgDeep, 1);
    graphics.fillRect(0, 0, gameWidth, topBarHeight - 2);
    graphics.fillStyle(palette.border, 1);
    graphics.fillRect(0, topBarHeight - 3, gameWidth, 1);
    this.fixed(scene.add.text(6, 2, truncate(this.session.plant.company.shortName, 26), textStyle('body', { color: css(palette.muted) })).setDepth(91));
    this.clockText = this.fixed(scene.add.text(250, 11, '', textStyle('title')).setOrigin(0.5).setDepth(91));
    this.productionText = this.fixed(scene.add.text(494, 2, '', textStyle('body', { color: css(palette.green) })).setOrigin(1, 0).setDepth(91));
    this.progressBar = new PixelBar(scene, { x: 0, y: topBarHeight - 2, width: panelX, height: 2, color: palette.yellow, depth: 91, fixed: true });
    new PixelButton(scene, { x: gameWidth - 34, y: 2, width: 30, height: 18, label: 'II', depth: 95, fixed: true, onClick: onPause });
    const modeLabel = this.session.mode.realMinutes === 5 ? 'EXPRÉS' : 'COMPLETO';
    this.fixed(scene.add.text(panelX + 6, 4, `DÍA ${this.session.day}`, textStyle('label', { color: css(palette.yellow) })).setDepth(91));
    this.fixed(scene.add.text(panelX + 6, 13, modeLabel, textStyle('label', { color: css(palette.dim) })).setDepth(91));
  }

  drawAlarmPanel() {
    const scene = this.scene;
    createPanel(scene, panelX, topBarHeight, gameWidth - panelX, gameHeight - topBarHeight, { fill: palette.bgDeep, depth: 80, fixed: true });
    this.alarmHeader = this.fixed(scene.add.text(panelX + 8, 30, 'ALARMAS', textStyle('label', { color: css(palette.yellow) })).setDepth(85));
    this.entries = [];
    for (let index = 0; index < maxEntries; index++) {
      const y = entryTop + index * entryHeight;
      const background = this.fixed(scene.add.graphics().setDepth(84));
      const title = this.fixed(scene.add.text(panelX + 8, y + 4, '', textStyle('label')).setDepth(85));
      const minutes = this.fixed(scene.add.text(gameWidth - 8, y + 4, '', textStyle('label')).setOrigin(1, 0).setDepth(85));
      const detail = this.fixed(scene.add.text(panelX + 8, y + 14, '', textStyle('body', { color: css(palette.muted) })).setDepth(85));
      const zone = this.fixed(scene.add.zone(panelX + 4, y, gameWidth - panelX - 8, entryHeight - 2).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(86));
      const entry = { y, background, title, minutes, detail, zone, incident: null };
      zone.on('pointerup', () => {
        if (entry.incident) this.onAlarmSelected?.(entry.incident);
      });
      this.entries.push(entry);
    }
    this.moreText = this.fixed(scene.add.text(panelX + 8, entryTop + maxEntries * entryHeight, '', textStyle('label', { color: css(palette.red) })).setDepth(85));
    this.emptyText = this.fixed(scene.add.text(panelX + 8, entryTop + 6, 'Sin alarmas.\nTodo andando.\nSospechoso.', textStyle('body', { color: css(palette.dim), lineSpacing: -2 })).setDepth(85));
  }

  drawTechPanel() {
    const scene = this.scene;
    const top = 262;
    const graphics = this.fixed(scene.add.graphics().setDepth(84));
    graphics.fillStyle(palette.border, 1);
    graphics.fillRect(panelX + 4, top - 4, gameWidth - panelX - 8, 1);
    this.fixed(scene.add.image(panelX + 14, top + 22, 'char_tecnico', 0).setScale(2).setDepth(85));
    this.fixed(scene.add.text(panelX + 28, top + 2, 'TÉCNICO', textStyle('label', { color: css(palette.orange) })).setDepth(85));
    this.patienceText = this.fixed(scene.add.text(panelX + 28, top + 11, '', textStyle('body')).setDepth(85));
    this.patienceBar = new PixelBar(scene, { x: panelX + 28, y: top + 28, width: gameWidth - panelX - 40, height: 5, color: palette.green, depth: 85, fixed: true });
    this.itemsText = this.fixed(scene.add.text(panelX + 8, top + 38, '', textStyle('body', { color: css(palette.text), lineSpacing: -3 })).setDepth(85));
    this.statusText = this.fixed(scene.add.text(panelX + 8, top + 74, '', textStyle('body', { color: css(palette.blue) })).setDepth(85));
  }

  update(seconds, techStatus) {
    const session = this.session;
    this.clockText.setText(session.timeText);
    this.productionText.setText(`PROD ${formatThousands(session.production.totalProduced)}`);
    this.progressBar.setValue(session.clock.progress, 1, { animate: false });
    const patience = Math.round(session.tech.patience);
    this.patienceText.setText(`PACIENCIA ${patience}`);
    const patienceColor = patience > 60 ? palette.green : patience > 30 ? palette.amber : palette.red;
    this.patienceBar.setValue(patience, session.tech.maxPatience, { animate: false, color: patienceColor });
    const items = session.tech.items;
    this.itemsText.setText(`MATE x${items.mate}  CINTA x${items.cinta}\nFACTURAS x${items.facturas}`);
    this.statusText.setText(truncate(techStatus, 18));

    this.refreshTimer += seconds;
    if (this.refreshTimer >= refreshSeconds) {
      this.refreshTimer = 0;
      this.blink = !this.blink;
      this.refreshAlarms();
    }
  }

  refreshAlarms() {
    const session = this.session;
    const incidents = session.incidents.sortedActive();
    this.alarmHeader.setText(incidents.length ? `ALARMAS (${incidents.length})` : 'ALARMAS');
    this.emptyText.setVisible(incidents.length === 0);
    this.entries.forEach((entry, index) => {
      const incident = incidents[index] ?? null;
      entry.incident = incident;
      entry.background.clear();
      if (!incident) {
        entry.title.setText('');
        entry.minutes.setText('');
        entry.detail.setText('');
        return;
      }
      const downtime = Math.floor(session.now - incident.spawnedAt);
      const color = incident.broken ? palette.purple : incident.lineIds.length > 1 ? palette.red : palette.amber;
      const fresh = downtime < 4 && this.blink;
      entry.background.fillStyle(fresh ? color : palette.panel, fresh ? 0.35 : 1);
      entry.background.fillRect(panelX + 4, entry.y, gameWidth - panelX - 8, entryHeight - 3);
      entry.background.fillStyle(color, 1);
      entry.background.fillRect(panelX + 4, entry.y, 2, entryHeight - 3);
      const machine = session.plant.machineById.get(incident.machineId);
      const where = machine.stage === 'silos' ? machine.label : `${machine.lineId} ${stages[machine.stage].short}`;
      entry.title.setText(truncate(where, 11)).setColor(css(color));
      entry.minutes.setText(`${downtime}'`).setColor(css(color));
      entry.detail.setText(truncate(incident.broken ? `ROTA · ${incident.name}` : incident.name, 18));
    });
    const hidden = incidents.length - maxEntries;
    this.moreText.setText(hidden > 0 ? `+${hidden} MÁS` : '');
  }

  toast(text, color, duration) {
    this.toasts.push(text, color, duration);
  }
}
