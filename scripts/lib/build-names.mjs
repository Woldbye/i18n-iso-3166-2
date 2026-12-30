import { DEFAULT_LABEL, LANGUAGES, LAST_RESORT } from './config.mjs';
import { cleanLabel, fold, isUsable } from './naming.mjs';
import { resolveHolders } from './resolve.mjs';
import { indexEvidence, shortNames } from './short-names.mjs';

const fallbackOrder = (language) => [
  ...new Set([language, DEFAULT_LABEL, LAST_RESORT, ...LANGUAGES]),
];

function pickLabel(labels, item, language) {
  for (const source of fallbackOrder(language)) {
    const label = labels[source]?.[item];
    if (isUsable(label)) return { label: cleanLabel(label), source };
  }
  return undefined;
}

function groupByCountry(codes) {
  const groups = new Map();
  for (const code of codes) {
    const country = code.slice(0, 2);
    if (!groups.has(country)) groups.set(country, []);
    groups.get(country).push(code);
  }
  return groups;
}

// A label is shortened by the language it is written in, which for a borrowed label is not the file's own.
function shortener(labels, holders, named) {
  const evidence = indexEvidence(labels);
  const bySource = new Map();
  return ({ label, source }, code) => {
    if (!bySource.has(source)) {
      const places = [];
      for (const place of named) {
        const { item } = holders.get(place);
        if (isUsable(labels[source][item])) places.push({ code: place, item, label: cleanLabel(labels[source][item]) });
      }
      bySource.set(source, shortNames(source, places, evidence));
    }
    return bySource.get(source).get(code) ?? label;
  };
}

function shortenCountry(codes, picked, shorten) {
  const short = new Map(codes.map((code) => [code, shorten(picked.get(code), code)]));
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

const sorted = (map) => Object.fromEntries([...map].sort((a, b) => (a[0] < b[0] ? -1 : 1)));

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

/* Turns the snapshot and the overrides into display names: a short name for every code, and the full
   name where the label says more than the short one. Pure: the same inputs always give the same
   output, and nothing is read from the network or the clock. */
export function buildNames(snapshot, overrides) {
  const { holders, report: resolution } = resolveHolders(snapshot.statements, overrides.items);
  const named = [...holders.keys()].filter((code) =>
    LANGUAGES.every((language) => pickLabel(snapshot.labels, holders.get(code).item, language)),
  );
  const namedSet = new Set(named);
  const unnamed = [...holders.keys()].filter((code) => !namedSet.has(code));

  const shorten = shortener(snapshot.labels, holders, named);
  const names = {};
  const full = {};
  const languages = {};
  for (const language of LANGUAGES) {
    const picked = new Map(named.map((code) => [code, pickLabel(snapshot.labels, holders.get(code).item, language)]));
    const report = { sources: {}, shortened: 0, keptLongToAvoidClash: 0, staleOverrides: [], duplicates: [] };
    for (const { source } of picked.values()) report.sources[source] = (report.sources[source] ?? 0) + 1;

    const built = new Map();
    for (const [, codes] of groupByCountry(named)) {
      const { names: country, collisions } = shortenCountry(codes, picked, shorten);
      report.keptLongToAvoidClash += collisions;
      for (const [code, name] of country) {
        if (name !== picked.get(code).label) report.shortened += 1;
        built.set(code, name);
      }
    }
    const fullNames = new Map(named.map((code) => [code, picked.get(code).label]));
    applyOverrides(built, fullNames, overrides.names[language] ?? {}, report);
    for (const code of named) if (fullNames.get(code) === built.get(code)) fullNames.delete(code);
    report.overrides = Object.keys(overrides.names[language] ?? {}).length - report.staleOverrides.length;
    report.duplicates = duplicateGroups(built, holders);
    report.fullNames = fullNames.size;

    names[language] = sorted(built);
    full[language] = sorted(fullNames);
    languages[language] = report;
  }

  return {
    names,
    full,
    report: {
      snapshot: { fetchedAt: snapshot.meta.fetchedAt, statements: snapshot.statements.length },
      codes: {
        named: named.length,
        current: named.filter((code) => holders.get(code).status === 'current').length,
        withdrawn: named.filter((code) => holders.get(code).status === 'withdrawn').length,
        unnamed,
        skipped: resolution.skipped,
        ambiguous: resolution.ambiguous,
        stalePins: resolution.stalePins,
      },
      languages,
    },
  };
}
