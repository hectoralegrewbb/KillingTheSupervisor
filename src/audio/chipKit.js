// Mesa de sonido: ondas de pulso, ruidos y los buses por los que pasa todo (musica, ambiente, efectos).
// Hay un solo kit por contexto de audio.

const kits = new WeakMap();
const noiseSeconds = 2;

// Onda de pulso con el ancho pedido (0.125, 0.25, 0.5), sin agudos falsos por ser de armonicos exactos.
function makePulse(context, duty) {
  const size = 48;
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  for (let n = 1; n < size; n += 1) {
    real[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * duty);
    imag[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * duty));
  }
  return context.createPeriodicWave(real, imag);
}

// hold > 1 repite cada muestra: el ruido suena mas grueso, como el de una consola de 8 bits.
function makeNoise(context, hold) {
  const length = Math.floor(context.sampleRate * noiseSeconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let value = 0;
  for (let i = 0; i < length; i += 1) {
    if (i % hold === 0) value = Math.random() * 2 - 1;
    data[i] = value;
  }
  return buffer;
}

function makeBrown(context) {
  const length = Math.floor(context.sampleRate * noiseSeconds * 2);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const fade = Math.floor(context.sampleRate * 0.05); // la union del bucle no hace clic
  for (let i = 0; i < fade; i += 1) data[length - fade + i] = data[length - fade + i] * (1 - i / fade) + data[0] * (i / fade);
  return buffer;
}

class ChipKit {
  constructor(context) {
    this.context = context;
    this.waves = { p12: makePulse(context, 0.125), p25: makePulse(context, 0.25), p50: makePulse(context, 0.5) };
    this.noise = makeNoise(context, 1);
    this.crunch = makeNoise(context, 4);
    this.brown = makeBrown(context);
    // limitador al final: nunca satura aunque se junten muchos efectos
    this.output = context.createGain();
    this.output.gain.value = 0.72;
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.14;
    this.output.connect(limiter).connect(context.destination);
    this.music = this.bus(1);
    this.ambience = this.bus(1);
    this.effects = this.bus(1);
  }

  bus(volume, target = this.output) {
    const node = this.context.createGain();
    node.gain.value = volume;
    node.connect(target);
    return node;
  }

  setVolume(name, volume, seconds = 0.08) {
    const { gain } = this[name];
    gain.cancelScheduledValues(this.context.currentTime);
    gain.setTargetAtTime(volume, this.context.currentTime, seconds);
  }

  setWave(oscillator, wave) {
    if (this.waves[wave]) oscillator.setPeriodicWave(this.waves[wave]);
    else oscillator.type = wave;
  }
}

export function chipKitFor(context) {
  if (!kits.has(context)) kits.set(context, new ChipKit(context));
  return kits.get(context);
}
