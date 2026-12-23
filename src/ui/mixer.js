// Un solo grafo de audio para toda la partida. Música chiptune (src/audio), ambiente grabado de
// fábrica y efectos, cada uno con su volumen.
import { readJson, writeJson } from '../core/storage.js';
import { chipKitFor } from '../audio/chipKit.js';
import { MusicDirector } from '../audio/musicDirector.js';
import { EffectSynth } from '../audio/effectSynth.js';
import { songs } from '../audio/songs.js';

const key = 'kts.mix.v1';
const defaults = { music: 36, ambience: 42, effects: 85 };
const levels = { ...defaults };
const saved = readJson(key, {});
for (const id of Object.keys(defaults)) {
  if (Number.isInteger(saved?.[id]) && saved[id] >= 0 && saved[id] <= 100) levels[id] = saved[id];
}

// Situación del juego -> tema, capa y cuánto se tapa. resume: vuelve donde había quedado.
const scenes = {
  menu: { song: 'menu' },
  plant: { song: 'planta', level: 0, resume: true },
  fail: { song: 'planta', level: 1, resume: true },
  crisis: { song: 'crisis', fade: 0.3 },
  workshop: { song: 'taller' },
  combat: { song: 'combate', fade: 0.25 },
  boss: { song: 'jefe', fade: 0.25 },
  locker: { song: 'vestuario' },
  approved: { song: 'aprobado' },
  fired: { song: 'despido' },
};
const pauseOpenness = 0.3;
const musicScale = 2.2; // 36 % es el volumen de fábrica
const ambienceScale = 0.9;
const sampleFiles = ['clank', 'box', 'relay', 'wrench'];
const sampleFor = { dispatch: 'box', restart: 'relay', repair: 'wrench', hit: 'clank', tool: 'relay', lift: 'clank' };
const ducks = { alarm: [0.25, 0.7], siren: [0.12, 1.8], win: [0.35, 0.7], lose: [0.25, 1.4], medal: [0.5, 0.5] };
const loopFade = 1.5;

const buffers = new Map();
let ctx, kit, director, effects, factory, muted, state = 'menu', speed = 0;

const ramp = (node, value, seconds = 0.14) => {
  node.gain.cancelScheduledValues(ctx.currentTime);
  node.gain.setTargetAtTime(value, ctx.currentTime, seconds);
};

function mix() {
  if (!ctx) return;
  ramp(kit.output, muted || document.hidden ? 0 : 0.72, 0.015);
  kit.setVolume('music', (levels.music / 100) * musicScale);
  kit.setVolume('ambience', (levels.ambience / 100) * ambienceScale);
  kit.setVolume('effects', levels.effects / 100, 0.02);
  ramp(factory, speed);
}

function follow() {
  if (!ctx || muted) return;
  const scene = scenes[state];
  director.setOpenness(state === 'pause' ? pauseOpenness : 1);
  if (scene) director.play(scene.song, scene);
}

// El ambiente se repite fundiendo el final con el comienzo, así el corte no se nota.
function seamless(buffer) {
  const fade = Math.floor(buffer.sampleRate * loopFade);
  const length = buffer.length - fade;
  const loop = ctx.createBuffer(1, length, buffer.sampleRate);
  const from = buffer.getChannelData(0);
  const to = loop.getChannelData(0);
  to.set(from.subarray(0, length));
  for (let i = 0; i < fade; i++) to[i] = from[i] * Math.sqrt(i / fade) + from[length + i] * Math.sqrt(1 - i / fade);
  return loop;
}

function load(id, onReady) {
  if (buffers.has(id)) return;
  buffers.set(id, null);
  fetch('assets/audio/' + id + '.mp3').then(response => {
    if (!response.ok) throw Error('audio');
    return response.arrayBuffer();
  }).then(bytes => ctx.decodeAudioData(bytes)).then(buffer => {
    buffers.set(id, buffer);
    onReady?.(buffer);
  }).catch(() => buffers.delete(id));
}

function startFactory(buffer) {
  const track = ctx.createBufferSource();
  track.buffer = seamless(buffer);
  track.loop = true;
  track.connect(factory);
  track.start();
}

export const mixer = {
  init(context, off) {
    if (ctx) return;
    ctx = context;
    muted = off;
    kit = chipKitFor(context);
    director = new MusicDirector(kit, songs);
    effects = new EffectSynth(kit, { chordSource: () => director.currentChord() });
    factory = kit.bus(0, kit.ambience);
    document.addEventListener('visibilitychange', () => {
      mix();
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
    });
    mix();
  },
  preload() {
    if (!ctx || muted) return;
    load('factory', startFactory);
    sampleFiles.forEach(id => load(id));
    follow();
  },
  setState(next, running = 0) {
    if (next === state && speed === running) return;
    const changed = next !== state;
    state = next;
    speed = running;
    mix();
    if (changed) follow();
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
  effect(id, preset) {
    if (!ctx || muted) return;
    if (ducks[id]) director.duck(...ducks[id]);
    if (preset) effects.play(preset);
    const buffer = buffers.get(sampleFor[id]);
    if (!buffer) return;
    const node = ctx.createBufferSource();
    const gain = kit.bus(0.4, kit.effects);
    node.buffer = buffer;
    node.playbackRate.value = 0.94 + Math.random() * 0.12;
    node.connect(gain);
    node.onended = () => gain.disconnect();
    node.start();
  },
};
