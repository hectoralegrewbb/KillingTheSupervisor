// Toca una cancion compilada. Cada voz es UN oscilador fijo que cambia de nota (como el chip de una
// consola): no crea nodos por nota, asi que no gasta memoria ni procesador en el celular.
import { midiToHz } from './chipSong.js';

// ataque, caida, sostén (0..1) y cola, en segundos
const envelopes = {
  pluck: { attack: 0.004, decay: 0.09, sustain: 0.12, release: 0.05 },
  short: { attack: 0.003, decay: 0.035, sustain: 0, release: 0.02 },
  hold: { attack: 0.006, decay: 0.12, sustain: 0.62, release: 0.035 },
  soft: { attack: 0.03, decay: 0.3, sustain: 0.7, release: 0.12 },
  bell: { attack: 0.003, decay: 0.3, sustain: 0.04, release: 0.22 },
  pad: { attack: 0.35, decay: 0.8, sustain: 0.8, release: 0.45 },
};

const drumLanes = {
  k: { tone: [150, 46], duration: 0.1, volume: 0.95 },
  t: { tone: [210, 90], duration: 0.12, volume: 0.7 },
  s: { noise: 'body', filter: 1900, q: 0.6, duration: 0.075, volume: 0.62, tone: [230, 150], toneVolume: 0.35 },
  c: { noise: 'body', filter: 1300, q: 1.8, duration: 0.05, volume: 0.6 },
  h: { noise: 'air', filter: 8200, duration: 0.018, volume: 0.24 },
  o: { noise: 'air', filter: 7000, duration: 0.09, volume: 0.24 },
  r: { noise: 'body', filter: 2900, q: 9, duration: 0.02, volume: 1 },
  a: { noise: 'body', filter: 4300, q: 12, duration: 0.09, volume: 1.1 },
};

export class ChipPlayer {
  // target: nodo donde sale. level: capa inicial (0 = solo lo basico).
  constructor(kit, song, compiled, target, { level = 0 } = {}) {
    this.kit = kit;
    this.context = kit.context;
    this.song = song;
    this.compiled = compiled;
    this.level = level;
    this.tags = new Set();
    this.rate = 1;
    this.chunk = 0;
    this.stopped = false;
    this.chordLog = [];
    this.sources = [];
    this.output = this.context.createGain();
    this.output.gain.value = song.gain ?? 1;
    this.fader = this.context.createGain();
    this.output.connect(this.fader).connect(target);
    this.buildEcho();
    this.voices = Object.fromEntries(Object.entries(song.voices).map(([id, spec]) => [id, this.buildVoice(spec, song.mix?.[id] ?? 1)]));
    this.buildDrums();
  }

  get stepSeconds() {
    return 60 / this.song.bpm / 4 / this.rate;
  }

  source(node) {
    this.sources.push(node);
    return node;
  }

  buildEcho() {
    const { context } = this;
    this.echo = context.createGain();
    const delay = context.createDelay(1.5);
    delay.delayTime.value = Math.min(1.4, (this.song.echoSteps || 3) * this.stepSeconds);
    const dull = context.createBiquadFilter();
    dull.type = 'lowpass';
    dull.frequency.value = 2600;
    const feedback = context.createGain();
    feedback.gain.value = this.song.echoFeedback ?? 0.32;
    this.echo.connect(delay).connect(dull).connect(this.output);
    dull.connect(feedback).connect(delay);
  }

  isOpen(spec) {
    return this.level >= (spec.at || 0) && this.level <= (spec.until ?? 99) && (!spec.tag || this.tags.has(spec.tag));
  }

  buildVoice(spec, trim) {
    const { context, kit } = this;
    const oscillator = this.source(context.createOscillator());
    kit.setWave(oscillator, spec.wave || 'p25');
    const envelope = context.createGain();
    envelope.gain.value = 0;
    const layer = context.createGain();
    layer.gain.value = this.isOpen(spec) ? 1 : 0;
    oscillator.connect(envelope);
    let last = envelope;
    if (spec.filter) {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = spec.filter;
      last = last.connect(filter);
    }
    last = last.connect(layer);
    if (spec.pan && context.createStereoPanner) {
      const panner = context.createStereoPanner();
      panner.pan.value = spec.pan;
      last = last.connect(panner);
    }
    last.connect(this.output);
    if (spec.echo) {
      const send = context.createGain();
      send.gain.value = spec.echo;
      last.connect(send).connect(this.echo);
    }
    const voice = { spec, volume: (spec.volume ?? 0.2) * trim, oscillator, envelope, layer, shape: { ...envelopes[spec.env || 'hold'], ...spec.shape } };
    if (spec.detune) oscillator.detune.value = spec.detune;
    if (spec.vibrato) {
      const wobble = this.source(context.createOscillator());
      wobble.frequency.value = 5.6;
      voice.wobble = context.createGain();
      voice.wobble.gain.value = 0;
      wobble.connect(voice.wobble).connect(oscillator.detune);
      wobble.start();
    }
    oscillator.start();
    return voice;
  }

  noiseChannel(buffer, type) {
    const source = this.source(this.context.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = type;
    const gain = this.context.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.drumBus);
    source.start(0, Math.random());
    return { filter, gain };
  }

  buildDrums() {
    const { context } = this;
    this.drumBus = context.createGain();
    this.drumBus.gain.value = this.song.drumVolume ?? 0.5;
    this.drumBus.connect(this.output);
    this.channels = { body: this.noiseChannel(this.kit.crunch, 'bandpass'), air: this.noiseChannel(this.kit.noise, 'highpass') };
    const thump = this.source(context.createOscillator());
    thump.type = 'triangle';
    this.thump = { oscillator: thump, gain: context.createGain() };
    this.thump.gain.gain.value = 0;
    thump.connect(this.thump.gain).connect(this.drumBus);
    thump.start();
  }

  start(at = this.context.currentTime + 0.06) {
    this.nextTime = at;
    return this;
  }

  // Agenda todo lo que suena antes de "until". Se llama cada tanto desde MusicDirector.
  schedule(until) {
    while (!this.stopped && this.nextTime < until) {
      if (this.nextTime < this.context.currentTime - 0.05) this.nextTime = this.context.currentTime + 0.02; // volvio de una pausa larga
      const chunk = this.compiled.chunks[this.chunk];
      const step = this.stepSeconds;
      const time = (at) => this.nextTime + this.swing(at) * step;
      chunk.chords.forEach((span) => this.logChord(time(span.at), span.chord));
      chunk.notes.forEach((note) => this.playNote(this.voices[note.voice], note, time(note.at), time(note.at + note.len) - time(note.at)));
      chunk.hits.forEach((hit) => this.playDrum(hit, time(hit.at)));
      this.nextTime += 4 * step;
      this.chunk += 1;
      if (this.chunk >= this.compiled.chunks.length) {
        this.chunk = this.compiled.loopChunk;
        if (this.song.once) {
          this.stopped = true;
          this.endsAt = this.nextTime;
        }
      }
    }
  }

  // Balanceo: atrasa la segunda mitad de cada par (swing.unit = 1 semicorcheas, 2 corcheas).
  swing(at) {
    const { swing } = this.song;
    if (!swing) return at;
    const pair = swing.unit * 2;
    const base = Math.floor(at / pair) * pair;
    const inside = at - base;
    const late = 1 + swing.amount;
    return base + (inside < swing.unit ? inside * late : swing.unit * late + (inside - swing.unit) * (1 - swing.amount));
  }

  logChord(time, chord) {
    this.chordLog.push({ time, chord });
    if (this.chordLog.length > 12) this.chordLog.shift();
  }

  chordAt(time) {
    let found = null;
    for (const entry of this.chordLog) if (entry.time <= time + 0.02) found = entry.chord;
    return found;
  }

  playNote(voice, note, time, seconds) {
    const { shape, spec, volume } = voice;
    const { frequency } = voice.oscillator;
    const hz = midiToHz(note.midi + (spec.transpose || 0));
    if (note.slide) frequency.setTargetAtTime(hz, time, 0.03);
    else frequency.setValueAtTime(hz, time);
    const peak = volume * note.vel;
    const { gain } = voice.envelope;
    const off = time + Math.max(0.015, seconds * (note.tight ? 1 : spec.gate ?? 0.9));
    gain.setTargetAtTime(peak, time, shape.attack / 3);
    if (time + shape.attack < off) gain.setTargetAtTime(peak * shape.sustain, time + shape.attack, shape.decay);
    gain.setTargetAtTime(0, off, shape.release);
    if (voice.wobble) {
      voice.wobble.gain.setValueAtTime(0, time);
      if (seconds > 0.28) voice.wobble.gain.setTargetAtTime(spec.vibrato, time + 0.16, 0.12);
    }
  }

  playDrum({ lane, vel }, time) {
    const drum = drumLanes[lane];
    if (!this.drumsOpen(lane)) return;
    const hit = (param, volume, duration) => {
      param.setTargetAtTime(volume * vel, time, 0.0008);
      param.setTargetAtTime(0, time + 0.004, duration);
    };
    if (drum.noise) {
      const channel = this.channels[drum.noise];
      channel.filter.frequency.setValueAtTime(drum.filter, time);
      channel.filter.Q.setValueAtTime(drum.q || 0.7, time);
      hit(channel.gain.gain, drum.volume, drum.duration);
    }
    if (drum.tone) {
      this.thump.oscillator.frequency.setValueAtTime(drum.tone[0], time);
      this.thump.oscillator.frequency.exponentialRampToValueAtTime(drum.tone[1], time + 0.07);
      hit(this.thump.gain.gain, drum.toneVolume ?? drum.volume, drum.tone && drum.noise ? 0.04 : drum.duration);
    }
  }

  // song.drumsAt = 1 abre toda la bateria en la capa 1; { k: 1, h: 0 } lo define por golpe.
  drumsOpen(lane) {
    const { drumsAt = 0 } = this.song;
    return this.level >= (typeof drumsAt === 'number' ? drumsAt : drumsAt[lane] ?? 0);
  }

  setLevel(level, seconds = 0.5) {
    if (level === this.level) return;
    this.level = level;
    this.refreshLayers(seconds);
  }

  setTag(tag, on, seconds = 0.8) {
    if (this.tags.has(tag) === on) return;
    if (on) this.tags.add(tag);
    else this.tags.delete(tag);
    this.refreshLayers(seconds);
  }

  refreshLayers(seconds) {
    const now = this.context.currentTime;
    for (const { spec, layer } of Object.values(this.voices)) layer.gain.setTargetAtTime(this.isOpen(spec) ? 1 : 0, now, seconds / 3);
  }

  fadeIn(seconds) {
    const now = this.context.currentTime;
    this.fader.gain.setValueAtTime(0.0001, now);
    this.fader.gain.setTargetAtTime(1, now, seconds / 3);
  }

  stop(seconds = 0.4) {
    this.stopped = true;
    const now = this.context.currentTime;
    this.fader.gain.cancelScheduledValues(now);
    this.fader.gain.setTargetAtTime(0, now, seconds / 4);
    const end = now + seconds + 0.1;
    this.sources.forEach((node) => node.stop(end));
    this.sources[0].onended = () => this.fader.disconnect();
  }
}
