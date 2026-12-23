// Auditoría 5S del taller: cinco pruebas cortas, una por cada S. Se rinde una vez por turno, sin
// alarmas. Si suena una, se corta y después sigue en la misma S. Con 4 de 5 se aprueba.
import { createRng } from '../core/rng.js';
import { passAudit } from './gearBag.js';
import { gearBalance as gb } from '../config/balance.js';

export const auditSteps = [
  { id: 'clasificar', title: '1S · CLASIFICAR', prompt: 'Marcá las tres cosas que no van en el taller.' },
  { id: 'ordenar', title: '2S · ORDENAR', prompt: 'Cada cosa en su sombra. ¿Cuál es la de esta?' },
  { id: 'limpiar', title: '3S · LIMPIAR', prompt: 'Limpiá toda la grasa antes de que llegue el auditor.' },
  { id: 'estandarizar', title: '4S · ESTANDARIZAR', prompt: 'Una sola tarjeta cumple el estándar. ¿Cuál?' },
  { id: 'sostener', title: '5S · SOSTENER', prompt: 'Quedó perfecto. Ahora no toques nada.' },
];

const belongs = ['Tester', 'Juego de Allen', 'Pinza amperométrica', 'Grasera', 'Llave francesa', 'Contactor de repuesto', 'Fusibles NH', 'Precintos', 'Calibre', 'Cinta aisladora'];
const intruders = ['Media docena de empanadas', 'Árbol de Navidad (es marzo)', 'La planilla de 2009', 'Un pony de peluche', 'Raqueta de pádel', 'El microondas de Calidad', 'Trofeo de truco', 'Un zapato. Uno solo', 'La torta del cumple del Jefe', 'Una pecera (con pez)'];
const shadowPool = ['llaveCanos', 'termo', 'casco', 'botines', 'silla', 'ventilador', 'pollo', 'gnomo', 'silbato', 'notebook'];
const words = ['ACEITE', 'GRASA', 'SOLVENTE'];
const colors = ['amarilla', 'azul', 'roja'];
const shapes = ['círculo', 'triángulo', 'cuadrado'];

const builders = {
  clasificar(rng) {
    const wrong = rng.shuffle(intruders).slice(0, 3);
    return { options: rng.shuffle([...rng.shuffle(belongs).slice(0, 5), ...wrong]), answer: wrong };
  },
  ordenar(rng) {
    const options = rng.shuffle(shadowPool).slice(0, 4);
    return { options, answer: rng.pick(options) };
  },
  limpiar(rng) {
    const dirty = rng.shuffle(Array.from({ length: 12 }, (_, i) => i)).slice(0, 6);
    return { tiles: Array.from({ length: 12 }, (_, i) => (dirty.includes(i) ? rng.int(1, 3) : 0)), seconds: 9 };
  },
  estandarizar(rng) {
    const right = { word: rng.pick(words), color: rng.pick(colors), shape: rng.pick(shapes) };
    const other = (list, value) => rng.pick(list.filter((item) => item !== value));
    const wrong = [{ ...right, word: other(words, right.word) }, { ...right, color: other(colors, right.color) }, { ...right, shape: other(shapes, right.shape) }];
    const options = rng.shuffle([right, ...wrong]);
    return { standard: right, options, answer: options.indexOf(right) };
  },
  sostener() {
    return { seconds: 7 };
  },
};

export class Audit5s {
  constructor(session) {
    this.session = session;
    this.rng = createRng(`${session.seed}:auditoria`);
    this.index = 0;
    this.results = [];
    this.current = null;
    this.outcome = null;
  }

  get available() {
    return this.session.quiet.available && !this.outcome;
  }

  get score() {
    return this.results.filter(Boolean).length;
  }

  // La prueba de la S actual. Si una alarma la cortó, vuelve la misma.
  step() {
    if (!this.available) return null;
    const step = auditSteps[this.index];
    this.current ??= { ...step, ...builders[step.id](this.rng) };
    return this.current;
  }

  // Cada prueba se responde una vez. La interfaz manda la respuesta; las reglas la corrigen acá.
  answer(step, value) {
    if (!this.available || !step || step !== this.current) return null;
    const correct = {
      clasificar: () => Array.isArray(value) && value.length === step.answer.length && step.answer.every((item) => value.includes(item)),
      ordenar: () => value === step.answer,
      limpiar: () => value === true,
      estandarizar: () => value === step.answer,
      sostener: () => value === true,
    }[step.id]();
    this.results.push(correct);
    this.current = null;
    this.index += 1;
    return { correct, finished: this.index >= auditSteps.length ? this.finish() : null };
  }

  finish() {
    const passed = this.score >= gb.auditPass;
    let grew = false;
    if (passed) {
      const result = passAudit(this.session.gear);
      grew = result.grew;
      this.session.setGear(result.gear);
      this.session.earnOficio(gb.auditOficio, 'auditoría 5S');
    }
    this.outcome = { passed, score: this.score, grew };
    return this.outcome;
  }
}
