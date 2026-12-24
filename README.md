# i18n-iso-3166-2

Localized display names for ISO 3166-2 subdivision codes: states, provinces, regions. The sibling of [`i18n-iso-countries`](https://github.com/michaelwittig/node-i18n-iso-countries), one level down.

> **Status: prototype.** Nothing is published to npm yet. The whole chain works for four languages (English, Danish, Italian, Norwegian Bokmål), and the names, the rules and the API can still change.

## The problem

You have a code such as `IR-23`, from a GeoIP lookup, an address form or stored analytics data, and you want to show its name in your user's language. That is harder than a lookup table.

### ISO reuses codes

A subdivision code is not a permanent identifier.

- Iran renumbered almost all of its provinces in November 2020. `IR-23` was Hormozgan and is now Tehran.
- On 2018-04-20 ISO deleted Morocco's 16 region codes and added 12 new regions coded `MA-01` to `MA-12`. Each of those codes now names a different place.

A table that is not regenerated keeps naming the old place, with full confidence.

### The usual sources lag

What five packages return for `IR-23`, checked on 2026-12-23:

| Package | Version | Weekly downloads | `IR-23` |
|---|---|---|---|
| `iso-3166-2` | 1.0.0 | 803,699 | Hormozgān (the pre-2020 meaning) |
| `country-region-data` | 4.1.0 | 457,769 | Hormozgān (the pre-2020 meaning) |
| `iso-3166` | 4.4.0 | 414,214 | Tehrān (current) |
| `localized-countries-states` | 2.0.0 | 15,152 | Hormozgan (the pre-2020 meaning) |
| `cldr-subdivisions-full` | 49.0.0 | 14,811 | Hormozgan (the pre-2020 meaning) |

Unicode CLDR is the usual home of localized names, but it handles subdivisions differently from countries. Its maintenance guide says an import of subdivision names "should only add values, never change what is there beforehand", so a reused code keeps its old name. CLDR 49 still calls `MA-11` Marrakesh-Tensift-El Haouz, a region that was dissolved in 2015. Today `MA-11` is Laâyoune-Sakia El Hamra.

### Translations are missing

`iso-3166` is current, but it gives one name per code in ISO's own romanization ("Tehrān"). `cldr-subdivisions-full` 49 has 5,425 English names, and three Danish and three Italian ones: England, Scotland and Wales.

## Usage

Each language is its own file. Nothing loads a language you did not import.

```js
import { registerLocale, getName } from 'i18n-iso-3166-2';
import da from 'i18n-iso-3166-2/names/da';
import en from 'i18n-iso-3166-2/names/en';

registerLocale(da);
registerLocale(en);

getName('IR-23', 'da'); // 'Teheran'
getName('US-CA', 'en'); // 'California'
getName('US-CA', 'da-DK'); // 'Californien', a region tag falls back to its language
getName('XX-99', 'da'); // undefined, so you choose the fallback
```

### Load a language on demand

```js
const loaders = {
  da: () => import('i18n-iso-3166-2/names/da'),
  en: () => import('i18n-iso-3166-2/names/en'),
};

export async function loadSubdivisionNames(locale) {
  const { default: names } = await loaders[locale]();
  registerLocale(names);
}
```

### All names of one country

For a dropdown or a search list:

```js
import { getNames } from 'i18n-iso-3166-2';

getNames('da', { country: 'DK' });
// { 'DK-81': 'Nordjylland', 'DK-82': 'Midtjylland', ... }
```

### Short and full names

The default is the short name. The full name keeps the type word, and lives in a second file per language that you load only if you want it:

```js
import { registerLocale, getName } from 'i18n-iso-3166-2';
import en from 'i18n-iso-3166-2/names/en';
import enFull from 'i18n-iso-3166-2/names/en/full';

registerLocale(en);
registerLocale(enFull);

getName('IR-23', 'en'); // 'Tehran'
getName('IR-23', 'en', { style: 'full' }); // 'Tehran Province'
getName('CH-ZH', 'en', { style: 'full' }); // 'Canton of Zurich'
getName('US-CA', 'en', { style: 'full' }); // 'California', there is no longer form
```

The full name is the name as it is labelled in the source, not an official name. Languages differ in how often the label carries a type word: `IR-23` is "Tehran Province" in English, "Provincia di Teheran" in Italian and plain "Teheran" in Danish, so the Danish full name equals the short one. Where no full name is registered, `{ style: 'full' }` gives the short name.

### Without the registry

A language file is plain data:

```js
import da from 'i18n-iso-3166-2/names/da';

da.names['IR-23']; // 'Teheran'
```

### API

| Function | What it does |
|---|---|
| `registerLocale(data)` | Makes a language available. Pass the default export of `names/<language>`, or of `names/<language>/full` to add the full names |
| `getName(code, locale, options?)` | The name of a code, or `undefined`. `options.style` is `'short'` (default) or `'full'` |
| `getNames(locale, options?)` | Every name as `{ code: name }`. `options.country` limits it to one country, `options.style` works as above |
| `getRegisteredLocales()` | The languages registered so far |

Codes are matched without regard to case. A region tag such as `da-DK` falls back to its language, and `no` is answered by Norwegian Bokmål.

### What it costs

| | |
|---|---|
| Entry point | 0.9 KB gzipped, no dependencies |
| One language, short names | about 50 KB gzipped, 5,615 codes |
| The same language's full names | 13 to 29 KB gzipped on top, only if imported |
| Module format | ES modules, with TypeScript types |
| Network calls at runtime | none |

## What a code resolves to

- **A current code** gives the place that holds it today. `IR-23` is Tehran.
- **A reused code** gives its current holder, not the place it named before.
- **A withdrawn code** keeps the name of its last holder, so stored data keeps resolving. 392 of the 5,615 codes are withdrawn.
- **An unknown code** gives `undefined`.

The short name drops the type word: "Tehran", not "Tehran Province". The type word stays where dropping it would leave a direction or an adjective ("Northern Province", "Flemish Region"), or would make two places in one country share a name ("Kyiv" and "Kyiv Oblast"). The full name is the label before that step.

Every language file holds every code. Where a language has no label of its own, the name falls back to the language-neutral label and then to English:

| Language | Names from its own labels | From the neutral label | From English |
|---|---|---|---|
| English | 5,573 | 41 | |
| Italian | 5,361 | 66 | 188 |
| Norwegian Bokmål | 4,821 | 89 | 704 |
| Danish | 4,552 | 118 | 944 |

## How the names are made

```
Wikidata  ->  data/snapshot  ->  names/<language>.js
               data/overrides  ->
```

1. `npm run fetch` reads the ISO 3166-2 code statements and the labels from [Wikidata](https://www.wikidata.org/) into `data/snapshot`, one fact per line.
2. `npm run build` turns the snapshot and the hand-kept files in `data/overrides` into `names/<language>.js` and `names/<language>/full.js`. The build reads no network and no clock, so the same inputs always give the same files.
3. `npm test` checks the result: reused codes carry their current meaning, every name is Latin script and at least two characters, no code disappears, the committed files match the build, and each language stays inside its size budget.

Everything is text in git, so a change to a name is a one-line diff that can be reviewed. [`data/README.md`](data/README.md) describes the files and how to propose an override.

## Not done yet

- More languages. Wikidata has labels for at least 80% of first-level codes in 39 languages.
- A scheduled run that regenerates the snapshot and opens a pull request.
- Telling the caller that a code is withdrawn, and what replaced it.
- Duplicate names that come straight from the source, such as a region and its province with the same label.
- The code dialects of GeoIP databases, which differ from ISO in places.
- A release on npm.

## Licence

Not chosen yet. The licences for code and data will be in place before the first release. The names are built from Wikidata, which is published under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## Acknowledgements

- [`i18n-iso-countries`](https://github.com/michaelwittig/node-i18n-iso-countries), the model for the API ergonomics and the per-language files.
- [Wikidata](https://www.wikidata.org/), [Unicode CLDR](https://cldr.unicode.org/) and [Debian iso-codes](https://salsa.debian.org/iso-codes-team/iso-codes), the open data this work measures against and builds on.
