import fs from 'node:fs';
import { ROOT } from './lib/config.mjs';
import { buildNames } from './lib/build-names.mjs';
import {
  NAMES_TYPES,
  WITHDRAWN_TYPES,
  WITHDRAWN_TYPES_URL,
  WITHDRAWN_URL,
  committedLanguages,
  formatLanguageList,
  formatNamesModule,
  formatWithdrawnModule,
  namesModuleUrl,
  namesTypesUrl,
  readOverrides,
  readSnapshot,
} from './lib/io.mjs';

const REPORT_URL = new URL('data/build-report.json', ROOT);
const LANGUAGES_URL = new URL('LANGUAGES.md', ROOT);
const checkOnly = process.argv.includes('--check');
const allowRemovals = process.argv.includes('--allow-removals');

const { names, full, withdrawn, report } = buildNames(readSnapshot(), readOverrides());
const languages = Object.keys(names);

const files = new Map([
  [REPORT_URL, `${JSON.stringify(report, null, 2)}\n`],
  [LANGUAGES_URL, formatLanguageList(report)],
  [WITHDRAWN_URL, formatWithdrawnModule(withdrawn)],
  [WITHDRAWN_TYPES_URL, WITHDRAWN_TYPES],
]);
for (const language of languages) {
  files.set(namesModuleUrl(language), formatNamesModule(language, names[language], full[language]));
  files.set(namesTypesUrl(language), NAMES_TYPES);
}

const before = committedLanguages();
const goneLanguages = before.filter((language) => !(language in names));

async function goneCodes() {
  const now = new Set(languages.flatMap((language) => Object.keys(names[language])));
  const gone = new Set();
  for (const language of before) {
    const module = await import(`${namesModuleUrl(language).href}?before=${Date.now()}`);
    for (const code of Object.keys(module.default.names)) if (!now.has(code)) gone.add(code);
  }
  return [...gone].sort();
}

if (checkOnly) {
  const stale = [...files].filter(([url, content]) => !fs.existsSync(url) || fs.readFileSync(url, 'utf8') !== content).map(([url]) => url.pathname);
  stale.push(...goneLanguages.map((language) => `${namesModuleUrl(language).pathname} (no longer built)`));
  if (stale.length) {
    console.error(`Out of date, run "npm run build":\n${stale.slice(0, 20).map((path) => `  ${path}`).join('\n')}`);
    process.exit(1);
  }
  console.log('Built files match the snapshot and the overrides.');
} else {
  const codes = await goneCodes();
  if (codes.length && !allowRemovals) {
    console.error(`${codes.length} codes would have no name in any language (${codes.slice(0, 10).join(', ')}). No code may disappear.`);
    process.exit(1);
  }
  if (goneLanguages.length && !allowRemovals) {
    console.error(`${goneLanguages.length} languages would no longer be built (${goneLanguages.slice(0, 10).join(', ')}). No language may disappear.`);
    process.exit(1);
  }
  for (const language of goneLanguages) {
    fs.rmSync(namesModuleUrl(language));
    fs.rmSync(namesTypesUrl(language), { force: true });
  }
  for (const [url, content] of files) fs.writeFileSync(url, content);
  const shortened = languages.reduce((sum, language) => sum + report.languages[language].shortened, 0);
  const total = languages.reduce((sum, language) => sum + report.languages[language].names, 0);
  console.log(
    JSON.stringify(
      {
        codes: { ...report.codes, unnamed: report.codes.unnamed.length, skipped: report.codes.skipped.length, ambiguous: report.codes.ambiguous.length },
        languages: languages.length,
        names: total,
        shortened,
        removedLanguages: goneLanguages,
      },
      null,
      2,
    ),
  );
}
