// Decide que tema suena: funde uno en otro, sube y baja capas, agacha la musica cuando hace falta.
// El juego solo habla con esto; no sabe de osciladores ni de tiempos.
import { compileSong } from './chipSong.js';
import { ChipPlayer } from './chipPlayer.js';

const tickMs = 90;
const lookAhead = 0.32;
const openFilter = 18000;

export class MusicDirector {
  constructor(kit, songs) {
    this.kit = kit;
    this.context = kit.context;
    this.songs = songs;
    this.compiled = new Map();
    this.current = null;
    this.player = null;
    this.level = 0;
    this.positions = new Map(); // donde quedo cada tema
    this.tags = new Map();
    this.rate = 1;
    // agachado -> filtro (pausa, tormenta, poca luz) -> bus de musica
    this.ducker = this.context.createGain();
    this.muffler = this.context.createBiquadFilter();
    this.muffler.type = 'lowpass';
    this.muffler.frequency.value = openFilter;
    this.ducker.connect(this.muffler).connect(kit.music);
  }

  songFor(id) {
    if (!this.compiled.has(id)) this.compiled.set(id, compileSong(this.songs[id], id));
    return this.compiled.get(id);
  }

  // Pide un tema. Si ya suena no lo corta. then: que tema sigue cuando el pedido es de una sola vez.
  // resume: retoma en la seccion siguiente a donde habia quedado, asi no se escucha siempre el comienzo.
  play(id, { fade = 0.6, then = null, level, resume = false } = {}) {
    if (level !== undefined) this.level = level;
    if (id === this.current) {
      this.setLevel(this.level);
      return;
    }
    const hadMusic = Boolean(this.player);
    this.stop(fade);
    if (!id || !this.songs[id]) return;
    this.current = id;
    this.then = then;
    this.rate = 1;
    this.player = new ChipPlayer(this.kit, this.songs[id], this.songFor(id), this.ducker, { level: this.level });
    if (resume) this.player.chunk = this.resumeChunk(id);
    this.tags.forEach((on, tag) => this.player.setTag(tag, on, 0.01));
    this.player.start(this.context.currentTime + (hadMusic ? Math.min(0.35, fade / 2) : 0.08));
    this.tick();
    this.timer = setInterval(() => this.tick(), tickMs);
  }

  resumeChunk(id) {
    const { sectionChunks, loopChunk } = this.songFor(id);
    const last = this.positions.get(id);
    if (last === undefined) return 0;
    return sectionChunks.find((start) => start > last) ?? loopChunk;
  }

  stop(fade = 0.5) {
    clearInterval(this.timer);
    if (this.player) {
      this.positions.set(this.current, this.player.chunk);
      this.player.stop(fade);
    }
    this.player = null;
    this.current = null;
  }

  tick() {
    const { player } = this;
    if (!player || this.context.state === 'suspended') return;
    const hidden = typeof document !== 'undefined' && document.hidden;
    player.schedule(this.context.currentTime + (hidden ? 1.4 : lookAhead)); // oculto, el navegador atrasa los relojes
    if (player.endsAt && this.context.currentTime > player.endsAt - 0.2) {
      const { then } = this;
      this.stop(1.2);
      if (then) this.play(then);
    }
  }

  setLevel(level, seconds) {
    this.level = level;
    if (this.player) this.player.setLevel(level, seconds);
  }

  setTag(tag, on, seconds) {
    this.tags.set(tag, on);
    if (this.player) this.player.setTag(tag, on, seconds);
  }

  // Apura o frena el tema que suena (1 = normal). Vuelve a 1 al cambiar de tema.
  setRate(rate) {
    if (this.player) this.player.rate = rate;
  }

  // Baja la musica un rato para que se escuche algo importante y la devuelve sola.
  duck(amount = 0.35, seconds = 0.6) {
    const now = this.context.currentTime;
    const { gain } = this.ducker;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(amount, now, 0.02);
    gain.setTargetAtTime(1, now + seconds, 0.25);
  }

  // Tapa los agudos: 1 = abierta, 0 = como detras de una puerta.
  setOpenness(open, seconds = 0.4) {
    if (Math.abs(open - (this.openness ?? 1)) < 0.02) return;
    this.openness = open;
    const hz = open >= 1 ? openFilter : 420 * (openFilter / 420) ** Math.max(0, open);
    this.muffler.frequency.setTargetAtTime(hz, this.context.currentTime, seconds / 3);
  }

  // Notas del acorde que suena ahora (0..11), para que los efectos caigan afinados.
  currentChord() {
    const chord = this.player && this.player.chordAt(this.context.currentTime);
    return chord ? chord.shape.map((semis) => (chord.root + semis) % 12) : null;
  }
}
