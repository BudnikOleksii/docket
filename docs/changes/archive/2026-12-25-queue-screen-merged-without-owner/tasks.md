# Tasks

Story: #5

API (`apps/api/src/modules/github/` is a risky path)

- [x] Test first: `RepositoryMerges.readAt` in the port and the fixture gateway, equal to the time of the recording.
- [x] Test first (service spec, then the integration spec): `repositoryList` in the answer of `GET /api/queue`, with a repository that has no merges; DTO with `format: 'date-time'`.
- [x] Generated client: `pnpm gates build`, then `pnpm --filter @docket/adapter-backend-api generate:client`. Commit both generated directories; a second run after the commit changes nothing (`client-drift`).

Design system (`packages/shared/ui`)

- [x] Test first: `Alert` with its unit test and its story in both themes.
- [x] Test first: `Skeleton` with its story in both themes.

Path of the data (`design.md`, "Packages" and "Query")

- [x] The port `BackendApi` in `@docket/core`; test first: `createBackendApi` in the adapter returns the answer and rejects on a network failure and on a status outside 2xx (add Vitest to the package).
- [x] Create `packages/entities` with `AGENTS.md`, `CLAUDE.md`, Vitest and the message helper with its `turbo.json`. Test first: the query options of the queue.
- [x] Namespaces `item` and `queue` in `I18N_NAMESPACE`, `apps/web/src/i18n/messages.ts` and both locales; every text of the next steps lands in `en` and `uk` together. Remove `description` from `home-page.json`.

Row (`packages/entities/src/item/ui/`)

- [x] Test first: the title of each reason in both languages, with the plurals of questions.
- [x] Test first: number, link, detail line, repository name with two repositories, `lang="en"`, HTML shown as text.

Screen (`packages/surfaces/src/queue/`)

- [x] Create `packages/surfaces` like `entities`. Test first: the name of a day and the age as pure functions, with a time zone west of Greenwich and an answer newer than the clock.
- [x] Test first: days with heading and number of merges, rows, no control that is not built.
- [x] Test first: the quiet line with 1, 2, 5, 21 and 26 merges in Ukrainian, its links, and a day without one.
- [x] Test first: skeleton, empty queue, failed first answer with "Try again", failed refresh with the old rows.
- [x] Test first: the age in the top bar, that it grows while requests fail, the request once a minute, none while hidden, one on return.

App

- [x] Create `packages/app-shell` with the ports and the provider tree; wire `apps/web/src/main.tsx`, `__root.tsx` and `routes/index.tsx`.
- [x] e2e: `queue.spec.ts` opens `/` on the recorded data, opens the quiet line of 2026-12-24 with Tab and Enter and finds #222 and its link; axe, sideways scroll in each combination of theme, language and width; reduced motion of the skeleton. Change `home.spec.ts` to the new heading.
- [x] e2e: the visual baselines (`design.md`, "Tests"). The first `pnpm push` writes them and fails; look at each file, commit it and push again.
- [x] Look at the running app as `docs/ai/knowledge/visual-qa.md` says: both themes, both languages, 1440 and 412 px, next to the mockups; also the open quiet line, keyboard focus, skeleton, empty and failed states. Hand the differences over for the PR body.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` ("no screen", the map; `pnpm ai:check` limits its size), `apps/web/AGENTS.md`, `apps/api/AGENTS.md`, `apps/e2e/AGENTS.md` and `docs/ai/knowledge/visual-qa.md` (baselines, fixed clock), `docs/ai/knowledge/testing.md` (new packages, messages in tests), `packages/shared/ui/AGENTS.md` (`Alert`), the description in `packages/adapters/backend-api/package.json` ("no port yet"), `docs/architecture.md` (the row of `GET /api/queue`), `docs/design/README.md` (`QueueRow`). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply both deltas to `docs/specs/queue/spec.md` and `docs/specs/design-system/spec.md`, change the Purpose of `queue` ("there is no screen yet"), then move this folder to `docs/changes/archive/<YYYY-MM-DD>-queue-screen-merged-without-owner/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/surfaces --force` and the same for `entities`, `ui`, `api`, `adapter-backend-api` and `storybook`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body. `pnpm push` runs the e2e suite.

Round 2 of the review

- [x] Test first: the adapter gives up a request that is never answered, or whose answer never ends; e2e: the first request and a refresh that stay open.
