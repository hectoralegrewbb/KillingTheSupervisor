// Partituras chiptune en texto. Convierte una cancion escrita a mano en eventos listos para tocar.
// Sin Web Audio: se puede probar con node.
//
// Una cancion:
//   { bpm, meter, swing, voices, drums, sections, order, loopFrom }
//   meter: semicorcheas por compas (16 = 4/4, 12 = 6/8 o 3/4).
//   order: secciones en orden; al terminar vuelve a loopFrom (0 si no se dice). once: true no repite.
//
// Una seccion: chords (un acorde o mas por compas, compases separados por |) y una linea por voz.
//   Si la linea tiene menos compases que la seccion, se repite (sirve para patrones de bajo y arpegio).
//
// Notas de una linea, separadas por espacios:
//   e5:4    nota y duracion en semicorcheas (sin duracion usa el unit de la voz)
//   1 3 5 8 grado del acorde que suena (8 = octava, 10 = tercera de arriba, -5 = quinta de abajo)
//   .:4     silencio          _:4  estira la nota anterior
//   >e5     llega deslizando  e5!  acento   e5?  suave
//   e5~     tremolo de mandolina (repite la nota)      *:2  rasguido: las notas del acorde muy rapido

const letterSemis = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

const chordShapes = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7], '7sus4': [0, 5, 7, 10],
  add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], 9: [0, 4, 10, 14], m9: [0, 3, 10, 14], '7b9': [0, 4, 10, 13], 5: [0, 7, 12],
};

const degreeSlots = { 1: [0, 0], 3: [1, 0], 5: [2, 0], 7: [3, 0], 8: [0, 12], 10: [1, 12], 12: [2, 12], 15: [0, 24], 17: [1, 24] };
const passingSemis = { 2: 2, 4: 5, 6: 9 };

export function parseNote(text) {
  const match = /^([a-g])([#b]?)(\d)$/.exec(text);
  if (!match) return null;
  const accidental = match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0;
  return 12 * (Number(match[3]) + 1) + letterSemis[match[1]] + accidental;
}

export function parseChord(text) {
  const match = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(text);
  if (!match || !chordShapes[match[3]]) throw new Error('Acorde desconocido: ' + text);
  const semis = (letter, acc) => (letterSemis[letter.toLowerCase()] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12) % 12;
  const root = semis(match[1], match[2]);
  return { name: text, root, bass: match[4] ? semis(match[4], match[5]) : root, shape: chordShapes[match[3]] };
}

function degreeToMidi(degree, chord, octave) {
  const base = 12 * (octave + 1) + chord.root;
  const size = Math.abs(degree);
  const drop = degree < 0 ? -12 : 0;
  if (size === 1 && degree > 0) {
    const bass = 12 * (octave + 1) + chord.bass;
    return bass;
  }
  if (passingSemis[size] !== undefined) return base + passingSemis[size] + drop;
  const slot = degreeSlots[size];
  if (!slot) throw new Error('Grado desconocido: ' + degree);
  const semis = chord.shape[slot[0]];
  return base + (semis === undefined ? 12 : semis) + slot[1] + drop;
}

const splitBars = (text) => text.split('|').map((bar) => bar.trim()).filter(Boolean);

function parseChords(text, meter) {
  const spans = [];
  splitBars(text).forEach((bar, barIndex) => {
    const names = bar.split(/\s+/);
    names.forEach((name, i) => spans.push({ step: barIndex * meter + (i * meter) / names.length, chord: parseChord(name) }));
  });
  return spans;
}

const tokenShape = /^(>?)(\.|_|\*|[a-g][#b]?\d|-?\d+)(?::([\d.]+))?([!?~]*)$/;

function parseBar(text, unit, meter, where) {
  let step = 0;
  const tokens = text.split(/\s+/).map((raw) => {
    const match = tokenShape.exec(raw);
    if (!match) throw new Error(`${where}: no entiendo "${raw}"`);
    const token = { step, len: match[3] ? Number(match[3]) : unit, slide: Boolean(match[1]), what: match[2], marks: match[4] };
    step += token.len;
    return token;
  });
  if (Math.abs(step - meter) > 0.001) throw new Error(`${where}: el compas suma ${step} y deberia sumar ${meter} ("${text}")`);
  return tokens;
}

function chordAt(spans, step) {
  let found = spans[0].chord;
  for (const span of spans) if (span.step <= step + 0.001) found = span.chord;
  return found;
}

function expandToken(token, step, chord, voice) {
  const loud = token.marks.includes('!') ? 1.3 : token.marks.includes('?') ? 0.6 : 1;
  if (token.what === '*') {
    const pulse = voice.strum || 0.5;
    const degrees = [1, 3, 5];
    return Array.from({ length: Math.max(1, Math.round(token.len / pulse)) }, (_, i) => ({
      step: step + i * pulse, len: pulse, midi: degreeToMidi(degrees[i % 3], { ...chord, bass: chord.root }, voice.octave || 4), vel: loud, tight: true,
    }));
  }
  const midi = parseNote(token.what) ?? degreeToMidi(Number(token.what), chord, voice.octave || 4);
  if (token.marks.includes('~')) {
    return Array.from({ length: Math.round(token.len) }, (_, i) => ({ step: step + i, len: 1, midi, vel: loud * (i % 2 ? 0.75 : 1) }));
  }
  return [{ step, len: token.len, midi, vel: loud, slide: token.slide }];
}

function compileLine(text, voice, chords, bars, meter, where) {
  const lines = splitBars(text);
  if (bars % lines.length) throw new Error(`${where}: ${lines.length} compases no entran justo en ${bars}`);
  const parsed = lines.map((bar, i) => parseBar(bar, voice.unit || 2, meter, `${where} compas ${i + 1}`));
  const events = [];
  for (let bar = 0; bar < bars; bar += 1) {
    for (const token of parsed[bar % lines.length]) {
      const step = bar * meter + token.step;
      if (token.what === '.') continue;
      if (token.what === '_') {
        const last = events[events.length - 1];
        if (last) last.len += token.len;
        continue;
      }
      events.push(...expandToken(token, step, chordAt(chords, step), voice));
    }
  }
  return events;
}

function compileDrums(lanes, total, where) {
  const events = [];
  for (const [lane, text] of Object.entries(lanes)) {
    const grid = text.replace(/[\s|]/g, '');
    if (total % grid.length) throw new Error(`${where} ${lane}: ${grid.length} pasos no entran justo en ${total}`);
    for (let step = 0; step < total; step += 1) {
      const mark = grid[step % grid.length];
      if (mark !== '.') events.push({ step, lane, vel: mark === 'X' ? 1.25 : mark === '-' ? 0.45 : 0.85 });
    }
  }
  return events;
}

// Devuelve { total, loopChunk, sectionChunks, chunks }: chunks agrupa todo de a 4 semicorcheas para
// agendar barato; sectionChunks dice donde empieza cada seccion (para retomar un tema sin cortarlo feo).
export function compileSong(song, name = 'tema') {
  const meter = song.meter || 16;
  const notes = [];
  const hits = [];
  const chordSpans = [];
  const starts = [];
  let offset = 0;
  for (const id of song.order) {
    const base = song.sections[id];
    if (!base) throw new Error(`${name}: falta la seccion ${id}`);
    const section = base.from ? { ...song.sections[base.from], ...base } : base;
    const chords = parseChords(section.chords, meter);
    const bars = splitBars(section.chords).length;
    starts.push(offset);
    chords.forEach((span) => chordSpans.push({ step: offset + span.step, chord: span.chord }));
    for (const [voiceId, voice] of Object.entries(song.voices)) {
      const line = section[voiceId] === undefined ? voice.pattern : section[voiceId];
      if (!line) continue;
      for (const event of compileLine(line, voice, chords, bars, meter, `${name}/${id}/${voiceId}`)) notes.push({ ...event, step: offset + event.step, voice: voiceId });
    }
    const drums = section.drums === undefined ? song.drums : section.drums;
    if (drums) for (const hit of compileDrums(drums, bars * meter, `${name}/${id}/bateria`)) hits.push({ ...hit, step: offset + hit.step });
    offset += bars * meter;
  }
  const chunks = Array.from({ length: Math.ceil(offset / 4) }, () => ({ notes: [], hits: [], chords: [] }));
  const place = (list, key) => list.forEach((event) => {
    const chunk = Math.floor(event.step / 4 + 0.0001);
    chunks[chunk][key].push({ ...event, at: event.step - chunk * 4 });
  });
  place(notes, 'notes');
  place(hits, 'hits');
  place(chordSpans, 'chords');
  const loopStep = song.loopFrom ? starts[song.loopFrom] : 0;
  return { total: offset, loopChunk: Math.round(loopStep / 4), sectionChunks: starts.map((step) => Math.round(step / 4)), chunks };
}

export const midiToHz = (midi) => 440 * 2 ** ((midi - 69) / 12);
