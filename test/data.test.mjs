import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { buildNames } from '../scripts/lib/build-names.mjs';
import { CODE_PATTERN, LANGUAGES } from '../scripts/lib/config.mjs';
import { formatNamesModule, namesModuleUrl, readOverrides, readSnapshot } from '../scripts/lib/io.mjs';

const GZIP_BUDGET = 65 * 1024;
const GOLDEN_FULL = {
  en: { 'IR-23': 'Tehran Province', 'CH-ZH': 'Canton of Zurich' },
  da: { 'DK-84': 'Region Hovedstaden', 'IR-23': undefined },
  it: { 'IR-23': 'Provincia di Teheran', 'IT-SP': 'Provincia della Spezia' },
  nb: { 'DK-84': 'Region Hovedstaden', 'NO-03': undefined },
};
const DUPLICATE_CEILING = { en: 3, da: 7, it: 4, nb: 18 };
const GOLDEN = {
  en: { 'IR-23': 'Tehran', 'MA-11': 'Laâyoune-Sakia El Hamra', 'US-CA': 'California', 'US-DC': 'District of Columbia' },
  da: { 'IR-23': 'Teheran', 'US-CA': 'Californien', 'DK-84': 'Hovedstaden' },
  it: { 'IR-23': 'Teheran', 'IT-25': 'Lombardia', 'IT-SP': 'La Spezia' },
  nb: { 'IR-23': 'Teheran', 'NO-03': 'Oslo', 'DK-84': 'Hovedstaden' },
};
const LATIN_ONLY = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u;

const { names: built, full: builtFull, report } = buildNames(readSnapshot(), readOverrides());
const committed = {};
for (const language of LANGUAGES) committed[language] = (await import(namesModuleUrl(language).href)).default;

const shortOf = (value) => (typeof value === 'string' ? value : value[0]);
const fullOf = (value) => (typeof value === 'string' ? undefined : value[1]);

test('the committed names are exactly what the snapshot and the overrides build', () => {
  for (const language of LANGUAGES) {
    assert.equal(
      fs.readFileSync(namesModuleUrl(language), 'utf8'),
      formatNamesModule(language, built[language], builtFull[language]),
      `names/${language}.js is out of date, run "npm run build"`,
    );
  }
});

test('reused codes carry their current meaning', () => {
  for (const language of LANGUAGES) {
    for (const [code, name] of Object.entries(GOLDEN[language])) assert.equal(shortOf(committed[language].names[code]), name, `${language} ${code}`);
    for (const [code, name] of Object.entries(GOLDEN_FULL[language])) assert.equal(fullOf(committed[language].names[code]), name, `${language} ${code} full`);
  }
});

test('every language names the same well-formed codes', () => {
  const codes = Object.keys(committed.en.names);
  assert.ok(codes.length >= 5600, `${codes.length} codes`);
  assert.ok(codes.every((code) => CODE_PATTERN.test(code)));
  for (const language of LANGUAGES) {
    assert.equal(committed[language].locale, language);
    assert.deepEqual(Object.keys(committed[language].names), codes, language);
  }
});

test('every name is at least two characters of Latin script and starts with a capital or a digit', () => {
  for (const language of LANGUAGES) {
    for (const [code, value] of Object.entries(committed[language].names)) {
      for (const name of [value].flat()) {
        const where = `${language} ${code} "${name}"`;
        assert.equal(name, name.trim(), where);
        assert.ok([...name].length >= 2, where);
        assert.match(name, LATIN_ONLY, where);
        assert.doesNotMatch(name, /^\p{Ll}/u, where);
        assert.doesNotMatch(name, /[\u2010-\u2015]/, where);
      }
    }
  }
});

test('each language stays inside the size budget', () => {
  for (const language of LANGUAGES) {
    const size = zlib.gzipSync(fs.readFileSync(namesModuleUrl(language)), { level: 9 }).length;
    assert.ok(size <= GZIP_BUDGET, `${language} is ${size} bytes gzipped`);
  }
});

test('no code is left ambiguous, unnamed or held by a stale override', () => {
  assert.deepEqual(report.codes.ambiguous, []);
  assert.deepEqual(report.codes.unnamed, []);
  assert.deepEqual(report.codes.stalePins, []);
  for (const language of LANGUAGES) assert.deepEqual(report.languages[language].staleOverrides, [], language);
});

test('duplicate names inside a country do not grow', () => {
  for (const language of LANGUAGES) {
    const groups = report.languages[language].duplicates;
    assert.ok(groups.length <= DUPLICATE_CEILING[language], `${language} has ${groups.length} duplicate groups`);
  }
});

test('a name is a string, or a pair of a short and a different full name', () => {
  for (const language of LANGUAGES) {
    const pairs = Object.entries(committed[language].names).filter(([, value]) => typeof value !== 'string');
    assert.ok(pairs.length > 1000, `${language} has ${pairs.length} full names`);
    for (const [code, value] of pairs) {
      assert.ok(Array.isArray(value) && value.length === 2, `${language} ${code}`);
      assert.notEqual(value[0], value[1], `${language} ${code}`);
    }
  }
});
