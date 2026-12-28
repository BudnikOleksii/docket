# Tasks

Story: #34

The decisions that are not obvious are in `design.md`. Everything runs on recorded data or the local GitHub: no agent starts the live mode, calls port 4100 or creates an issue on GitHub. No screen changes.

Codes and texts (`packages/shared/config/src/decision/`)

- [ ] The refusal codes (the ones of a mark and three new) and the states of `design.md`, "The answer".
- [ ] Test first: the function that says why a title cannot be sent (empty by the rule of a comment, more than 256 UTF-16 code units). The text uses `getCommentProblem` as it is. The dialog of the next story uses both.

Table (a risky path)

- [ ] Test first (`migrations.integration.spec.ts`): `created_issue` exists on an empty database, on the one of the skeleton and on the one of the story before, whose rows in `repository`, `item_snapshot`, `decision` and `seen_mark` stay; `MIGRATION_LIST` there lacks `0004_seen_mark`. Then the schema of `design.md`, "Table", the kind `ISSUE` and the result `CREATED` of a decision, and `pnpm --filter @docket/api db:generate`. The test helpers empty the table before every test too.
- [ ] Test first (`seen-repository.integration.spec.ts`): number and mark in one transaction (when one fails, neither is there); the numbers of an item in any case of owner and name; `remove` and `removeAll` leave the number.

Merge commit

- [ ] Test first: a merged pull request has `mergeCommitSha`, live and recorded, and `null` for stored data without it; an open pull request does not store it (`design.md`, "Merge commit"). The local GitHub sends `merge_commit_sha` for a merged one.

Gateway (`apps/api/src/modules/github/`, a risky path)

- [ ] The local GitHub plays `POST …/issues` (201 with the number), and a helper like `useAnswerableGitHub` allows exactly this write; the other helpers stay as strict as they are.
- [ ] Test first: a client for one issue, made in `create-octokit.ts`, with every status of `design.md`, "The steps", the time limit and a redirect. The test of its octokit names this one write (address, and a body of title and text only) and refuses the rest of "Another write during the creation of an issue" in the delta of `operations`; the clients of an approval and an answer refuse this write, and the reading client still everything but `GET`.
- [ ] Test first (`live-github-gateway.spec.ts`): the creation in the queue of changes, no request during a limit, a limit that it meets is kept, the shutdown waits, nothing for a repository that Docket does not read.
- [ ] Test first (`fixture-github-gateway.spec.ts`): the same in memory (`design.md`, "Recorded data").

Rules and the answer for a merged pull request

- [ ] Test first (`queue.service.spec.ts`, `item.service.spec.ts`): the number at its question and at the row, also when the row got questions later. DTOs: `issueNumber` in a question and in the merged item, `mergeCommitSha` in the merged item; all may be `null`. The answer of the queue does not change.

Module `decision` (a risky path)

- [ ] Take the check of `mark.service.ts` (row, key, whole row with questions) out so that the mark and the issue use the same code; the tests of the mark stay unchanged.
- [ ] Test first: the service with the steps against a gateway made by hand: every line of the table of refusals, two requests at the same time for each end of the first, two keys at the same time, the row of the attempt, and no title, text or token in a log line. When the number cannot be stored, the log has the item and the number of the issue.
- [ ] Test first: the pipe for the body and the route in `decision.controller.ts` with its statuses and DTOs in OpenAPI.
- [ ] Test first (`writing-requests.integration.spec.ts`): the longest title and the longest text, every character of both as `\uXXXX`, pass the parser. `MAX_BODY_BYTES` has only 1,024 bytes besides the text today.
- [ ] Integration specs with PostgreSQL: recorded data (`fetch` replaced by one that fails the test) and live mode against the local GitHub, for every scenario of the deltas that is not covered above. Extend `token.integration.spec.ts` by the creation of an issue.

Generated client

- [ ] `pnpm generate:client`; commit both generated directories. A second run changes nothing. No method in the port `BackendApi`: the story of the dialog adds it.
- [ ] Add the new fields to the test data in `packages/` that the type check names. No component changes.

Documents and proof

- [ ] Update `docs/architecture.md` ("API": the route and the new fields; "Data": `created_issue` and the kind of a decision; "Writing to GitHub"; "Token and safety": the third client), `apps/api/AGENTS.md` (clients, gateway, `seen`, `decision`, tables, a call by hand on port 4001, what the token is used for), the root `AGENTS.md` ("Docket writes nothing else to GitHub" is no longer true for the API) and the helpers in `docs/ai/knowledge/testing.md`. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `decisions`, `queue`, `item` and `operations`; the purpose of `decisions` also names the issue, which has no screen yet. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-api-creates-issue-from-question/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/api --filter=@docket/config --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; no file in `apps/e2e/src/baselines/` changed; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
