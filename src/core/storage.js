// localStorage seguro: si no está disponible, el juego sigue sin guardar.

export function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin storage disponible.
  }
}

export function removeKey(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Sin storage disponible.
  }
}

const bestScoresKey = 'kts.bestScores';

export function readBestScore(modeId) {
  return readJson(bestScoresKey, {})[modeId] ?? null;
}

// Devuelve true si el puntaje es un récord nuevo.
export function saveBestScore(modeId, entry) {
  const all = readJson(bestScoresKey, {});
  if (all[modeId] && all[modeId].score >= entry.score) return false;
  all[modeId] = entry;
  writeJson(bestScoresKey, all);
  return true;
}
