# The data

Every name in this package is generated. This file says where the names come from, which rules turn the source into a display name, how a wrong name gets fixed, and how the data is kept current.

The figures below describe the snapshot of 2026-12-30. [`data/build-report.json`](data/build-report.json) always has the current ones.

| | |
|---|---|
| Source | [Wikidata](https://www.wikidata.org/), published under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Codes named | 5,615: 5,223 current and 392 withdrawn |
| Languages | English, Danish, Italian, Norwegian Bokmål |
| Hand-kept corrections | 2 item pins and 6 name overrides |

## Source

Wikidata is the only source. Nothing from Unicode CLDR, Debian iso-codes, GeoNames or any GeoIP database is in this repository.

Two things are read from it:

- **Which place holds which code.** Every statement of the ISO 3166-2 code property ([P300](https://www.wikidata.org/wiki/Property:P300)), with its rank and its start and end dates, and the date the place was dissolved where there is one. The end date is what makes a reused code solvable: the statement that gave `IR-23` to Hormozgan has ended, the one that gives it to Tehran has not.
- **What the place is called.** The label of each of those places in every language Wikidata has one in: 377,800 labels in 490 languages, counting the language-neutral default label (`mul`). Only four languages are built so far, and the snapshot keeps the rest for the ones to come.

### Why not the usual sources

What five packages return for `IR-23`, which was Hormozgan until November 2020 and has been Tehran since. Checked on 2026-12-23:

| Package | Version | Weekly downloads | `IR-23` |
|---|---|---|---|
| `iso-3166-2` | 1.0.0 | 803,699 | Hormozgān (the old meaning) |
| `country-region-data` | 4.1.0 | 457,769 | Hormozgān (the old meaning) |
| `iso-3166` | 4.4.0 | 414,214 | Tehrān (current) |
| `localized-countries-states` | 2.0.0 | 15,152 | Hormozgan (the old meaning) |
| `cldr-subdivisions-full` | 49.0.0 | 14,811 | Hormozgan (the old meaning) |

- **Unicode CLDR does not correct a reused code.** Its maintenance guide says an import of subdivision names "should only add values, never change what is there beforehand". CLDR 49 still calls `MA-11` Marrakesh-Tensift-El Haouz, a region dissolved in 2015. Today `MA-11` is Laâyoune-Sakia El Hamra.
- **Translations are thin.** `cldr-subdivisions-full` 49 has 5,425 English names, and three Danish and three Italian ones: England, Scotland and Wales.
- **The current list has one spelling.** `iso-3166` is current, but gives one name per code in ISO's own romanization ("Tehrān").

## From Wikidata to a name

```
Wikidata  ->  data/snapshot   ->  names/<language>.js
              data/overrides  ->
```

| Step | Command | Reads | Writes |
|---|---|---|---|
| Fetch | `npm run fetch` | Wikidata's query service | `data/snapshot/` |
| Build | `npm run build` | `data/snapshot/`, `data/overrides/` | `names/<language>.js`, `data/build-report.json` |
| Check | `npm test` | all of the above | nothing |

The build reads no network and no clock, so the same snapshot and overrides always give the same files. Everything is text with one fact per line, so a changed name is a one-line diff.

| File | Holds |
|---|---|
| `data/snapshot/statements.json` | One line per code statement: the code, the Wikidata item, the rank, and the dates |
| `data/snapshot/labels/<language>.json` | The label of each item in one language, one file per language. `mul` is the default label |
| `data/snapshot/meta.json` | When and from where the snapshot was fetched, and its row counts |
| `data/overrides/` | The hand-kept corrections, described below |
| `data/build-report.json` | Counts and lists for review, rewritten by every build |
| `names/<language>.js` | The result. Generated, never edited by hand |

## Which place a code names

1. Statements that Wikidata ranks as deprecated are ignored.
2. A statement with no end date is a current holder. Where a code has several, a place that still exists beats a dissolved one, and a preferred statement beats a normal one.
3. If two current holders remain, the build reports the code as ambiguous and the tests fail until an override pins it to one item. Two codes are pinned today: `PE-CAL` and `TV-NIT`.
4. A code with no current holder is withdrawn. It keeps the place whose statement ended last, so data stored under the old code still resolves.

A reused code therefore gives its current holder: `IR-23` is Tehran.

Left out: 12 codes that Wikidata only has deprecated statements for (`GB-ATA`, `GB-BMG`, `GB-BNF`, `GB-CNW`, `GB-CRD`, `GB-CTL`, `GB-FFL`, `GB-FYN`, `GB-MTU`, `GB-WRC`, `PS-GZZ`, `PS-WBK`).

## Which name a place gets

Every language file names every code. For each code the build takes the first usable label in this order: the language itself, the default label, English, then any other language built. A label is usable when it is at least two characters of Latin script, which rules out junk such as a one-letter label or a Chinese label in the Danish slot.

| Language | From its own labels | From the default label | From English |
|---|---:|---:|---:|
| English | 5,573 | 41 | |
| Italian | 5,362 | 65 | 188 |
| Norwegian Bokmål | 4,821 | 89 | 704 |
| Danish | 4,555 | 117 | 942 |

The label is then cleaned: whitespace is collapsed, a typographic dash becomes a plain hyphen, a lowercase disambiguator in brackets is dropped ("Kinshasa (commune)"), and the first letter is capitalised.

### Full and short names

The cleaned label is the **full name**: "Tehran Province". It is the name as labelled, not an official name, and languages differ in how often their label carries a type word.

The **short name** drops the type word: "Tehran". The rules are per language and live in [`scripts/lib/naming.mjs`](scripts/lib/naming.mjs). The type word stays when:

- what is left would be a direction, an adjective or a number: "Northern Province", "Flemish Region", "Canton 10";
- dropping it would give two different places in one country the same name: "Kyiv" and "Kyiv Oblast".

Many Danish and Norwegian labels are English text, so those two languages apply the English rules after their own.

| Language | Names with a type word dropped | Kept long to avoid a clash | Codes with a full name that differs |
|---|---:|---:|---:|
| English | 3,207 | 148 | 3,206 |
| Italian | 2,784 | 144 | 2,783 |
| Danish | 2,088 | 85 | 2,087 |
| Norwegian Bokmål | 1,350 | 48 | 1,349 |

Only English has an independent list to measure against. Of the 5,314 codes that Unicode CLDR also names in English, 32% of the labels equal CLDR's name as they are, and 85% do after shortening.

## Overrides

The hand-kept layer, in `data/overrides/`. It is meant to stay small.

`items.json` pins a code to one Wikidata item, which fixes every language at once:

```json
{
  "TV-NIT": {
    "item": "Q475219",
    "reason": "Two items hold this code. The island is the subdivision, the other item is its council."
  }
}
```

`names/<language>.json` replaces one generated name in one language:

```json
{
  "IT-SP": {
    "name": "La Spezia",
    "replaces": "Spezia",
    "reason": "The article is part of the name. The label reads \"provincia della Spezia\"."
  }
}
```

- `name` sets the short name. An optional `full` sets the full name as well, for when the label itself is wrong.
- `replaces` is the name the build produced when the override was written. When the build starts producing something else, the override is reported as stale and the tests fail, so nobody keeps an override for a problem that is gone.
- `reason` says why a rule could not do it.

## Fixing a wrong name

1. **The label on Wikidata is wrong.** Fix it there. Every language and every other user of Wikidata gets the fix, and the next snapshot picks it up.
2. **Wikidata is right and the rule gets it wrong.** Add an override with a reason, run `npm run build` and `npm test`, and open a pull request. If many names fail the same way, change the rule in `scripts/lib/naming.mjs` instead.

If you cannot fix it yourself, or cannot tell which of the two it is, [report the wrong name](https://github.com/Woldbye/i18n-iso-3166-2/issues/new?template=wrong-name.yml).

## Checks

`npm test` fails when:

- a reused code does not carry its current meaning (`IR-23`, `MA-11` and others are pinned in the tests);
- the committed names are not exactly what the snapshot and the overrides build;
- the languages do not all name the same codes;
- a name is shorter than two characters, is not Latin script, starts with a lowercase letter or contains a typographic dash;
- a code is ambiguous, or an override or a pin has gone stale;
- duplicate names inside a country grow beyond the number known today;
- a language file exceeds 65 KB gzipped.

`npm run build` also refuses to write when a code that is in the committed files would disappear.

## Keeping it current

Today the update is run by hand: `npm run fetch`, `npm run build`, `npm test`, then a review of the diff in `names/` and `data/build-report.json`. A scheduled run that does this and opens a pull request is planned, not built.

The fetch sends one query at a time with a pause between them, names this repository in its `User-Agent`, accepts a response only once it parses, and stops at the second failure of a query instead of retrying.

## Codes from a GeoIP database

This package follows ISO 3166-2. A GeoIP database tags its results with codes that look like ISO 3166-2 but come from the vendor's own list, and the two differ in three ways:

- **Codes ISO never defined.** Some databases subdivide territories that have no ISO subdivisions. `getName` gives `undefined` for these.
- **Codes ISO has withdrawn.** These still resolve, because a withdrawn code keeps the name of its last holder.
- **A code used for a different place.** `getName` gives the name ISO attaches to the code. That is then the wrong place, and nothing signals it.

No mapping for any database ships with this package, and the differences vary by vendor and by release. If your codes come from a GeoIP database, map the ones that differ before you call `getName`:

```js
// Your database's code on the left, the ISO code of the same place on the right.
const corrections = { 'XX-01': 'XX-02' };

getName(corrections[code] ?? code, 'da') ?? code;
```

## Known limits

- **Duplicate names inside a country.** A region and its province sometimes share a label: 3 groups in English, 4 in Italian, 7 in Danish, 18 in Norwegian.
- **A label in the wrong language.** Danish `PL-14` is "Województwo mazowieckie", a Polish label in Wikidata's Danish slot. The script check cannot see it.
- **English behind Danish and Norwegian.** 942 Danish and 704 Norwegian names fall back to the English label.
- **The code list is Wikidata's.** It is not yet cross-checked against ISO's own list, and holds some codes ISO does not list.
- **Shortening rules exist for four languages.** A new language needs its own, or ships its labels as they are.

## Licence

The source data is CC0, and so is everything built from it: the folders `data/` and `names/` are dedicated to the public domain under [CC0 1.0](LICENSE-DATA). The code that builds them is under the [MIT licence](LICENSE).
