// Panel de diagnóstico. Coordenadas relativas al área jugable de Phaser.
// El tablero comparte botones y reloj. Cada herramienta define su propia solución.
import { MinigameBase, clamp } from './minigameKit.js';
import { palette, css } from '../ui/theme.js';
import { PixelButton } from '../ui/uiKit.js';
import { sfx } from '../ui/sfx.js';

class Diagnostic extends MinigameBase {
  static rounds() { return 1; }

  constructor(scene, options) {
    super(scene, options);
    this.cx = this.area.x + this.area.width / 2;
    this.cy = this.area.y + this.area.height / 2;
    this.board = this.keep(scene.add.graphics().setDepth(10));
    this.status = this.label(this.cx, this.cy - 92, '', 'bodyLarge');
    this.controls = [];
    this.mistakes = 0;
    this.startTimer((25 + this.difficulty * 3) * Math.sqrt(this.skill));
    if (scene.input.keyboard) this.listen(scene.input.keyboard, 'keydown', event => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const i = this.controls.findIndex(button => button.keys.includes(event.key));
      if (i >= 0 && this.controls[i].enabled) this.controls[i].onClick();
    });
  }

  buttons(names, keysets = []) {
    const gap = 5;
    const step = Math.floor(Math.min(336, this.area.width - 8) / names.length);
    names.forEach((name, i) => {
      const button = this.keep(new PixelButton(this.scene, {
        x: this.cx + step * (i - names.length / 2) + gap / 2, y: this.cy + 57,
        width: step - gap, height: 46, label: name, labelKind: 'bodyLarge',
        accent: palette.green, depth: 25,
        onClick: () => {
          if (this.finished || !button.enabled) return;
          this.action(i);
          this.draw();
          if (this.solved()) this.finish(true);
        },
      }));
      button.keys = [String(i + 1), ...(keysets[i] ?? [])];
      this.controls.push(button);
    });
  }

  message(text, color = palette.text) {
    this.status.setText(text).setColor(css(color));
    this.status.setScale(Math.min(1, (this.area.width - 16) / this.status.width));
  }

  wrong() {
    this.mistakes++;
    this.penalize(2);
    sfx.play('deny');
  }

  update(seconds) {
    if (this.tickTimer(seconds) <= 0) this.finish(false);
  }

  finish(success) {
    if (this.finished) return;
    this.controls.forEach(b => b.setEnabled(false));
    this.message(success ? '¡Falla resuelta!' : 'Se acabó el tiempo', success ? palette.green : palette.red);
    sfx.play(success ? 'ready' : 'deny');
    this.complete(success ? Math.max(0.55, 1 - this.mistakes * 0.15) : 0.2,
      this.mistakes + Number(!success), 900);
  }
}

// Las tres pruebas forman una firma binaria única para cada rama del circuito.
export class GroundGame extends Diagnostic {
  static id = 'masa';
  static title = 'FUGA A MASA';
  static instruction = 'Medí A, B y C. Elegí la rama que coincida con los tres resultados.';

  constructor(scene, options) {
    super(scene, options);
    this.signatures = this.rng.shuffle([1, 2, 3, 4, 5, 6, 7]).slice(0, 3 + this.difficulty);
    this.target = this.rng.int(0, this.signatures.length - 1);
    this.probes = 0;
    this.choice = -1;
    this.buttons(this.signatures.map((_, i) => i < 3 ? ['1 · A','2 · B','3 · C'][i] : '·'));
    this.controls.slice(3).forEach(b => b.setEnabled(false));
    this.rows = ['A', 'B', 'C'].map((letter, j) => {
      const y = this.cy - 58 + 34 * j;
      return this.label(this.cx - 125, y, letter + ' ?', 'bodyLarge');
    });
    this.signatures.forEach((_, i) => this.label(this.column(i), this.cy + 40, String(i + 1)));
    this.draw();
  }

  column(i) { return this.cx - 93 + (i + 0.5) * 240 / this.signatures.length; }

  action(i) {
    if (this.probes !== 7) {
      this.probes |= 1 << i;
      this.controls[i].setEnabled(false);
      sfx.play('tick');
      if (this.probes === 7) this.controls.forEach((b, j) => b.setLabel(String(j + 1)).setEnabled(true));
    } else {
      this.choice = i;
      if (!this.solved()) {
        this.controls[i].setEnabled(false);
        this.wrong();
      }
    }
  }

  solved() { return this.choice === this.target; }

  draw() {
    const g = this.board.clear();
    this.message(this.probes !== 7 ? 'Medí los tres grupos' :
      this.choice < 0 ? 'Buscá la columna que coincide' : 'Otra rama · −2 s');
    this.rows.forEach((label, j) => {
      const bit = 1 << j;
      label.setText('ABC'[j] + ' ' + (this.probes & bit ? (this.signatures[this.target] & bit ? '+' : '−') : '?'));
      const y = this.cy - 58 + 34 * j;
      g.lineStyle(2, palette.border).lineBetween(this.cx - 95, y, this.cx + 150, y);
      this.signatures.forEach((code, i) => {
        const x = this.column(i);
        const ink = code & bit ? palette.yellow : palette.blue;
        g.fillStyle(palette.panelLight).fillRect(x - 13, y - 13, 26, 26);
        g.fillStyle(ink).fillRect(x - 8, y - 2, 16, 4);
        if (code & bit) g.fillRect(x - 2, y - 8, 4, 16);
      });
    });
  }
}

export class ShaftGame extends Diagnostic {
  static id = 'eje';
  static title = 'EJE DESCENTRADO';
  static instruction = 'Subí o bajá los apoyos A y B hasta alinear ambos centros con la guía.';

  constructor(scene, options) {
    super(scene, options);
    const range = this.difficulty + 1;
    this.offsets = [0, 1].map(() => this.rng.int(1, range) * this.rng.pick([-1, 1]));
    this.buttons(['1 A−','2 A+','3 B−','4 B+']);
    this.draw();
  }

  action(i) {
    const j = Math.floor(i / 2);
    this.offsets[j] = clamp(this.offsets[j] + (i % 2 ? 1 : -1), -4, 4);
    sfx.play('tick');
  }

  solved() { return this.offsets.every(v => v === 0); }

  draw() {
    const g = this.board.clear();
    const y = this.cy - 13;
    const [a, b] = this.offsets.map(v => y - v * 10);
    this.message('A  ' + this.offsets[0] + '     OBJETIVO 0     B  ' + this.offsets[1]);
    g.lineStyle(14, palette.borderLight).lineBetween(this.cx - 99, a, this.cx + 99, b);
    [a, b].forEach((py, i) => {
      const x = this.cx + (i ? 99 : -99);
      const color = py === y ? palette.green : palette.yellow;
      g.fillStyle(palette.panelLight).fillCircle(x, py, 22);
      g.lineStyle(4, color).strokeCircle(x, py, 20);
      g.fillStyle(color).fillCircle(x, py, 6);
      for (let k = -4; k <= 4; k++) g.fillStyle(palette.muted).fillRect(x + (i ? 29 : -39), y + k * 10, 10, 2);
      this.controls[2 * i].setEnabled(this.offsets[i] > -4);
      this.controls[2 * i + 1].setEnabled(this.offsets[i] < 4);
    });
    for (let x = this.cx - 144; x < this.cx + 144; x += 12) g.fillStyle(palette.green).fillRect(x, y - 1, 7, 2);
  }
}

export class LeakGame extends Diagnostic {
  static id = 'aire';
  static title = 'PÉRDIDA DE AIRE';
  static instruction = 'Mové la sonda con las flechas. Cuando marque 100 %, pulsá SELLAR.';

  constructor(scene, options) {
    super(scene, options);
    this.cols = 5 + this.difficulty;
    this.rows = 4;
    this.x = this.y = 0;
    this.target = this.rng.int(1, this.cols * this.rows - 1);
    this.sealed = false;
    this.buttons(['←','↑','↓','→','SELLAR'], [['ArrowLeft'],['ArrowUp'],['ArrowDown'],['ArrowRight'],['Enter',' ']]);
    this.draw();
  }

  get signal() {
    const distance = Math.abs(this.x - this.target % this.cols) + Math.abs(this.y - Math.floor(this.target / this.cols));
    return 100 - distance * 9;
  }

  action(i) {
    if (i === 4) {
      this.sealed = this.signal === 100;
      if (!this.sealed) this.wrong();
      return;
    }
    this.x = clamp(this.x + [-1, 0, 0, 1][i], 0, this.cols - 1);
    this.y = clamp(this.y + [0, -1, 1, 0][i], 0, this.rows - 1);
    sfx.play(this.signal === 100 ? 'ready' : 'tick');
  }

  solved() { return this.sealed; }

  draw() {
    const g = this.board.clear();
    const start = this.cx - (this.cols - 1) * 20;
    const top = this.cy - 58;
    const ink = this.signal === 100 ? palette.green : palette.yellow;
    this.message(this.signal === 100 ? '100 % · ¡Sellá acá!' : 'Señal de fuga   ' + this.signal + ' %', ink);
    for (let y = 0; y < this.rows; y++) {
      const py = top + y * 30;
      g.lineStyle(7, palette.border).lineBetween(start, py, start + (this.cols - 1) * 40, py);
      for (let x = 0; x < this.cols; x++) {
        const px = start + x * 40;
        if (y < this.rows - 1) g.lineStyle(6, palette.border).lineBetween(px, py, px, py + 30);
        g.fillStyle(palette.borderLight).fillRect(px - 5, py - 5, 10, 10);
      }
    }
    const px = start + this.x * 40, py = top + this.y * 30;
    g.lineStyle(3, ink).strokeCircle(px, py, 12);
    g.fillStyle(ink).fillRect(px - 5, py - 5, 10, 10);
    [this.x > 0, this.y > 0, this.y + 1 < this.rows, this.x + 1 < this.cols].forEach((enabled, i) => this.controls[i].setEnabled(enabled));
  }
}

export class PulseGame extends Diagnostic {
  static id = 'entrada';
  static title = 'ENTRADA FANTASMA';
  static instruction = 'Compará los pulsos con la fila REF. Marcá el único sensor distinto.';

  constructor(scene, options) {
    super(scene, options);
    const length = 5 + this.difficulty * 3;
    this.pattern = Array.from({ length }, () => this.rng.int(0, 1));
    this.traces = [1, 2, 3, 4].map(() => [...this.pattern]);
    const changed = this.rng.int(0, length - 1);
    this.traces[this.rng.int(0, 3)][changed] ^= 1;
    this.choice = -1;
    this.buttons(['1','2','3','4']);
    this.draw();
  }

  action(i) {
    this.choice = i;
    if (!this.solved()) {
      this.controls[i].setEnabled(false);
      this.wrong();
    }
  }

  solved() {
    return this.choice >= 0 && this.traces[this.choice].some((v, i) => v !== this.pattern[i]);
  }

  draw() {
    const g = this.board.clear();
    this.message(this.choice < 0 ? '¿Qué entrada difiere de REF?' : 'Ese sensor coincide · −2 s');
    const step = Math.floor(260 / this.pattern.length);
    [this.pattern, ...this.traces].forEach((bits, row) => {
      const y = this.cy - 66 + row * 26;
      if (this.choice < 0) this.label(this.cx - 139, y, row ? String(row) : 'REF');
      const color = !row ? palette.yellow : this.controls[row - 1].enabled ? palette.blue : palette.dim;
      bits.forEach((v, i) => {
        const x = this.cx - 115 + i * step;
        g.fillStyle(palette.panelLight).fillRect(x, y - 10, step - 2, 20);
        g.fillStyle(color).fillRect(x, y + (v ? -7 : 4), step, 3);
        if (i && bits[i - 1] !== v) g.fillRect(x, y - 7, 3, 14);
      });
    });
  }
}

// Longitud prima y ambos niveles presentes: solo una fase coincide con la referencia.
export class EncoderGame extends Diagnostic {
  static id = 'encoder';
  static title = 'ENCODER DESFASADO';
  static instruction = 'Desplazá la señal ENC hasta copiar REF. Confirmá con OK. Cada error cuesta 2 s.';

  constructor(scene, options) {
    super(scene, options);
    const n = [7, 11, 13][this.difficulty - 1] ?? 11;
    this.reference = this.rng.shuffle(Array.from({ length: n }, (_, i) => i % 2));
    const shift = this.rng.int(1, n - 1);
    this.signal = this.reference.slice(shift).concat(this.reference.slice(0, shift));
    this.confirmed = false;
    this.label(this.cx - 136, this.cy - 46, 'REF', 'bodyLarge', palette.yellow);
    this.label(this.cx - 136, this.cy + 18, 'ENC', 'bodyLarge', palette.blue);
    this.buttons(['< 1', '< 3', 'OK', '3 >', '1 >'], [['ArrowLeft'], [], ['Enter'], [], ['ArrowRight']]);
    this.draw();
  }

  action(i) {
    if (i === 2) {
      this.confirmed = this.signal.every((v, j) => v === this.reference[j]);
      if (!this.confirmed) this.wrong();
      return;
    }
    const cut = [1, 3, 0, -3, -1][i];
    this.signal = this.signal.slice(cut).concat(this.signal.slice(0, cut));
    sfx.play('tick');
  }

  solved() { return this.confirmed; }

  draw() {
    const g = this.board.clear();
    const step = Math.floor(260 / this.signal.length);
    const errors = this.signal.filter((v, i) => v !== this.reference[i]).length;
    this.message(errors ? 'Pulsos distintos · ' + errors : 'En fase · Confirmá con OK', errors ? palette.text : palette.green);
    [this.reference, this.signal].forEach((bits, row) => {
      const y = this.cy - 46 + row * 64;
      bits.forEach((v, i) => {
        const x = this.cx - 110 + i * step;
        const diff = this.signal[i] !== this.reference[i];
        g.fillStyle(palette.panelLight).fillRect(x, y - 22, step - 2, 44);
        g.fillStyle(row ? palette.blue : palette.yellow).fillRect(x, y + (v ? -14 : 11), step, 3);
        if (i && bits[i - 1] !== v) g.fillRect(x, y - 14, 3, 28);
        if (row && diff) g.fillStyle(palette.red).fillRect(x + 3, y + 25, step - 6, 3);
      });
    });
  }
}

// Un contacto pegado sigue en 1 después del corte. Una fila sin respuesta
// también puede diferir de la orden, pero queda en 0.
export class RelayGame extends Diagnostic {
  static id = 'rele';
  static title = 'RELÉ PEGADO';
  static instruction = 'Leé de izquierda a derecha. ¿Qué relé sigue en 1 cuando su orden baja a 0?';

  constructor(scene, options) {
    super(scene, options);
    const n = 4 + this.difficulty;
    const count = this.difficulty + 2;
    const order = this.rng.shuffle(Array.from({ length: count }, (_, i) => i));
    this.rows = Array.from({ length: count }, (_, i) => {
      const start = this.rng.int(0, n - 3);
      const end = this.rng.int(start + 1, n - 1);
      const command = Array.from({ length: n }, (_, t) => Number(t >= start && t < end));
      const contact = command.map((v, t) => {
        if (i === order[0] && t >= end) return 1;
        return this.difficulty > 1 && i === order[1] ? 0 : v;
      });
      return { command, contact };
    });
    this.choice = -1;
    this.buttons(this.rows.map((_, i) => 'K' + (i + 1)));
    this.label(this.cx - 71, this.cy - 68, 'ORDEN', 'label', palette.yellow);
    this.label(this.cx + 78, this.cy - 68, 'CONTACTO', 'label', palette.blue);
    this.rows.forEach(({ command, contact }, i) => {
      const y = this.cy - 56 + (i + 0.5) * 106 / count;
      this.label(this.cx - 147, y, 'K' + (i + 1), 'bodyLarge');
      [command, contact].forEach((bits, side) => {
        const step = Math.floor(132 / n);
        bits.forEach((bit, j) => {
          const x = this.cx + (side ? 78 : -71) + (j - (n - 1) / 2) * step;
          this.board.fillStyle(bit ? palette.border : palette.panelLight).fillRect(x - step / 2, y - 9, step - 2, 18);
          this.label(x, y, String(bit), 'bodyLarge', bit ? (side ? palette.blue : palette.yellow) : palette.text);
        });
      });
    });
    this.draw();
  }

  action(i) {
    this.choice = i;
    if (!this.solved()) {
      this.controls[i].setEnabled(false);
      this.wrong();
    }
  }

  solved() {
    if (this.choice < 0) return false;
    const { command, contact } = this.rows[this.choice];
    return command.some((v, t) => !v && contact[t]);
  }

  draw() {
    this.message(this.choice < 0 ? 'Buscá un 0 con contacto en 1' : 'Ese contacto abre · −2 s');
  }
}

export class GearboxGame extends Diagnostic {
  static id = 'reductora';
  static title = 'CAJA REDUCTORA';
  static instruction = 'Cambiá la rueda de salida y usá INV para invertir el giro. Igualá la meta y pulsá OK.';

  constructor(scene, options) {
    super(scene, options);
    this.driver = this.rng.pick([8, 10, 12]);
    this.ratios = Array.from({ length: this.difficulty + 2 }, (_, i) => i + 2);
    this.goal = this.rng.pick(this.ratios);
    this.ratio = this.rng.pick(this.ratios.filter(v => v !== this.goal));
    this.same = this.rng.chance(0.5);
    this.goalSame = this.rng.chance(0.5);
    this.confirmed = false;
    this.label(this.cx - 101, this.cy + 32, this.driver + ' dientes', 'bodyLarge');
    this.output = this.label(this.cx + 101, this.cy + 32, '', 'bodyLarge');
    this.readout = this.label(this.cx, this.cy - 64, '', 'bodyLarge');
    this.buttons(['1 −', '2 +', '3 INV', '4 OK'], [['ArrowLeft'], ['ArrowRight'], [], ['Enter']]);
    this.draw();
  }

  action(i) {
    this.rejected = false;
    if (i === 3) {
      this.confirmed = this.ratio === this.goal && this.same === this.goalSame;
      if (!this.confirmed) {
        this.rejected = true;
        this.wrong();
      }
      return;
    }
    if (i === 2) this.same = !this.same;
    else this.ratio = clamp(this.ratio + (i ? 1 : -1), 2, this.ratios.at(-1));
    sfx.play('tick');
  }

  solved() { return this.confirmed; }

  draw() {
    const g = this.board.clear();
    const describe = (ratio, same) => ratio + ':1 · ' + (same ? 'mismo giro' : 'giro inverso');
    this.message('META   ' + describe(this.goal, this.goalSame), palette.yellow);
    this.readout.setText((this.rejected ? '−2 s   ' : 'Actual   ') + describe(this.ratio, this.same))
      .setColor(css(this.rejected ? palette.orange : palette.text));
    this.output.setText(this.driver * this.ratio + ' dientes');
    this.controls[0].setEnabled(this.ratio > 2);
    this.controls[1].setEnabled(this.ratio < this.ratios.at(-1));
    const y = this.cy - 16;
    const wheel = (x, r, color, teeth) => {
      g.fillStyle(palette.panelLight).fillCircle(x, y, r);
      g.lineStyle(3, color).strokeCircle(x, y, r);
      g.lineStyle(teeth > 40 ? 1 : 2, color);
      for (let i = 0; i < teeth; i++) {
        const a = i * 2 * Math.PI / teeth;
        g.lineBetween(x + Math.cos(a)*r, y + Math.sin(a)*r, x + Math.cos(a)*(r+4), y + Math.sin(a)*(r+4));
      }
      g.fillStyle(color).fillCircle(x, y, 4);
    };
    g.lineStyle(3, palette.border).lineBetween(this.cx - 101, y, this.cx + 101, y);
    wheel(this.cx - 101, 17, palette.blue, this.driver);
    if (this.same) wheel(this.cx, 14, palette.muted, 10);
    wheel(this.cx + 101, 19 + 2 * this.ratio, palette.yellow, this.driver * this.ratio);
  }
}

// La demanda es de 1 a 4. Si la reserva no alcanza, sumar 4 y pagar el
// consumo siempre deja entre 0 y 3. Nunca se llega a un callejón sin salida.
export class AccumulatorGame extends Diagnostic {
  static id = 'acumulador';
  static title = 'ACUMULADOR';
  static instruction = 'Cada paso resta el consumo indicado. Elegí sumar 4 o usar la reserva. Terminá cada paso entre 0 y 6.';

  constructor(scene, options) {
    super(scene, options);
    this.level = this.rng.pick([0, 1, 2, 4, 5, 6]);
    this.demands = Array.from({ length: 4 + 2 * this.difficulty }, () => this.rng.int(1, 4));
    // Alternar el arranque para que ambos controles sean necesarios.
    this.demands[0] = this.level < 3 ? this.level + 1 : this.level - 3;
    this.demands[1] = this.level < 3 ? 1 : 4;
    this.step = 0;
    this.warning = '';
    this.reading = this.label(this.cx, this.cy - 21, '', 'bodyLarge');
    this.cells = this.demands.map((v, i) => this.label(this.column(i), this.cy + 21, '−' + v, 'bodyLarge'));
    this.buttons(['1  CARGAR +4', '2  USAR RESERVA']);
    this.draw();
  }

  column(i) { return this.cx + (i - (this.demands.length - 1) / 2) * 31; }

  action(i) {
    const next = this.level + (i ? 0 : 4) - this.demands[this.step];
    if (next < 0 || next > 6) {
      this.warning = (next < 0 ? 'Falta presión' : 'Sobrepresión') + ' · −2 s';
      this.wrong();
      return;
    }
    this.level = next;
    this.step++;
    this.warning = '';
    sfx.play('tick');
  }

  solved() { return this.step === this.demands.length; }

  draw() {
    const g = this.board.clear();
    this.message(this.warning || 'Reserva   ' + this.level + ' / 6', this.warning ? palette.orange : palette.text);
    for (let i = 0; i < 6; i++) {
      g.fillStyle(i < this.level ? palette.blue : palette.border).fillRect(this.cx - 124 + i * 42, this.cy - 72, 38, 25);
    }
    this.reading.setText(this.solved() ? 'Ciclo completo' : 'Reserva ' + this.level + '   ·   Consumo ' + this.demands[this.step]);
    this.cells.forEach((cell, i) => {
      const x = this.column(i);
      cell.setColor(css(i < this.step ? palette.dim : palette.text));
      if (i === this.step) g.lineStyle(2, palette.yellow).strokeRect(x - 14, this.cy + 4, 28, 34);
      if (i < this.step) g.lineStyle(2, palette.muted).lineBetween(x - 12, this.cy + 21, x + 12, this.cy + 21);
    });
  }
}

export class InterlockGame extends Diagnostic {
  static id = 'enclavamiento';
  static title = 'ENCLAVAMIENTO';
  static instruction = 'Seguí la cadena desde arriba. Marcá el primer permiso cuyo estado real difiere del pedido.';

  constructor(scene, options) {
    super(scene, options);
    const count = this.difficulty + 2;
    const names = this.rng.shuffle(['Guía', 'Envase', 'Cinta', 'Mesa', 'Bandeja']);
    const inputs = this.rng.shuffle(Array.from({ length: count }, (_, i) => i + 1));
    const blocked = this.rng.int(0, count - 2);
    this.chain = inputs.map((input, i) => {
      const required = this.rng.int(0, 1);
      const mismatch = i === blocked || (i > blocked && (i === count - 1 || this.rng.chance(0.5)));
      return { input, required, actual: mismatch ? 1 - required : required };
    });
    this.choice = 0;
    this.buttons(inputs.map((_, i) => 'P' + (i + 1)));
    this.label(this.cx - 74, this.cy - 68, 'PERMISO', 'label');
    this.label(this.cx + 48, this.cy - 68, 'PEDIDO', 'label', palette.yellow);
    this.label(this.cx + 119, this.cy - 68, 'REAL', 'label', palette.blue);
    this.chain.forEach(({ input, required, actual }, i) => {
      const y = this.cy - 56 + (i + 0.5) * 106 / count;
      this.board.fillStyle(i % 2 ? palette.panelLight : palette.panel).fillRect(this.cx - 149, y - 10, 298, 20);
      this.label(this.cx - 139, y, 'P' + input + '   ' + names[i], 'bodyLarge', palette.text, [0, 0.5]);
      this.label(this.cx + 48, y, String(required), 'bodyLarge', palette.yellow);
      this.label(this.cx + 119, y, String(actual), 'bodyLarge', palette.blue);
    });
    this.draw();
  }

  action(i) {
    this.choice = i + 1;
    if (!this.solved()) {
      this.controls[i].setEnabled(false);
      this.wrong();
    }
  }

  solved() { return this.choice === this.chain.find(row => row.actual !== row.required).input; }

  draw() {
    this.message(!this.choice ? '¿Dónde se corta la cadena?' : 'Buscá el primer bloqueo · −2 s');
  }
}
