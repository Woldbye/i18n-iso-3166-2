# Data

Everything the names are built from. The files are text with one fact per line, so a change is a small diff.

## `snapshot/`

A copy of the facts read from [Wikidata](https://www.wikidata.org/), which publishes them under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Written by `npm run fetch`. Do not edit by hand: a wrong fact is fixed in Wikidata, or with an override.

| File | Holds |
|---|---|
| `statements.json` | Every statement of the ISO 3166-2 code property (P300): the code, the item that holds it, the rank, and the start and end dates where Wikidata has them |
| `labels/<language>.json` | The label of each of those items in one language. `mul` is Wikidata's language-neutral default label |
| `meta.json` | When and from where the snapshot was fetched, and its row counts |

## `overrides/`

The hand-kept layer. Keep it small: fix Wikidata first where the fact there is wrong, and use an override where a rule cannot get the display name right.

`items.json` pins a code to one Wikidata item, which fixes every language at once. It is needed when two items hold the same code.

```json
{
  "TV-NIT": {
    "item": "Q475219",
    "reason": "Two items hold this code. The island is the subdivision, the other item is its council."
  }
}
```

`names/<language>.json` replaces one generated name in one language.

```json
{
  "IT-SP": {
    "name": "La Spezia",
    "replaces": "Spezia",
    "reason": "The article is part of the name. The label reads \"provincia della Spezia\"."
  }
}
```

`name` sets the short name. An optional `full` sets the full name as well, for the case where the label itself is wrong. `replaces` is the name the build produced when the override was written. When the build starts producing something else, the override is reported as stale and the tests fail, so nobody keeps an override for a problem that is gone.

## `build-report.json`

Written by `npm run build`. Counts and lists for review: how many codes are current and withdrawn, where each language took its names from, how many names were shortened, and the duplicate names that remain inside a country.
