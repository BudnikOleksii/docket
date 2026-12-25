# Tasks

Story: #26

`apps/api/src/modules/github/` is a risky path, so the pull request will need `approved`.

Gateway (`apps/api/src/modules/github/`)

- [x] Extend `test/helpers/local-github.ts`: files with status, old name, counts and `patch`, the single `/pulls/{n}`, and a push between two requests. The existing live specs stay green; where one counts requests, change only the count.
- [x] Test first: `patch`, `addedCount` and `deletedCount` in the port, for both gateways; U+0000 becomes U+FFFD. No recorded file changes.
- [x] Test first (with PostgreSQL): files stored without diffs are read once more without their ETag, and a failure before that keeps the queue (`design.md`, "Stored answers").
- [x] Test first (with PostgreSQL): files and head belong together, each scenario of "One commit" (`design.md`, "Files and head"). In `live-item.integration.spec.ts`, next to them, an open pull request read again within a minute of its last change: files and comments with their ETags, one check of the head as the only request without one; and one that did not change since a settled reading gets no check.
- [x] Test first: the method for one repository, with one shared reading and the window of the queue; the two new scenarios of "Reading GitHub on demand".

Rules and answer (`apps/api/src/modules/queue/`, `apps/api/src/modules/item/`)

- [x] Move the shared DTOs to `apps/api/src/shared/dtos/`; `pnpm generate:client` then changes nothing.
- [x] Test first: one function gives the risky files to the reason and to the page, also for a moved file and one without a diff.
- [x] Test first: the group of a file, then its address on GitHub (encoded path, deleted file).
- [x] Test first: the public method of `QueueService` for one open pull request; then `ItemService`, `ItemController` and the DTOs, with one spec for each.
- [x] Test first: `item.integration.spec.ts` on the recorded files: #229 with 12 files and 325 lines (rules 3 and 22, code 4 and 82, tests 5 and 221), #231, another case of the address, and every 404.
- [x] `pnpm generate:client`; commit both generated directories.
- [x] Test first: `fetchItem` in the port and in `packages/adapters/backend-api`: the answer, the known 404, another 404, an error, the time limit.

Components (every text in `en` and `uk` together)

- [x] The diff tokens in `_colors.scss` and the table of `color-contrast.test.ts` (`on-surface` and `on-surface-variant` on each), and the width of the wide page in `_sizes.scss`.
- [x] Test first (`packages/shared/ui`): the parser of a unified diff, then `DiffFile`, with its story; wrapping and colours in the `play` function.
- [x] Move what both screens need (`design.md`, "Shared with the queue"). The tests of the queue change only in their imports and message files.
- [x] Test first (`packages/entities`): the query of an item (once a minute, no retry), the text of each failure, and the card that links to Docket only with "approval needed".
- [x] Test first (`packages/surfaces/src/item/`): the head with each state of the review, the groups, the other files, a file without a diff, a renamed file, HTML in a changed line, no risky file.
- [x] Test first: loading, failed API, failed repository, unknown item, repository never read, refresh.
- [x] `apps/web`: the route `/$owner/$repo/$number` with its title, the link component, the restored scroll position.

Browser

- [x] e2e: `item.spec.ts` opens #229 from the queue, goes back with the link and with the browser to the same scroll position, opens the page by its address, and checks the title of the tab and the width of the content. Adapt the link of #229 in `queue.spec.ts`. Run each changed spec by itself.
- [x] e2e: `item-look.spec.ts` in both themes, both languages, 1440 and 412 px: axe and the sideways scroll with the tests open, then a baseline of the window at the top of the page. Look at each of the eight files. The baselines of the queue do not change.
- [x] Visual QA as `docs/ai/knowledge/visual-qa.md` says, next to `approve.html`: #229 with the tests closed and open, #231, a file without a diff, a renamed file, a failed repository, an unknown item (mocked answers where the recorded data has none), keyboard focus. Hand the differences over for the PR body.

Documents and proof

- [x] Update what is no longer true: root `AGENTS.md` ("one screen", the slices), `apps/api/AGENTS.md`, `apps/web/AGENTS.md`, `packages/entities/AGENTS.md`, `packages/surfaces/AGENTS.md`, `packages/shared/ui/AGENTS.md`, `apps/e2e/AGENTS.md`, `docs/architecture.md` (the route, `src/shared/dtos`, "Reading GitHub" with the two requests without an ETag, how a surface gets a link), `docs/ai/knowledge/testing.md` and `docs/ai/knowledge/visual-qa.md` where they name the only baseline spec. Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): create `docs/specs/item/spec.md` with the purpose "The page of one open pull request: what it is, whether its head commit was reviewed, and the lines on risky paths, which the owner has to look at before approving. It only reads.", apply the deltas to `queue` and `design-system`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-page-of-a-pull/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --force` and the same for `ui`, `entities`, `surfaces` and `adapter-backend-api`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
