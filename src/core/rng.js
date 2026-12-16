// Generador pseudoaleatorio con seed (mulberry32) y helpers de uso común.
// Misma seed + misma etiqueta = misma secuencia, en el navegador y en Node.

const seedAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function hashSeed(text) {
  let hash = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 3432918353);
    hash = (hash << 13) | (hash >>> 19);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

export function randomSeedCode(length = 6) {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += seedAlphabet[Math.floor(Math.random() * seedAlphabet.length)];
  }
  return code;
}

export function createRng(seedText) {
  let state = hashSeed(String(seedText));

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  const rng = {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    // Entero inclusivo en ambos extremos.
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    chance(probability) {
      return next() < probability;
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    weighted(list, weightOf) {
      const total = list.reduce((sum, item) => sum + Math.max(0, weightOf(item)), 0);
      if (total <= 0) return list.length ? rng.pick(list) : undefined;
      let roll = next() * total;
      for (const item of list) {
        roll -= Math.max(0, weightOf(item));
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
    shuffle(list) {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
  return rng;
}
