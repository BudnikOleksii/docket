# Tasks

Story: #4

Set-up

- [x] `packages/shared/config/src/queue/`: the reason codes (`as const` object and its union): `QUESTION_NOT_ANSWERED`, `DIFFERS_FROM_STORY`, `REVIEW_NOT_READABLE`, `MERGED_PAST_REVIEW`, `USER_CAN_NOTICE`. Add `@docket/config` and `@docket/core` (`workspace:*`) to the dependencies of `apps/api` and update the lockfile.

Gateway (`apps/api/src/modules/github/`, a risky path)

- [x] Test first: the fixture gateway returns the 13 merged pull requests of the recorded files with body, author, merge time, head commit, files and comments, plus `humans` of the recorded `afk.config.json`; it leaves out #229, #230 and #231 and everything merged before `mergedSince`; its "now" is the recording time. Then write the port `GitHubGateway`, the fixture implementation, and `github.service.ts` with `github.module.ts` as the only public files (`design.md`, "Modules").

Parser of afk (`apps/api/src/modules/queue/`)

- [x] Test first: the marker line and `afk-data` (`design.md`, "Reading a review"). Cases: a good marker, no marker, a marker that is not in the first line, an unknown verdict, `afk-data` with another version, broken JSON, a missing required key, a `story` key without `afk-data`, a review outside a story without `afk-data`, an unknown extra key (stays readable).
- [x] The contract test in `apps/api/test/contract/` with the scripts of `scripts/afk` (`design.md`, "Contract test"). Add `apps/api/turbo.json` with `$TURBO_ROOT$/scripts/afk/**` in the inputs of `test`. See the test fail once for a renamed key and once for another version, with a temporary edit that is not committed. (Seen with an edit of the parser, not of the scripts.)

Rules (pure functions in `apps/api/src/modules/queue/`, "today" and the time zone are parameters)

- [x] Test first: unticked boxes of a PR body, with every scenario of "Question not answered" and the HTML scenario of "Texts are returned as they are".
- [x] Test first: "A user can notice it", from the list of files.
- [x] Test first: the latest review of the merged commit, "Differs from the story", "Merged past the review", "The review cannot be read", and markers by a login outside `humans`.
- [x] Test first: one row with all reasons in their order, dependency bots, quiet pull requests.
- [x] Test first: days in a time zone, the window of seven days, the order of days, rows and quiet pull requests. Include a zone with a change of the clock inside the window.

Endpoint

- [x] Unit specs, then `queue.service.ts`, `queue.controller.ts` (`QueueController.list`, `GET /api/queue?timeZone=`), the DTOs and `queue.module.ts`; register the modules in `AppModule`. Each reason is its own DTO, and the row has their `oneOf` with `code` as the discriminator. The 400 is in the OpenAPI document.
- [x] `apps/api/test/integration/queue.integration.spec.ts` through HTTP on the real `AppModule`: the whole table of "The recorded days" for `Europe/Kyiv`, the case of `America/New_York`, and the 400s. The endpoint uses no database, so the address of a closed port is enough and no container starts.
- [x] Generated client: `pnpm gates build` (it sets the placeholder environment and writes `openapi.json`), then `pnpm --filter @docket/adapter-backend-api generate:client`. Commit `packages/shared/core/src/api-contract/` and `packages/adapters/backend-api/src/generated/`. Check that the type of a reason is a union that narrows by `code`. After the commit, the same two commands leave no change: that is what `client-drift` checks.

Documents and proof

- [x] Update what is no longer true: `apps/api/AGENTS.md` ("Nothing reads it yet"; the modules `github` and `queue`; the contract test), the root `AGENTS.md` ("no product endpoint"), `docs/ai/knowledge/testing.md` (the row for contract tests; an integration spec without a database needs no container), `docs/architecture.md` (the row of `GET /api/queue`: the parameter `timeZone`, and that today it returns the merged days only). Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): create `docs/specs/queue/spec.md` in the format of §9.1 (`# Queue`, `## Purpose`, `## Requirements` with the requirements of the delta), then move this folder to `docs/changes/archive/<YYYY-MM-DD>-api-lists-what-was-merged/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --force`, `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged, then `pnpm gates` green on the last commit; hand its last line over for the PR body. `pnpm push` runs the e2e suite.
