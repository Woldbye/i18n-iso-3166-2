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

test('one-character and wrong-script labels are not usable', () => {
  assert.equal(isUsable('v'), false);
  assert.equal(isUsable('連江縣'), false);
  assert.equal(isUsable(undefined), false);
  assert.equal(isUsable('Ig'), true);
});

const PLAIN = { Q2: 'Kyiv', Q7: 'Lviv', Q8: 'Odesa', Q3: 'Kalmar', Q9: 'Uppsala', Q10: 'Skåne' };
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
    nb: {},
    mul: { Q4: 'Lienchiang' },
    de: PLAIN,
    sv: PLAIN,
  },
};

test('a name is shortened when other languages in the snapshot use the short form', () => {
  const { names } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(names.en['UA-46'], 'Lviv');
  assert.equal(names.en['SE-M'], 'Skåne');
  assert.equal(names.en['TW-LIE'], 'Lienchiang County');
  assert.equal(names.it['UA-32'], "Oblast' di Kiev");
});

test('a short form that would merge two different names keeps its type word', () => {
  const { names, report } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(names.en['UA-30'], 'Kyiv');
  assert.equal(names.en['UA-32'], 'Kyiv Oblast');
  assert.equal(report.languages.en.keptLongToAvoidClash, 1);
});

test('two codes with the same label are both shortened', () => {
  const { names } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(names.en['SE-H'], 'Kalmar');
  assert.equal(names.en['SE-08'], 'Kalmar');
});

test('a missing or unusable label falls back to the default label, then to English', () => {
  const { names, report } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(names.da['TW-LIE'], 'Lienchiang');
  assert.equal(names.nb['UA-32'], 'Kyiv Oblast');
  assert.deepEqual(report.codes.unnamed, ['ZZ-01']);
  assert.equal('ZZ-01' in names.en, false);
});

test('a name borrowed from English is shortened the way English is', () => {
  const { names, full } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(names.nb['UA-46'], 'Lviv');
  assert.equal(full.nb['UA-46'], 'Lviv Oblast');
});

test('an override replaces the generated name, and goes stale when that name changes', () => {
  const fresh = { 'SE-C': { name: 'Upsala', replaces: 'Uppsala', reason: 'test' } };
  const stale = { 'SE-C': { name: 'Upsala', replaces: 'Uppland', reason: 'test' } };
  const built = buildNames(snapshot, { items: {}, names: { en: fresh, da: stale } });
  assert.equal(built.names.en['SE-C'], 'Upsala');
  assert.deepEqual(built.report.languages.en.staleOverrides, []);
  assert.equal(built.names.da['SE-C'], 'Uppsala');
  assert.equal(built.report.languages.da.staleOverrides.length, 1);
});

test('the full form is the label as it is, kept only where it differs from the short name', () => {
  const { full } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(full.en['SE-H'], 'Kalmar County');
  assert.equal('TW-LIE' in full.en, false);
  assert.equal('UA-30' in full.en, false);
  assert.equal('UA-32' in full.en, false);
  assert.equal(full.it['UA-32'], undefined);
});

test('an override can set the full form too', () => {
  const override = { 'SE-H': { name: 'Kalmar', full: 'Kalmar län', replaces: 'Kalmar', reason: 'test' } };
  const { names, full } = buildNames(snapshot, { items: {}, names: { en: override } });
  assert.equal(names.en['SE-H'], 'Kalmar');
  assert.equal(full.en['SE-H'], 'Kalmar län');
  assert.equal(full.en['SE-08'], 'Kalmar County');
});
