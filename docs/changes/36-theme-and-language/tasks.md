# Tasks

Story: #36

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together; the texts are in the delta. The API does not change. No new library: versions and `catalog:` entries are the ones that other packages already use.

Rule for the storage (`design.md`, "The lint rule")

- [ ] Test first: fixtures of `adapter-boundaries/web-storage`. Good: `packages/adapters/preferences/` uses `localStorage`. Bad: another adapter uses `localStorage`; `packages/adapters/preferences/` uses `sessionStorage`. `pnpm lint:arch:fixtures` fails on the good one. Then `web-storage.mjs` with its unit test, its message and its description; the four old bad fixtures stay as they are and stay red.
- [ ] `setup-manifest.json`: only the changed files of the rule go from `same` to `edited`, with a reason; `sourceHash` is the `hash` that the entry has now. `pnpm setup:check` is green and lists them. A row in the table of differences in `docs/setup-log.md`, a line in `packages/lint-config/AGENTS.md`.

Port and adapter

- [ ] Test first: the themes (`system`, `light`, `dark`) in `@docket/config`, next to the locales, with a function that takes a stored text and gives a known theme or none. The same for a stored locale. Then the port `Preferences` in `@docket/core/src/ports/`: read what is stored, save one choice. Its values are texts, because `core` and an adapter know neither the themes nor the locales.
- [ ] Test first (jsdom): the new package `packages/adapters/preferences` (`@docket/adapter-preferences`) with the files of `packages/adapters/backend-api` as the example. Nothing stored; save and read; a choice of one kind keeps the other, also when another tab stored it meanwhile; a record that is not readable; storage that throws when it is touched, when it is read and when it is written; after a failed write the choice is read back from the tab, before the older stored one; after a write that works the copy in the tab is gone. A `window.name` that Docket did not write is not read as a choice.

State of the app (`@docket/app-shell`)

- [ ] Give the package `test` with the `vitest.config.mts` and `vitest.setup.ts` of `packages/surfaces`, as `docs/ai/knowledge/testing.md` says for the next package with a React component.
- [ ] Test first: the state of the preferences, made from the port and the languages of the browser. Theme and locale without a choice, with one, and with an unknown stored value; a change tells the subscribers, is saved, and sets `data-theme` (none for `system`) and `lang` on `html`.
- [ ] Test first: `AppProviders` takes the texts of both locales and shows those of the current one. A change shows the new texts and keeps the state and the focus of what is below it (no `key` by locale). Then a hook for the current values, `createPorts` or its neighbour in `src/composition/`, and `main.tsx`, which passes the state on in the context of the router and no longer sets `lang` itself.

No flash

- [ ] Test first, in the package of the adapter: load the real `apps/web/index.html` in jsdom with `runScripts: 'dangerously'` and without loading other files, on top of what the adapter itself saved: dark, light, system, nothing, an unreadable record, an unknown theme, only the copy in the tab, storage that throws. `data-theme` is right each time and no error is thrown. Name `apps/web/index.html` as an input of `test` in the `turbo.json` of the package. Then the small classic script in the `<head>` of `index.html`, before every other script and style (`design.md`, "No flash").

Design system

- [ ] Test first (`RadioGroup.test.tsx`): name of the group, names and state of the options, click, arrow keys, no call for the option that is already chosen, `lang` of an option. Then `RadioGroup` in `@docket/ui`: a `fieldset` with a `legend` and native radio buttons; all words come from the caller.
- [ ] Stories in both themes at 1024 and 1023 px; `play` checks the size of the areas, the ring and the border as `Checkbox.stories.tsx` does, and the wrapping of long labels at 412 px.

Settings screen

- [ ] Test first (`SettingsScreen.test.tsx`), in both languages: the two groups below the repositories with their words, which option is chosen, what a click hands over; they are there while the list loads, when it fails, when it is empty and with recorded data. Then the messages in the namespace `settings`, a component in `src/settings/ui/`, and props for the current values and the two changes. The groups are neither headings nor list items, so the tests of the repositories stay as they are.
- [ ] `apps/web/src/routes/settings.tsx` gives the screen the values and the changes from the context of the router.

Browser (`apps/e2e`)

- [ ] New `preferences.spec.ts`, by the scenarios of the delta: change the theme and the language, look at the queue and at the page of an item, reload; back to "System"; the keyboard.
- [ ] The same file, no flash: a stored theme that differs from the system, and every script file of the app held back with `page.route`; the background is already the one of the chosen theme. Show in a scratch worktree that the test fails without the script in `index.html`.
- [ ] The same file, no storage: `localStorage` and `sessionStorage` throw when they are touched (`addInitScript`); choose, go to the other screens, reload; no error on the page (`pageerror`).
- [ ] `settings-look.spec.ts`: delete the 8 pictures `settings-*`, let the run write them, look at each. `theme.spec.ts`, `home.spec.ts` and `settings.spec.ts` stay green unchanged. Run each changed spec by itself: `pnpm --filter @docket/e2e test:e2e --build src/specs/<name>.spec.ts`.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px: the settings with recorded data, while loading, after a failure and with an empty live list; the focus on a radio button; each theme chosen against the system. axe and the sideways scroll on each. Hand the differences from the mockup over for the PR body; known one: the settings have no mockup, only `docs/design/README.md`, "Settings".

Documents and proof

- [ ] Update what is no longer true: root `AGENTS.md` (the settings, the map with the new adapter; mind the budget of `pnpm ai:check`), `docs/architecture.md` (the row of `packages/adapters/preferences`: also the copy in the tab and the script in `index.html`; the row of `app-shell`), `docs/design/README.md` (the component `RadioGroup`), `docs/ai/knowledge/testing.md` (packages with component tests), and `AGENTS.md` of `apps/web` ("The language comes from the browser"), app-shell ("No tests of its own"), surfaces, ui and, where it lists specs, `apps/e2e`. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/design-system/spec.md`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-theme-and-language/`.
- [ ] Gates: `pnpm lint:arch:fixtures`; `pnpm turbo run test --filter=@docket/lint-config --filter=@docket/config --filter=@docket/adapter-preferences --filter=@docket/app-shell --filter=@docket/ui --filter=@docket/surfaces --filter=@docket/storybook --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
