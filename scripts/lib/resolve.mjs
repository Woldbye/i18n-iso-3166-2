import { CODE_PATTERN } from './config.mjs';

const itemNumber = (item) => Number(item.slice(1));
const byItem = (a, b) => itemNumber(a) - itemNumber(b);
const endOf = (statement) => (statement.end === 'unknown' ? '' : statement.end);

function currentItems(open) {
  const alive = open.filter((statement) => !statement.dissolved);
  const pool = alive.length ? alive : open;
  const preferred = pool.filter((statement) => statement.rank === 'preferred');
  return [...new Set((preferred.length ? preferred : pool).map((statement) => statement.item))].sort(byItem);
}

const lastEnd = (ended) => ended.reduce((max, statement) => (endOf(statement) > max ? endOf(statement) : max), '');

function lastItem(ended) {
  const latest = lastEnd(ended);
  return ended
    .filter((statement) => endOf(statement) === latest)
    .map((statement) => statement.item)
    .sort(byItem)[0];
}

/* Decides which Wikidata item each code names today. A reused code goes to its current holder, a
   withdrawn code keeps its last one, and a pin from data/overrides/items.json beats both. A withdrawn
   code also carries the day it ended, or null where the source has no date. */
export function resolveHolders(statements, pins = {}) {
  const byCode = new Map();
  for (const statement of statements) {
    if (!byCode.has(statement.code)) byCode.set(statement.code, []);
    byCode.get(statement.code).push(statement);
  }

  const holders = new Map();
  const report = { ambiguous: [], skipped: [], stalePins: [] };

  for (const code of [...byCode.keys()].sort()) {
    const valid = byCode.get(code).filter((statement) => statement.rank !== 'deprecated');
    if (!CODE_PATTERN.test(code)) {
      report.skipped.push({ code, reason: 'malformed' });
      continue;
    }
    if (!valid.length) {
      report.skipped.push({ code, reason: 'deprecated only' });
      continue;
    }
    const open = valid.filter((statement) => !statement.end);
    const status = open.length ? 'current' : 'withdrawn';
    const ended = open.length ? {} : { end: lastEnd(valid) || null };
    const pin = pins[code];
    if (pin) {
      if (!valid.some((statement) => statement.item === pin.item)) report.stalePins.push(code);
      holders.set(code, { item: pin.item, status, ...ended });
      continue;
    }
    if (!open.length) {
      holders.set(code, { item: lastItem(valid), status, ...ended });
      continue;
    }
    const items = currentItems(open);
    if (items.length > 1) report.ambiguous.push({ code, items, picked: items[0] });
    holders.set(code, { item: items[0], status });
  }

  for (const code of Object.keys(pins)) if (!byCode.has(code)) report.stalePins.push(code);
  return { holders, report };
}
