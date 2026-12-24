import fs from 'node:fs';
import { LANGUAGES, ROOT } from './lib/config.mjs';
import { buildNames } from './lib/build-names.mjs';
import { formatNamesModule, formatNamesTypes, namesModuleUrl, namesTypesUrl, readOverrides, readSnapshot } from './lib/io.mjs';

const REPORT_URL = new URL('data/build-report.json', ROOT);
const checkOnly = process.argv.includes('--check');
const allowRemovals = process.argv.includes('--allow-removals');

const { names, full, report } = buildNames(readSnapshot(), readOverrides());

const files = new Map([[REPORT_URL, `${JSON.stringify(report, null, 2)}\n`]]);
for (const language of LANGUAGES) {
  files.set(namesModuleUrl(language), formatNamesModule(language, names[language]));
  files.set(namesTypesUrl(language), formatNamesTypes());
  files.set(namesModuleUrl(language, 'full'), formatNamesModule(language, full[language], 'full'));
  files.set(namesTypesUrl(language, 'full'), formatNamesTypes('full'));
}

async function committedCodes(language) {
  if (!fs.existsSync(namesModuleUrl(language))) return [];
  const module = await import(`${namesModuleUrl(language).href}?before=${Date.now()}`);
  return Object.keys(module.default.names);
}

if (checkOnly) {
  const stale = [...files].filter(([url, content]) => !fs.existsSync(url) || fs.readFileSync(url, 'utf8') !== content);
  if (stale.length) {
    console.error(`Out of date, run "npm run build":\n${stale.map(([url]) => `  ${url.pathname}`).join('\n')}`);
    process.exit(1);
  }
  console.log('Built files match the snapshot and the overrides.');
} else {
  for (const language of LANGUAGES) {
    const gone = (await committedCodes(language)).filter((code) => !(code in names[language]));
    if (gone.length && !allowRemovals) {
      console.error(`${language}: ${gone.length} codes would disappear (${gone.slice(0, 10).join(', ')}). No code may disappear.`);
      process.exit(1);
    }
  }
  for (const [url, content] of files) {
    fs.mkdirSync(new URL('./', url), { recursive: true });
    fs.writeFileSync(url, content);
  }
  const summary = Object.fromEntries(
    LANGUAGES.map((language) => [
      language,
      `${Object.keys(names[language]).length} names, ${report.languages[language].fullNames} with a full form, ` +
        `${report.languages[language].duplicates.length} duplicate groups`,
    ]),
  );
  console.log(JSON.stringify({ codes: { ...report.codes, unnamed: report.codes.unnamed.length, skipped: report.codes.skipped.length, ambiguous: report.codes.ambiguous.length }, ...summary }, null, 2));
}
