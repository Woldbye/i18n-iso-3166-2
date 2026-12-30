import fs from 'node:fs';

export const ROOT = new URL('../../', import.meta.url);
export const SNAPSHOT_DIR = new URL('data/snapshot/', ROOT);
export const OVERRIDES_DIR = new URL('data/overrides/', ROOT);
export const NAMES_DIR = new URL('names/', ROOT);

export const DEFAULT_LABEL = 'mul';

/* Wikidata language codes that are not usable language tags: renamed for the file, or left out. */
export const RENAMED = { 'sr-ec': 'sr-cyrl', 'sr-el': 'sr-latn', 'cbk-zam': 'cbk' };
export const LEFT_OUT = ['map-bms', 'zh-min-nan'];

export const CODE_PATTERN = /^[A-Z]{2}-[A-Z0-9]{1,3}$/;

const { version } = JSON.parse(fs.readFileSync(new URL('package.json', ROOT), 'utf8'));

export const ENDPOINT = 'https://query.wikidata.org/sparql';
export const USER_AGENT = `i18n-iso-3166-2-build/${version} (https://github.com/Woldbye/i18n-iso-3166-2)`;
