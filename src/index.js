const ALIASES = { no: 'nb' };
const registry = new Map();
const fallbacks = new Map();

const normaliseLocale = (locale) => String(locale).trim().toLowerCase().replaceAll('_', '-');
const inStyle = (value, style) => (typeof value === 'string' ? value : value[style === 'full' ? 1 : 0]);

// Drops the last part of the tag until a registered language answers: zh-hant-tw, zh-hant, zh.
function resolve(locale) {
  for (let tag = normaliseLocale(locale); tag; tag = tag.slice(0, Math.max(tag.lastIndexOf('-'), 0))) {
    if (registry.has(tag)) return tag;
    if (registry.has(ALIASES[tag])) return ALIASES[tag];
  }
  return undefined;
}

// The language's own names first, then those of its fallback languages that are registered.
function sourcesFor(locale) {
  const tag = resolve(locale);
  if (!tag) return [];
  const tags = [tag, ...fallbacks.get(tag).map(resolve)];
  return tags.filter((candidate, at) => candidate && tags.indexOf(candidate) === at).map((candidate) => registry.get(candidate));
}

// The codes to leave out: a list, a set, or the keys of an object such as the withdrawn codes.
function excluded(exclude) {
  if (exclude === undefined) return new Set();
  if (exclude === null || typeof exclude !== 'object') {
    throw new TypeError('exclude is a list or a set of codes, or an object keyed by code');
  }
  const codes = typeof exclude[Symbol.iterator] === 'function' ? [...exclude] : Object.keys(exclude);
  return new Set(codes.map((code) => String(code).trim().toUpperCase()));
}

function fallbackList(value) {
  const list = value === undefined ? [] : [value].flat();
  if (!list.every((tag) => typeof tag === 'string')) {
    throw new TypeError('A fallback is a language tag, a list of them, or a map from language to either');
  }
  return list.map(normaliseLocale);
}

function fallbackFor(locale, fallback) {
  if (fallback === null || typeof fallback !== 'object' || Array.isArray(fallback)) return fallbackList(fallback);
  const own = Object.keys(fallback).find((key) => key !== 'default' && normaliseLocale(key) === locale);
  return fallbackList(fallback[own ?? 'default']);
}

/* Makes several languages available. Pass the default exports of `i18n-iso-3166-2/names/<language>`.
   `options.fallback` names the languages a name is taken from when a language has none: a language
   tag, a list tried in order, or a map from language to either, with `default` for the rest. A
   fallback language answers only once it is registered too. */
export function registerLocales(list, options = {}) {
  if (!Array.isArray(list)) throw new TypeError('registerLocales expects a list of names modules');
  const entries = list.map((data) => {
    if (typeof data?.locale !== 'string' || typeof data?.names !== 'object' || data.names === null) {
      throw new TypeError('Expected the default export of a names module: { locale, names }');
    }
    const locale = normaliseLocale(data.locale);
    return [locale, data.names, fallbackFor(locale, options.fallback)];
  });
  for (const [locale, names, fallback] of entries) {
    registry.set(locale, names);
    fallbacks.set(locale, fallback);
  }
}

/* Makes one language available, with the same options as registerLocales. */
export function registerLocale(data, options) {
  registerLocales([data], options);
}

/* Returns the display name of a subdivision code in a registered language, or undefined. With
   `{ style: 'full' }` the name keeps its type word where the language has such a form. */
export function getName(code, locale, options = {}) {
  if (typeof code !== 'string') return undefined;
  const key = code.trim().toUpperCase();
  for (const names of sourcesFor(locale)) {
    if (Object.hasOwn(names, key)) return inStyle(names[key], options.style);
  }
  return undefined;
}

/* Returns every name of a registered language as { code: name }, or only those of one country. Names
   the language lacks come from its fallback languages. `options.exclude` leaves codes out: pass the
   default export of `i18n-iso-3166-2/withdrawn` to drop the withdrawn ones. */
export function getNames(locale, options = {}) {
  const prefix = options.country ? `${String(options.country).trim().toUpperCase()}-` : '';
  const skip = excluded(options.exclude);
  const result = {};
  for (const names of sourcesFor(locale)) {
    for (const code of Object.keys(names)) {
      if (code.startsWith(prefix) && !skip.has(code) && !Object.hasOwn(result, code)) result[code] = inStyle(names[code], options.style);
    }
  }
  return result;
}

/* Lists the languages registered so far. */
export function getRegisteredLocales() {
  return [...registry.keys()];
}
