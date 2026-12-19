// Piezas comunes de los minijuegos: registro de objetos para destruir todo junto,
// barra de tiempo, cartel de acierto y entrada por toque/clic o teclado.
import { createRng } from '../core/rng.js';
import { palette, textStyle, css } from '../ui/theme.js';
import { PixelBar, floatText } from '../ui/uiKit.js';

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function shuffle(list) {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export class MinigameBase {
  constructor(scene, { area, difficulty, skill, round, onDone }) {
    this.scene = scene;
    this.rng = createRng([scene.session.seed, scene.incidentId, scene.gameId, scene.stepIndex, round].join(':'));
    this.area = area;
    this.difficulty = difficulty;
    this.skill = skill;
    this.round = round;
    this.onDone = onDone;
    this.objects = [];
    this.listeners = [];
    this.timer = null;
    this.finished = false;
  }

  keep(object) {
    this.objects.push(object);
    return object;
  }

  listen(emitter, eventName, handler) {
    emitter.on(eventName, handler);
    this.listeners.push([emitter, eventName, handler]);
  }

  // Barra de tiempo arriba del área; devuelve los segundos que quedan.
  startTimer(seconds) {
    const { area } = this;
    this.timer = { total: seconds, remaining: seconds, bar: this.keep(new PixelBar(this.scene, { x: area.x + 10, y: area.y + 6, width: area.width - 20, height: 4, color: palette.yellow, trail: false })) };
  }

  tickTimer(seconds) {
    if (!this.timer || this.finished) return Infinity;
    const timer = this.timer;
    timer.remaining = Math.max(0, timer.remaining - seconds);
    const ratio = timer.remaining / timer.total;
    timer.bar.setValue(timer.remaining, timer.total, { animate: false, color: ratio > 0.5 ? palette.yellow : ratio > 0.25 ? palette.amber : palette.red });
    return timer.remaining;
  }

  penalize(seconds) {
    if (this.timer) this.timer.remaining = Math.max(0, this.timer.remaining - seconds);
  }

  timeFraction() {
    return this.timer ? this.timer.remaining / this.timer.total : 1;
  }

  pop(x, y, text, color = palette.yellow) {
    floatText(this.scene, x, y, text, color, { kind: 'title', depth: 40, rise: 16, duration: 700 });
  }

  label(x, y, text, kind = 'label', color = palette.text, origin = [0.5, 0.5]) {
    return this.keep(this.scene.add.text(Math.round(x), Math.round(y), text, textStyle(kind, { color: css(color) })).setOrigin(...origin).setDepth(20));
  }

  // Termina la ronda una sola vez (score 0..1).
  complete(score, mistakes = 0, delay = 600) {
    if (this.finished) return;
    this.finished = true;
    this.scene.time.delayedCall(delay, () => this.onDone({ score: clamp(score, 0, 1), mistakes }));
  }

  update() {}

  destroy() {
    this.listeners.forEach(([emitter, eventName, handler]) => emitter.off(eventName, handler));
    this.listeners = [];
    this.objects.forEach((object) => { this.scene.tweens.killTweensOf(object); object.destroy(); });
    this.objects = [];
  }
}

export function judgeScore(score) {
  if (score >= 0.9) return { text: '¡JUSTO!', color: palette.green };
  if (score >= 0.65) return { text: 'BIEN', color: palette.yellow };
  if (score >= 0.35) return { text: 'CASI', color: palette.amber };
  return { text: 'FLOJO', color: palette.red };
}
