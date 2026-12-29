# Tasks

Story: #90

The decisions that are not obvious are in `design.md`. Every new message lands in `en` and `uk` together; the texts are in the delta. The API does not change. No agent starts the live mode: what the recorded data cannot show (a failure, no reading, an empty list) is tested with answers made by hand.

Port and adapter

- [x] Test first (`create-backend-api.test.ts`): `fetchRepositoryList` asks `GET /api/repositories` and returns the answer; an error and no answer within the time limit reject; the signal of the caller ends the request. Then `BackendApi` in `@docket/core` and the adapter, with the generated `RepositoryApiService`.

Design system

- [x] Test first (`TopBar.test.tsx`): the bar has a navigation with the links it gets and gives the open one its `aria-current`; without links there is no navigation. Then `TopBar`, with the look of `.nav` in `docs/design/mockups/docket.css`.
- [x] Stories of `TopBar` in both themes with links, at 1440 and 412 px. `play` checks the scenario "Narrow window": the Ukrainian words with "Оновлено 22 хвилини тому" at 412 px, one line for each link, the height of the bar, no sideways scroll.

Entities

- [x] Move `REFRESH_OPTIONS` to `@docket/config` (see `design.md`); the tests of the queue and the item stay green.
- [x] Test first: `prepareRepositoryListQuery` in the new slice `repository`: its key, the signal, the refresh options.
- [x] Test first (`AgeBar.test.tsx`): the links with their words in both languages; which one is marked, and how, on the queue, on the page of an item and on the settings. Then `AgeBar`, the messages in the namespace `item`, and the props for the two links.

Screens

- [x] `QueueScreen` and `ItemScreen` take the two links and pass them to `AgeBar`; test in both that the links are there, also while the data loads and after a failure. The helpers in `packages/surfaces/test/` get them too.
- [x] `QueueScreen.test.tsx`: in "offer only what is built" only `Settings` leaves the pattern `/Issue|Settings/u`; `Issue` and the list of buttons stay (delta of `queue`). The tests that count every link of the screen, or expect none, look only at the content below the top bar and stay as strict there.
- [x] Namespace `settings`: `I18N_NAMESPACE`, both locales, `apps/web/src/i18n/messages.ts`, `test/render-screen.tsx`.
- [x] Test first (`SettingsScreen.test.tsx`), one group after the other: the list with its times, failures and hidden characters; demo data; loading, failed and empty; the age, the refresh and the hidden tab. Every scenario of the delta of `repositories`, with the texts in both languages. Then the slice `settings` with `SettingsScreen`.
- [x] `apps/web`: `SettingsLink` next to `QueueLink`, both with `prepareHistoryState`; the route `src/routes/settings.tsx` with its `<title>`; the links in the three routes; `routeTree.gen.ts` written by the build.

Browser (`apps/e2e`)

- [x] `settings.spec.ts`: from the queue to the settings and back, with the recorded repository, the demo data, the title of the tab and the marked link; the page opened by its address, and in Ukrainian; the queue keeps its place and its open quiet line; the marked link on the page of #229 and its way to both screens.
- [x] `settings-look.spec.ts`: the page in each combination of theme, language and width with axe, the sideways scroll and a picture.
- [x] Adapt what the two new stops of Tab change (`tabToQuietLine` in `queue.spec.ts`). Look for other tests that count stops, or that find a link by a name that is no longer unique.
- [x] The top bar changes all 40 pictures. Delete them, let the run write them and the 8 new `settings-*`, and look at each. Run each changed spec by itself: `pnpm --filter @docket/e2e test:e2e --build src/specs/<name>.spec.ts`.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px: the settings with recorded data, and with answers made in the browser for loading, no answer with and without older data, an empty list, and a list with a repository that was read, one that was never read and one with a failure; the queue and the page of an item with the new bar, also the keyboard focus on a link. axe and the sideways scroll on each. Hand the differences from the mockup over for the PR body; known ones: the settings have no mockup, "Docket" in the bar is no link, the bar is as wide as its page.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` ("two screens", the slices in the map), `docs/architecture.md` ("No screen uses the three routes yet"), `docs/ai/knowledge/visual-qa.md` (the baselines), `AGENTS.md` of entities, surfaces, ui, `apps/web` and `apps/e2e`. Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `repositories`, `design-system` and `queue`; the purpose of `repositories` also names the page `/settings`. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-settings-page-shows-repositories/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/ui --filter=@docket/entities --filter=@docket/surfaces --filter=@docket/adapter-backend-api --filter=@docket/storybook --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
