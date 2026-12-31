import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getName, getNames, getRegisteredLocales, registerLocale, registerLocales } from 'i18n-iso-3166-2';

const wide = (locale) => ({
  locale,
  names: { 'XX-A': 'Alfa', 'XX-B': 'Beta', 'XX-C': 'Gamma', 'XX-D': ['Delta', 'Delta Province'], 'YY-A': 'Other' },
});
const medium = (locale) => ({ locale, names: { 'XX-A': 'Alfa two', 'XX-B': 'Beta two' } });
const narrow = (locale) => ({ locale, names: { 'XX-A': 'Alfa one' } });

test('registerLocales makes every language in the list available', () => {
  registerLocales([wide('a1'), medium('a2')]);
  assert.deepEqual(getRegisteredLocales(), ['a1', 'a2']);
  assert.equal(getName('XX-B', 'a2'), 'Beta two');
});

test('without a fallback a name the language lacks is undefined', () => {
  assert.equal(getName('XX-C', 'a2'), undefined);
  assert.deepEqual(getNames('a2'), { 'XX-A': 'Alfa two', 'XX-B': 'Beta two' });
});

test('a fallback language fills the names a language lacks, and its own names win', () => {
  registerLocales([wide('b1'), medium('b2')], { fallback: 'b1' });
  assert.equal(getName('XX-C', 'b2'), 'Gamma');
  assert.equal(getName('XX-A', 'b2'), 'Alfa two');
  assert.equal(getName('XX-A', 'b1'), 'Alfa');
  assert.equal(getName('ZZ-9', 'b2'), undefined);
});

test('a list of fallbacks is tried in order', () => {
  registerLocales([wide('c1'), medium('c2'), narrow('c3')], { fallback: ['c2', 'c1'] });
  assert.equal(getName('XX-A', 'c3'), 'Alfa one');
  assert.equal(getName('XX-B', 'c3'), 'Beta two');
  assert.equal(getName('XX-C', 'c3'), 'Gamma');
});

test('a fallback can be set per language, with a default for the rest', () => {
  registerLocales([wide('d1'), medium('d2'), narrow('d3')], { fallback: { D3: ['d2', 'd1'], default: 'd1' } });
  assert.equal(getName('XX-B', 'd3'), 'Beta two');
  assert.equal(getName('XX-C', 'd2'), 'Gamma');
});

test('the style carries into the fallback language', () => {
  assert.equal(getName('XX-D', 'b2'), 'Delta');
  assert.equal(getName('XX-D', 'b2', { style: 'full' }), 'Delta Province');
});

test('getNames adds the names of the fallback languages', () => {
  assert.deepEqual(getNames('c3', { country: 'XX' }), { 'XX-A': 'Alfa one', 'XX-B': 'Beta two', 'XX-C': 'Gamma', 'XX-D': 'Delta' });
  assert.equal(getNames('c3', { country: 'XX', style: 'full' })['XX-D'], 'Delta Province');
  assert.equal(Object.keys(getNames('c3')).length, 5);
});

test('a region tag uses the fallback of its language', () => {
  assert.equal(getName('XX-C', 'b2-XX'), 'Gamma');
});

test('a fallback language that is not registered is skipped until it is', () => {
  registerLocales([medium('e2')], { fallback: ['e0', 'e1'] });
  assert.equal(getName('XX-C', 'e2'), undefined);
  registerLocale(wide('e1'));
  assert.equal(getName('XX-C', 'e2'), 'Gamma');
});

test('registerLocale takes the same option for one language', () => {
  registerLocale(wide('f1'));
  registerLocale(narrow('f3'), { fallback: 'f1' });
  assert.equal(getName('XX-B', 'f3'), 'Beta');
});

test('registering a language again replaces its fallback', () => {
  registerLocale(narrow('f3'));
  assert.equal(getName('XX-B', 'f3'), undefined);
});

test('registerLocales rejects anything but a list of names modules and a fallback of language tags', () => {
  assert.throws(() => registerLocales(wide('g1')), TypeError);
  assert.throws(() => registerLocales([{ 'XX-A': 'Alfa' }]), TypeError);
  assert.throws(() => registerLocales([wide('g1')], { fallback: 5 }), TypeError);
  assert.throws(() => registerLocales([wide('g1')], { fallback: { default: [5] } }), TypeError);
  assert.equal(getRegisteredLocales().includes('g1'), false);
});

test('a longer tag is shortened one part at a time until a registered language answers', () => {
  registerLocales([narrow('h1-hant'), medium('h1')]);
  assert.equal(getName('XX-A', 'h1-Hant-TW'), 'Alfa one');
  assert.equal(getName('XX-A', 'h1-Hans-CN'), 'Alfa two');
});
