# The data

Every name in this package is generated. This file says where the names come from, which rules turn the source into a display name, how a wrong name gets fixed, and how the data is kept current.

The figures below describe the snapshot of 2026-12-30. [`data/build-report.json`](data/build-report.json) always has the current ones.

| | |
|---|---|
| Source | [Wikidata](https://www.wikidata.org/), published under [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Codes named | 5,615: 5,223 current and 392 withdrawn |
| Languages | 369, listed in [LANGUAGES.md](LANGUAGES.md) |
| Hand-kept corrections | 2 item pins and 5 name overrides |

## Source

Wikidata is the only source. Nothing from Unicode CLDR, Debian iso-codes, GeoNames or any GeoIP database is in this repository.

Two things are read from it:

- **Which place holds which code.** Every statement of the ISO 3166-2 code property ([P300](https://www.wikidata.org/wiki/Property:P300)), with its rank and its start and end dates, and the date the place was dissolved where there is one. The end date is what makes a reused code solvable: the statement that gave `IR-23` to Hormozgan has ended, the one that gives it to Tehran has not.
- **What the place is called.** The label of each of those places in every language Wikidata has one in: 377,800 labels in 490 languages, counting the language-neutral default label (`mul`). 369 of those languages are built, and all of them are what the short names are worked out from.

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
| Build | `npm run build` | `data/snapshot/`, `data/overrides/` | `names/<language>.js`, `LANGUAGES.md`, `data/build-report.json` |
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
| `data/withdrawn.js` | The withdrawn codes, each with the day it ended. Generated too, and shipped as `i18n-iso-3166-2/withdrawn` |
| `LANGUAGES.md` | The built languages with their coverage. Generated too |

## Which place a code names

1. Statements that Wikidata ranks as deprecated are ignored.
2. A statement with no end date is a current holder. Where a code has several, a place that still exists beats a dissolved one, and a preferred statement beats a normal one.
3. If two current holders remain, the build reports the code as ambiguous and the tests fail until an override pins it to one item. Two codes are pinned today: `PE-CAL` and `TV-NIT`.
4. A code with no current holder is withdrawn. It keeps the place whose statement ended last, so data stored under the old code still resolves.

A reused code therefore gives its current holder: `IR-23` is Tehran.

Left out: 12 codes that Wikidata only has deprecated statements for (`GB-ATA`, `GB-BMG`, `GB-BNF`, `GB-CNW`, `GB-CRD`, `GB-CTL`, `GB-FFL`, `GB-FYN`, `GB-MTU`, `GB-WRC`, `PS-GZZ`, `PS-WBK`).

### Withdrawn codes

The 392 withdrawn codes are also written to `data/withdrawn.js`, the import `i18n-iso-3166-2/withdrawn`. Each code holds the latest end date among its statements, as a day, or `null` where Wikidata gives none. Today all of them have a date.

A code is withdrawn when every statement for it has an end date, and for no other reason. So the list is as good as the end dates on Wikidata. Compared by hand with the Debian iso-codes list of 2026-12-26:

- **A code in the list is withdrawn.** That list still has one of the 392: `NO-54`.
- **A code missing from the list is not always current.** 277 codes that ISO does not list have no end date on Wikidata, so they count as current here: 79 in Latvia, 21 in Sweden, 19 each in Ivory Coast, Czechia and Nepal, and others. They are fixed on Wikidata, by adding the end date from ISO's change history.
- **A dissolved place does not make a code withdrawn.** Wikidata marks the place as dissolved for 211 current codes, and ISO still lists 67 of them, such as the provinces of Burundi.
- **What replaced a code is not recorded.** Wikidata names a single replacement for 19 of the 392.
- **A reused code is current.** 79 codes were held by another place before, and the list says nothing about those.

## Which name a place gets

A language file holds the names that language has, and nothing from any other language. For each code the build takes:

1. the label in the language itself, if it is usable;
2. otherwise Wikidata's default label (`mul`), the name that is the same whatever the language, if it is in a script the language uses.

A code with neither is left out of that file, and the application chooses a [fallback language](README.md#when-a-language-has-no-name-for-a-code) when it registers the file. Of the 561,142 names in all files, 392,885 are labels in the language itself and 168,257 are default labels.

A label is usable when it:

- is at least two characters and has a letter;
- is written in a script the language uses. The scripts are read off the data: a script counts when at least 5% of the language's labels use it. That drops 232 labels, such as an English label in the Korean slot. Japanese is the one exception kept by hand, because one of its three scripts is rare in place names;
- is not a code. Capitals with digits are left out, such as the "SE221" that Sweden's counties carry as their default label.

The label is then cleaned: whitespace is collapsed, a typographic dash becomes a plain hyphen, a lowercase disambiguator in brackets is dropped ("Kinshasa (commune)"), and the first letter is capitalised.

### Which languages are built

A language gets a file when it names at least half of some country that has three or more codes. The bar is low on purpose: a language that names its own country well is worth having, however little it says about the rest of the world. Greenlandic has labels of its own for 109 codes, and they cover every municipality of Greenland.

Of the 490 languages in the snapshot, 369 clear the bar. 16 of them name at least 90% of all codes and 62 at least half. [LANGUAGES.md](LANGUAGES.md) has every language with its counts.

A file is named after the Wikidata language code in lowercase. Five codes are not usable language tags and are handled by hand:

| Wikidata code | File |
|---|---|
| `sr-ec` | `sr-cyrl` |
| `sr-el` | `sr-latn` |
| `cbk-zam` | `cbk` |
| `map-bms`, `zh-min-nan` | left out |

### Full and short names

The cleaned label is the **full name**: "Tehran Province". It is the name as labelled, not an official name, and languages differ in how often their label carries a type word.

The **short name** drops the type word: "Tehran". No list of type words is kept. The build works out what to drop from what other languages call the same place, using the labels of all 490 languages in the snapshot. The code is [`scripts/lib/short-names.mjs`](scripts/lib/short-names.mjs).

1. **Learning.** Leading or trailing words are dropped when at least two other languages use the rest as the whole name, and the same word is dropped that way on at least three places of the country. English "Tehran Province" becomes "Tehran": six other languages call the place exactly "Tehran", and "Province" goes the same way on Iran's other provinces.
2. **Carrying over.** Once the exact wording has been dropped on three places of a country, one other language is enough for the country's other places.

A short name is therefore always a name that another language uses for the place as it is. That keeps grammar out of it. The Danish label of `SE-01` is "Stockholms län", and it stays, because no language calls the county "Stockholms".

Names are compared without regard to case, accents and hyphens. The variants of one language count as that language (`en-gb` and `en-ca` as English), so they neither count twice nor speak for their own language. A default label is shortened by the same rule.

The type word stays when:

- other languages keep it too: Ukraine's oblasts are "Oblast Lwiw" in German and "oblast de Lviv" in French, so English keeps "Lviv Oblast";
- only this language uses the name: Italian "Governatorato di Alessandria" stays, because no other language calls Alexandria "Alessandria";
- dropping it would give two different places in one country the same name: "Kyiv" and "Kyiv Oblast".

The files hold 109,272 short names in 278 languages. The other 91 languages have none: their labels are already bare, as in Russian "Тегеран", or carry the type word in a way no other language can confirm, as in Japanese "テヘラン州".

| Language | Names with a type word dropped | Kept long to avoid a clash |
|---|---:|---:|
| English | 3,253 | 161 |
| Italian | 2,482 | 113 |
| Spanish | 2,095 | 87 |
| German | 1,975 | 68 |
| Danish | 1,582 | 25 |
| Norwegian Bokmål | 885 | 23 |
| French | 705 | 47 |

Only English has an independent list to measure against. Of the 5,310 codes that Unicode CLDR also names in English, 32% of the labels equal CLDR's name as they are, and 86% do after shortening.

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
    "replaces": "Provincia della Spezia",
    "reason": "The label reads \"provincia della Spezia\". Dropping words cannot give the short name, because its article is folded into \"della\"."
  }
}
```

- `name` sets the short name. An optional `full` sets the full name as well, for when the label itself is wrong.
- `replaces` is the name the build produced when the override was written. When the build starts producing something else, the override is reported as stale and the tests fail, so nobody keeps an override for a problem that is gone.
- `reason` says why the build could not do it.

## Fixing a wrong name

1. **The label on Wikidata is wrong.** Fix it there. Every language and every other user of Wikidata gets the fix, and the next snapshot picks it up.
2. **Wikidata is right and the build gets it wrong.** Add an override with a reason, run `npm run build` and `npm test`, and open a pull request. If many names fail the same way, change the rule in `scripts/lib/short-names.mjs` instead.

If you cannot fix it yourself, or cannot tell which of the two it is, [report the wrong name](https://github.com/Woldbye/i18n-iso-3166-2/issues/new?template=wrong-name.yml).

## Checks

`npm test` fails when:

- a reused code does not carry its current meaning (`IR-23`, `MA-11` and others are pinned in the tests);
- the committed names or withdrawn codes are not exactly what the snapshot and the overrides build;
- `names/` holds a file for a language that is not built, or lacks one that is;
- a name is shorter than two characters, is not in a script of its language, starts with a lowercase letter or contains a typographic dash;
- a code is ambiguous, or an override or a pin has gone stale;
- duplicate names inside a country grow beyond the number known today;
- a language file exceeds 65 KB gzipped.

`npm run build` also refuses to write when a code would lose its last name, or when a language that has a file would no longer be built.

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

- **Duplicate names inside a country.** A region and its province sometimes share a label: 3 groups in English, 4 in Italian, 5 in Danish, 17 in Norwegian. Other languages are counted in the build report and not capped.
- **A label in the wrong language.** Danish `PL-14` is "Województwo mazowieckie", a Polish label in Wikidata's Danish slot. The script check cannot see it.
- **Coverage is not quality.** The bar counts labels and cannot tell a careful label from a machine-made one, and nobody has read most of the 369 languages. A wrong label is fixed on Wikidata.
- **An article can be lost.** Spanish "Gobernación de El Cairo" becomes "Cairo", because that is the name other languages use.
- **The code list is Wikidata's.** No check compares it with ISO's own list yet. It holds codes ISO does not list, and 277 of them are [not marked as withdrawn](#withdrawn-codes).
- **A type word stays where the data cannot show it is one.** That is the case for Ukraine's 24 oblasts in most languages, and for names that only one language uses.
- **A short name depends on other languages.** When their labels change on Wikidata, a name here can gain or lose its type word. It shows as a changed name in the next update.

## Licence

The source data is CC0, and so is everything built from it: the folders `data/` and `names/` are dedicated to the public domain under [CC0 1.0](LICENSE-DATA). The code that builds them is under the [MIT licence](LICENSE).
