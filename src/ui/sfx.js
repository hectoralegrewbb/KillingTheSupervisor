// Efectos de sonido y vibración. Cómo suena cada efecto está en data/soundPresets.js.
import { mixer } from './mixer.js';
import { soundPresets } from '../data/soundPresets.js';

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

export const sfx = {
  unlock() {
    const context = ensureContext();
    if (context?.state === 'suspended') context.resume().catch(() => {});
    mixer.preload();
  },
  play(name) {
    try {
      if (ensureContext()) mixer.effect(name, soundPresets[name]);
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
