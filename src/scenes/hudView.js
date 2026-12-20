import { message as tr } from '../data/messages.js';
// HUD de planta (fijo a la cámara): barra superior (día, empresa, reloj,
// producción, pausa), panel de alarmas estilo HMI (tocar una alarma manda al
// técnico) y estado del técnico. Se arma sobre los rectángulos de
// plantScreenLayout y se reconstruye entero si cambia el tamaño de pantalla.
import { palette, textStyle, css } from '../ui/theme.js';
import { createPanel, PixelBar, PixelButton, ToastQueue, fixToCamera } from '../ui/uiKit.js';
import { formatThousands } from '../systems/scoreSystem.js';
import { stages } from '../data/plantData.js';
import { playerTextureKey } from '../ui/pixelArt.js';
import { punch } from '../ui/juice.js';
import { reducedMotion } from '../ui/screen.js';

const entryHeight = 34;
const listTop = 20;
const techBlockHeight = 98;
const wideTechWidth = 150;
const refreshSeconds = 0.25;
const labelCharWidth = 8;
const bodyCharWidth = 7.5;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text);
const modeLabels = { completo: tr('menuScene.full'), expres: tr('menuScene.short') };

export class HudView {
  constructor(scene, session, screenLayout, { onAlarmSelected, onHelperSelected, onQuiet, onPause }) {
    this.scene = scene;
    this.session = session;
    this.onAlarmSelected = onAlarmSelected;
    this.onHelperSelected = onHelperSelected;
    this.onPause = onPause;
    this.onQuiet = onQuiet;
    this.refreshTimer = 0;
    this.blink = false;
    this.seenIncidents = new Set();
    this.objects = [];
    this.build(screenLayout);
  }

  build(screenLayout) {
    this.rects = screenLayout;
    this.blockInputUnderPanels();
    this.drawTopBar();
    this.drawPanel();
    const { toast } = this.rects;
    this.toasts = new ToastQueue(this.scene, { x: toast.x, y: toast.y, width: toast.width, fixed: true });
    this.refreshAlarms();
  }

  relayout(screenLayout, techStatus) {
    const pending = this.toasts.pending();
    this.destroy();
    this.build(screenLayout);
    this.toasts.queue.push(...pending);
    this.toasts.showNext();
    this.update(0, techStatus);
  }

  destroy() {
    this.objects.forEach((object) => object.destroy());
    this.objects = [];
    this.toasts?.destroy();
  }

  keep(object) {
    this.objects.push(object);
    return object;
  }

  fixed(gameObject) {
    return this.keep(fixToCamera(gameObject));
  }

  // Evita que un toque sobre los paneles llegue al mapa que scrollea por debajo.
  blockInputUnderPanels() {
    const { topBar, panel } = this.rects;
    this.fixed(this.scene.add.zone(topBar.x, topBar.y, topBar.width, topBar.height).setOrigin(0).setInteractive().setDepth(79));
    this.fixed(this.scene.add.zone(panel.x, panel.y, panel.width, panel.height).setOrigin(0).setInteractive().setDepth(79));
  }

  drawTopBar() {
    const scene = this.scene;
    const { topBar, map, panel, portrait, width } = this.rects;
    const graphics = this.fixed(scene.add.graphics().setDepth(90));
    graphics.fillStyle(palette.bgDeep, 1);
    graphics.fillRect(0, 0, width, topBar.height - 2);
    graphics.fillStyle(palette.border, 1);
    graphics.fillRect(0, topBar.height - 3, width, 1);
    this.keep(new PixelButton(scene, { x: width - 34, y: 2, width: 32, height: 21, label: 'II', depth: 95, fixed: true, onClick: () => this.onPause?.() }));

    // Día y modo en una sola línea (antes se pisaban en dos renglones).
    const dayX = portrait ? 6 : panel.x + 6;
    const dayText = this.fixed(scene.add.text(dayX, 7, `${tr('hudView.day')} ${this.session.day}`, textStyle('label', { color: css(palette.yellow) })).setDepth(91));
    const modeText = this.fixed(scene.add.text(dayX + dayText.width + 6, 3, modeLabels[this.session.mode.id] ?? '', textStyle('body', { color: css(palette.dim) })).setDepth(91));
    const clockX = Math.round(portrait ? width / 2 : map.x + map.width / 2);
    const dayLimit = portrait ? clockX - 46 : width - 38;
    if (modeText.x + modeText.width > dayLimit) modeText.setVisible(false);

    this.clockText = this.fixed(scene.add.text(clockX, 11, '', textStyle('title')).setOrigin(0.5).setDepth(91));
    const productionRight = portrait ? width - 40 : map.x + map.width - 6;
    this.productionText = this.fixed(scene.add.text(productionRight, 3, '', textStyle('body', { color: css(palette.green) })).setOrigin(1, 0).setDepth(91));
    if (!portrait) {
      const maxChars = Math.max(6, Math.floor((map.width / 2 - 48) / bodyCharWidth));
      this.fixed(scene.add.text(6, 3, truncate(this.session.plant.company.shortName, maxChars), textStyle('body', { color: css(palette.muted) })).setDepth(91));
    }
    this.progressBar = this.keep(new PixelBar(scene, { x: 0, y: topBar.height - 2, width: portrait ? width : map.width, height: 2, color: palette.yellow, depth: 91, fixed: true }));
  }

  drawPanel() {
    const scene = this.scene;
    const { panel } = this.rects;
    this.keep(createPanel(scene, panel.x, panel.y, panel.width, panel.height, { fill: palette.bgDeep, depth: 80, fixed: true }));
    const divider = this.fixed(scene.add.graphics().setDepth(84));
    divider.fillStyle(palette.border, 1);
    // Panel ancho (vertical): alarmas a la izquierda y técnico a la derecha.
    if (panel.width >= 300) {
      const techWidth = Math.min(wideTechWidth, Math.round(panel.width * 0.42));
      this.alarmRect = { x: panel.x, y: panel.y, width: panel.width - techWidth, height: panel.height };
      this.techRect = { x: panel.x + panel.width - techWidth, y: panel.y + 6, width: techWidth, height: panel.height - 6 };
      divider.fillRect(this.techRect.x, panel.y + 6, 1, panel.height - 12);
    } else {
      this.alarmRect = { x: panel.x, y: panel.y, width: panel.width, height: panel.height - techBlockHeight };
      this.techRect = { x: panel.x, y: panel.y + panel.height - techBlockHeight, width: panel.width, height: techBlockHeight };
      divider.fillRect(panel.x + 4, this.techRect.y - 4, panel.width - 8, 1);
    }
    this.drawAlarmList();
    this.drawTechBlock();
  }

  drawAlarmList() {
    const scene = this.scene;
    const rect = this.alarmRect;
    const entryWidth = rect.width - 8;
    // Panel angosto (horizontal): la falla se lee completa en dos renglones.
    this.detailLines = this.alarmRect.width < 300 ? 2 : 1;
    this.entryHeight = entryHeight + (this.detailLines - 1) * 11;
    this.titleChars = Math.max(6, Math.floor((entryWidth - 44) / labelCharWidth));
    this.detailChars = Math.max(8, Math.floor((entryWidth - 12) / bodyCharWidth));
    this.alarmHeader = this.fixed(scene.add.text(rect.x + 8, rect.y + 6, tr('hudView.alarms'), textStyle('label', { color: css(palette.yellow) })).setDepth(85));
    const maxEntries = Math.max(1, Math.floor((rect.height - listTop - 14) / this.entryHeight));
    this.entries = [];
    for (let index = 0; index < maxEntries; index++) {
      const y = rect.y + listTop + index * this.entryHeight;
      const background = this.fixed(scene.add.graphics().setDepth(84));
      const title = this.fixed(scene.add.text(rect.x + 8, y + 4, '', textStyle('label')).setDepth(85));
      const minutes = this.fixed(scene.add.text(rect.x + rect.width - 8, y + 4, '', textStyle('label')).setOrigin(1, 0).setDepth(85));
      const detail = this.fixed(scene.add.text(rect.x + 8, y + 14, '', textStyle('body', { color: css(palette.muted), lineSpacing: -4 })).setDepth(85));
      if (this.detailLines > 1) detail.setWordWrapWidth(entryWidth - 12).setMaxLines(this.detailLines);
      const zone = this.fixed(scene.add.zone(rect.x + 4, y, entryWidth, this.entryHeight - 2).setOrigin(0).setInteractive({ useHandCursor: true }).setDepth(86));
      // Botón AYU: manda al medio oficial (si lo compraste y la falla es simple).
      const helperButton = this.fixed(scene.add.text(rect.x + rect.width - 8, y + 15, tr('hudView.helper'), textStyle('label', { color: css(palette.blue) })).setOrigin(1, 0).setDepth(87).setPadding(4, 3, 4, 3).setVisible(false));
      helperButton.setInteractive({ useHandCursor: true });
      const entry = { y, x: rect.x + 4, width: entryWidth, background, title, minutes, detail, zone, helperButton, incident: null };
      zone.on('pointerup', () => {
        if (entry.incident) this.onAlarmSelected?.(entry.incident);
      });
      helperButton.on('pointerup', () => {
        if (entry.incident) this.onHelperSelected?.(entry.incident);
      });
      this.entries.push(entry);
    }
    this.moreText = this.fixed(scene.add.text(rect.x + 8, rect.y + listTop + maxEntries * this.entryHeight, '', textStyle('label', { color: css(palette.red) })).setDepth(85));
    const height = Math.min(80, Math.floor((rect.height - listTop - 20) / 2));
    const action = {
      x: rect.x + 5, width: rect.width - 10, height, labelKind: 'bodyLarge', depth: 88, fixed: true,
    };
    this.emptyText = this.keep(new PixelButton(scene, {
      ...action, y: rect.y + listTop + 3, label: tr('hudView.activities'), sublabel: tr('hudView.activitiesHint'),
      accent: palette.green, onClick: () => this.onQuiet?.(),
    }));
    this.orderButton = this.keep(new PixelButton(scene, {
      ...action, y: rect.y + listTop + height + 11, label: tr('hudView.order'), sublabel: tr('hudView.orderHint'),
      accent: palette.yellow, onClick: () => this.onQuiet?.('pedido'),
    }));
  }

  drawTechBlock() {
    const scene = this.scene;
    const { x, y: top, width } = this.techRect;
    this.fixed(scene.add.image(x + 14, top + 22, playerTextureKey, 0).setScale(2).setDepth(85));
    const nameChars = Math.max(6, Math.floor((width - 34) / labelCharWidth));
    this.fixed(scene.add.text(x + 28, top + 2, truncate(this.session.techProfile.name.toUpperCase(), nameChars), textStyle('label', { color: css(palette.orange) })).setDepth(85));
    this.patienceText = this.fixed(scene.add.text(x + 28, top + 11, '', textStyle('body')).setDepth(85));
    this.patienceBar = this.keep(new PixelBar(scene, { x: x + 28, y: top + 28, width: width - 40, height: 5, color: palette.green, depth: 85, fixed: true }).withTrail());
    this.itemsText = this.fixed(scene.add.text(x + 8, top + 38, '', textStyle('body', { color: css(palette.text), lineSpacing: -3 })).setDepth(85));
    this.statusText = this.fixed(scene.add.text(x + 8, top + 74, '', textStyle('body', { color: css(palette.blue) })).setDepth(85));
    this.statusText.setWordWrapWidth(width - 14).setLineSpacing(-3);
    this.statusChars = Math.max(10, Math.floor((width - 14) / bodyCharWidth));
  }

  update(seconds, techStatus) {
    const session = this.session;
    this.clockText.setText(session.timeText);
    this.productionText.setText(this.scene.time.now < this.creditUntil ? `+${this.credit} PTS` : `PROD ${formatThousands(session.production.totalProduced)}`);
    this.progressBar.setValue(session.clock.progress, 1, { animate: false });
    // Última hora del turno: el reloj titila en rojo para meter presión.
    const clockColor = session.clock.progress > 0.9 && this.blink ? palette.red : palette.yellow;
    if (this.clockColor !== clockColor) {
      this.clockColor = clockColor;
      this.clockText.setColor(css(clockColor));
    }
    const patience = Math.round(session.tech.patience);
    this.patienceText.setText(`${tr('hudView.patience')} ${patience}`);
    const patienceColor = patience > 60 ? palette.green : patience > 30 ? palette.amber : palette.red;
    this.patienceBar.setValue(patience, session.tech.maxPatience, { animate: false, color: patienceColor });
    const items = session.tech.items;
    this.itemsText.setText(`MATE ${items.mate}   CINTA ${items.cinta}\nFACT ${items.facturas}   OFICIO ${session.oficio.pool}`);
    this.statusText.setText(truncate(techStatus ?? '', 2 * this.statusChars));

    this.refreshTimer += seconds;
    if (this.refreshTimer >= refreshSeconds) {
      this.refreshTimer = 0;
      this.blink = !this.blink;
      this.refreshAlarms();
    }
  }

  setClockVisible(visible) {
    this.clockText.setVisible(visible);
  }

  refreshAlarms() {
    const session = this.session;
    const loss = incident => incident.lineIds.reduce((sum, id) => sum + session.plant.lineById.get(id).rate, 0);
    const incidents = session.incidents.sortedActive().sort((a, b) =>
      Number(b.broken) - Number(a.broken) || b.lineIds.length - a.lineIds.length || loss(b) - loss(a));
    this.alarmHeader.setText(tr('hudView.alarms') + (incidents.length ? ` (${incidents.length})` : ''));
    this.emptyText.setVisible(incidents.length === 0);
    this.orderButton.setVisible(incidents.length === 0);
    const q = session.quiet;
    const label = q.order ? tr('hudView.resumeOrder') : tr('hudView.order');
    const detail = q.orders < 2 ? tr('hudView.orderHint') : tr('hudView.practice') + q.orders + ' OK';
    if (this.orderButton.labelText.text !== label || this.orderButton.subText.text !== detail) {
      this.orderButton.setLabel(label, detail);
    }
    this.entries.forEach((entry, index) => {
      const incident = incidents[index] ?? null;
      entry.incident = incident;
      entry.background.clear();
      if (!incident) {
        entry.title.setText('');
        entry.minutes.setText('');
        entry.detail.setText('');
        entry.helperButton.setVisible(false);
        return;
      }
      const downtime = Math.floor(session.now - incident.spawnedAt);
      const color = incident.broken ? palette.purple : incident.lineIds.length > 1 ? palette.red : palette.amber;
      const fresh = downtime < 4 && this.blink;
      entry.background.fillStyle(fresh ? color : palette.panel, fresh ? 0.35 : 1);
      entry.background.fillRect(entry.x, entry.y, entry.width, this.entryHeight - 3);
      entry.background.fillStyle(color, 1);
      entry.background.fillRect(entry.x, entry.y, 2, this.entryHeight - 3);
      if (!this.seenIncidents.has(incident.id)) {
        this.seenIncidents.add(incident.id);
        this.slideInEntry(entry);
      }
      const machine = session.plant.machineById.get(incident.machineId);
      const where = machine.stage === 'silos' ? machine.label : `${machine.lineId} ${stages[machine.stage].short}`;
      entry.title.setText(truncate(where, this.titleChars)).setColor(css(color));
      entry.minutes.setText(`${downtime}'`).setColor(css(color));
      const helper = session.helper;
      const helperOnIt = helper?.incidentId === incident.id;
      const canSendHelper = Boolean(helper) && !helperOnIt && helper.canTake(incident);
      entry.helperButton.setVisible(canSendHelper);
      if (helperOnIt) {
        const status = helper.state === 'working' ? `${Math.round(helper.progress * 100)}%` : 'en camino';
        entry.detail.setText(truncate(`AYUDANTE ${status}`, this.detailChars)).setColor(css(palette.blue));
      } else {
        const chars = (canSendHelper ? this.detailChars - 5 : this.detailChars) * this.detailLines;
        entry.detail.setText(truncate(incident.broken ? `ROTA · ${incident.name}` : incident.name, chars)).setColor(css(palette.muted));
      }
    });
    const hidden = incidents.length - this.entries.length;
    this.moreText.setText(hidden > 0 ? `+${hidden} MÁS` : '');
  }

  // Alarma nueva en la lista: entra desde la izquierda con rebote.
  slideInEntry(entry) {
    if (reducedMotion()) return;
    for (const part of [entry.background, entry.title, entry.minutes, entry.detail]) {
      const baseX = part.getData('baseX') ?? part.x;
      part.setData('baseX', baseX);
      this.scene.tweens.killTweensOf(part);
      part.setX(baseX - 18).setAlpha(0);
      this.scene.tweens.add({ targets: part, x: baseX, alpha: 1, duration: 260, ease: 'Back.easeOut' });
    }
  }

  showDispatch(points) {
    punch(this.scene, this.productionText, { amount: 0.25, duration: 180 });
    const now = this.scene.time.now;
    this.credit = now < this.creditUntil ? this.credit + points : points;
    this.creditUntil = now + 950;
  }

  alarm(text, color, duration) {
    this.toasts.alarm(text, color, duration);
  }

  toast(text, color, duration) {
    this.toasts.push(text, color, duration);
  }
}
