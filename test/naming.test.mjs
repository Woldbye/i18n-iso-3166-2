import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNames } from '../scripts/lib/build-names.mjs';
import { cleanLabel, isUsable } from '../scripts/lib/naming.mjs';

test('cleaning capitalises and drops a lowercase disambiguator', () => {
  assert.equal(cleanLabel('provincia di  Teheran '), 'Provincia di Teheran');
  assert.equal(cleanLabel('Kinshasa (commune)'), 'Kinshasa');
  assert.equal(cleanLabel('Sakha (Yakutia)'), 'Sakha (Yakutia)');
});

test('cleaning turns a typographic dash into a plain hyphen', () => {
  assert.equal(cleanLabel('Castilla\u2013La Mancha'), 'Castilla-La Mancha');
});

test('a label is usable when it is two characters or more in a script the language accepts', () => {
  const latin = new Set(['Latin']);
  assert.equal(isUsable('v', latin), false);
  assert.equal(isUsable('連江縣', latin), false);
  assert.equal(isUsable('連江縣', new Set(['Han'])), true);
  assert.equal(isUsable(undefined, latin), false);
  assert.equal(isUsable('Ig', latin), true);
  assert.equal(isUsable('42', latin), false);
});

test('capitals and digits alone are a code, not a name', () => {
  const latin = new Set(['Latin']);
  assert.equal(isUsable('SE221', latin), false);
  assert.equal(isUsable('Canton 10', latin), true);
  assert.equal(isUsable('ACT', latin), true);
});

const PLAIN = { Q2: 'Kyiv', Q7: 'Lviv', Q8: 'Odesa', Q3: 'Kalmar', Q9: 'Uppsala', Q10: 'Skåne' };
const CYRILLIC = { Q3: 'Калмар', Q9: 'Упсала', Q10: 'Сконе' };
const snapshot = {
  meta: { fetchedAt: '2026-01-01T00:00:00.000Z' },
  statements: [
    { code: 'UA-30', item: 'Q1', rank: 'normal' },
    { code: 'UA-32', item: 'Q2', rank: 'normal' },
    { code: 'UA-46', item: 'Q7', rank: 'normal' },
    { code: 'UA-51', item: 'Q8', rank: 'normal' },
    { code: 'SE-H', item: 'Q3', rank: 'normal' },
    { code: 'SE-08', item: 'Q3', rank: 'normal' },
    { code: 'SE-C', item: 'Q9', rank: 'normal' },
    { code: 'SE-M', item: 'Q10', rank: 'normal' },
    { code: 'TW-LIE', item: 'Q4', rank: 'normal' },
    { code: 'ZZ-01', item: 'Q6', rank: 'normal' },
  ],
  labels: {
    en: {
      Q1: 'Kyiv',
      Q2: 'Kyiv Oblast',
      Q7: 'Lviv Oblast',
      Q8: 'Odesa Oblast',
      Q3: 'Kalmar County',
      Q9: 'Uppsala County',
      Q10: 'Skåne County',
      Q4: 'Lienchiang County',
    },
    da: { Q1: 'Kyiv', Q4: '連江縣' },
    it: { Q1: 'Kiev', Q2: "oblast' di Kiev" },
    mul: { Q4: 'Lienchiang', Q9: 'Uppsala' },
    de: PLAIN,
    sv: PLAIN,
    'sr-ec': CYRILLIC,
    'zh-min-nan': PLAIN,
  },
};
const build = (names = {}) => buildNames(snapshot, { items: {}, names });

test('a language is built when it names at least half of a country with three or more codes', () => {
  const { names } = build();
  assert.deepEqual(Object.keys(names), ['de', 'en', 'it', 'sr-cyrl', 'sv']);
});

test('a language code that is not a usable tag is renamed or left out', () => {
  const { names } = build();
  assert.equal(names['sr-cyrl']['SE-C'], 'Упсала');
  assert.equal('sr-ec' in names, false);
  assert.equal('zh-min-nan' in names, false);
});

test('no other language fills the gaps of a file', () => {
  const { names } = build();
  assert.equal(names.en['UA-46'], 'Lviv');
  assert.equal('UA-46' in names.it, false);
  assert.deepEqual(Object.keys(names.it), ['SE-C', 'TW-LIE', 'UA-30', 'UA-32']);
});

test('the default label fills a gap where its script fits the language', () => {
  const { names, report } = build();
  assert.equal(names.it['SE-C'], 'Uppsala');
  assert.equal(names.it['TW-LIE'], 'Lienchiang');
  assert.equal('TW-LIE' in names['sr-cyrl'], false);
  assert.deepEqual(report.languages.it.sources, { own: 2, defaultLabel: 2 });
});

test('a code that no language names is reported', () => {
  const { names, report } = build();
  assert.deepEqual(report.codes.unnamed, ['ZZ-01']);
  assert.equal(report.codes.named, 9);
  assert.equal('ZZ-01' in names.en, false);
});

test('a name is shortened when other languages in the snapshot use the short form', () => {
  const { names } = build();
  assert.equal(names.en['UA-46'], 'Lviv');
  assert.equal(names.en['SE-M'], 'Skåne');
  assert.equal(names.en['TW-LIE'], 'Lienchiang County');
  assert.equal(names.it['UA-32'], "Oblast' di Kiev");
});

test('a short form that would merge two different names keeps its type word', () => {
  const { names, report } = build();
  assert.equal(names.en['UA-30'], 'Kyiv');
  assert.equal(names.en['UA-32'], 'Kyiv Oblast');
  assert.equal(report.languages.en.keptLongToAvoidClash, 1);
});

test('two codes with the same label are both shortened', () => {
  const { names } = build();
  assert.equal(names.en['SE-H'], 'Kalmar');
  assert.equal(names.en['SE-08'], 'Kalmar');
});

test('an override replaces the generated name, and goes stale when that name changes', () => {
  const fresh = { 'SE-C': { name: 'Upsala', replaces: 'Uppsala', reason: 'test' } };
  const stale = { 'SE-C': { name: 'Upsala', replaces: 'Uppland', reason: 'test' } };
  const built = build({ en: fresh, sv: stale });
  assert.equal(built.names.en['SE-C'], 'Upsala');
  assert.deepEqual(built.report.languages.en.staleOverrides, []);
  assert.equal(built.names.sv['SE-C'], 'Uppsala');
  assert.equal(built.report.languages.sv.staleOverrides.length, 1);
});

test('overrides for a language that is not built are reported', () => {
  const { report } = build({ da: { 'UA-30': { name: 'Kiev', replaces: 'Kyiv', reason: 'test' } } });
  assert.deepEqual(report.overridesWithoutLanguage, ['da']);
  assert.deepEqual(build().report.overridesWithoutLanguage, []);
});

test('the full form is the label as it is, kept only where it differs from the short name', () => {
  const { full } = build();
  assert.equal(full.en['SE-H'], 'Kalmar County');
  assert.equal('TW-LIE' in full.en, false);
  assert.equal('UA-30' in full.en, false);
  assert.equal('UA-32' in full.en, false);
  assert.equal(full.it['UA-32'], undefined);
});

test('an override can set the full form too', () => {
  const override = { 'SE-H': { name: 'Kalmar', full: 'Kalmar län', replaces: 'Kalmar', reason: 'test' } };
  const { names, full } = build({ en: override });
  assert.equal(names.en['SE-H'], 'Kalmar');
  assert.equal(full.en['SE-H'], 'Kalmar län');
  assert.equal(full.en['SE-08'], 'Kalmar County');
});
