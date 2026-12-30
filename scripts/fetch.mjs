import fs from 'node:fs';
import { CODE_PATTERN, ENDPOINT, SNAPSHOT_DIR } from './lib/config.mjs';
import { formatList, formatMap, sortByItem } from './lib/io.mjs';
import { itemId, languageOf, runQuery, valueOf } from './lib/wikidata.mjs';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const LABELS_DIR = new URL('labels/', SNAPSHOT_DIR);
const LANGUAGE_CODE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const MIN_STATEMENTS = 5000;
const MIN_LANGUAGES = 400;
const MIN_LABELS = { en: 5000, da: 4000, it: 4500, nb: 4000, mul: 500 };

const STATEMENTS_QUERY = `SELECT ?item ?code ?rank ?start ?end ?dissolved WHERE {
  ?item p:P300 ?st .
  ?st ps:P300 ?code ; wikibase:rank ?rank .
  OPTIONAL { ?st pq:P580 ?start }
  OPTIONAL { ?st pq:P582 ?end }
  OPTIONAL { ?item wdt:P576 ?dissolved }
}`;

const labelsQuery = (letter) => `SELECT ?item ?label WHERE {
  ?item p:P300 ?st .
  ?st ps:P300 ?code .
  FILTER(STRSTARTS(?code, "${letter}"))
  ?item rdfs:label ?label .
}`;

const day = (value) => (value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : value);
const rankOf = (uri) => uri.slice(uri.lastIndexOf('#') + 1).replace('Rank', '').toLowerCase();

function toStatements(rows) {
  const byKey = new Map();
  for (const row of rows) {
    const statement = {
      code: valueOf(row, 'code'),
      item: itemId(valueOf(row, 'item')),
      rank: rankOf(valueOf(row, 'rank')),
      start: day(valueOf(row, 'start')),
      end: day(valueOf(row, 'end')),
      dissolved: day(valueOf(row, 'dissolved')),
    };
    const key = [statement.code, statement.item, statement.rank, statement.start, statement.end].join('|');
    const known = byKey.get(key);
    if (!known || (statement.dissolved ?? '') < (known.dissolved ?? '')) byKey.set(key, statement);
  }
  return [...byKey.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, statement]) => statement);
}

const statements = toStatements(await runQuery('statements', STATEMENTS_QUERY));
if (statements.length < MIN_STATEMENTS) throw new Error(`Only ${statements.length} statements, expected ${MIN_STATEMENTS}+`);

const labels = new Map();
for (const letter of LETTERS) {
  for (const row of await runQuery(`labels ${letter}`, labelsQuery(letter))) {
    const language = languageOf(row, 'label');
    if (!LANGUAGE_CODE.test(language)) throw new Error(`Unexpected language code "${language}"`);
    if (!labels.has(language)) labels.set(language, new Map());
    labels.get(language).set(itemId(valueOf(row, 'item')), valueOf(row, 'label'));
  }
}
if (labels.size < MIN_LANGUAGES) throw new Error(`Only ${labels.size} languages, expected ${MIN_LANGUAGES}+`);
for (const [language, expected] of Object.entries(MIN_LABELS)) {
  const found = labels.get(language)?.size ?? 0;
  if (found < expected) throw new Error(`Only ${found} ${language} labels, expected ${expected}+`);
}
const languages = [...labels.keys()].sort();

fs.mkdirSync(LABELS_DIR, { recursive: true });
fs.writeFileSync(new URL('statements.json', SNAPSHOT_DIR), formatList(statements));
for (const file of fs.readdirSync(LABELS_DIR)) {
  if (!labels.has(file.replace(/\.json$/, ''))) fs.rmSync(new URL(file, LABELS_DIR));
}
for (const language of languages) {
  fs.writeFileSync(new URL(`${language}.json`, LABELS_DIR), formatMap(sortByItem(labels.get(language))));
}
const meta = {
  source: 'Wikidata',
  licence: 'CC0-1.0',
  endpoint: ENDPOINT,
  fetchedAt: new Date().toISOString(),
  statements: statements.length,
  codes: new Set(statements.map((statement) => statement.code)).size,
  wellFormedCodes: new Set(statements.map((statement) => statement.code).filter((code) => CODE_PATTERN.test(code))).size,
  items: new Set(statements.map((statement) => statement.item)).size,
  languages: languages.length,
  labels: languages.reduce((sum, language) => sum + labels.get(language).size, 0),
};
fs.writeFileSync(new URL('meta.json', SNAPSHOT_DIR), `${JSON.stringify(meta, null, 2)}\n`);
console.log(JSON.stringify(meta));
