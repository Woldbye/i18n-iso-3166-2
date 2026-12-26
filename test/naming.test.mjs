import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildNames } from '../scripts/lib/build-names.mjs';
import { cleanLabel, isUsable, shorten } from '../scripts/lib/naming.mjs';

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

const cases = {
  en: [
    ['Tehran Province', 'Tehran'],
    ['Canton of Zurich', 'Zurich'],
    ['County Cork', 'Cork'],
    ['Southwest Ethiopia Regional State', 'Southwest Ethiopia'],
    ['District of Columbia', 'District of Columbia'],
    ['Flemish Region', 'Flemish Region'],
    ['Masovian Voivodeship', 'Masovian Voivodeship'],
    ['Northern Province', 'Northern Province'],
    ['Free State', 'Free State'],
    ['Canton 10', 'Canton 10'],
  ],
  it: [
    ['Provincia di Teheran', 'Teheran'],
    ["Repubblica Autonoma d'Abcasia", 'Abcasia'],
    ['Canton Ticino', 'Ticino'],
    ['Regione Fiamminga', 'Regione Fiamminga'],
    ['Regione del Nord', 'Regione del Nord'],
  ],
  da: [
    ['Region Hovedstaden', 'Hovedstaden'],
    ['Tambov oblast', 'Tambov'],
    ['Dibër District', 'Dibër'],
    ['Kalmar län', 'Kalmar län'],
    ['North-East District', 'North-East District'],
  ],
  nb: [
    ['Aomori prefektur', 'Aomori'],
    ['Emiratet Dubai', 'Dubai'],
  ],
  mul: [['Tehran Province', 'Tehran Province']],
};

for (const [language, pairs] of Object.entries(cases)) {
  test(`type words in ${language}`, () => {
    for (const [label, expected] of pairs) assert.equal(shorten(label, language), expected, label);
  });
}

const snapshot = {
  meta: { fetchedAt: '2026-01-01T00:00:00.000Z' },
  statements: [
    { code: 'UA-30', item: 'Q1', rank: 'normal' },
    { code: 'UA-32', item: 'Q2', rank: 'normal' },
    { code: 'SE-H', item: 'Q3', rank: 'normal' },
    { code: 'SE-08', item: 'Q3', rank: 'normal' },
    { code: 'TW-LIE', item: 'Q4', rank: 'normal' },
    { code: 'GB-LND', item: 'Q5', rank: 'normal' },
    { code: 'ZZ-01', item: 'Q6', rank: 'normal' },
  ],
  labels: {
    en: { Q1: 'Kyiv', Q2: 'Kyiv Oblast', Q3: 'Kalmar County', Q4: 'Lienchiang County', Q5: 'City of London' },
    da: { Q1: 'Kyiv', Q4: '連江縣', Q5: 'City of London' },
    it: { Q1: 'Kiev', Q2: "oblast' di Kiev" },
    nb: {},
    mul: { Q4: 'Lienchiang' },
  },
};

test('a short form that would merge two different names keeps its type word', () => {
  const { names } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(names.en['UA-30'], 'Kyiv');
  assert.equal(names.en['UA-32'], 'Kyiv Oblast');
  assert.equal(names.it['UA-32'], "Oblast' di Kiev");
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

test('an override replaces the generated name, and goes stale when that name changes', () => {
  const fresh = { 'GB-LND': { name: 'City of London', replaces: 'London', reason: 'test' } };
  const stale = { 'GB-LND': { name: 'City of London', replaces: 'Londinium', reason: 'test' } };
  const built = buildNames(snapshot, { items: {}, names: { en: fresh, da: stale } });
  assert.equal(built.names.en['GB-LND'], 'City of London');
  assert.deepEqual(built.report.languages.en.staleOverrides, []);
  assert.equal(built.names.da['GB-LND'], 'London');
  assert.equal(built.report.languages.da.staleOverrides.length, 1);
});

test('the full form is the label as it is, kept only where it differs from the short name', () => {
  const { full } = buildNames(snapshot, { items: {}, names: {} });
  assert.equal(full.en['SE-H'], 'Kalmar County');
  assert.equal(full.en['TW-LIE'], 'Lienchiang County');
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
