# Theme and language

Blocked by D15 and D15b (put the issue numbers here)

## What

The settings screen gets the theme and the language.

## Scope

In: the port `KeyValueStore` with the adapter `packages/adapters/key-value-store`, the theme and the language stored through it, two groups on `/settings`, the living spec `design-system`.

Out: a change of the API, the state of the GitHub connection, more languages.

## Behaviour

1. The theme is system, light or dark, the language is English or Ukrainian. A choice works at once on every screen and stays after a reload. Without a choice the system and the browser decide, as today.
2. The page never flashes in the wrong theme while it loads.
3. When the browser does not allow storage, the choice works until the page is reloaded, and nothing breaks.

## Acceptance criteria

- [ ] Behaviours 1 to 3 have tests.
- [ ] Only the adapter touches the browser storage. One exception: the small script in `apps/web/index.html` that sets the theme before the first paint; a test keeps it and the adapter together.
- [ ] The files of the lint rule `adapter-boundaries/web-storage` are the same as in supertool, not `edited` in `setup-manifest.json`.
- [ ] The e2e suite changes the theme and the language and reloads.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- No mockup for the settings: `docs/design/README.md`, "Settings".
- The port is general and knows neither themes nor languages: `get(key)`, `set({ key, value })`, `remove(key)`, with texts as values. Without storage the adapter keeps the values in the memory of the page.
- The adapter has one function, `createKeyValueStore(getStorage)`, which handles the storage errors. It gets a function, because reading `globalThis.localStorage` can throw. The adapter exports the instance for `localStorage`; one for `sessionStorage` comes with its first use.
- `docs/architecture.md` still names an adapter `preferences`; this story changes that row.
