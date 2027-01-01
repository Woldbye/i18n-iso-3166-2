import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveHolders } from '../scripts/lib/resolve.mjs';

const statement = (code, item, extra = {}) => ({ code, item, rank: 'normal', ...extra });

test('a reused code goes to its current holder', () => {
  const { holders } = resolveHolders([
    statement('IR-23', 'Q1', { end: '2020-11-24' }),
    statement('IR-23', 'Q2'),
  ]);
  assert.deepEqual(holders.get('IR-23'), { item: 'Q2', status: 'current' });
});

test('a withdrawn code keeps its last holder', () => {
  const { holders } = resolveHolders([
    statement('MA-13', 'Q1', { end: '2010-01-01' }),
    statement('MA-13', 'Q2', { end: '2018-04-20' }),
    statement('MA-13', 'Q3', { end: 'unknown' }),
  ]);
  assert.deepEqual(holders.get('MA-13'), { item: 'Q2', status: 'withdrawn', end: '2018-04-20' });
});

test('a withdrawn code carries the day it ended, or nothing where the source has no date', () => {
  const { holders } = resolveHolders(
    [
      statement('AA-01', 'Q1', { end: '2011-04-15' }),
      statement('AA-02', 'Q2', { end: 'unknown' }),
      statement('AA-03', 'Q3', { end: '2015-01-01' }),
      statement('AA-03', 'Q4', { end: '2020-06-30' }),
      statement('AA-04', 'Q5'),
    ],
    { 'AA-03': { item: 'Q3' } },
  );
  assert.equal(holders.get('AA-01').end, '2011-04-15');
  assert.equal(holders.get('AA-02').end, null);
  assert.deepEqual(holders.get('AA-03'), { item: 'Q3', status: 'withdrawn', end: '2020-06-30' });
  assert.equal('end' in holders.get('AA-04'), false);
});

test('deprecated statements are ignored, and a code with nothing else is skipped', () => {
  const { holders, report } = resolveHolders([
    statement('GB-LND', 'Q84', { rank: 'deprecated' }),
    statement('GB-LND', 'Q23311'),
    statement('GB-ATA', 'Q5', { rank: 'deprecated' }),
  ]);
  assert.equal(holders.get('GB-LND').item, 'Q23311');
  assert.equal(holders.has('GB-ATA'), false);
  assert.deepEqual(report.skipped, [{ code: 'GB-ATA', reason: 'deprecated only' }]);
});

test('a preferred statement and a living item win over the alternatives', () => {
  const { holders, report } = resolveHolders([
    statement('AA-01', 'Q1'),
    statement('AA-01', 'Q2', { rank: 'preferred' }),
    statement('AA-02', 'Q3', { dissolved: '1999-01-01' }),
    statement('AA-02', 'Q4'),
  ]);
  assert.equal(holders.get('AA-01').item, 'Q2');
  assert.equal(holders.get('AA-02').item, 'Q4');
  assert.deepEqual(report.ambiguous, []);
});

test('two current holders are reported, and a pin settles them', () => {
  const statements = [statement('TV-NIT', 'Q20'), statement('TV-NIT', 'Q3')];
  const unpinned = resolveHolders(statements);
  assert.deepEqual(unpinned.report.ambiguous, [{ code: 'TV-NIT', items: ['Q3', 'Q20'], picked: 'Q3' }]);

  const pinned = resolveHolders(statements, { 'TV-NIT': { item: 'Q20' } });
  assert.equal(pinned.holders.get('TV-NIT').item, 'Q20');
  assert.deepEqual(pinned.report.ambiguous, []);
});

test('a pin that no longer matches the data is reported as stale', () => {
  const { report } = resolveHolders([statement('TV-NIT', 'Q3')], {
    'TV-NIT': { item: 'Q99' },
    'ZZ-01': { item: 'Q1' },
  });
  assert.deepEqual(report.stalePins, ['TV-NIT', 'ZZ-01']);
});

test('a malformed code is skipped', () => {
  const { holders, report } = resolveHolders([statement('us-ca', 'Q99')]);
  assert.equal(holders.size, 0);
  assert.deepEqual(report.skipped, [{ code: 'us-ca', reason: 'malformed' }]);
});
