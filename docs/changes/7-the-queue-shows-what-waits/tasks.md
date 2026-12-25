# Tasks

Story: #7

`apps/api/src/modules/github/` and the migration are risky paths, so the pull request will need `approved`.

Contract

- [ ] `packages/shared/config/src/queue/`: `WAITING_REASON_CODE` and `RISKY_KIND` (`design.md`, "The answer").

Rules (`apps/api/src/modules/queue/`, pure functions with the time as a value)

- [ ] Test first: the types of open items in `queue-input.types.ts`; the shared parts: who wrote a comment (owner, agent, outsider), the last event of a label, the latest review with its time.
- [ ] Test first: risky files, lines and kinds. Contract spec in `apps/api/test/contract/`: `listRiskyFileList` of `scripts/afk/gates.mjs` and the rule get the same diff (the files of the recorded #229 and #231, and paths written for each glob form) and the same `riskyPaths`, and return the same files.
- [ ] Test first: valid approval, then "approval needed".
- [ ] Test first: `wait` in `parseReviewMarker`, "deviation to accept"; extend `afk-review.contract.spec.ts` by a review that waits for the owner.
- [ ] Test first: "agent stopped" with open deviations and the first sentence of the report.
- [ ] Test first: "question to answer".
- [ ] Test first: one reason per item, one card for a story and its pull request, order of the list, renamed labels.

Gateway (`apps/api/src/modules/github/`)

- [ ] Test first: `afkConfigSchema` with labels, risky paths and the optional branch prefix. Adapt the default config of `test/helpers/local-github.ts`.
- [ ] Test first: the port with the open items, and the fixture gateway. No recorded file changes.
- [ ] Make `merged_at` and `head_sha` of `item_snapshot` nullable, then `pnpm --filter @docket/api db:generate`; extend `migrations.integration.spec.ts` by a database with a stored merged row.
- [ ] Extend the local GitHub: open pull requests and issues with labels, events, activity. Check the paths, parameters and token rights of the new requests (`/activity` above all) in the GitHub documentation; the token of the owner has only read access to Contents, Issues and Pull requests.
- [ ] Test first (with PostgreSQL): the live reading of open items (`design.md`, "Requests in live mode"), each scenario of "Reading of open items". The existing live specs stay green; where one counts requests, change only the count.

Answer

- [ ] Test first: the DTOs with `waitingList`, `queue.service.ts`, `queue.controller.spec.ts`; `queue.integration.spec.ts` asserts #229 and #230 in this order with all values.
- [ ] `pnpm generate:client`; commit both generated directories. A second run after the commit changes nothing.

Screen (every text in `en` and `uk` together)

- [ ] Test first (`packages/entities`): `WaitingCard` with the title of each reason, plurals, detail line, repository name, `lang="en"`, HTML as text.
- [ ] Test first (`packages/surfaces/src/queue/lib/`): the waiting time as a pure function.
- [ ] Test first (`packages/surfaces/src/queue/ui/`): the heading with the number, the cards above "Merged without you", the levels of the headings, "Queue" before the first answer.
- [ ] Test first: "Nothing waits for you", and the two states in which it may not be said.
- [ ] e2e: the recorded cards in `queue.spec.ts`; adapt the heading levels, the number of Tab presses, `home.spec.ts` and the titles in `src/constants/queue-page.ts`. Run each changed spec by itself.
- [ ] e2e: new baselines of `queue-look.spec.ts` as `apps/e2e/AGENTS.md` says; look at each of the eight files. The spec also proves axe and the sideways scroll.
- [ ] Visual QA as `docs/ai/knowledge/visual-qa.md` says: both themes, both languages, 1440 and 412 px, next to `queue.html`, `queue.uk.html` and `states.html`: the recorded cards, nothing waits, one repository fails, all four reasons with long texts (mocked answer). Hand the differences over for the PR body.

Documents and proof

- [ ] Update what is no longer true: root `AGENTS.md` ("one screen, the queue of what was merged"), `apps/api/AGENTS.md`, `packages/entities/AGENTS.md`, `packages/surfaces/AGENTS.md`, `docs/architecture.md` (route `GET /api/queue`, the example of a reason, "Data", "Reading GitHub"), `docs/ai/knowledge/testing.md` if the local GitHub is described differently. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/queue/spec.md`, extend its Purpose by what waits for the owner, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-queue-shows-what-waits/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/api --force` and the same for `entities` and `surfaces`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; `pnpm i18n:parity`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
