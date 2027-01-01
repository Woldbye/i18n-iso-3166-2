# Contributing

Reports and pull requests are welcome. [DATA.md](DATA.md) explains where the names come from and the rules that shape them. This file covers the practical side: what to do, in which order, and what a pull request should look like.

## A name is wrong

Every name is generated from [Wikidata](https://www.wikidata.org/), so where the fix goes depends on where the mistake is.

1. **The label on Wikidata is wrong.** Fix it there. Anyone can edit Wikidata, every other user of it gets the fix, and the next data update brings it here. Nothing has to change in this repository.
2. **Wikidata is right and the name here is still wrong.** Add an override with a reason, as described under [Overrides](DATA.md#overrides), and open a pull request. If many names fail the same way, change the rule in `scripts/lib/short-names.mjs` instead.

If you cannot fix it yourself, or cannot tell which of the two it is, [report the wrong name](https://github.com/Woldbye/i18n-iso-3166-2/issues/new?template=wrong-name.yml).

## A language or a name is missing

Nothing is added by hand. A language gets a file once it names at least half of some country on Wikidata, and a file holds the names the language has there. So the way to add a language, or a missing name in one, is to add the labels on Wikidata. The next data update brings them here. [DATA.md](DATA.md#which-languages-are-built) has the rule.

## Running it locally

You need Node 22.12 or later. There are no dependencies, so there is nothing to install.

| Command | What it does |
|---|---|
| `npm test` | Runs every check. Run it before you open a pull request |
| `npm run build` | Writes `names/`, `data/withdrawn.js`, `LANGUAGES.md` and `data/build-report.json` from the snapshot and the overrides. Reads no network |
| `npm run fetch` | Takes a new snapshot from Wikidata. About two minutes |

Most changes need only the first two. A new snapshot changes many names at once, so leave `npm run fetch` out of a pull request that is about something else.

## Generated files

`names/`, `data/withdrawn.js`, `LANGUAGES.md` and `data/build-report.json` are generated. Never edit them by hand: change a rule or an override, run `npm run build`, and commit the regenerated files together with your change. The tests fail when the committed names are not exactly what the build produces.

## Pull requests

- **One change per pull request**, on a branch of its own.
- **The title** is one [gitmoji](https://gitmoji.dev/), a space, and a line in the past tense that says what changed: "🐛 Fixed the Italian name of `IT-SP`", "🌐 Added Swedish names". Pull requests are squash-merged, so the title becomes the line in the history of `main`.
- **The description** is short: what changed and, if it is not obvious, why this way. Add `Closes #N` when there is an issue.

The tests run on every pull request, on Node 22.12 and Node 24, and they have to pass before it can be merged. On a pull request from a fork the run does not start by itself: it waits for a maintainer to start it.

## Licence

By opening a pull request you agree that your contribution is released under the licences of this repository: [MIT](LICENSE) for code, and [CC0 1.0](LICENSE-DATA) for everything in `data/` and `names/`, and for `LANGUAGES.md`.

Wikidata is the only data source. Do not import names or code lists from another dataset or database.
