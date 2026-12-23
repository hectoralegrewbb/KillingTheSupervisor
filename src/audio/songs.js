// Musica de Don't Kill the Supervisor. Fabrica de galletitas, humor absurdo y poca paciencia.
// Dos melodias sostienen todo:
//   el silbido (planta): lo que tarareas mientras caminas. En crisis vuelve en menor y apurado.
//   el riff del turno (menu): do . mib do . sol sib do. En combate vuelve a los golpes.

const bass = { wave: 'triangle', volume: 0.285, env: 'hold', octave: 2, gate: 0.7 };
const lead = { wave: 'p25', volume: 0.19, env: 'hold', vibrato: 9, echo: 0.14 };
const second = { wave: 'p12', volume: 0.11, env: 'hold', octave: 4, pan: 0.32 };
const stab = { wave: 'p12', volume: 0.08, env: 'pluck', octave: 4, pan: -0.3 };
const factoryDrums = { k: 'x..x..x...x.x...', s: '....x.......x..-', h: 'x.x.x.x.x.x.x.x.', a: '......-.......-.' };

export const songs = {
  menu: {
    bpm: 110, gain: 0.74, mix: { lead: 1.19 }, order: ['a', 'a', 'b'], drumVolume: 0.36, swing: { unit: 1, amount: 0.1 },
    voices: {
      lead, harm: { ...second, pattern: '3:6 5:4 3:6' },
      chord: { ...stab, pattern: '.:3 *:1 .:4 .:2 *:2 .:4' },
      bass: { ...bass, env: 'pluck', volume: 0.341, unit: 1, pattern: '1:2 . 1 .:2 8 . 1:2 . 5 7:2 8:2' },
    },
    drums: factoryDrums,
    sections: {
      a: {
        chords: 'Cm | Cm | Fm | G7 | Cm | Ab | Fm G7 | Cm',
        lead: 'c5 .:1 c5:1 eb5 c5 . g4 bb4 c5 | . eb5 f5:1 f#5:1 g5 eb5 c5 bb4:4 | f5 .:1 f5:1 ab5 f5 . c5 eb5 f5 | g5:3 f5:1 d5 b4 g4:4 .:4 | c5 .:1 c5:1 eb5 c5 . g4 bb4 c5 | ab5 g5 eb5 c5 . eb5 ab5 g5 | f5 ab5 c6 ab5 b5 g5 d5 f5 | eb5 d5 c5:4 .:8',
      },
      b: {
        chords: 'Ab | Eb | Fm | Cm | Ab | Eb | D7 | G7',
        lead: 'c6:6 bb5 ab5:4 eb5:4 | bb5:6 ab5 g5:8 | ab5:4 g5 f5 c5:4 f5:4 | g5:6 eb5 c5:8 | c6 .:1 c6:1 eb6:4 c6 bb5 ab5:4 | bb5 .:1 bb5:1 eb6:4 bb5 g5 eb5:4 | f#5 a5 c6 d6 c6 a5 f#5 a5 | g5:4 b5:4 d6:4 .:4',
      },
    },
  },

  // El silbido del tecnico. Capa 0: todo anda. Capa 1: hay una falla, entra la bateria y una alarma lejana.
  planta: {
    bpm: 98, gain: 0.70, mix: { lead: 0.65 }, order: ['a', 'b', 'c', 'a', 'd'], drumsAt: { h: 0, r: 0, k: 0, s: 1, a: 1, o: 1 }, drumVolume: 0.302, swing: { unit: 1, amount: 0.16 },
    voices: {
      lead: { wave: 'triangle', volume: 0.34, env: 'soft', vibrato: 16, echo: 0.22 },
      harm: { ...second, at: 1, env: 'pluck', pattern: '. 3 .:4 . 5 .:4' },
      chord: { ...stab, volume: 0.07, pattern: '.:4 *:1 .:5 *:1 .:5' },
      alarm: { wave: 'p50', volume: 0.05, env: 'short', octave: 5, unit: 1, at: 1, pan: 0.4, echo: 0.3, pattern: '5 . 5 .:13 | .:16' },
      bass: { ...bass, volume: 0.26, pattern: '1:3 1:1 . 5 . 8 5:4' },
    },
    drums: { k: 'x.....-.x.......', s: '....x.......x...', h: '-.x.-.x.-.x.-.xx', r: '......-..-......' },
    sections: {
      a: {
        chords: 'Fmaj7 | Dm7 | Gm7 | C7 | Fmaj7 | Dm7 | Gm7 C7 | F',
        lead: '.:4 a5 c6 . c6 a5 g5 | f5:6 d5 a5:4 .:4 | .:4 bb5 d6 . d6 bb5 a5 | g5:6 e5 c5:4 .:4 | .:4 a5 c6 . f6 e6 c6 | d6:6 c6 a5:4 .:4 | bb5 a5 g5 d5 e5 g5 bb5 e5 | f5:6 .:10',
      },
      b: {
        chords: 'Bbmaj7 | Am7 | Gm7 | F | Bbmaj7 | Am7 | G7 | C7',
        lead: 'd6:4 c6 a5 bb5:4 f5:4 | c6:4 a5 g5 a5:4 e5:4 | bb5:4 a5 g5 d5:4 g5:4 | a5:8 .:8 | d6:4 f6 d6 bb5:4 d6:4 | c6:4 e6 c6 a5:4 g5:4 | b5 d6 f6:4 d6 b5 g5:4 | e5 g5 bb5 c6 e6:4 .:4',
      },
      // descanso: el tecnico deja de silbar y se escucha la planta
      c: {
        chords: 'Dm7 | G7 | Dm7 | G7 | Gm7 | C7 | Am7 D7 | Gm7 C7',
        lead: '.:16 | .:12 b4 d5 | .:16 | .:8 g5:3 f5:1 d5:4 | .:16 | .:12 c5 e5 | .:16 | .:8 bb4 c5 e5 g5',
        chord: '1:3 5:1 7:4 .:2 7 5 3 | 1:3 5:1 7:4 .:8',
      },
      d: {
        chords: 'Dm7 | Bbmaj7 | Gm7 | A7 | Dm7 | Bbmaj7 | Gm7 | C7',
        lead: 'f5:3 g5:1 a5:4 d6:4 a5:4 | bb5:3 a5:1 f5:4 d5:8 | g5:3 a5:1 bb5:4 d6:4 bb5:4 | a5:6 g5 e5:8 | f5:3 g5:1 a5:4 d6:4 f6:4 | d6:3 c6:1 bb5:4 f5:8 | bb5 a5 g5 f5 d5:4 g5:4 | c6:4 bb5 g5 e5:4 .:4',
      },
    },
  },

  // Tres lineas caidas: el mismo silbido, en menor, sin aire y con sirena.
  crisis: {
    bpm: 136, gain: 0.51, mix: { lead: 1.55 }, order: ['a', 'a', 'b'], drumVolume: 0.389,
    voices: {
      lead: { ...lead, wave: 'p25', volume: 0.2 }, harm: { ...second, pattern: '5 . 5 3 . 3 5 .' },
      siren: { wave: 'p50', volume: 0.05, env: 'hold', octave: 5, pan: 0.45, pattern: '1:4 5:4 1:4 5:4' },
      bass: { ...bass, env: 'pluck', volume: 0.347, unit: 1, pattern: '1 1 8 1 1 8 1 1 1 1 8 1 5 5 8 8' },
    },
    drums: { k: 'x...x...x...x.x.', s: '....X.......X.x-', h: 'x.x.x.x.x.x.x.x.', a: '..............-.' },
    sections: {
      a: {
        chords: 'Fm | Dbmaj7 | Bbm | C7 | Fm | Db | Bbm C7 | Fm',
        lead: '.:4 ab5 c6 . c6 ab5 g5 | f5:6 db5 ab5:4 .:4 | .:4 bb5 db6 . db6 bb5 ab5 | g5:6 e5 c5:4 .:4 | .:4 ab5 c6 . f6 eb6 c6 | db6:6 c6 ab5:4 .:4 | bb5 ab5 g5 f5 e5 g5 bb5 e5 | f5:6 . f5 c5 f5:4',
      },
      b: {
        chords: 'Db | Eb | Fm | Fm | Bbm | Fm | G7 | C7',
        lead: 'f5:1 f5:1 ab5 db6:4 c6 ab5 f5:4 | g5:1 g5:1 bb5 eb6:4 db6 bb5 g5:4 | c6 ab5 f5 ab5 c6 f6 c6 ab5 | c6 ab5 f5 ab5 c6:4 .:4 | db6 bb5 f5 bb5 db6 f6 db6 bb5 | c6 ab5 f5 ab5 c6 f6 c6 ab5 | b5 d6 f6 d6 b5 g5 f5 d5 | e5 g5 bb5 c6 e6:8',
      },
    },
  },

  // Reparando: relojito, poca melodia para poder pensar.
  taller: {
    bpm: 122, gain: 1.21, mix: { lead: 1.62 }, order: ['a', 'a', 'b'], drumVolume: 0.302,
    voices: {
      lead: { ...lead, wave: 'p12', volume: 0.17, env: 'pluck', echo: 0.25 },
      arp: { wave: 'p50', volume: 0.055, env: 'short', octave: 4, unit: 1, pan: -0.3, pattern: '1 . 5 . 8 . 5 . 10 . 8 . 5 . 3 .' },
      bass: { ...bass, env: 'pluck', volume: 0.31, pattern: '1 .:4 1 5 .:4 7' },
    },
    drums: { k: 'x.........x.....', r: 'x...-...x...-...', h: '..-...-...-...-.', s: '........-.......' },
    sections: {
      a: {
        chords: 'Cm7 | Cm7 | Abmaj7 | G7 | Cm7 | Cm7 | Abmaj7 | G7',
        lead: 'g5:1 .:1 c5:1 .:1 eb5:1 .:1 g5 f5 eb5 .:4 | .:16 | c6:1 .:1 g5:1 .:1 ab5:1 .:1 c6 bb5 g5 .:4 | .:8 b4 d5 f5 d5 | g5:1 .:1 c5:1 .:1 eb5:1 .:1 g5 bb5 g5 .:4 | .:8 eb5 g5 bb5 c6 | c6:1 .:1 g5:1 .:1 ab5:1 .:1 g5 eb5 c5 .:4 | b4 d5 g5:4 .:8',
      },
      b: {
        chords: 'Fm7 | Fm7 | Cm7 | Cm7 | Dm7b5 | G7 | Cm7 | G7',
        lead: 'ab5:3 g5:1 f5:4 c5:4 .:4 | f5 ab5 c6 eb6 c6:4 .:4 | g5:3 f5:1 eb5:4 c5:4 .:4 | eb5 g5 bb5 c6 bb5:4 .:4 | f5:3 eb5:1 d5:4 ab5:4 .:4 | g5 f5 d5 b4 g4:4 .:4 | c5:1 .:1 eb5:1 .:1 g5:1 .:1 c6 .:8 | b5 g5 d5:4 .:8',
      },
    },
  },

  // Reparar bajo presion: todos opinan a la vez.
  combate: {
    bpm: 160, gain: 0.54, mix: { lead: 1.50 }, order: ['a', 'b', 'a', 'c'], drumVolume: 0.374,
    voices: {
      lead, harm: { ...second, pattern: '5:4 3:4 5:4 8:4' },
      arp: { wave: 'p12', volume: 0.055, env: 'short', octave: 5, unit: 1, pan: -0.35, pattern: '1 . 3 . 5 . 3 . 1 . 3 . 5 . 8 .' },
      bass: { ...bass, env: 'pluck', volume: 0.347, pattern: '1 1:1 1:1 8 1 1 1:1 1:1 5 7' },
    },
    drums: { k: 'x..x..x.x..x..x.', s: '....X.......X..-', h: 'x.x.x.x.x.x.x.x.', a: '............-...' },
    sections: {
      a: {
        chords: 'Cm | Cm | Ab | Bb | Cm | Cm | Fm | G7',
        lead: 'c5:1 .:1 c5:1 c5:1 eb5 c5 g5:4 f5 eb5 | c5:1 .:1 c5:1 c5:1 eb5 g5 bb5:4 g5:4 | ab5:4 g5 eb5 c5:4 eb5 ab5 | bb5:4 ab5 f5 d5:4 f5 bb5 | c6 bb5 g5 eb5 g5:4 c6:4 | eb6 d6 c6 g5 bb5:4 g5:4 | ab5 c6 f6:4 eb6 c6 ab5:4 | b5 d6 g6:4 f6 d6 b5:4',
      },
      b: {
        chords: 'Fm | Cm | Ab | Eb | Fm | Cm | D7 | G7',
        lead: 'ab5:6 g5 f5:4 c6:4 | g5:6 f5 eb5:4 c5:4 | ab5:4 c6:4 eb6:6 c6 | bb5:4 g5:4 eb5:8 | f5 ab5 c6 f6 eb6:4 c6:4 | eb6:4 d6 c6 g5:8 | f#5 a5 c6 a5 d6:4 c6:4 | b5:4 g5 b5 d6:4 g6:4',
      },
      c: {
        chords: 'Cm | Bb | Ab | G7 | Cm | Bb | Ab | G7', drums: { k: 'X.......X.......', t: '......x.......xx', h: 'x...x...x...x...' },
        lead: 'g5:1 g5:1 .:2 g5:1 g5:1 .:2 eb5:4 c5:4 | f5:1 f5:1 .:2 f5:1 f5:1 .:2 d5:4 bb4:4 | eb5:1 eb5:1 .:2 eb5:1 eb5:1 .:2 c5:4 ab4:4 | d5 g5 b5 d6 f6:4 d6:4 | c6:1 c6:1 .:2 c6:1 c6:1 .:2 g5:4 eb5:4 | d6:1 d6:1 .:2 d6:1 d6:1 .:2 bb5:4 f5:4 | eb6:1 eb6:1 .:2 eb6:1 eb6:1 .:2 c6:4 ab5:4 | b5 d6 g6:4 .:8',
      },
    },
  },

  // Llego el Jefe de Planta: marcha pomposa con un Excel abajo del brazo.
  jefe: {
    bpm: 142, gain: 0.55, mix: { lead: 1.12 }, order: ['a', 'a', 'b'], drumVolume: 0.403,
    voices: {
      lead: { ...lead, wave: 'p50', volume: 0.16, vibrato: 14 }, harm: { ...second, pattern: '5:3 5:1 3:4 1:4 8:4' },
      typing: { wave: 'p12', volume: 0.05, env: 'short', octave: 5, unit: 1, pan: -0.4, pattern: '1 1 . 5 . 8 . . 1 . 5 5 . 3 . .' },
      bass: { ...bass, env: 'pluck', volume: 0.372, pattern: '1:3 1:1 5:4 1:3 1:1 5 3' },
    },
    drums: { k: 'X.......X.....x.', s: '....X.xx....X.x-', h: 'x.x.x.x.x.x.x.x.', t: '..............x.' },
    sections: {
      a: {
        chords: 'Cm | Db | Cm | G7 | Cm | Fm | Db | G7',
        lead: 'c5:3 c5:1 g5:4 f#5:4 g5:4 | ab5:3 g5:1 f5:4 db5:8 | c5:3 c5:1 g5:4 f#5 g5 c6:4 | b5:4 g5 f5 d5:8 | eb6:3 d6:1 c6:4 g5:4 eb5:4 | f5:3 g5:1 ab5:4 c6:4 f5:4 | db6:4 c6 ab5 f5:4 ab5:4 | g5 b5 d6 f6 d6:4 b5:4',
      },
      b: {
        chords: 'Ab | Bb | Cm | Cm | Ab | Bb | G7 | G7',
        lead: 'c6:4 eb6:4 ab5:4 c6:4 | d6:4 f6:4 bb5:4 d6:4 | eb6:6 d6 c6 g5 eb5:4 | c5:3 c5:1 g5:4 f#5:4 g5:4 | c6:1 c6:1 c6 eb6:4 c6:1 c6:1 c6 ab5:4 | d6:1 d6:1 d6 f6:4 d6:1 d6:1 d6 bb5:4 | b5:4 d6:4 f6:4 g5:4 | g5:4 b5:4 d6:4 g6:4',
      },
    },
  },

  // Vestuario: mate, banco de madera y el oficio que ganaste.
  vestuario: {
    bpm: 82, gain: 0.73, mix: { lead: 0.89 }, order: ['a', 'b'], drumVolume: 0.259, swing: { unit: 1, amount: 0.22 }, echoFeedback: 0.36,
    voices: {
      lead: { wave: 'triangle', volume: 0.3, env: 'bell', echo: 0.35, shape: { decay: 0.5, sustain: 0.2 } },
      chord: { ...stab, volume: 0.075, filter: 2200, pattern: '*:3 .:7 *:2 .:4' },
      bass: { ...bass, volume: 0.26, pattern: '1:6 8 .:2 5:6' },
    },
    drums: { k: 'x.......-.x.....', s: '....x.......x...', h: 'x.-.x.-.x.-.x.-.' },
    sections: {
      a: {
        chords: 'Ebmaj7 | Cm7 | Fm7 | Bb7 | Ebmaj7 | Cm7 | Fm7 | Bb7',
        lead: 'g5:6 f5 eb5:4 bb4:4 | eb5:4 g5 bb5 g5:8 | ab5:6 g5 f5:4 c5:4 | d5:4 f5 ab5 f5:8 | g5:6 bb5 d6:4 bb5:4 | c6:4 bb5 g5 eb5:8 | ab5:4 c6 ab5 g5:4 f5:4 | d5 f5 bb5:4 .:8',
      },
      b: {
        chords: 'Abmaj7 | Gm7 | Fm7 | Ebmaj7 | Abmaj7 | Gm7 | F7 | Bb7',
        lead: 'c6:4 eb6:4 c6:4 g5:4 | bb5:4 d6:4 bb5:8 | ab5:4 c6:4 ab5:4 eb5:4 | g5:8 .:8 | c6:3 bb5:1 ab5:4 eb5:4 c6:4 | bb5:3 ab5:1 g5:4 d5:8 | a5:4 c6 eb6 c6:4 a5:4 | bb5:6 f5 d5:8',
      },
    },
  },

  // Parte de turno aprobado: el silbido con sidra.
  aprobado: {
    bpm: 128, gain: 0.60, mix: { lead: 1.40 }, order: ['a', 'b'], drumVolume: 0.331,
    voices: {
      lead, harm: { ...second, pattern: '3:4 5:4 3:4 5:4' },
      chord: { ...stab, pattern: '. * . * . * . *' },
      bass: { ...bass, pattern: '1:4 5:4 1:4 5:4' },
    },
    drums: { k: 'x...x...x...x...', s: '..x...x...x...x-', h: 'x.x.x.x.x.x.x.x.' },
    sections: {
      a: {
        chords: 'F | Dm | Gm | C7 | F | Dm | Gm C7 | F',
        lead: '.:4 a5 c6 . c6 a5 g5 | f5:6 d5 a5:4 .:4 | .:4 bb5 d6 . d6 bb5 a5 | g5:6 e5 c5:4 .:4 | .:4 a5 c6 . f6 e6 c6 | d6:6 c6 a5:4 .:4 | bb5 a5 g5 d5 e5 g5 bb5 e5 | f5:4 a5 c6 f6:4 .:4',
      },
      b: {
        chords: 'Bb | F | C7 | F | Bb | F | G7 | C7',
        lead: 'd6:4 bb5 d6 f6:4 d6:4 | c6:4 a5 c6 f5:8 | e5 g5 bb5 g5 c6:4 bb5:4 | a5:8 .:8 | d6:4 bb5 d6 f6:4 d6:4 | c6:4 a5 f5 a5:4 c6:4 | b5:4 d6 b5 g5:4 f5:4 | e5 g5 bb5 e6 c6:4 .:4',
      },
    },
  },

  // Despedido: el riff del menu, con el sueldo descontado.
  despido: {
    bpm: 76, gain: 0.82, mix: { lead: 0.76 }, order: ['a', 'b'], drumVolume: 0.245, swing: { unit: 2, amount: 0.22 },
    voices: {
      lead: { wave: 'p50', volume: 0.15, env: 'soft', vibrato: 24, echo: 0.22 },
      chord: { ...stab, volume: 0.07, pattern: '. * . * . * . *' },
      bass: { ...bass, pattern: '1:6 . 5:6 .' },
    },
    drums: { k: 'x.......-.......', h: '..x...x...x...x.' },
    sections: {
      a: { chords: 'Cm | G7 | Cm | G7', lead: 'c5:3 c5:1 eb5 c5 >g4:8 | b4:3 b4:1 d5 b4 >g4:8 | c5:3 c5:1 eb5 g5 >c6:8 | >b5:4 >ab5:4 >g5:8' },
      b: { chords: 'Fm | Cm | D7 G7 | Cm', lead: 'ab5:4 g5 f5 >c5:8 | g5:4 f5 eb5 >c5:8 | d5 eb5 f#5:4 f5 d5 >b4:4 | >c5:8 .:8' },
    },
  },
};
