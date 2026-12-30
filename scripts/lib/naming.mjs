import { scriptsOf } from './writing-systems.mjs';

const HAS_LETTER = /\p{L}/u;
const LOOKS_LIKE_A_CODE = /^(?=.*\d)[\p{Lu}\d]+$/u;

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

/* A label is usable when it is at least two characters, has a letter, is written only in scripts the
   language accepts, and is not a code: capitals with digits, such as the "SE221" some places carry. */
export function isUsable(label, scripts) {
  if (typeof label !== 'string') return false;
  const cleaned = cleanLabel(label);
  if ([...cleaned].length < 2 || !HAS_LETTER.test(cleaned) || LOOKS_LIKE_A_CODE.test(cleaned)) return false;
  return [...scriptsOf(cleaned)].every((script) => scripts.has(script));
}
