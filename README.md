# i18n-iso-3166-2

Localized display names for ISO 3166-2 subdivision codes: states, provinces, regions. The sibling of [`i18n-iso-countries`](https://github.com/michaelwittig/node-i18n-iso-countries), one level down.

> **Status: design phase.** Nothing is published to npm yet. This README describes the problem and the direction. The architecture is being planned before any code is written.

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

## Direction

The details are being decided in the architecture plan. The intent:

- **Current.** Names are regenerated from open data on a schedule, so a renumbered country is a routine update and not a bug report years later.
- **Clear about history.** Stored data keeps the code it was given at the time, so withdrawn and reused codes get a defined answer.
- **Localized.** Many languages, with the names people expect to read: "Tehran", not "Tehran Province" or "Tehrān".
- **Generated, with a small human layer.** The bulk is generated, with [Wikidata](https://www.wikidata.org/) (CC0) as the leading candidate source. A small reviewed override file fixes what rules cannot.
- **Light.** One file per language, load only the languages you use, no network calls at runtime.

## A sketch, not an API

This shows the idea only. The real API comes out of the plan.

```js
import { registerLocale, getName } from 'i18n-iso-3166-2';
import da from 'i18n-iso-3166-2/langs/da.json';

registerLocale(da);

getName('IR-23', 'da'); // 'Teheran'
getName('US-CA', 'da'); // 'Californien'
```

## What the plan has to settle

1. Source of truth and storage for the generated names.
2. How updates are regenerated, reviewed, versioned and released.
3. Runtime shape: per-language files, ESM and CommonJS, types, size budget.
4. Code scope: current, withdrawn and reused codes, which levels, and the code dialects of GeoIP databases.
5. Naming policy: short or full names, capitalization, duplicates inside a country.
6. Languages at launch, minimum coverage and fallback order.
7. The override format and how to propose one.
8. Quality gates in CI.
9. Licences for code and data, and attribution for each source.

## Licence

Not chosen yet. The licences for code and data will be in place before the first release.

## Acknowledgements

- [`i18n-iso-countries`](https://github.com/michaelwittig/node-i18n-iso-countries), the model for the API ergonomics and the per-language files.
- [Wikidata](https://www.wikidata.org/), [Unicode CLDR](https://cldr.unicode.org/) and [Debian iso-codes](https://salsa.debian.org/iso-codes-team/iso-codes), the open data this work measures against and builds on.
