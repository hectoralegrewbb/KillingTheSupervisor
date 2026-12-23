// Sintetiza efectos cortos a partir de datos. Un efecto es una lista de partes:
//   tono:  { wave, from, to, duration, delay, volume, attack, vibrato, vary }
//   notas: { wave, notes: [hz...], step, duration, volume }
//   acorde: { chord: [0, 1, 2], octave, step, ... }  usa las notas del tema que suena
//   ruido: { noise: 'white' | 'crunch' | 'brown', filter, filterTo, band, q, duration, volume }
const maxVoices = 28;

const varied = (hz, cents) => (cents ? hz * 2 ** (((Math.random() * 2 - 1) * cents) / 1200) : hz);

export class EffectSynth {
  constructor(kit, { chordSource = () => null } = {}) {
    this.kit = kit;
    this.context = kit.context;
    this.chordSource = chordSource;
    this.active = 0;
  }

  play(parts, { volume = 1, pan = 0, pitch = 1 } = {}) {
    if (this.active > maxVoices) return; // en un caos de balas prioriza lo que ya suena
    const target = this.panned(pan);
    for (const part of parts) {
      if (part.notes || part.chord) this.playNotes(part, volume, pitch, target);
      else this.playPart(part, volume, pitch, target);
    }
  }

  panned(pan) {
    if (!pan || !this.context.createStereoPanner) return this.kit.effects;
    const node = this.context.createStereoPanner();
    node.pan.value = Math.max(-0.7, Math.min(0.7, pan));
    node.connect(this.kit.effects);
    return node;
  }

  playNotes(part, volume, pitch, target) {
    const { notes, chord, octave = 5, step = 0.07, ...rest } = part;
    const list = notes || this.chordNotes(chord, octave);
    list.forEach((hz, i) => this.playPart({ ...rest, from: hz, delay: (rest.delay || 0) + i * step }, volume, pitch, target));
  }

  // Grados del acorde que suena en la musica; sin musica usa do mayor.
  chordNotes(degrees, octave) {
    const tones = (this.chordSource() || [0, 4, 7]).slice(0, 3);
    let last = -1;
    const rising = tones.map((tone) => {
      let midi = tone;
      while (midi <= last) midi += 12;
      last = midi;
      return midi;
    });
    return degrees.map((degree) => 440 * 2 ** ((12 * (octave + 1 + Math.floor(degree / rising.length)) + rising[degree % rising.length] - 69) / 12));
  }

  playPart(part, volume, pitch, target) {
    const { context } = this;
    const start = context.currentTime + (part.delay || 0);
    const end = start + part.duration;
    const gain = context.createGain();
    const peak = Math.max(0.0002, (part.volume ?? 0.3) * volume);
    const attack = Math.min(part.attack ?? 0.003, part.duration * 0.6);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + attack);
    if (part.hold) gain.gain.setValueAtTime(peak, start + attack + part.hold);
    gain.gain.exponentialRampToValueAtTime(peak * 0.03, end);
    gain.gain.linearRampToValueAtTime(0, end + 0.015);
    const source = part.noise ? this.noiseSource(part, start, end, gain) : this.toneSource(part, start, end, pitch, gain);
    gain.connect(target);
    this.active += 1;
    source.onended = () => {
      this.active -= 1;
      gain.disconnect();
    };
    source.start(start, ...(part.noise ? [Math.random() * 1.5] : []));
    source.stop(end + 0.02);
  }

  toneSource(part, start, end, pitch, gain) {
    const oscillator = this.context.createOscillator();
    this.kit.setWave(oscillator, part.wave || 'p50');
    const from = varied(part.from, part.vary) * pitch;
    oscillator.frequency.setValueAtTime(from, start);
    if (part.to) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, part.to * pitch), end);
    if (part.vibrato) {
      const wobble = this.context.createOscillator();
      const depth = this.context.createGain();
      wobble.frequency.value = part.vibratoRate || 7;
      depth.gain.value = part.vibrato;
      wobble.connect(depth).connect(oscillator.detune);
      wobble.start(start);
      wobble.stop(end);
    }
    if (part.filter) oscillator.connect(this.filterNode(part, start, end)).connect(gain);
    else oscillator.connect(gain);
    return oscillator;
  }

  noiseSource(part, start, end, gain) {
    const source = this.context.createBufferSource();
    source.buffer = { crunch: this.kit.crunch, brown: this.kit.brown }[part.noise] || this.kit.noise;
    source.loop = true;
    source.connect(this.filterNode(part, start, end)).connect(gain);
    return source;
  }

  filterNode(part, start, end) {
    const filter = this.context.createBiquadFilter();
    filter.type = part.band || 'lowpass';
    filter.Q.value = part.q || 0.7;
    filter.frequency.setValueAtTime(varied(part.filter || 3000, part.vary), start);
    if (part.filterTo) filter.frequency.exponentialRampToValueAtTime(part.filterTo, end);
    return filter;
  }
}
