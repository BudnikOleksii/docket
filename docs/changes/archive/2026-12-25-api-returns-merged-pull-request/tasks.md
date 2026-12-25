# Tasks

Story: #28

The shape of the answer and the place of each rule are in `design.md`. No recorded file changes, no migration, no new request to GitHub.

Line counts (`apps/api/src/modules/github/`)

- [x] Test first (`fixture-github-gateway.spec.ts`): a merged file has `lineCount`. Then the optional counts in `fileSchema`, `prepareMergedPullRequest` and the types of `github-gateway.ts` and `queue-input.types.ts`. A file without counts gives `null`, never 0.

Rules (`apps/api/src/modules/queue/`)

- [x] Test first (`question-list.spec.ts`): each question has its nearest heading: two headings, a deeper one, none, closing `#` marks, a heading without text, a heading in a code block, a comment or a quote. Texts and excluded sections stay as they are.
- [x] Test first (`changed-capability-list.spec.ts`, renamed with its file): the changed specs have the capability and the path, also for a moved and a deleted spec; the order does not change.
- [x] Test first: one function in `merge-reasons.ts` gives the reasons, the questions and the changed specs; a dependency bot with an unticked box and a changed spec gets none of them. The row of the queue uses it, and the tests of the queue stay green unchanged.
- [x] Add `ITEM_STATE` to `@docket/config`. Test first (`queue.service.spec.ts`): `fetchPullRequest` gives an open pull request tagged as open, a merged one with its state, and nothing for an unknown number. `getHeadReview` and `getStoryReview` take both kinds.

The answer (`apps/api/src/modules/item/`)

- [x] Move `ReasonDto`, its parts and the schema of `reasonList` to `src/shared/dtos/`; `openapi.json` does not change by this step.
- [x] Test first: the address of the diff of a file (`design.md`), with the two specs of the recorded #196.
- [x] Test first (`item.service.spec.ts`), the DTOs and `ItemService`: an open pull request has `state: 'OPEN'` and is otherwise as before; a merged one with a deviated item with its note, questions under two headings and one without, two specs, proofs at the merged commit; a quiet one; one with files without counts, all or only some of them.
- [x] Test first (`test/integration/item.integration.spec.ts`), on the recorded files: #196, #219, #204 and #131 as in the delta; 190 leaves the list of unknown items; and for **every** recorded merge, quiet ones included, the reasons are those of its row in `/api/queue` and the number of questions is the one in the reason, or 0 without it.
- [x] Test first (`test/integration/live-item.integration.spec.ts`; `LocalPull` of `test/helpers/local-github.ts` gets a `body`): an open pull request becomes a merged one ("becomes unknown after the merge" changes); one closed without a merge and one merged before the window are 404; data stored without counts gives `lineCount: null` with the right `fileCount`, keeps the repository readable while GitHub fails, and causes no additional request.

Contract and browser

- [x] `pnpm generate:client`; commit the result. Add the new form to `ItemAnswer`, and `state: 'OPEN'` to `packages/surfaces/test/prepare-item.ts`.
- [x] Test first (`packages/surfaces/src/item/ui/ItemScreen.test.tsx`): a page whose answer is a merged pull request says that Docket does not know it, also when it was open before. Then the one condition in `ItemContent.tsx`. No other change in `packages/surfaces`, none in `apps/web`.

Documents and proof

- [x] Update `docs/architecture.md` (the route `GET /api/items/…`) and `apps/api/AGENTS.md` (`modules/item`). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/item/spec.md`, say in its purpose that the API also answers for a merged pull request, which has no page yet, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-api-returns-merged-pull-request/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --force` and the same for `config`, `surfaces` and `adapter-backend-api`; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
