import { message as tr } from '../data/messages.js';
import { domainName, repairTitle, repairHelp } from '../data/localeCatalog.js';
import { recordMessage } from '../ui/reading.js';
import { mixer } from '../ui/mixer.js';
// Minijuego técnico (overlay sobre la planta pausada). Las averías por desgaste no
// tienen culpable: sos vos contra la máquina. Si se juntó gente, antes de alguna
// ronda hay una fase de presión tipo Undertale (esquivar sus frases). Al final el
// puntaje define cuánto tardó la reparación y si quedó emparchada.
// Mientras dura, el cambio de tamaño de pantalla queda en espera.
import { buildSteps, pickMinigame, pressureRoster, applyMinigameResult } from '../systems/minigameRules.js';
import { domains } from '../data/failures.js';
import { minigames, DodgePhase } from '../minigames/index.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { PixelButton, PixelBar, createPanel } from '../ui/uiKit.js';
import { reducedMotion, holdResize } from '../ui/screen.js';
import { transitionTo, whenRevealed } from '../ui/transitions.js';
import { confetti, screenFlash } from '../ui/juice.js';
import { sfx } from '../ui/sfx.js';

const bannerMs = 1800;
const bodyCharWidth = 7.5;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, Math.max(1, max - 1))}…` : text);

export function computeMinigameLayout(width, height) {
  const portrait = height > width;
  const header = { x: 8, y: 4, width: width - 16, height: 42 };
  const footerHeight = portrait ? 66 : 42;
  const area = { x: 8, y: header.y + header.height + 4, width: width - 16, height: height - header.height - 16 - footerHeight - 4 };
  const footer = { x: 8, y: area.y + area.height + 4, width: width - 16, height: footerHeight };
  return { portrait, width, height, header, area, footer };
}

export class MinigameScene extends Phaser.Scene {
  constructor() {
    super('minigame');
  }

  init(data) {
    this.practice = Object.hasOwn(minigames, data.practice) ? data.practice : null;
    this.session = data.session;
    this.incidentId = data.incidentId;
    this.onComplete = data.onComplete;
  }

  create() {
    mixer.setState('combat');
    holdResize(this);
    const session = this.session;
    this.incident = session.incidents.byId(this.incidentId);
    this.layout = computeMinigameLayout(this.scale.width, this.scale.height);
    this.playArea = this.centeredPlayArea();
    // window.ktsForceMinigame permite forzar uno en las pruebas automáticas.
    this.gameId = this.practice ?? (Object.hasOwn(minigames, window.ktsForceMinigame)
      ? window.ktsForceMinigame : pickMinigame(this.incident, session.miscRng));
    this.Game = minigames[this.gameId];
    this.skill = session.techStats.repairMult[this.incident.domain] ?? 1;
    this.rounds = this.Game.rounds(this.incident.difficulty);
    this.steps = buildSteps(this.rounds, pressureRoster(session, this.incident));
    this.introduced = new Set();
    this.stepIndex = -1;
    this.roundScores = [];
    this.mistakes = 0;
    this.current = null;
    this.events.once('shutdown', () => {
      this.current?.destroy();
      this.current = null;
    });
    this.ended = false;
    this.drawFrame();
    whenRevealed(this, () => this.time.delayedCall(150, () => this.nextStep()));
  }

  // ---------- Marco ----------

  drawFrame() {
    const { width, height, header, area, footer } = this.layout;
    this.add.rectangle(0, 0, width, height, palette.bgDeep, 0.95).setOrigin(0).setInteractive();
    createPanel(this, header.x, header.y, header.width, header.height, { fill: palette.bgDeep });
    this.fullTitle = this.practice ? tr('minigameScene.practice') : `${this.session.describeIncident(this.incident)} — ${this.incident.name}`.toUpperCase();
    this.titleText = this.add.text(16, 10, '', textStyle('label', { color: css(palette.yellow) }));
    if (this.practice) {
      const back = () => {
        if (this.leaving) return;
        this.leaving = true;
        this.scene.start('menu');
      };
      this.leaving = false;
      this.input.keyboard?.once('keydown-ESC', back);
      new PixelButton(this, { x: 16, y: 20, width: 120, height: 25, label: tr('minigameScene.back'), onClick: back });
      this.add.text(146, 23, tr('minigameScene.noSave'), textStyle('body'));
    } else {
      const cause = this.incident.causeText;
      recordMessage(this.session, 'Reparación', this.fullTitle + '\n' + cause);
      this.add.text(16, 22, truncate(cause, Math.floor((header.width - 20) / bodyCharWidth)), textStyle('body', { color: css(palette.muted) }));
    }
    this.stepText = this.add.text(width - 14, 10, '', textStyle('label', { color: css(palette.green) })).setOrigin(1, 0);
    createPanel(this, area.x, area.y, area.width, area.height, { fill: palette.bg });
    createPanel(this, footer.x, footer.y, footer.width, footer.height, { fill: palette.bgDeep });
    this.patienceLabel = this.add.text(footer.x + 8, footer.y + 6, '', textStyle('label'));
    this.patienceBar = new PixelBar(this, { x: footer.x + 8, y: footer.y + 18, width: 120, height: 6, color: palette.green }).withTrail();
    const textX = this.layout.portrait ? footer.x + 8 : footer.x + 140;
    const textY = this.layout.portrait ? footer.y + 30 : footer.y + 5;
    this.instructionText = this.add.text(textX, textY, '', textStyle('body', { color: css(palette.text), wordWrap: { width: footer.x + footer.width - textX - 8 }, lineSpacing: -3 }));
    this.setStepLabel('', palette.green);
    this.refreshPatience();
  }

  // La consigna completa también se ve antes de que empiece el reloj.
  setInstruction(text) {
    const label = this.instructionText;
    const bottom = this.layout.footer.y + this.layout.footer.height - 3;
    label.setText(text).setScale(Math.min(1, (bottom - label.y) / Math.max(1, label.height)));
  }

  // Zona de juego centrada y de alto acotado: en vertical el área es muy alta y
  // los minijuegos quedarían pegados arriba.
  centeredPlayArea() {
    const { area } = this.layout;
    const height = Math.min(area.height, 360);
    return { x: area.x, y: Math.round(area.y + (area.height - height) / 2), width: area.width, height };
  }

  // El título de la falla se recorta para no pisar la etiqueta del paso actual.
  setStepLabel(text, color) {
    this.stepText.setText(text).setColor(css(color));
    const free = this.layout.header.width - 28 - this.stepText.width;
    this.titleText.setText(truncate(this.fullTitle, Math.max(6, Math.floor(free / 8))));
  }

  refreshPatience() {
    const tech = this.session.tech;
    const patience = Math.round(tech.patience);
    this.patienceLabel.setText(tr('minigameScene.patienceValue', {n: patience}));
    this.patienceBar.setValue(patience, tech.maxPatience, { animate: false, color: patience > 60 ? palette.green : patience > 30 ? palette.amber : palette.red });
  }

  // ---------- Pasos (rondas y presión) ----------

  nextStep() {
    if (this.ended) return;
    this.current?.destroy();
    this.current = null;
    this.stepIndex += 1;
    const step = this.steps[this.stepIndex];
    if (!step) {
      this.finishGame();
      return;
    }
    const roundNumber = this.steps.slice(0, this.stepIndex + 1).filter((entry) => entry.type === 'round').length;
    const domainLabel = domainName(domains[this.incident.domain]);
    if (step.type === 'dodge') {
      this.setStepLabel(tr('minigameScene.pressure'), palette.red);
      this.setInstruction(tr('minigameScene.dodge'));
      this.showBanner(tr('minigameScene.surrounded'), tr('minigameScene.hint'), palette.red, () => this.startDodge(step.archetypeId));
      return;
    }
    this.setStepLabel(`${repairTitle(this.Game)} · ${roundNumber}/${this.rounds}`, palette.green);
    this.setInstruction(repairHelp(this.Game));
    const subtitle = this.rounds > 1 ? `${tr('minigameScene.round')} ${roundNumber} ${tr('minigameScene.of')} ${this.rounds} · ${domainLabel}` : domainLabel;
    this.showBanner(repairTitle(this.Game), subtitle, palette.yellow, () => this.startRound(step.index));
  }

  prompt(label, y, action) {
    let accepted = false;
    const proceed = event => {
      if (accepted || event?.repeat) return;
      accepted = true;
      this.input.keyboard?.off('keydown-ENTER', proceed);
      this.input.keyboard?.off('keydown-SPACE', proceed);
      button.destroy();
      // Evita que el toque de inicio también accione la herramienta.
      this.time.delayedCall(100, action);
    };
    const button = new PixelButton(this, { x: this.layout.width / 2 - 95, y, width: 190, height: 44,
      label, labelKind: 'bodyLarge', onClick: proceed, depth: 65, accent: palette.green });
    button.setSelected(true);
    this.input.keyboard?.on('keydown-ENTER', proceed);
    this.input.keyboard?.on('keydown-SPACE', proceed);
  }

  showBanner(title, subtitle, color, then) {
    const { area } = this.layout;
    const centerX = area.x + area.width / 2;
    const centerY = area.y + area.height / 2;
    const first = !this.introduced.has(title);
    this.introduced.add(title);
    const heading = centerY - (first ? 78 : 10);
    const titleText = this.add.text(centerX, heading, title, textStyle('title', { color: css(color) })).setOrigin(0.5).setDepth(30).setAlpha(0);
    const subtitleText = this.add.text(centerX, heading + 24, subtitle, textStyle('body', { color: css(palette.muted) })).setOrigin(0.5).setDepth(30).setAlpha(0);
    titleText.setScale(Math.min(1, (area.width - 24) / titleText.width));
    this.tweens.add({ targets: [titleText, subtitleText], alpha: 1, duration: reducedMotion() ? 0 : 180 });
    sfx.play('whoosh');
    const hint = first ? this.add.text(centerX, centerY - 2, this.instructionText.text,
      textStyle('bodyLarge', { align: 'center', wordWrap: { width: Math.min(410, area.width - 32) } })).setOrigin(0.5).setDepth(30) : null;
    const start = () => {
      titleText.destroy();
      subtitleText.destroy();
      hint?.destroy();
      if (!this.ended) then();
    };
    if (first) {
      this.setInstruction(tr('minigameScene.read'));
      this.prompt(tr('minigameScene.start'), centerY + 48, () => {
        this.setInstruction(hint.text);
        start();
      });
    } else this.time.delayedCall(bannerMs, start);
  }

  startRound(index) {
    this.current = new this.Game(this, {
      area: this.playArea,
      difficulty: this.incident.difficulty,
      skill: this.skill,
      round: index,
      onDone: ({ score, mistakes }) => {
        this.roundScores.push(score);
        this.mistakes += mistakes;
        this.nextStep();
      },
    });
  }

  startDodge(archetypeId) {
    this.current = new DodgePhase(this, {
      area: this.playArea,
      archetypeId,
      onHit: (damage) => this.takeHit(damage),
      onDone: () => {
        if (this.session.tech.patience <= 0) this.collapse();
        else this.nextStep();
      },
    });
  }

  // Devuelve true si el golpe te hizo colapsar.
  takeHit(damage) {
    const tech = this.session.tech;
    tech.patience = Math.max(0, tech.patience - damage);
    if (tech.patience <= 0 && this.session.techStats.secondWind && !tech.secondWindUsed) {
      tech.secondWindUsed = true;
      tech.patience = 1;
      this.setInstruction('¡Segundo aire! Respirás hondo y seguís con 1 de paciencia.');
    }
    this.refreshPatience();
    return tech.patience <= 0;
  }

  update(time, delta) {
    if (this.ended) return;
    this.current?.update(Math.min(delta, 100) / 1000);
  }

  // ---------- Final ----------

  finishGame() {
    if (this.ended) return;
    const average = this.roundScores.reduce((sum, score) => sum + score, 0) / Math.max(1, this.roundScores.length);
    if (this.practice) {
      this.showResult(average >= 0.9 ? tr('minigameScene.perfect') : tr('minigameScene.practice'), palette.yellow,
        tr('minigameScene.score') + Math.round(average * 100) + tr('minigameScene.noSaveResult'), 'win', 'practice');
      return;
    }
    const result = applyMinigameResult(this.session, this.incident, average);
    if (result.outcome === 'repaired') {
      const title = result.patched ? tr('minigameScene.patch') : result.score >= 0.9 ? tr('minigameScene.perfect') : tr('minigameScene.repair');
      const color = result.patched ? palette.amber : palette.green;
      const other = this.incident.lineIds.some(id => this.session.lineState(id) !== 'running');
      const extra = other ? tr('minigameScene.another') : result.patched ? tr('minigameScene.risk') : '';
      this.showResult(title, color, tr('minigameScene.result',
          {score: Math.round(result.score*100), minutes: result.minutes, xp: result.oficio, extra}), result.patched ? 'click' : 'win', 'repaired');
    } else {
      this.showResult(tr('minigameScene.siren'), palette.yellow, tr('minigameScene.late'), 'siren', 'shiftOver');
    }
  }

  collapse() {
    if (this.ended) return;
    this.session.applyCollapse();
    this.showResult(tr('minigameScene.collapse'), palette.red, tr('minigameScene.exhausted'), 'lose', 'collapsed');
  }

  showResult(title, color, text, sound, outcome) {
    this.ended = true;
    this.current?.destroy();
    this.current = null;
    const { area } = this.layout;
    const panelWidth = Math.min(380, area.width - 16);
    const centerX = area.x + area.width / 2;
    const centerY = area.y + area.height / 2 - 30;
    createPanel(this, centerX - panelWidth / 2, centerY - 44, panelWidth, 88, { fill: palette.bgDeep, border: color, depth: 60 });
    const titleText = this.add.text(centerX, centerY - 16, title, textStyle('huge', { color: css(color) })).setOrigin(0.5).setDepth(61);
    titleText.setScale(Math.min(1, (panelWidth - 20) / titleText.width) * 0.6);
    this.tweens.add({ targets: titleText, scale: Math.min(1, (panelWidth - 20) / titleText.width), duration: 220, ease: 'Back.easeOut' });
    this.add.text(centerX, centerY + 20, text, textStyle('body', { align: 'center', wordWrap: { width: panelWidth - 20 } })).setOrigin(0.5).setDepth(61);
    if (outcome === 'repaired' && sound === 'win') confetti(this, centerX, centerY - 44, { depth: 59 });
    sfx.play(sound);
    if (outcome === 'collapsed') screenFlash(this, palette.red, { alpha: 0.4, duration: 520, depth: 59 });
    this.refreshPatience();
    this.setInstruction(tr('minigameScene.leave'));
    this.prompt(tr('minigameScene.next'), centerY + 56, () => {
      if (this.practice) {
        this.scene.start('menu');
        return;
      }
      transitionTo(this, () => {
        this.onComplete?.({ outcome, incidentId: this.incidentId, intercept: false });
        this.scene.resume('plant');
        this.scene.stop();
      }, { kind: 'wipe' });
    });
  }
}
