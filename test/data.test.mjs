import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { buildNames } from '../scripts/lib/build-names.mjs';
import { CODE_PATTERN, RENAMED } from '../scripts/lib/config.mjs';
import { committedLanguages, formatLanguageList, formatNamesModule, namesModuleUrl, readOverrides, readSnapshot } from '../scripts/lib/io.mjs';
import { isUsable } from '../scripts/lib/naming.mjs';
import { acceptedScripts } from '../scripts/lib/writing-systems.mjs';

const GZIP_BUDGET = 65 * 1024;
const GOLDEN_FULL = {
  en: { 'IR-23': 'Tehran Province', 'CH-ZH': 'Canton of Zurich' },
  da: { 'DK-84': 'Region Hovedstaden', 'IR-23': undefined },
  it: { 'IR-23': 'Provincia di Teheran', 'IT-SP': 'Provincia della Spezia' },
  nb: { 'DK-84': 'Region Hovedstaden', 'NO-03': undefined },
};
const DUPLICATE_CEILING = { en: 3, da: 5, it: 4, nb: 17 };
const GOLDEN = {
  en: { 'IR-23': 'Tehran', 'MA-11': 'Laâyoune-Sakia El Hamra', 'US-CA': 'California', 'US-DC': 'District of Columbia' },
  da: { 'IR-23': 'Teheran', 'US-CA': 'Californien', 'DK-84': 'Hovedstaden' },
  it: { 'IR-23': 'Teheran', 'IT-25': 'Lombardia', 'IT-SP': 'La Spezia' },
  nb: { 'IR-23': 'Teheran', 'NO-03': 'Oslo', 'DK-84': 'Hovedstaden' },
  ru: { 'IR-23': 'Тегеран' },
  ja: { 'US-CA': 'カリフォルニア州' },
};

const snapshot = readSnapshot();
const { names: built, full: builtFull, report } = buildNames(snapshot, readOverrides());
const languages = Object.keys(built);
const committed = {};
for (const language of committedLanguages()) committed[language] = (await import(namesModuleUrl(language).href)).default;

const shortOf = (value) => (typeof value === 'string' ? value : value[0]);
const fullOf = (value) => (typeof value === 'string' ? undefined : value[1]);
const snapshotCode = (language) => Object.keys(RENAMED).find((code) => RENAMED[code] === language) ?? language;

test('the committed files are exactly what the snapshot and the overrides build', () => {
  assert.deepEqual(Object.keys(committed), languages, 'names/ does not hold exactly the built languages, run "npm run build"');
  for (const language of languages) {
    assert.equal(
      fs.readFileSync(namesModuleUrl(language), 'utf8'),
      formatNamesModule(language, built[language], builtFull[language]),
      `names/${language}.js is out of date, run "npm run build"`,
    );
  }
  assert.equal(fs.readFileSync(new URL('../LANGUAGES.md', import.meta.url), 'utf8'), formatLanguageList(report), 'LANGUAGES.md is out of date');
});

test('reused codes carry their current meaning', () => {
  for (const [language, expected] of Object.entries(GOLDEN)) {
    for (const [code, name] of Object.entries(expected)) assert.equal(shortOf(committed[language].names[code]), name, `${language} ${code}`);
  }
  for (const [language, expected] of Object.entries(GOLDEN_FULL)) {
    for (const [code, name] of Object.entries(expected)) assert.equal(fullOf(committed[language].names[code]), name, `${language} ${code} full`);
  }
});

test('every code has a name in some language, and English names almost all of them', () => {
  assert.ok(report.codes.named >= 5600, `${report.codes.named} codes`);
  assert.ok(Object.keys(committed.en.names).length >= report.codes.named - 10);
});

test('every file names only well-formed codes, under the language it is named after', () => {
  assert.ok(languages.length >= 300, `${languages.length} languages`);
  for (const language of languages) {
    assert.match(language, /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/);
    assert.equal(committed[language].locale, language);
    assert.ok(Object.keys(committed[language].names).every((code) => CODE_PATTERN.test(code)), language);
  }
});

test('every name is at least two characters in a script of its language and starts with a capital or a digit', () => {
  for (const language of languages) {
    const scripts = acceptedScripts(snapshotCode(language), Object.values(snapshot.labels[snapshotCode(language)]));
    for (const [code, value] of Object.entries(committed[language].names)) {
      for (const name of [value].flat()) {
        const where = `${language} ${code} "${name}"`;
        assert.equal(name, name.trim(), where);
        assert.ok(isUsable(name, scripts), where);
        assert.doesNotMatch(name, /^\p{Ll}/u, where);
        assert.doesNotMatch(name, /[\u2010-\u2015]/, where);
      }
    }
  }
});

test('each language stays inside the size budget', () => {
  for (const language of languages) {
    const size = zlib.gzipSync(fs.readFileSync(namesModuleUrl(language)), { level: 9 }).length;
    assert.ok(size <= GZIP_BUDGET, `${language} is ${size} bytes gzipped`);
  }
});

test('no code is left ambiguous or unnamed, and no override is stale', () => {
  assert.deepEqual(report.codes.ambiguous, []);
  assert.deepEqual(report.codes.unnamed, []);
  assert.deepEqual(report.codes.stalePins, []);
  assert.deepEqual(report.overridesWithoutLanguage, []);
  for (const language of languages) assert.deepEqual(report.languages[language].staleOverrides, [], language);
});

test('duplicate names inside a country do not grow', () => {
  for (const [language, ceiling] of Object.entries(DUPLICATE_CEILING)) {
    const groups = report.languages[language].duplicates;
    assert.ok(groups.length <= ceiling, `${language} has ${groups.length} duplicate groups`);
  }
});

test('a name is a string, or a pair of a short and a different full name', () => {
  assert.ok(report.languages.en.fullNames > 3000, `en has ${report.languages.en.fullNames} full names`);
  for (const language of languages) {
    for (const [code, value] of Object.entries(committed[language].names)) {
      if (typeof value === 'string') continue;
      assert.ok(Array.isArray(value) && value.length === 2, `${language} ${code}`);
      assert.notEqual(value[0], value[1], `${language} ${code}`);
    }
  }
});
