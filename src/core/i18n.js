// El idioma de prueba pertenece a la URL. No modifica la partida ni la semilla.
export const locales = Object.freeze(['es-AR', 'en', 'pt-BR', 'it', 'de', 'ja']);
export function resolveLocale(code) {
  const requested = String(code ?? '').toLowerCase();
  return locales.find(id => id.toLowerCase() === requested || id.split('-')[0] === requested) ?? 'es-AR';
}
export const locale = resolveLocale(new URLSearchParams(globalThis.location?.search).get('lang'));
export function translate(messages, vars = {}, language = locale) {
  const template = Object.hasOwn(messages, language) ? messages[language] : messages['es-AR'];
  return template.replace(/\{(\w+)\}/g, (token, key) => Object.hasOwn(vars, key) ? String(vars[key]) : token);
}
