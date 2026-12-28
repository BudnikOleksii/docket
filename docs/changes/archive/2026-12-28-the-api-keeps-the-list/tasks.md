# Tasks

Story: #35

The decisions that are not obvious are in `design.md`. Everything runs on recorded data or the local GitHub: no agent starts the live mode or calls port 4100. No screen changes, and no method is added to the port `BackendApi`: the stories of the page do that.

Codes and names (`packages/shared/config/src/repository/`)

- [x] The refusal codes of `design.md`, "The answers".
- [x] Test first: the function that reads a name or an address (`design.md`, "What the owner types"). The API uses it for `POST`, the page of #91 can use it later. The rule for `owner/name` is taken out of `env.schema.ts`, which uses the same one and still refuses an address.

Environment and tables (a risky path)

- [x] Test first (`env.schema.spec.ts`): live mode without `DOCKET_REPOSITORIES`, or with an empty one, gives an empty list; a wrong entry and the same name twice are refused as today.
- [x] Test first (`migrations.integration.spec.ts`): the new columns, indexes and table of `design.md`, "Tables", on an empty database, on the one of the skeleton and on the one of the story before, whose stored rows stay and are not in the list; `MIGRATION_LIST` there lacks `0005_created_issue`. The cases that compare `select * from repository` before and after with `toEqual` would fail because of the two new columns: select the old columns by name on both sides (`id`, `owner`, `name`, `added_at`, `answers`, `read_at`, `failure_code`, `failed_since`, `limit_ends_at`), keep `toEqual`, and leave the other tables at `select *`. Then the schemas and `pnpm --filter @docket/api db:generate`.

The list in the database (`apps/api/src/modules/github/`, a risky path)

- [x] Test first (integration spec with PostgreSQL): the import of `design.md`, "The first start": once, in the order of the variable, also with an empty variable, with rows that are stored already, and not again after everything was removed. With a frozen `Date`, and with stored rows whose `id` has another order, the list still has the order of the variable, and an adding comes last (`design.md`, "Tables").
- [x] Test first: read the list in its order; remove an entry in any letter case with what was read of it; `saveReading` and `saveFailure` change nothing for a repository that is not in the list or that has a newer reading (`design.md`, "A removal during a reading").
- [x] Call the import from `main.ts` after the migrations and before `listen`, in live mode only. `startLiveApp` in `test/helpers/live-app.ts` calls the same function, and the helper also empties the new table before every test. An application that is only created, as in `emit-openapi.ts` and the tests with a closed database port, does not need the database.

Gateway (a risky path)

- [x] The local GitHub answers `GET /repos/{owner}/{name}` with `id` and `full_name`, and can rename a repository: every address with the old name then gets a 301 to the new one.
- [x] Test first, before any change reads the list (`design.md`, "A change takes its place before it waits"). In `live-github-gateway.spec.ts`, with a list lookup that the test holds:
  - The first of two changes of one item has its lookup held, the one of the second would end at once: the first still runs first. The same with the second in another letter case (`Owner/DEMO`).
  - A change in a repository that is not in the list gives `undefined`, does not call `change`, and the next one runs.
- [x] Test first, the same for two creations of an issue with one key, in `live-issue.integration.spec.ts` with the real service, gateway and database. Hold the first lookup of the list; when it was called, send the second request; release the first when a second lookup has ended, or after a short fixed time, because with the right order no second one comes before the release. Both requests end, GitHub gets one creation, one answer is the success and the other `ISSUE_EXISTS` with its number, and the application closes. Show in a scratch worktree (`phase-rules.md`, "Old or broken code") that it fails when the lookup is before `changeQueue.run`.
- [x] Test first: `LiveGitHubGateway` takes its repositories from the list for the queue, an item, a stored item and every change. An answer that waited for a reading leaves out what was removed meanwhile; the queue looks into the list once, after all readings (`design.md`, "A removal during a reading"), tested with two names of one repository whose readings end one after the other. Only the import and an adding make a row in `repository`.
- [x] Test first: the first reading of an entry without a GitHub id asks for it (`design.md`, "One repository, two names"). `live-queue-changes.integration.spec.ts` compares the paths of two readings, so its first list has one path more now; look for others that count requests, and weaken none.
- [x] Take the window of merges (`getMergedSince` in `queue.service.ts`) to a place that the adding can use too.
- [x] Test first: the adding with the steps of `design.md`, "Adding"; for step 4 a stored row that gets 403, 404, 410 and 451 (the adding goes on), and 500 and a body that cannot be read (refused); for step 2 a limit that a failed adding met, and one of a repository that was removed since; two at the same time; the shutdown during one.
- [x] Test first (`seen-repository.integration.spec.ts`): `modules/seen` moves the marks and the numbers of issues from one name to another; one that is there already stays.
- [x] Test first (`fixture-github-gateway.spec.ts`): the recorded list, and the refusal of both changes.

Module `repository` (`apps/api/src/modules/repository/`)

- [x] Test first: the pipe for the body, the service and the controller with `GET`, `POST` and `DELETE`, their statuses and their DTOs in OpenAPI. `CheckedRepositoryDto` is used as it is.
- [x] Integration specs for every scenario of the deltas that is not covered above: live mode with PostgreSQL and the local GitHub (no access, no config, a broken config, a renamed repository), and recorded data without a database.
- [x] Extend `writing-requests.integration.spec.ts` by both routes and `token.integration.spec.ts` by addings that succeed and fail.

Generated client

- [x] `pnpm generate:client`; commit both generated directories. A second run changes nothing.

Documents and proof

- [x] Update `docs/architecture.md` ("API": the three routes; "Data": `repository`, which is no longer only a cache, and the new table; "Reading GitHub": its last line about `DOCKET_REPOSITORIES`, the request for the id, the adding and the limit it respects; "Writing to GitHub": a change takes its place before it reads the list), `apps/api/AGENTS.md` (gateway, the new module, tables, a call by hand on port 4001, step 2 of the live mode), the comment at `env_file` in `docker/docker-compose.yml` and the helpers in `docs/ai/knowledge/testing.md`. Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the deltas to `operations` and `queue`, create `docs/specs/repositories/spec.md` with its purpose, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-api-keeps-the-list/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --filter=@docket/config --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; no file in `apps/e2e/src/baselines/` changed; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
