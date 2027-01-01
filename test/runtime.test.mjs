import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import zlib from 'node:zlib';
import { getName, getNames, getRegisteredLocales, registerLocale } from 'i18n-iso-3166-2';
import da from 'i18n-iso-3166-2/names/da';
import en from 'i18n-iso-3166-2/names/en';
import nb from 'i18n-iso-3166-2/names/nb';

test('nothing is available before a language is registered', () => {
  assert.deepEqual(getRegisteredLocales(), []);
  assert.equal(getName('US-CA', 'da'), undefined);
  assert.deepEqual(getNames('da'), {});
});

test('a registered language answers, and only that language', () => {
  registerLocale(da);
  assert.deepEqual(getRegisteredLocales(), ['da']);
  assert.equal(getName('US-CA', 'da'), 'Californien');
  assert.equal(getName('US-CA', 'it'), undefined);
});

test('codes are matched without regard to case or padding', () => {
  assert.equal(getName('us-ca', 'da'), 'Californien');
  assert.equal(getName(' US-CA ', 'da'), 'Californien');
});

test('a region tag falls back to its language', () => {
  assert.equal(getName('US-CA', 'da-DK'), 'Californien');
  assert.equal(getName('US-CA', 'da_DK'), 'Californien');
  assert.equal(getName('US-CA', 'DA'), 'Californien');
});

test('an unknown code or a code that is not a string gives undefined', () => {
  assert.equal(getName('XX-99', 'da'), undefined);
  assert.equal(getName('toString', 'da'), undefined);
  assert.equal(getName(undefined, 'da'), undefined);
});

test('"no" is answered by Bokmal', () => {
  registerLocale(nb);
  assert.equal(getName('NO-03', 'no'), 'Oslo');
});

test('getNames returns a copy, for all codes or for one country', () => {
  const all = getNames('da');
  assert.ok(Object.keys(all).length > 4000);
  assert.ok(Object.values(all).every((name) => typeof name === 'string'));
  all['US-CA'] = 'changed';
  assert.equal(getName('US-CA', 'da'), 'Californien');

  const danish = getNames('da', { country: 'dk' });
  assert.equal(danish['DK-84'], 'Hovedstaden');
  assert.ok(Object.keys(danish).every((code) => code.startsWith('DK-')));
});

test('registerLocale rejects anything that is not a names module', () => {
  assert.throws(() => registerLocale({ 'US-CA': 'California' }), TypeError);
  assert.throws(() => registerLocale(undefined), TypeError);
});

test('one registration gives both styles, and short is the default', () => {
  registerLocale(en);
  assert.equal(getName('IR-23', 'en'), 'Tehran');
  assert.equal(getName('IR-23', 'en', { style: 'short' }), 'Tehran');
  assert.equal(getName('IR-23', 'en', { style: 'full' }), 'Tehran Province');
  assert.deepEqual(getRegisteredLocales(), ['da', 'nb', 'en']);
});

test('the full style gives the short name where no longer form exists', () => {
  assert.equal(getName('US-CA', 'en', { style: 'full' }), 'California');
  assert.equal(getName('IR-23', 'da', { style: 'full' }), 'Teheran');
  assert.equal(getName('XX-99', 'en', { style: 'full' }), undefined);
});

test('getNames in the full style has the same codes as the short style', () => {
  const short = getNames('en', { country: 'IR' });
  const full = getNames('en', { country: 'IR', style: 'full' });
  assert.deepEqual(Object.keys(full), Object.keys(short));
  assert.equal(short['IR-23'], 'Tehran');
  assert.equal(full['IR-23'], 'Tehran Province');
});

test('the entry point and the language files import nothing, so no language loads unless it is asked for', () => {
  const names = fs.readdirSync(new URL('../names/', import.meta.url), { recursive: true });
  const files = ['src/index.js', ...names.filter((file) => file.endsWith('.js')).map((file) => `names/${file}`)];
  assert.ok(files.length > 300, `${files.length} files`);
  for (const file of files) {
    const source = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /^\s*import\s|\bimport\s*\(|\brequire\s*\(/m, file);
  }
});

test('a language file can be imported with its extension too', async () => {
  const withExtension = await import('i18n-iso-3166-2/names/da.js');
  assert.equal(withExtension.default, da);
});

test('the withdrawn codes are a separate import, with or without the extension', async () => {
  const { default: withdrawn } = await import('i18n-iso-3166-2/withdrawn');
  assert.equal((await import('i18n-iso-3166-2/withdrawn.js')).default, withdrawn);
  assert.equal(withdrawn['EG-HU'], '2011-04-15');
  assert.equal('US-CA' in withdrawn, false);
});

test('getNames leaves out the codes named in exclude', async () => {
  const { default: withdrawn } = await import('i18n-iso-3166-2/withdrawn');
  const all = getNames('en', { country: 'FR' });
  const current = getNames('en', { country: 'FR', exclude: withdrawn });
  const gone = Object.keys(all).filter((code) => code in withdrawn);
  assert.ok(gone.includes('FR-E'), 'FR-E is withdrawn');
  assert.deepEqual(Object.keys(current), Object.keys(all).filter((code) => !gone.includes(code)));
  assert.equal(current['FR-BRE'], all['FR-BRE']);
  assert.equal(getNames('en', { exclude: withdrawn })['FR-E'], undefined);
});

test('exclude takes a list or a set of codes too, in any case', () => {
  assert.equal('US-CA' in getNames('en', { country: 'US' }), true);
  assert.equal('US-CA' in getNames('en', { country: 'US', exclude: ['us-ca '] }), false);
  assert.equal('US-TX' in getNames('en', { country: 'US', exclude: new Set(['US-TX']) }), false);
  assert.equal('US-TX' in getNames('en', { country: 'US', exclude: [] }), true);
});

test('exclude rejects anything that is not a collection of codes', () => {
  assert.throws(() => getNames('en', { exclude: 'US-CA' }), TypeError);
  assert.throws(() => getNames('en', { exclude: null }), TypeError);
});

test('the entry point stays under 2 KB gzipped', () => {
  const size = zlib.gzipSync(fs.readFileSync(new URL('../src/index.js', import.meta.url)), { level: 9 }).length;
  assert.ok(size <= 2048, `${size} bytes`);
});
