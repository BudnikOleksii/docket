# Tasks

Story: #30

The decisions that are not obvious are in `design.md`. No agent starts the live mode, calls port 4100 or asks for a token: everything runs against the local GitHub.

Codes and the check on writing requests

- [ ] `packages/shared/config/src/decision/`: the codes of `design.md`, "The answer" (`as const` objects and their unions). The GitHub codes stay `REPOSITORY_FAILURE_CODE`.
- [ ] Test first, through HTTP on the real `AppModule` in both modes: the 403 of a writing request (`design.md`, "Writing requests"), also for an unknown address and for a body that is not JSON; `GET` is not affected. Then the middleware in `configureApplication`, after the `Host` check and before the body is parsed.

Table

- [ ] The schema `decision`, then `pnpm --filter @docket/api db:generate`. Extend `migrations.integration.spec.ts`: the table exists on an empty database, on the one of the skeleton and on one with the tables of today. `useLiveApp` empties it before every test too.

Rules (`apps/api/src/modules/queue/`)

- [ ] Test first: the approval case of a pull request (`design.md`, "What may be approved"), exported through `queue.service.ts`. `getApprovalState` uses it, so card and approval have one rule.
- [ ] Test first (`waiting-list.spec.ts`): a pull request with a valid `approved` that is newer than its `needs human` is not "agent stopped"; with an older or a not valid one it still is.

Test helpers (`apps/api/test/helpers/`)

- [ ] The local GitHub plays the two writes: it changes the labels, `updated_at` and the events, and answers as GitHub does (200 with the labels, 404 for a label that is not there). It can push a new head right after it handled a chosen method and path, and answer one chosen request with a failure. `useLocalGitHub` still fails on anything but `GET`; a second helper fails on every write that is not exactly one of the two of the named pull request, body included.

Gateway (`apps/api/src/modules/github/`, a risky path)

- [ ] Test first (`github-client.spec.ts`): the write client (`design.md`, "Only two writes"): both writes pass; another method, repository, number, label, body, a full address of another host, GraphQL and a typed method are refused before anything is sent; a redirect is not followed; an empty label name, `.` and `..` are refused. The reading client still refuses everything but `GET`.
- [ ] Test first (with PostgreSQL): `github.repository.ts` stores one item, and a reading that began earlier does not overwrite it.
- [ ] Test first: the port gets `changePullRequest` (`design.md`, "The gateway"), implemented by the live gateway: a fresh reading of one pull request, the two writes, the confirmation, one approval at a time for a pull request, no request during a limit, the shutdown waits.
- [ ] Test first (`fixture-github-gateway.spec.ts`): the same for the recorded data in memory; two gateways do not share it.

Module `decision` (`apps/api/src/modules/decision/`, a risky path)

- [ ] Test first: `decision.repository.ts` (one row at the start, its result at the end), `decision.service.ts` with the steps of `design.md`, "The steps", against a gateway made by hand: each refusal, each failure with its label state, the removal after the label was added.
- [ ] Test first: `decision.controller.ts` with the pipe for the body; the statuses and DTOs of `design.md`, "The answer", in OpenAPI. The header is a required header parameter there.
- [ ] Integration spec on the live mode with PostgreSQL and the local GitHub: every scenario of `specs/decisions/spec.md` that names GitHub, with one test for a push between each two steps.
- [ ] Integration spec on recorded data with PostgreSQL: approve #229, the refusals, a new application; `fetch` is replaced by one that fails the test.
- [ ] Extend `token.integration.spec.ts`: the token is in no answer, no output and no row of `decision` after an approval that fails at each step, with a GitHub that repeats it.
- [ ] Contract test (`apps/api/test/contract/`): after an approval against the local GitHub, `getApprovalState` of `scripts/afk/labels.mjs` reads the pull request, the events and the pushes from it and answers `valid: true`.
- [ ] Generated client: `pnpm generate:client`; commit both generated directories. A second run changes nothing. No method in the port `BackendApi`: the story of the button adds it.

Documents and proof

- [ ] `apps/api/AGENTS.md`: the module, the table, the write client, the check on writing requests, how to call the route by hand on port 4001. The rights of the token, read again in the GitHub documentation (`design.md`, "Rights of the token"), with the sentence that nobody tried them yet; step 1 of the live mode no longer says "no write access".
- [ ] `docs/architecture.md`: "API" (the route with its answers), "Data" (`decision`), "Writing to GitHub" (the confirmation and the removal), "Token and safety" (what is now true), "Not verified". `docs/ai/knowledge/testing.md`: the second helper. Root `AGENTS.md`: Docket can now write, no button yet (`pnpm ai:check` limits its size). Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): create `docs/specs/decisions/spec.md` in the format of §9.1 with the Purpose "What the owner decides in Docket and what it changes on GitHub. Today it is the approval of a pull request through the API; no screen offers it yet.", apply the deltas to `operations` and `queue`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-approve-the-shown-commit/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/api --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
