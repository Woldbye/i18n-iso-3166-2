import { DEFAULT_LABEL, LEFT_OUT, RENAMED } from './config.mjs';
import { cleanLabel, fold, isUsable } from './naming.mjs';
import { resolveHolders } from './resolve.mjs';
import { indexEvidence, shortNames } from './short-names.mjs';
import { acceptedScripts } from './writing-systems.mjs';

const MIN_COUNTRY_CODES = 3;
const MIN_COUNTRY_SHARE = 0.5;
const ANY_SCRIPT = { has: () => true };

const countryOf = (code) => code.slice(0, 2);
const sorted = (map) => Object.fromEntries([...map].sort((a, b) => (a[0] < b[0] ? -1 : 1)));

function groupByCountry(codes) {
  const groups = new Map();
  for (const code of codes) {
    if (!groups.has(countryOf(code))) groups.set(countryOf(code), []);
    groups.get(countryOf(code)).push(code);
  }
  return groups;
}

// A language is worth a file when it names at least half of some country with three or more codes.
function clearsTheBar(named, countries) {
  return [...groupByCountry(named)].some(([country, codes]) => {
    const all = countries.get(country).length;
    return all >= MIN_COUNTRY_CODES && codes.length >= all * MIN_COUNTRY_SHARE;
  });
}

// The usable labels of one language as a map from code to cleaned label.
function labelsOf(labels, holders, scripts) {
  const found = new Map();
  for (const [code, { item }] of holders) {
    if (isUsable(labels?.[item], scripts)) found.set(code, cleanLabel(labels[item]));
  }
  return found;
}

function shortenCountry(codes, picked, shortOf) {
  const short = new Map(codes.map((code) => [code, shortOf(code)]));
  const fullNamesBehind = new Map();
  for (const code of codes) {
    const key = fold(short.get(code));
    if (!fullNamesBehind.has(key)) fullNamesBehind.set(key, new Set());
    fullNamesBehind.get(key).add(fold(picked.get(code).label));
  }
  const names = new Map();
  let collisions = 0;
  for (const code of codes) {
    const full = picked.get(code).label;
    const collides = short.get(code) !== full && fullNamesBehind.get(fold(short.get(code))).size > 1;
    if (collides) collisions += 1;
    names.set(code, collides ? full : short.get(code));
  }
  return { names, collisions };
}

function applyOverrides(names, fullNames, overrides, report) {
  for (const [code, override] of Object.entries(overrides)) {
    const generated = names.get(code);
    if (generated === undefined) report.staleOverrides.push({ code, why: 'code not built' });
    else if (override.replaces !== generated) report.staleOverrides.push({ code, why: `generated name is now "${generated}"` });
    else {
      names.set(code, override.name);
      if (override.full) fullNames.set(code, override.full);
    }
  }
}

function duplicateGroups(names, holders) {
  const groups = [];
  for (const [, codes] of groupByCountry(names.keys())) {
    const byName = new Map();
    for (const code of codes) {
      if (holders.get(code).status !== 'current') continue;
      const key = fold(names.get(code));
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push(code);
    }
    for (const group of byName.values()) {
      if (new Set(group.map((code) => holders.get(code).item)).size > 1) groups.push(group);
    }
  }
  return groups;
}

/* Turns the snapshot and the overrides into display names. Every language that clears the bar gets
   its own names: the language's labels, and the default label where the language has none and the
   script fits. Each code gets a short name, and the full name where the label says more.
   Pure: the same inputs always give the same output, and nothing is read from the network or the clock. */
export function buildNames(snapshot, overrides) {
  const { holders, report: resolution } = resolveHolders(snapshot.statements, overrides.items);
  const countries = groupByCountry(holders.keys());
  const evidence = indexEvidence(snapshot.labels);

  const scripts = {};
  const own = {};
  for (const language of Object.keys(snapshot.labels).sort()) {
    if (language === DEFAULT_LABEL || LEFT_OUT.includes(language)) continue;
    const accepted = acceptedScripts(language, Object.values(snapshot.labels[language]));
    const labels = labelsOf(snapshot.labels[language], holders, accepted);
    if (!clearsTheBar(labels.keys(), countries)) continue;
    scripts[language] = accepted;
    own[language] = labels;
  }
  const defaultLabels = labelsOf(snapshot.labels[DEFAULT_LABEL], holders, ANY_SCRIPT);

  const shortBySource = new Map();
  const shortFrom = (source, labels) => {
    if (!shortBySource.has(source)) {
      const places = [...labels].map(([code, label]) => ({ code, item: holders.get(code).item, label }));
      shortBySource.set(source, shortNames(source, places, evidence));
    }
    return shortBySource.get(source);
  };

  const names = {};
  const full = {};
  const languages = {};
  const named = new Set();
  for (const language of Object.keys(own)) {
    const file = RENAMED[language] ?? language;
    if (file in names) throw new Error(`Two languages would be written to names/${file}.js`);
    const picked = new Map([...own[language]].map(([code, label]) => [code, { label, source: language }]));
    for (const [code, label] of defaultLabels) {
      if (!picked.has(code) && isUsable(label, scripts[language])) picked.set(code, { label, source: DEFAULT_LABEL });
    }
    const shortOf = (code) => {
      const { label, source } = picked.get(code);
      return shortFrom(source, source === DEFAULT_LABEL ? defaultLabels : own[language]).get(code) ?? label;
    };

    const report = {
      names: picked.size,
      sources: { own: own[language].size, defaultLabel: picked.size - own[language].size },
      shortened: 0,
      keptLongToAvoidClash: 0,
      staleOverrides: [],
      duplicates: [],
    };
    const built = new Map();
    for (const [, codes] of groupByCountry(picked.keys())) {
      const { names: country, collisions } = shortenCountry(codes, picked, shortOf);
      report.keptLongToAvoidClash += collisions;
      for (const [code, name] of country) {
        if (name !== picked.get(code).label) report.shortened += 1;
        built.set(code, name);
      }
    }
    const fullNames = new Map([...picked].map(([code, { label }]) => [code, label]));
    applyOverrides(built, fullNames, overrides.names[file] ?? {}, report);
    for (const code of picked.keys()) if (fullNames.get(code) === built.get(code)) fullNames.delete(code);
    report.overrides = Object.keys(overrides.names[file] ?? {}).length - report.staleOverrides.length;
    report.duplicates = duplicateGroups(built, holders);
    report.fullNames = fullNames.size;

    for (const code of built.keys()) named.add(code);
    names[file] = sorted(built);
    full[file] = sorted(fullNames);
    languages[file] = report;
  }

  const order = (object) => Object.fromEntries(Object.keys(object).sort().map((key) => [key, object[key]]));
  const codes = [...holders.keys()];
  const withdrawn = codes.filter((code) => named.has(code) && holders.get(code).status === 'withdrawn').sort();
  return {
    names: order(names),
    full: order(full),
    withdrawn: Object.fromEntries(withdrawn.map((code) => [code, holders.get(code).end])),
    report: {
      snapshot: { fetchedAt: snapshot.meta.fetchedAt, statements: snapshot.statements.length },
      codes: {
        named: named.size,
        current: codes.filter((code) => named.has(code) && holders.get(code).status === 'current').length,
        withdrawn: withdrawn.length,
        unnamed: codes.filter((code) => !named.has(code)),
        skipped: resolution.skipped,
        ambiguous: resolution.ambiguous,
        stalePins: resolution.stalePins,
      },
      overridesWithoutLanguage: Object.keys(overrides.names).filter((file) => !(file in names)).sort(),
      languages: order(languages),
    },
  };
}
