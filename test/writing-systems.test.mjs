import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acceptedScripts, scriptsOf } from '../scripts/lib/writing-systems.mjs';

const repeat = (label, times) => Object.fromEntries(Array.from({ length: times }, (_, at) => [`${label}${at}`, label]));

test('the scripts of a label are those of its letters', () => {
  assert.deepEqual([...scriptsOf('Tehran')], ['Latin']);
  assert.deepEqual([...scriptsOf('テヘラン州')].sort(), ['Han', 'Katakana']);
  assert.deepEqual([...scriptsOf('Тегеран')], ['Cyrillic']);
});

test('digits, punctuation and marks shared between scripts do not count', () => {
  assert.deepEqual([...scriptsOf('São-Paulo 2')], ['Latin']);
  assert.deepEqual([...scriptsOf('Gʻazni')], ['Latin']);
  assert.deepEqual([...scriptsOf('42')], []);
});

test('a language accepts the scripts that at least 5% of its labels use', () => {
  const labels = { ...repeat('Тегеран', 97), ...repeat('Tehran', 3) };
  assert.deepEqual([...acceptedScripts('ru', Object.values(labels))], ['Cyrillic']);
  const mixed = { ...repeat('Тегеран', 90), ...repeat('Tehran', 10) };
  assert.deepEqual([...acceptedScripts('sr', Object.values(mixed))].sort(), ['Cyrillic', 'Latin']);
});

test('Japanese accepts its three scripts however rare one of them is', () => {
  assert.deepEqual([...acceptedScripts('ja', ['テヘラン州'])].sort(), ['Han', 'Hiragana', 'Katakana']);
});
