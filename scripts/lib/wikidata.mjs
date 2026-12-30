import { ENDPOINT, USER_AGENT } from './config.mjs';

const PAUSE_MS = 2000;
const RETRY_AFTER_MS = 15000;
const TIMEOUT_MS = 90000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function attempt(query) {
  const response = await fetch(`${ENDPOINT}?query=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/sparql-results+json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  // The service can answer 200 with a body cut off mid-stream, so a response counts only once it parses.
  return JSON.parse(body).results.bindings;
}

/* Runs one SPARQL query against Wikidata. Retries once, then throws so the whole fetch stops. */
export async function runQuery(name, query) {
  for (const last of [false, true]) {
    const started = performance.now();
    try {
      const rows = await attempt(query);
      console.log(`${name}: ${rows.length} rows in ${((performance.now() - started) / 1000).toFixed(1)}s`);
      await sleep(PAUSE_MS);
      return rows;
    } catch (error) {
      console.log(`${name}: failed (${error.message})`);
      if (last) throw new Error(`Wikidata query "${name}" failed twice, stopping`);
      await sleep(RETRY_AFTER_MS);
    }
  }
}

/* Reads one variable of a result row. Wikidata marks "unknown value" with a blank node. */
export function valueOf(row, key) {
  const binding = row[key];
  if (!binding) return undefined;
  return binding.type === 'bnode' ? 'unknown' : binding.value;
}

/* Reads the language tag of a label in a result row. */
export const languageOf = (row, key) => row[key]?.['xml:lang'];

export const itemId = (uri) => uri.slice(uri.lastIndexOf('/') + 1);
