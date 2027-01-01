# i18n-iso-3166-2

Localized display names for ISO 3166-2 subdivision codes: states, provinces, regions.

## Why

A subdivision code is not a permanent identifier. Iran renumbered almost all of its provinces in November 2020: `IR-23` was Hormozgan and is now Tehran. A table that is not regenerated keeps naming the old place, and four of five packages checked in December 2026 still do.

The names here are generated from [Wikidata](https://www.wikidata.org/) and can be regenerated whenever it changes, with a small reviewed override file for what rules cannot fix. [DATA.md](DATA.md) explains where every name comes from, how it is made and how to correct one.

## Usage

```sh
npm install i18n-iso-3166-2
```

It needs Node 22.12 or later, or any bundler. Each language is its own file, and nothing loads a language you did not import.

```js
import { registerLocales, getName } from 'i18n-iso-3166-2';
import da from 'i18n-iso-3166-2/names/da';
import en from 'i18n-iso-3166-2/names/en';

registerLocales([da, en]);

getName('IR-23', 'da'); // 'Teheran'
getName('US-CA', 'en'); // 'California'
getName('US-CA', 'da-DK'); // 'Californien', a region tag falls back to its language
getName('XX-99', 'da'); // undefined, so you decide what to show
```

### When a language has no name for a code

A language file holds only the names that language has. Danish has none for `ES-IB`, so the answer is `undefined` unless you name a fallback:

```js
registerLocales([en, da], { fallback: 'en' });

getName('ES-IB', 'da'); // 'Balearic Islands', taken from English
getName('DK-84', 'da'); // 'Hovedstaden', Danish has its own
```

A fallback is a language, a list tried in order, or a list per language with `default` for the rest. There is none unless you set one, and a fallback language has to be registered too:

```js
registerLocales([en, da, kl], { fallback: { kl: ['da', 'en'], default: 'en' } });
```

### Load a language on demand

```js
import { registerLocale } from 'i18n-iso-3166-2';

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

### Leave out withdrawn codes

A withdrawn code keeps its name, so a country that was reorganised comes back with its old codes next to the new ones. The withdrawn codes are a separate import, and `exclude` leaves them out:

```js
import { getNames } from 'i18n-iso-3166-2';
import withdrawn from 'i18n-iso-3166-2/withdrawn';

getNames('en', { country: 'FR' }); // { 'FR-BRE': 'Brittany', 'FR-E': 'Brittany', ... }
getNames('en', { country: 'FR', exclude: withdrawn }); // { 'FR-BRE': 'Brittany', ... }

withdrawn['FR-E']; // '2016-01-01', the day the code ended
'FR-BRE' in withdrawn; // false
```

A code in that list is withdrawn. A code that is not in it is usually current, but not always: [DATA.md](DATA.md#withdrawn-codes) says why.

### Short and full names

The default is the short name. The full name keeps the type word, and comes in the same file:

```js
getName('IR-23', 'en'); // 'Tehran'
getName('IR-23', 'en', { style: 'full' }); // 'Tehran Province'
getName('CH-ZH', 'en', { style: 'full' }); // 'Canton of Zurich'
getName('US-CA', 'en', { style: 'full' }); // 'California', there is no longer form

getNames('da', { country: 'DK', style: 'full' });
// { 'DK-81': 'Region Nordjylland', 'DK-82': 'Region Midtjylland', ... }
```

The full name is the name as it is labelled in the source, not an official name, and not every language has one for every code. [DATA.md](DATA.md#full-and-short-names) has the rules.

### Without the registry

A language file is plain data. A code holds its name, or a pair of the short and the full name where the two differ:

```js
import en from 'i18n-iso-3166-2/names/en';

en.names['US-CA']; // 'California'
en.names['IR-23']; // ['Tehran', 'Tehran Province']
```

### API

| Function | What it does |
|---|---|
| `registerLocales(list, options?)` | Makes languages available. Pass the default exports of `names/<language>`. `options.fallback` names the languages a name is taken from when a language has none |
| `registerLocale(data, options?)` | The same for one language |
| `getName(code, locale, options?)` | The name of a code, or `undefined`. `options.style` is `'short'` (default) or `'full'` |
| `getNames(locale, options?)` | Every name as `{ code: name }`. `options.country` limits it to one country, `options.exclude` leaves codes out, `options.style` works as above |
| `getRegisteredLocales()` | The languages registered so far |

Codes and language tags are matched without regard to case. A longer tag is shortened until a registered language answers, so `zh-Hant-TW` tries `zh-hant` and then `zh`, and `no` is answered by Norwegian Bokmål.

### What it costs

| | |
|---|---|
| Entry point | 1.7 KB gzipped, no dependencies |
| One language | At most 61 KB gzipped, and under 11 KB for half of them: the names the language has, short and full |
| The withdrawn codes | 1.4 KB gzipped, and only if you import them |
| The whole package | 5.1 MB to download and 18 MB on disk, for 369 languages |
| Module format | ES modules, with TypeScript types |
| Network calls at runtime | none |

## Supported languages

369 languages, listed with their coverage in [LANGUAGES.md](LANGUAGES.md). A language is its Wikidata language code in lowercase, so Brazilian Portuguese is `i18n-iso-3166-2/names/pt-br`.

A language is built when it names at least half of some country. That keeps the small ones in: Greenlandic has labels of its own for 109 codes, and they cover every municipality of Greenland. A file holds only what the language has itself, and you choose the [fallback](#when-a-language-has-no-name-for-a-code) for the rest.

| Language | Import | Codes named |
|---|---|---:|
| English | `i18n-iso-3166-2/names/en` | 99% |
| French | `i18n-iso-3166-2/names/fr` | 98% |
| German | `i18n-iso-3166-2/names/de` | 98% |
| Russian | `i18n-iso-3166-2/names/ru` | 97% |
| Italian | `i18n-iso-3166-2/names/it` | 96% |
| Chinese | `i18n-iso-3166-2/names/zh` | 96% |
| Spanish | `i18n-iso-3166-2/names/es` | 95% |
| Japanese | `i18n-iso-3166-2/names/ja` | 93% |
| Norwegian Bokmål | `i18n-iso-3166-2/names/nb` | 87% |
| Danish | `i18n-iso-3166-2/names/da` | 83% |

[DATA.md](DATA.md#which-languages-are-built) has the rule and what it leaves out.

## What a code resolves to

- **A current code** gives the place that holds it today. `IR-23` is Tehran.
- **A reused code** gives its current holder, not the place it named before.
- **A withdrawn code** keeps the name of its last holder, so stored data keeps resolving. `i18n-iso-3166-2/withdrawn` lists these codes.
- **An unknown code** gives `undefined`.

Every code has a name in some language, and English names all but one. The details are in [DATA.md](DATA.md).

Codes are read as ISO 3166-2. Codes that come from a GeoIP database differ from ISO in a few places, and [DATA.md](DATA.md#codes-from-a-geoip-database) says how to handle them.

## Licence

- **Code** is under the [MIT licence](LICENSE): everything except the two folders below.
- **Data** is dedicated to the public domain under [CC0 1.0](LICENSE-DATA): the folders `data/` and `names/`, and the list in `LANGUAGES.md`. The names are built from Wikidata, which is CC0 too, so the data stays as free as its source.
