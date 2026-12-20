// Adaptador de desafíos. Las reglas de cada tablero reciben solo semilla,
// dificultad y acciones discretas. No tienen acceso al reloj de la planta.
import { MinigameBase } from './minigameKit.js';
import { PixelButton } from '../ui/uiKit.js';
import { palette as p, css } from '../ui/theme.js';
import { sfx } from '../ui/sfx.js';
import { message as tr } from '../data/messages.js';

export const series = (n, fn) => Array.from({length:n}, (_, i) => fn(i));
export const sum = values => values.reduce((a,b) => a+b, 0);
export const result = correct => correct ? 'win' : 'miss';
export const letters = 'ABCDEF';
export const cycle = (value, size) => (value + size) % size;

// El tablero ocupa 320 x 128 unidades dentro del área lógica de Phaser.
// Los textos se reutilizan incluso en los instrumentos de lectura continua.
class Board {
  constructor(game) {
    this.game = game;
    this.g = game.keep(game.scene.add.graphics().setDepth(10).setPosition(game.cx, game.cy));
    this.labels = [];
  }

  begin() {
    this.g.clear();
    this.next = 0;
    this.labels.forEach(label => label.setVisible(false));
  }

  text(x, y, value, color = p.text, width = 308) {
    const i = this.next++;
    const label = this.labels[i] ??= this.game.label(0, 0, '', 'bodyLarge');
    label.setVisible(true).setPosition(this.game.cx + Math.round(x), this.game.cy + Math.round(y));
    label.setText(String(value)).setColor(css(color));
    label.setScale(Math.min(1, width / Math.max(1, label.width)));
  }

  rect(x, y, w, h, color = p.panelLight) {
    this.g.fillStyle(color).fillRect(Math.round(x-w/2), Math.round(y-h/2), Math.round(w), Math.round(h));
  }

  line(x, y, u, v, color = p.muted, size = 2) {
    this.g.lineStyle(size, color).lineBetween(x, y, u, v);
  }

  dot(x, y, r, color = p.yellow) { this.g.fillStyle(color).fillCircle(x, y, r); }

  cells(values, y, focus = -1, width = 292, step = 0) {
    const pitch = Math.min(64, width / values.length);
    values.forEach((value, i) => {
      const x = step + pitch * (i - (values.length-1)/2);
      this.rect(x, y, pitch-4, 24, i === focus ? p.yellow : p.panelLight);
      this.text(x, y, value, i === focus ? p.bgDeep : p.text, pitch-6);
    });
  }
}

export function workshop(spec) {
  return class WorkshopGame extends MinigameBase {
    static id = spec.id;
    static title = tr('repair.' + spec.id + '.title');
    static instruction = tr('repair.' + spec.id + '.help');
    static rounds() { return 1; }

    constructor(scene, options) {
      super(scene, options);
      this.cx = this.area.x + this.area.width / 2;
      this.cy = this.area.y + this.area.height / 2;
      this.state = spec.create(this.rng, this.difficulty);
      this.board = new Board(this);
      this.errors = 0;
      this.notice = 0;
      const names = spec.keys(this.state);
      const pitch = Math.floor(Math.min(336, this.area.width - 8) / names.length);
      this.controls = names.map((label, i) => this.keep(new PixelButton(scene, {
        x: this.cx + (i - names.length/2) * pitch + 2, y: this.cy + 56,
        width: pitch - 4, height: 48, label, labelKind: 'bodyLarge',
        sublabel: String(i+1), depth: 25, accent: p.green,
        onClick: () => this.press(i),
      })));
      // Phaser puede reenviar la cola del cuadro. Cada pulsación real tiene su propio evento.
      const handled = new WeakSet();
      if (scene.input.keyboard) this.listen(scene.input.keyboard, 'keydown', e => {
        if (e.repeat || e.altKey || e.metaKey || e.ctrlKey || handled.has(e)) return;
        handled.add(e);
        const index = /^[1-6]$/.test(e.key) ? Number(e.key)-1 : spec.shortcuts?.[e.key];
        this.press(index);
      });
      this.startTimer((32 + this.difficulty * 4) * Math.sqrt(this.skill));
      this.draw();
    }

    press(i) {
      if (this.finished || !Number.isInteger(i) || !this.controls[i]?.enabled) return;
      const outcome = spec.press(this.state, i);
      this.notice = 0;
      if (outcome === 'miss') {
        this.errors++;
        this.notice = 1.2;
        this.penalize(2);
        sfx.play('deny');
      } else if (outcome !== 'win') sfx.play('tick');
      this.draw();
      if (!this.timer.remaining || outcome === 'win') this.finish(outcome === 'win');
    }

    draw() {
      const b = this.board;
      b.begin();
      b.rect(0, -91, 314, 24, p.panel);
      b.text(0, -91, this.notice ? tr('workshop.retry') : spec.status(this.state),
        this.notice ? p.orange : p.yellow);
      spec.draw(b, this.state);
    }

    update(seconds) {
      if (this.finished) return;
      if (this.tickTimer(seconds) <= 0) return this.finish(false);
      let refresh = false;
      if (this.notice > 0) {
        this.notice = Math.max(0, this.notice - seconds);
        refresh = !this.notice;
      }
      if (spec.tick?.(this.state, seconds) || refresh) this.draw();
    }

    finish(ok) {
      if (this.finished) return;
      this.controls.forEach(button => button.setEnabled(false));
      this.board.labels[0].setText(ok ? tr('workshop.solved') : tr('workshop.timeout'))
        .setScale(1).setColor(css(ok ? p.green : p.red));
      sfx.play(ok ? 'ready' : 'deny');
      this.complete(ok ? Math.max(0.55, 1 - this.errors * 0.15) : 0.2, this.errors + Number(!ok), 800);
    }
  };
}
