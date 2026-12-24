const ALIASES = { no: 'nb' };
const registry = new Map();

const normaliseLocale = (locale) => String(locale).trim().toLowerCase().replaceAll('_', '-');

function namesFor(locale) {
  const tag = normaliseLocale(locale);
  for (const candidate of [tag, tag.split('-')[0]]) {
    if (registry.has(candidate)) return registry.get(candidate);
    if (registry.has(ALIASES[candidate])) return registry.get(ALIASES[candidate]);
  }
  return undefined;
}

/* Makes one language available. Pass the default export of `i18n-iso-3166-2/names/<language>`. */
export function registerLocale(data) {
  if (typeof data?.locale !== 'string' || typeof data?.names !== 'object' || data.names === null) {
    throw new TypeError('registerLocale expects the default export of a names module: { locale, names }');
  }
  registry.set(normaliseLocale(data.locale), data.names);
}

/* Returns the display name of a subdivision code in a registered language, or undefined. */
export function getName(code, locale) {
  const names = namesFor(locale);
  if (!names || typeof code !== 'string') return undefined;
  const key = code.trim().toUpperCase();
  return Object.hasOwn(names, key) ? names[key] : undefined;
}

/* Returns every name of a registered language as { code: name }, or only those of one country. */
export function getNames(locale, options = {}) {
  const names = namesFor(locale);
  if (!names) return {};
  if (!options.country) return { ...names };
  const prefix = `${String(options.country).trim().toUpperCase()}-`;
  return Object.fromEntries(Object.entries(names).filter(([code]) => code.startsWith(prefix)));
}

/* Lists the languages registered so far. */
export function getRegisteredLocales() {
  return [...registry.keys()];
}
