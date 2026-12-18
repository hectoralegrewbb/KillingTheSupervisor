// Una extracción por elección mantiene estable la secuencia de la simulación.
export function drawFromPool(pool, rng, seen) {
  if (!pool.length) return undefined;
  const previous = seen.at(-1);
  if (seen.length >= pool.length) seen.length = 0;
  const options = pool.filter(item => item !== previous && !seen.includes(item));
  const next = rng.pick(options.length ? options : pool);
  seen.push(next);
  return next;
}

// Cada turno conserva una bolsa por catálogo. La clave es la lista, no su traducción.
const sessions = new WeakMap();
export function drawLine(session, rng, pool) {
  const bags = sessions.get(session) ?? new Map();
  sessions.set(session, bags);
  if (!bags.has(pool)) bags.set(pool, []);
  return drawFromPool(pool, rng, bags.get(pool));
}
