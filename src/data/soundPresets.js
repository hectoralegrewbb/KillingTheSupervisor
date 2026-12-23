// Efectos como datos (partes explicadas en src/audio/effectSynth.js). vary desafina al azar en
// centésimas para que lo repetido no canse. Algunos suman una grabación metálica desde el mixer.

export const soundPresets = {
  // pasos y taller
  step: [{ noise: 'crunch', band: 'bandpass', filter: 700, q: 1.4, duration: 0.05, volume: 0.195, vary: 300 }, { wave: 'sine', from: 105, to: 62, duration: 0.05, volume: 0.15, vary: 80 }],
  air: [{ noise: 'white', band: 'bandpass', filter: 5200, filterTo: 2400, q: 0.8, duration: 0.38, volume: 0.312, attack: 0.02 }],
  pour: [{ noise: 'white', filter: 1300, duration: 0.45, volume: 0.07, attack: 0.05 }, { wave: 'sine', notes: [350, 404, 458, 512, 566, 640], step: 0.065, duration: 0.07, volume: 0.119, vary: 40 }],
  tool: [{ noise: 'crunch', band: 'bandpass', filter: 2600, q: 5, duration: 0.03, volume: 0.88, vary: 200 }],
  lift: [{ wave: 'triangle', from: 90, to: 160, duration: 0.18, volume: 0.24 }],
  repair: [{ noise: 'crunch', band: 'bandpass', filter: 2300, q: 7, duration: 0.03, volume: 0.6 }, { noise: 'crunch', band: 'bandpass', filter: 2700, q: 7, duration: 0.03, delay: 0.07, volume: 0.6 }, { wave: 'p25', notes: [440, 659, 880], step: 0.05, duration: 0.09, delay: 0.12, volume: 0.24 }],
  // la máquina toma vueltas y engancha
  restart: [{ wave: 'triangle', from: 48, to: 190, duration: 0.6, volume: 0.35, attack: 0.05 }, { wave: 'p25', from: 96, to: 380, duration: 0.6, volume: 0.063, filter: 900 }, { noise: 'crunch', filter: 900, duration: 0.2, volume: 0.168 }, { wave: 'p25', notes: [523, 784], step: 0.08, duration: 0.14, delay: 0.55, volume: 0.154 }],

  // combate
  hit: [{ noise: 'crunch', filter: 2600, filterTo: 700, duration: 0.07, volume: 0.42, vary: 200 }, { wave: 'p50', from: 260, to: 80, duration: 0.12, volume: 0.28, vary: 100 }],
  hurt: [{ wave: 'p50', from: 360, to: 105, duration: 0.2, volume: 0.32, vibrato: 60, vibratoRate: 28 }, { noise: 'crunch', filter: 1300, duration: 0.07, volume: 0.24 }],
  heal: [{ wave: 'triangle', notes: [523, 659, 784, 1047], step: 0.055, duration: 0.15, volume: 0.3 }],
  whoosh: [{ noise: 'white', band: 'bandpass', filter: 600, filterTo: 3800, q: 1.1, duration: 0.22, volume: 0.544 }, { wave: 'triangle', from: 180, to: 620, duration: 0.18, volume: 0.256 }],

  // cada uno te habla con su tono
  voice_pasante: [{ wave: 'p25', notes: [620, 780, 700, 940], step: 0.075, duration: 0.06, volume: 0.221, vary: 160 }],
  voice_operario: [{ wave: 'p50', notes: [260, 230, 290, 220], step: 0.09, duration: 0.075, volume: 0.17, vary: 120 }],
  voice_calidad: [{ wave: 'p12', notes: [660, 660, 700, 620, 700], step: 0.06, duration: 0.045, volume: 0.323, vary: 50 }],
  voice_seguridad: [{ wave: 'p50', notes: [330, 330, 330, 294], step: 0.105, duration: 0.09, volume: 0.17, vary: 20 }],
  voice_supervisor: [{ wave: 'p25', notes: [392, 440, 392, 466, 392, 523], step: 0.055, duration: 0.05, volume: 0.234, vary: 90 }],
  voice_jefe: [{ wave: 'sawtooth', notes: [131, 117, 139, 104], step: 0.13, duration: 0.12, volume: 0.24, filter: 1300, vary: 60 }],

  // avisos
  alarm: [{ wave: 'p50', notes: [880, 659, 880, 659], step: 0.13, duration: 0.12, volume: 0.27 }, { wave: 'p25', notes: [440, 330, 440, 330], step: 0.13, duration: 0.12, volume: 0.17 }],
  siren: [{ wave: 'sawtooth', from: 330, to: 700, duration: 0.8, hold: 0.7, volume: 0.2, filter: 2400 }, { wave: 'sawtooth', from: 700, to: 330, duration: 1.1, delay: 0.8, hold: 0.3, volume: 0.2, filter: 2400 }, { wave: 'sawtooth', from: 334, to: 709, duration: 0.8, hold: 0.7, volume: 0.13, filter: 2400 }, { wave: 'sawtooth', from: 709, to: 334, duration: 1.1, delay: 0.8, hold: 0.3, volume: 0.13, filter: 2400 }],
  radio: [{ noise: 'white', band: 'bandpass', filter: 2600, q: 1.5, duration: 0.13, volume: 0.384 }, { wave: 'p12', from: 1200, duration: 0.06, delay: 0.12, volume: 0.32 }, { noise: 'white', band: 'bandpass', filter: 2200, q: 1.5, duration: 0.09, delay: 0.2, volume: 0.272 }],
  reverse: [{ wave: 'sine', notes: [990, 990], step: 0.3, duration: 0.13, volume: 0.1 }],
  dispatch: [{ wave: 'triangle', notes: [659, 988], step: 0.07, duration: 0.12, volume: 0.17 }],

  // resultados
  win: [{ wave: 'p25', notes: [523, 659, 784], step: 0.085, duration: 0.1, volume: 0.192 }, { wave: 'p25', from: 1047, duration: 0.5, delay: 0.26, hold: 0.18, volume: 0.192, vibrato: 14 }, { wave: 'p12', notes: [392, 523, 659], step: 0.085, duration: 0.1, volume: 0.12 }, { wave: 'p12', from: 784, duration: 0.5, delay: 0.26, hold: 0.18, volume: 0.12 }, { wave: 'triangle', from: 131, duration: 0.5, delay: 0.26, volume: 0.28 }],
  lose: [{ wave: 'p50', from: 311, to: 294, duration: 0.24, volume: 0.24 }, { wave: 'p50', from: 294, to: 277, duration: 0.24, delay: 0.24, volume: 0.24 }, { wave: 'p50', from: 277, to: 262, duration: 0.24, delay: 0.48, volume: 0.24 }, { wave: 'p50', from: 262, to: 196, duration: 0.8, delay: 0.72, volume: 0.24, vibrato: 60, vibratoRate: 6 }],
  medal: [{ wave: 'p25', notes: [784, 988, 1175, 1568], step: 0.08, duration: 0.12, volume: 0.19 }, { wave: 'triangle', from: 2349, duration: 0.5, delay: 0.32, volume: 0.17 }],
  ready: [{ wave: 'p25', notes: [659, 988], step: 0.07, duration: 0.1, volume: 0.2 }],

  // interfaz
  click: [{ wave: 'p25', from: 660, to: 700, duration: 0.04, volume: 0.408 }, { noise: 'crunch', band: 'bandpass', filter: 2600, q: 5, duration: 0.015, volume: 0.576 }],
  tick: [{ wave: 'p12', from: 990, duration: 0.025, volume: 0.45 }],
  deny: [{ wave: 'p50', notes: [185, 139], step: 0.08, duration: 0.08, volume: 0.22 }],
};
