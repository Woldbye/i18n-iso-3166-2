import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexEvidence, shortNames } from '../scripts/lib/short-names.mjs';

const CODES = { 'XX-A': 'Q1', 'XX-B': 'Q2', 'XX-C': 'Q3' };
const PLAIN = { Q1: 'Alfa', Q2: 'Beta', Q3: 'Gamma' };

function shortened(labels, language, codes = CODES) {
  const places = Object.entries(codes)
    .filter(([, item]) => labels[language][item])
    .map(([code, item]) => ({ code, item, label: labels[language][item] }));
  return Object.fromEntries(shortNames(language, places, indexEvidence(labels)));
}

test('a type word is dropped when two other languages use the rest as the whole name', () => {
  const labels = { en: { Q1: 'Alfa Province', Q2: 'Beta Province', Q3: 'Gamma Province' }, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'en'), { 'XX-A': 'Alfa', 'XX-B': 'Beta', 'XX-C': 'Gamma' });
});

test('one other language is not enough', () => {
  const labels = { en: { Q1: 'Alfa Province', Q2: 'Beta Province', Q3: 'Gamma Province' }, de: PLAIN };
  assert.deepEqual(shortened(labels, 'en'), {});
});

test('variants of one language count once, and never for their own language', () => {
  const english = { Q1: 'Alfa Province', Q2: 'Beta Province', Q3: 'Gamma Province' };
  assert.deepEqual(shortened({ en: english, de: PLAIN, 'de-ch': PLAIN, 'de-at': PLAIN }, 'en'), {});
  assert.deepEqual(shortened({ en: english, 'en-gb': PLAIN, 'en-ca': PLAIN, de: PLAIN }, 'en'), {});
});

test('the word has to be dropped on three places of the country', () => {
  const labels = { en: { Q1: 'Alfa City', Q2: 'Beta City', Q3: 'Gamma' }, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'en'), {});
});

test('three codes of one place are one place', () => {
  const labels = { en: { Q1: 'Alfa City' }, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'en', { 'XX-A': 'Q1', 'XX-B': 'Q1', 'XX-C': 'Q1' }), {});
});

test('places of another country do not count', () => {
  const labels = { en: { Q1: 'Alfa City', Q2: 'Beta City', Q3: 'Gamma City' }, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'en', { 'XX-A': 'Q1', 'XX-B': 'Q2', 'YY-C': 'Q3' }), {});
});

test('an inflected name stays, because no language uses what would be left', () => {
  const labels = { fi: { Q1: 'Alfan maakunta', Q2: 'Betan maakunta', Q3: 'Gamman maakunta' }, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'fi'), {});
});

test('a leading type word goes with its particle, elided or not', () => {
  const labels = { fr: { Q1: "province d'Alfa", Q2: 'province de Beta', Q3: 'province du Gamma' }, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'fr'), { 'XX-A': 'Alfa', 'XX-B': 'Beta', 'XX-C': 'Gamma' });
});

test('case, accents and hyphens do not matter when names are compared', () => {
  const labels = {
    en: { Q1: 'Alfa Nova County', Q2: 'Béta County', Q3: 'Gamma County' },
    de: { Q1: 'Alfa-Nova', Q2: 'Beta', Q3: 'GAMMA' },
    sv: { Q1: 'Alfa-Nova', Q2: 'Beta', Q3: 'Gamma' },
  };
  assert.deepEqual(shortened(labels, 'en'), { 'XX-A': 'Alfa Nova', 'XX-B': 'Béta', 'XX-C': 'Gamma' });
});

test('a bracketed lowercase disambiguator in another language is ignored', () => {
  const labels = {
    en: { Q1: 'Alfa Province', Q2: 'Beta Province', Q3: 'Gamma Province' },
    de: PLAIN,
    sv: { Q1: 'Alfa (provins)', Q2: 'Beta (provins)', Q3: 'Gamma (provins)' },
  };
  assert.deepEqual(shortened(labels, 'en'), { 'XX-A': 'Alfa', 'XX-B': 'Beta', 'XX-C': 'Gamma' });
});

test('of two possible short names, the one more languages use wins', () => {
  const labels = {
    en: { Q1: 'City Municipality of Alfa', Q2: 'City Municipality of Beta', Q3: 'City Municipality of Gamma' },
    de: PLAIN,
    sv: PLAIN,
    nl: PLAIN,
    pl: { Q1: 'Municipality of Alfa' },
    cs: { Q1: 'Municipality of Alfa' },
  };
  assert.equal(shortened(labels, 'en')['XX-A'], 'Alfa');
});

test('a one-word name has nothing to drop', () => {
  const labels = { en: PLAIN, de: PLAIN, sv: PLAIN };
  assert.deepEqual(shortened(labels, 'en'), {});
});

test('what is left must be a name: two characters with a letter', () => {
  const labels = {
    en: { Q1: 'Canton 10', Q2: 'Canton 11', Q3: 'Canton 12' },
    de: { Q1: '10', Q2: '11', Q3: '12' },
    sv: { Q1: '10', Q2: '11', Q3: '12' },
  };
  assert.deepEqual(shortened(labels, 'en'), {});
});

const FOUR = { ...CODES, 'XX-D': 'Q4' };
const OBLASTS = { Q1: 'Alfa Oblast', Q2: 'Beta Oblast', Q3: 'Gamma Oblast', Q4: 'Delta Oblast' };

test('where a wording was dropped on three places of a country, one other language is enough for the rest', () => {
  const labels = { en: OBLASTS, de: { ...PLAIN, Q4: 'Delta' }, sv: PLAIN };
  assert.equal(shortened(labels, 'en', FOUR)['XX-D'], 'Delta');
});

test('with no other language the name stays, so an inflected form cannot slip through', () => {
  const swedish = { Q1: 'Alfa län', Q2: 'Beta län', Q3: 'Gamma län', Q4: 'Deltas län' };
  const labels = { sv: swedish, de: { ...PLAIN, Q4: 'Delta' }, en: { ...PLAIN, Q4: 'Delta' } };
  assert.deepEqual(shortened(labels, 'sv', FOUR), { 'XX-A': 'Alfa', 'XX-B': 'Beta', 'XX-C': 'Gamma' });
});

test('one other language is not enough in a country where the wording was not dropped', () => {
  const labels = { en: OBLASTS, de: { ...PLAIN, Q4: 'Delta' }, sv: PLAIN };
  assert.equal('YY-D' in shortened(labels, 'en', { ...CODES, 'YY-D': 'Q4' }), false);
});

test('only the exact wording carries over', () => {
  const labels = { en: { ...OBLASTS, Q4: 'Delta Autonomous Oblast' }, de: { ...PLAIN, Q4: 'Delta' }, sv: PLAIN };
  assert.equal('XX-D' in shortened(labels, 'en', FOUR), false);
});

test('a type word joined to the name by a hyphen is dropped too', () => {
  const danish = { Q1: 'Alfa-provinsen', Q2: 'Beta-provinsen', Q3: 'Gamma-provinsen' };
  assert.deepEqual(shortened({ da: danish, de: PLAIN, sv: PLAIN }, 'da'), { 'XX-A': 'Alfa', 'XX-B': 'Beta', 'XX-C': 'Gamma' });
});
