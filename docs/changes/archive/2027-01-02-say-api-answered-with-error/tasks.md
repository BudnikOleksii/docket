# Tasks

Story: #112

The rule and the places are in `design.md`; the texts are in the delta. Every message lands in `en` and `uk` together. The API does not change. Existing tests for "The API does not answer." stay as strict; only those that have an error status or an answer that cannot be read get the new sentence.

Core and adapter

- [x] `packages/shared/core/src/primitives/api-problem/api-problem.ts`: the kinds, `ApiProblem`, `ApiProblemError`, `getApiProblem`. The package has no test runner; the adapter and `ApiProblemText` test it.
- [x] Test first (`create-backend-api.test.ts`), on the real local server: every row of the table in `design.md`, "The rule in the adapter", and the first three scenarios of "Failure of the API". Each method has the three cases. The `rejects.toBeDefined()` of today become the exact problem; the tests of the time limit still see `TimeoutError` as the cause, and those of a caller that gives up still see `AbortError`. Test answers of reads that lack what the new check wants get it. Then the one function that runs every request.
- [x] Test first: the problem of an error status holds nothing of the body, the address or the stack (also not in `message` and `cause`).
- [x] Test first: a removal with 409 and `GITHUB_FAILED` is `ERROR_STATUS` 409, and with `RECORDED_DATA` a refusal. Then the check of the removal and the type `RemoveRepositoryAnswer` in the port. Update the comments of the port about a call that rejects.

Entities

- [x] Test first: `ApiProblemText` in both languages for the three kinds, and for an error that is not an `ApiProblemError`. Then the component and the keys in `item.json`.
- [x] Test first: `ApiFailure` with and without the time of older data for each kind. Then the prop with the problem; "Try again" and the tone stay.
- [x] Test first: `prepareConnectionQuery` remembers the last error of its query, and not an aborted one (`design.md`, last part).

Screens: one test with the status 500 for each place, in English and in Ukrainian

- [x] `QueueScreen.test.tsx`: the first answer, a refresh with a time and without one, and the queue without a repository. Then `use-queue.ts` and the screen.
- [x] `ItemScreen.test.tsx`: the first answer and a refresh. Then `use-item.ts` and the screen.
- [x] `SettingsScreen.test.tsx`: the list, the first answer and a refresh. Then `use-repository-list.ts` and the screen.
- [x] `SettingsScreen.connection.test.tsx`: the three cases, and the scenario "Check again after an error" with both ways. Then `use-connection.ts` and `ConnectionFailure`.

Features: one test with the status 500 for each place, in English and in Ukrainian

- [x] `item-approve`: `ItemApproval.test.tsx`; the label stays "not known", with the link and "Try again". Then `use-attempts.ts` and `FailureAlert`.
- [x] `item-answer`: `get-answer-message.test.ts` and `ItemAnswer.test.tsx`, also for the attempt that only removes the label. Then the attempt, the message and `AnswerAlert`.
- [x] `item-mark-seen`: `send-mark.test.ts`, `mark-changes.test.ts`, `ItemMarkPanel.test.tsx`, and in the surfaces `ItemScreen.marks.test.tsx` and `QueueScreen.marks.test.tsx`, also with an answer that cannot be read. Then `MarkFailure`, `sendMark` and `MarkAlert`. The story `ItemMarkSeen.stories.tsx` passes the old value and changes with it.
- [x] `issue-create`: `get-issue-message.test.ts` and `IssueCreate.test.tsx`. Then the attempt, the message and `IssueAlert`.
- [x] `repository-manage`, adding: `get-form-state.test.ts` and `RepositoryAdding.test.tsx`, all three cases. Then `use-adding.ts`, the state and the field.
- [x] `repository-manage`, removing: `RemovalControl.test.tsx`. Then `use-removal.ts` and `RemovalAlert`.
- [x] Remove the keys that nothing reads any more from both languages; `grep` finds "The API does not answer" and "API не відповідає" once in each language of `apps/web/messages/`.

Browser (`apps/e2e`)

- [x] `queue.spec.ts`: the first answer is a 500 with a message, an address and a stack in its body; the page has the sentence with 500 and none of the three. `seen.spec.ts`: the same for a tick. Run both: `pnpm --filter @docket/e2e test:e2e --build src/specs/queue.spec.ts` and `… src/specs/seen.spec.ts`. No picture of the baselines changes.
- [x] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px: the queue with older data after a 500, and a write after a 500 (an approval). No axe violation and no sideways scroll.

Documents and proof

- [x] Update `docs/architecture.md` (the row `packages/shared/core`: the problem of a request instead of `AppError`, which does not exist; the row `packages/adapters/backend-api`: it tells the three cases apart; "errors stay `AppError` codes" in the table about Next.js), and `AGENTS.md` of entities (`ApiProblemText`, the remembered error) and of features (an alert takes this sentence from there). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to the living specs of `design-system`, `queue`, `item`, `repositories` and `decisions`, and move this folder to `docs/changes/archive/<YYYY-MM-DD>-say-api-answered-with-error/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/adapter-backend-api --filter=@docket/entities --filter=@docket/features --filter=@docket/surfaces --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
