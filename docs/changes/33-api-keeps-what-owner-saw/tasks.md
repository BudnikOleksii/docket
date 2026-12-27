# Tasks

Story: #33

The decisions that are not obvious are in `design.md`. Everything runs on recorded data or the local GitHub: no agent starts the live mode or calls port 4100. No screen changes.

Codes and keys

- [ ] `packages/shared/config/src/decision/`: the refusal codes of `design.md`, "The answer", and the key of the whole row. The next story uses both in the web app.

Table (a risky path)

- [ ] Test first (`migrations.integration.spec.ts`): `seen_mark` exists on an empty database, on the one of the skeleton and on one with all four migrations of today, whose rows in `repository`, `item_snapshot` and `decision` stay; `MIGRATION_LIST` there lacks `0003_comment`. Then the schema of `design.md`, "Table", and `pnpm --filter @docket/api db:generate`. `useLiveApp` empties the table before every test too.

Rules (`apps/api/src/modules/queue/`, pure functions)

- [ ] Test first: the key of each question (`design.md`, "Keys"): a fixed text has a fixed key; the same text twice gets two keys; another heading, another order and new questions around it change no key.
- [ ] Test first: from the findings of a merge and its marks: which questions are ticked, how many, and whether the row is seen. Every case of "Seen rows" in `specs/queue/spec.md`, also a mark of a question that is gone.
- [ ] Test first (`queue-days.spec.ts`): a seen row is in the quiet list with `isSeen: true`, sorted by number; the others there have `false`; the number of merges stays.

Marks

- [ ] Test first (with PostgreSQL): the module `seen` with its repository: list the marks of the given repositories, add one (a second time it keeps the first time), remove one, remove all of an item. No case of owner and name matters.
- [ ] Test first (`fixture-` and `live-github-gateway.spec.ts`): the data of one repository as it is stored, without a request to GitHub, also when it is older than a minute.
- [ ] Test first (`queue.service.spec.ts`, `item.service.spec.ts`): the marks reach the queue and the merged item. DTOs: `tickedCount` in the reason "question not answered", `isSeen` in a quiet pull request (a DTO of its own, a row does not get it) and in the merged item, `key` and `isTicked` in a question.
- [ ] `queue.integration.spec.ts` and `item.integration.spec.ts` use a closed port as the database, which is no longer enough: start them with `startRecorded()` of `useLiveApp`. Their expectations change only by the new fields.

Routes (`apps/api/src/modules/decision/`)

- [ ] Test first: the service of the marks with each refusal of `design.md`, "The answer", in its order, for `PUT` and `DELETE`; a refusal stores nothing.
- [ ] Test first: both routes in `decision.controller.ts` with their statuses, the header and the empty JSON body in OpenAPI (`design.md`, "The generated client").
- [ ] Integration spec on recorded data with PostgreSQL (`fetch` replaced by one that fails the test): the 10 questions of #196 there and back, #131 as a whole, the refusals, a new application, another case of the address, two equal requests at the same time.
- [ ] Integration spec on the live mode with the local GitHub (`useLocalGitHub`, which allows only `GET`): a changed body, a new question on a row that was marked as a whole, two questions with the same text, `repository` deleted and read again, no request to GitHub during a mark on old data, 403 without each of the three things a writing request needs, with no row in `seen_mark`.

Generated client

- [ ] `pnpm generate:client`; commit both generated directories. A second run changes nothing. No method in the port `BackendApi`: the story of the screen adds it.
- [ ] Test (`packages/adapters/backend-api`): the generated calls for `PUT` and `DELETE`, given `{}` as the body, send the media type JSON. Without a body the client drops it, and the API answers 403.
- [ ] Add the new fields to the test data in `packages/` that the type check names. No component changes.

Documents and proof

- [ ] Update `docs/architecture.md` ("API": the route and the new fields; "Data": `seen_mark` without the issue number, which comes with its story, and the sentence about the key), `apps/api/AGENTS.md` (the module, the routes, the table, that a queue on recorded data needs the database, a call by hand on port 4001) and the root `AGENTS.md` if a sentence is no longer true. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `decisions`, `queue`, `item` and `operations`; the purpose of `decisions` also names the marks, which stay in Docket and have no screen yet, and the one of `queue` says that a seen row is quiet. Then move this folder to `docs/changes/archive/<YYYY-MM-DD>-api-keeps-what-owner-saw/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/api --filter=@docket/adapter-backend-api --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; no file in `apps/e2e/src/baselines/` changed; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
