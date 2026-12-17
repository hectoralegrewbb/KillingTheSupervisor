// 150 palabras por minuto más un margen para ubicar el cartel.
export function readingMs(text) {
  const words = String(text).trim().split(/\s+/).length;
  return Math.min(10000, Math.max(3000, 850 + words * 400));
}

const journals = new WeakMap();

export function recordMessage(session, source, text) {
  if (!session || !text) return;
  const entries = journals.get(session) ?? [];
  entries.unshift({ time: session.timeText, source, text });
  entries.length = Math.min(entries.length, 60);
  journals.set(session, entries);
}

export function recentMessages(session) {
  return (journals.get(session) ?? []).slice();
}
