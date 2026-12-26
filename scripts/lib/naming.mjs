const LATIN_ONLY = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u;
const HAS_LETTER = /\p{L}/u;

const capitalise = (text) => text.replace(/^\p{Ll}/u, (letter) => letter.toLocaleUpperCase());
const words = (list) => new Set(list.split(' '));
const anyOf = (list) => `(?:${list.join('|').replaceAll(' ', '\\s+')})`;

/* Folds case and diacritics, for comparing names inside one country. */
export function fold(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

/* Language-neutral cleaning: whitespace, typographic dashes to a plain hyphen, a lowercase
   disambiguator in brackets, the first letter. */
export function cleanLabel(label) {
  const tidy = label
    .replace(/[\u2010-\u2015]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return capitalise(tidy.replace(/\s*\(\p{Ll}[\p{Ll}\s-]*\)$/u, '') || tidy);
}

/* A label is usable when it is at least two characters of Latin script. */
export function isUsable(label) {
  if (typeof label !== 'string') return false;
  const cleaned = cleanLabel(label);
  return [...cleaned].length >= 2 && HAS_LETTER.test(cleaned) && LATIN_ONLY.test(cleaned);
}

const ENGLISH_BEFORE = [
  'Autonomous Republic',
  'Autonomous Region',
  'Autonomous Province',
  'City Municipality',
  'Province',
  'Region',
  'Department',
  'County',
  'Governorate',
  'Prefecture',
  'Municipality',
  'Parish',
  'Canton',
  'Emirate',
  'Republic',
  'Commune',
  'Oblast',
  'City',
];

const ENGLISH_AFTER = [
  'District Municipality',
  'Regional State',
  'Province',
  'Region',
  'District',
  'Department',
  'County',
  'Governorate',
  'Prefecture',
  'Oblast',
  'Municipality',
  'Parish',
  'Canton',
  'Division',
  'Emirate',
  'State',
];

const ITALIAN_BEFORE = [
  'libero consorzio comunale',
  'città metropolitana',
  'provincia autonoma',
  'regione autonoma',
  'repubblica autonoma',
  'area di governo locale',
  'comune distrettuale',
  'provincia',
  'regione',
  'distretto',
  'contea',
  'dipartimento',
  'governatorato',
  'prefettura',
  'cantone',
  'comune',
  'municipalità',
  'voivodato',
  "oblast'",
  'oblast',
  'circondario',
  'emirato',
  'parrocchia',
  'divisione',
  'stato',
];

const NORDIC_BEFORE = [
  'Region',
  'Kanton',
  'Emiratet',
  'Provinsen',
  'Distriktet',
  'Departementet',
  'Præfekturet',
  'Prefekturet',
  'Guvernementet',
  'Republikken',
];

const NORDIC_AFTER = [
  'provins',
  'provinsen',
  'region',
  'regionen',
  'distrikt',
  'distriktet',
  'oblast',
  'præfektur',
  'prefektur',
  'kommune',
  'guvernement',
  'departement',
];

const NORDIC_PATTERNS = [
  new RegExp(`^${anyOf(NORDIC_BEFORE)}\\s+`, 'i'),
  new RegExp(`[\\s-]+${anyOf(NORDIC_AFTER)}$`, 'i'),
];

const ENGLISH_GENERIC =
  'north south east west northern southern eastern western central centre center northeast northwest ' +
  'southeast southwest northeastern northwestern southeastern southwestern upper lower middle inner ' +
  'outer far greater capital federal national metropolitan autonomous special free coast coastal maritime';

const RULES = {
  en: {
    generic: words(ENGLISH_GENERIC),
    adjective: /(?:ian|ish|ern|oon)$/,
    patterns: [
      new RegExp(`^${anyOf(ENGLISH_BEFORE)}\\s+of\\s+(?:the\\s+)?`, 'i'),
      /^County\s+(?!of\s)/i,
      new RegExp(`\\s+${anyOf(ENGLISH_AFTER)}$`, 'i'),
    ],
  },
  it: {
    generic: words(
      'nord sud est ovest centro centrale settentrionale meridionale orientale occidentale superiore inferiore ' +
        'capitale federale autonoma autonomo speciale nazionale metropolitana',
    ),
    patterns: [
      new RegExp(`^${anyOf(ITALIAN_BEFORE)}\\s+(?:(?:di|del|della|dello|dei|degli|delle)\\s+|d'|dell')`, 'i'),
      /^canton\s+/i,
    ],
  },
  da: {
    also: 'en',
    generic: words(`nord syd øst vest central midt nordlige sydlige østlige vestlige øvre nedre ${ENGLISH_GENERIC}`),
    patterns: NORDIC_PATTERNS,
  },
  nb: {
    also: 'en',
    generic: words(`nord sør øst vest sentral midt nordlige sørlige østlige vestlige øvre nedre ${ENGLISH_GENERIC}`),
    patterns: NORDIC_PATTERNS,
  },
};

function keepsTypeWord(rest, rule) {
  const last = fold(rest)
    .split(/[\s-]+/)
    .pop();
  return rule.generic.has(last) || Boolean(rule.adjective?.test(last));
}

/* Drops the type word ("Tehran Province" to "Tehran") by the rules of the label's own language.
   The label is returned unchanged when what is left would be a direction, an adjective or a number. */
export function shorten(label, language) {
  const rule = RULES[language];
  if (!rule) return label;
  let rest = label;
  for (const pattern of rule.patterns) rest = rest.replace(pattern, '');
  rest = capitalise(rest.trim());
  if (rest === label) return rule.also ? shorten(label, rule.also) : label;
  if ([...rest].length < 2 || !HAS_LETTER.test(rest) || keepsTypeWord(rest, rule)) return label;
  return rest;
}
