const ALIASES = { no: 'nb' };
const registry = { short: new Map(), full: new Map() };

const normaliseLocale = (locale) => String(locale).trim().toLowerCase().replaceAll('_', '-');

function namesFor(style, locale) {
  const tag = normaliseLocale(locale);
  for (const candidate of [tag, tag.split('-')[0]]) {
    if (registry[style].has(candidate)) return registry[style].get(candidate);
    if (registry[style].has(ALIASES[candidate])) return registry[style].get(ALIASES[candidate]);
  }
  return undefined;
}

/* Makes one language available. Pass the default export of `i18n-iso-3166-2/names/<language>`, or of
   `i18n-iso-3166-2/names/<language>/full` to add the full names on top. */
export function registerLocale(data) {
  if (typeof data?.locale !== 'string' || typeof data?.names !== 'object' || data.names === null) {
    throw new TypeError('registerLocale expects the default export of a names module: { locale, names }');
  }
  registry[data.style === 'full' ? 'full' : 'short'].set(normaliseLocale(data.locale), data.names);
}

/* Returns the display name of a subdivision code in a registered language, or undefined. With
   `{ style: 'full' }` the full name is returned where one is registered, and the short name otherwise. */
export function getName(code, locale, options = {}) {
  if (typeof code !== 'string') return undefined;
  const key = code.trim().toUpperCase();
  const styles = options.style === 'full' ? ['full', 'short'] : ['short'];
  for (const style of styles) {
    const names = namesFor(style, locale);
    if (names && Object.hasOwn(names, key)) return names[key];
  }
  return undefined;
}

/* Returns every name of a registered language as { code: name }, or only those of one country. */
export function getNames(locale, options = {}) {
  const short = namesFor('short', locale);
  if (!short) return {};
  const names = options.style === 'full' ? { ...short, ...namesFor('full', locale) } : { ...short };
  if (!options.country) return names;
  const prefix = `${String(options.country).trim().toUpperCase()}-`;
  return Object.fromEntries(Object.entries(names).filter(([code]) => code.startsWith(prefix)));
}

/* Lists the languages registered so far. */
export function getRegisteredLocales() {
  return [...registry.short.keys()];
}
