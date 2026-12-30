const LATIN_ONLY = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u;
const HAS_LETTER = /\p{L}/u;

const capitalise = (text) => text.replace(/^\p{Ll}/u, (letter) => letter.toLocaleUpperCase());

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
