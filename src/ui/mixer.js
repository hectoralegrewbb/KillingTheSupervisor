// Un solo grafo de audio para toda la partida. Cada bucle se decodifica una vez.
import { readJson, writeJson } from '../core/storage.js';

const key = 'kts.mix.v1';
const defaults = { music: 36, ambience: 42, effects: 85 };
const levels = { ...defaults };
const saved = readJson(key, {});
for (const id of Object.keys(defaults)) {
  if (Number.isInteger(saved?.[id]) && saved[id] >= 0 && saved[id] <= 100) levels[id] = saved[id];
}
const loops = ['menu', 'rush', 'factory'];
const buffers = new Map();
const channels = {};
let ctx, master, bed, motor, muted, state = 'menu', speed = 0, duckUntil = 0;
const ramp = (node, value, seconds = 0.14) => {
  const gain = node.gain;
  gain.cancelScheduledValues(ctx.currentTime);
  gain.setTargetAtTime(value, ctx.currentTime, seconds);
};

function bus(parent, volume = 0) {
  const node = ctx.createGain();
  node.gain.value = volume;
  node.connect(parent);
  return node;
}

function mix() {
  if (!ctx) return;
  ramp(master, muted || document.hidden ? 0 : 1, 0.015);
  const music = levels.music / 100, ambient = levels.ambience / 100;
  const danger = state === 'fail' || state === 'crisis';
  const busy = state === 'combat' || danger;
  ramp(channels.menu, busy ? 0 : music * (state === 'menu' ? 0.75 : state === 'pause' ? 0.13 : 0.27));
  ramp(channels.rush, busy ? music * (state === 'combat' ? 0.92 : state === 'crisis' ? 0.68 : 0.4) : 0);
  ramp(channels.factory, ambient * speed * 0.8);
  ramp(motor, ambient * speed * 0.04);
  ramp(channels.effects, levels.effects / 100, 0.02);
}

function load(id) {
  if (buffers.has(id)) return;
  buffers.set(id, null);
  fetch('assets/audio/' + id + '.mp3').then(response => {
    if (!response.ok) throw Error('audio');
    return response.arrayBuffer();
  }).then(bytes => ctx.decodeAudioData(bytes)).then(buffer => {
    buffers.set(id, buffer);
    if (!loops.includes(id)) return;
    const track = ctx.createBufferSource();
    track.buffer = buffer;
    track.loop = true;
    track.connect(channels[id]);
    track.start();
  }).catch(() => buffers.delete(id));
}

export const mixer = {
  init(context, off) {
    if (ctx) return;
    ctx = context;
    muted = off;
    master = bus(ctx.destination);
    bed = bus(master, 1);
    channels.effects = bus(master);
    for (const name of loops) channels[name] = bus(bed);
    motor = bus(bed);
    const hum = ctx.createOscillator();
    hum.frequency.value = 98;
    hum.type = 'triangle';
    hum.connect(motor);
    hum.start();
    document.addEventListener('visibilitychange', mix);
    mix();
  },
  preload() {
    if (ctx && !muted) [...loops, 'clank', 'box', 'relay', 'wrench'].forEach(load);
  },
  setState(next, running = 0) {
    if (next === state && speed === running) return;
    state = next;
    speed = running;
    mix();
  },
  mute(off) { muted = off; mix(); this.preload(); },
  levels: () => ({ ...levels }),
  set(id, value) {
    if (!Object.hasOwn(defaults, id) || !Number.isFinite(value)) return;
    levels[id] = Math.round(Math.max(0, Math.min(100, value)));
    writeJson(key, levels);
    mix();
  },
  reset() { Object.assign(levels, defaults); writeJson(key, levels); mix(); },
  output: () => channels.effects,
  effect(id) {
    if (!ctx || muted) return;
    if (id === 'alarm' || id === 'siren') {
      duckUntil = ctx.currentTime + 1.3;
      ramp(bed, 0.1, 0.012);
      bed.gain.setTargetAtTime(1, duckUntil, 0.24);
    }
    const sample = { dispatch: 'box', restart: 'relay', repair: 'wrench', hit: 'clank', tool: 'relay', lift: 'clank' }[id];
    const buffer = buffers.get(sample);
    if (!buffer) return;
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.connect(bus(channels.effects, 0.5));
    node.start();
  },
};
