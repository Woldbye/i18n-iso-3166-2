import { cleanLabel, fold } from './naming.mjs';

const MIN_LANGUAGES = 2;
const MIN_PLACES = 3;
const ELISION_MAX = 5;
const HAS_LETTER = /\p{L}/u;
const APOSTROPHE = /['’]/;
const WORD_BREAK = /[\s'’]/;

const family = (language) => language.split('-')[0];
const countryOf = (code) => code.slice(0, 2);
const firstWord = (text) => text.split(WORD_BREAK)[0];
const lastWord = (text) => text.split(' ').pop();

function comparable(name) {
  return fold(cleanLabel(name))
    .replace(/[’ʻʼ`´]/g, "'")
    .replace(/-/g, ' ')
    .replace(/[,.';]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Counts distinct places per country and key. Without an item it only reads the count.
function count(tally, code, key, item) {
  const id = `${countryOf(code)}|${key}`;
  if (!tally.has(id)) tally.set(id, new Set());
  if (item) tally.get(id).add(item);
  return tally.get(id).size;
}

// Every way to drop leading or trailing words: "d'" ends a leading word, a hyphen can join a trailing one.
function cuts(label) {
  const starts = [0];
  const ends = [label.length];
  for (let at = 0; at < label.length; at += 1) {
    if (label[at] === ' ') {
      ends.push(at);
      starts.push(at + 1);
    } else if (label[at] === '-') {
      ends.push(at);
    } else if (APOSTROPHE.test(label[at]) && at < label.length - 1) {
      const before = at - (label.lastIndexOf(' ', at) + 1);
      if (before >= 1 && before <= ELISION_MAX) starts.push(at + 1);
    }
  }
  const found = [];
  for (const start of starts) {
    for (const end of ends) {
      if (end <= start || (start === 0 && end === label.length)) continue;
      const name = label.slice(start, end).replace(/[,;]+$/, '');
      if ([...name].length < 2 || !HAS_LETTER.test(name)) continue;
      const lead = fold(label.slice(0, start).trim());
      const trail = fold(label.slice(end).replace(/^[-\s]+/, ''));
      found.push({ name, lead, trail });
    }
  }
  return found;
}

const wordsOf = (cut) => [cut.lead && `lead:${firstWord(cut.lead)}`, cut.trail && `trail:${lastWord(cut.trail)}`].filter(Boolean);
const wordingsOf = (cut) => [cut.lead && `lead:${cut.lead}`, cut.trail && `trail:${cut.trail}`].filter(Boolean);
const bySupport = (a, b) => b.support - a.support || b.name.length - a.name.length || (a.name < b.name ? -1 : 1);

/* Indexes every label of every place, so a name can be looked up across languages. Takes the labels
   as { language: { item: label } }. */
export function indexEvidence(labels) {
  const evidence = new Map();
  for (const [language, byItem] of Object.entries(labels)) {
    for (const [item, label] of Object.entries(byItem)) {
      if (!evidence.has(item)) evidence.set(item, new Map());
      const names = evidence.get(item);
      const key = comparable(label);
      if (!names.has(key)) names.set(key, new Set());
      names.get(key).add(family(language));
    }
  }
  return evidence;
}

/* Works out short names for one language from what other languages call the same places. A short
   name is the label without leading or trailing words, and always a name that another language uses
   for the place as it is.

   Learning: the words go when at least two other languages use the rest as the whole name, and the
   same word is dropped that way on at least three places of the country.

   Carrying over: once the exact wording was dropped on three places of a country, one other language
   is enough for the country's other places.

   Takes places as { code, item, label } and gives a map from code to short name, holding only the
   codes it shortens. */
export function shortNames(language, places, evidence) {
  const own = family(language);
  const supported = new Map();
  const words = new Map();
  for (const { code, item, label } of places) {
    const found = [];
    for (const cut of cuts(label)) {
      const users = evidence.get(item)?.get(comparable(cut.name)) ?? [];
      const support = [...users].filter((other) => other !== own).length;
      if (support === 0) continue;
      found.push({ ...cut, support });
      if (support >= MIN_LANGUAGES) for (const word of wordsOf(cut)) count(words, code, word, item);
    }
    if (found.length) supported.set(code, { item, found: found.sort(bySupport) });
  }

  const short = new Map();
  const wordings = new Map();
  for (const [code, { item, found }] of supported) {
    const pick = found.find((cut) => cut.support >= MIN_LANGUAGES && wordsOf(cut).every((word) => count(words, code, word) >= MIN_PLACES));
    if (!pick) continue;
    short.set(code, cleanLabel(pick.name));
    for (const wording of wordingsOf(pick)) count(wordings, code, wording, item);
  }
  for (const [code, { found }] of supported) {
    if (short.has(code)) continue;
    const pick = found.find((cut) => wordingsOf(cut).every((wording) => count(wordings, code, wording) >= MIN_PLACES));
    if (pick) short.set(code, cleanLabel(pick.name));
  }
  return short;
}
