import { mixer } from './mixer.js';

const storageKey = 'kts.muted';
let audioContext = null;
let muted = readMuted();

function readMuted() {
  try {
    return localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

function ensureContext() {
  if (audioContext) return audioContext;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    audioContext = new AudioContextClass();
    mixer.init(audioContext, muted);
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function tone({ frequency, endFrequency = frequency, duration = 0.1, type = 'square', volume = 0.06, delay = 0 }) {
  const context = ensureContext();
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(mixer.output());
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function noise({ duration = 0.08, volume = 0.04, delay = 0 }) {
  const context = ensureContext();
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(gain).connect(mixer.output());
  source.start(start);
}

const presets = {
  step: () => noise({ volume: 0.009, duration: 0.05 }),
  air: () => noise({ volume: 0.03, duration: 0.36 }),
  pour: () => {
    noise({ volume: 0.012, duration: 0.42 });
    for (let i = 0; i < 6; i++) tone({ frequency: 350 + i * 54, endFrequency: 510 + i * 54, volume: 0.02, duration: 0.068, delay: i * 0.065, type: 'sine' });
  },
  reverse: () => [0, 0.3].forEach(delay => tone({ frequency: 790, duration: 0.12, volume: 0.015, type: 'sine', delay })),
  click: () => tone({ frequency: 660, duration: 0.04, volume: 0.04 }),
  deny: () => tone({ frequency: 180, endFrequency: 120, duration: 0.12, type: 'sawtooth', volume: 0.04 }),
  alarm: () => {
    tone({ frequency: 880, duration: 0.12, volume: 0.05 });
    tone({ frequency: 660, duration: 0.12, volume: 0.05, delay: 0.14 });
    tone({ frequency: 880, duration: 0.12, volume: 0.05, delay: 0.28 });
  },
  hit: () => {
    noise({ duration: 0.06, volume: 0.05 });
    tone({ frequency: 220, endFrequency: 80, duration: 0.12, volume: 0.05 });
  },
  hurt: () => tone({ frequency: 320, endFrequency: 110, duration: 0.16, type: 'sawtooth', volume: 0.05 }),
  dispatch: () => [660, 990].forEach((frequency, i) => tone({ frequency, type: 'sine', duration: 0.1, volume: 0.025, delay: i * 0.07 })),
  medal: () => [784, 988, 1175, 1568].forEach((frequency, i) => tone({ frequency, duration: 0.14, volume: 0.035, delay: i * 0.1 })),
  restart: () => {
    noise({ volume: 0.018, duration: 0.16 });
    tone({ frequency: 65, endFrequency: 175, type: 'triangle', volume: 0.04, duration: 0.34 });
  },
  repair: () => tone({ frequency: 420, endFrequency: 840, duration: 0.12, type: 'triangle', volume: 0.07 }),
  heal: () => tone({ frequency: 520, endFrequency: 780, duration: 0.2, type: 'sine', volume: 0.07 }),
  radio: () => {
    noise({ duration: 0.12, volume: 0.03 });
    tone({ frequency: 1200, duration: 0.06, volume: 0.04, delay: 0.12 });
  },
  win: () => [523, 659, 784, 1046].forEach((frequency, index) => tone({ frequency, duration: 0.09, volume: 0.06, delay: index * 0.09 })),
  lose: () => [392, 311, 233].forEach((frequency, index) => tone({ frequency, duration: 0.16, type: 'triangle', volume: 0.07, delay: index * 0.16 })),
  siren: () => tone({ frequency: 440, endFrequency: 880, duration: 0.9, type: 'sawtooth', volume: 0.04 }),
  tick: () => tone({ frequency: 990, duration: 0.025, type: 'square', volume: 0.025 }),
  whoosh: () => {
    noise({ duration: 0.18, volume: 0.035 });
    tone({ frequency: 180, endFrequency: 620, duration: 0.18, type: 'triangle', volume: 0.04 });
  },
  ready: () => [660, 990].forEach((frequency, index) => tone({ frequency, duration: 0.07, type: 'square', volume: 0.035, delay: index * 0.08 })),
};

export const sfx = {
  unlock() {
    const context = ensureContext();
    if (context?.state === 'suspended') context.resume().catch(() => {});
    mixer.preload();
  },
  play(name) {
    try {
      mixer.effect(name);
      presets[name]?.();
    } catch {
      // El audio nunca debe romper el juego.
    }
  },
  isMuted() {
    return muted;
  },
  setMuted(value) {
    muted = value;
    mixer.mute(value);
    try {
      localStorage.setItem(storageKey, value ? '1' : '0');
    } catch {
      // Sin storage: queda en memoria.
    }
  },
};

export function haptic(pattern = 30) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Sin vibración disponible.
  }
}
