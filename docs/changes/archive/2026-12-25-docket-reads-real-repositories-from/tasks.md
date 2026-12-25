# Tasks

Story: #6

Set-up

- [x] Add `octokit` 5.0.7 and `@nestjs/serve-static` 12.1.2 (exact, `docs/architecture.md`, "Libraries") to `apps/api`. Both are ESM only and the API compiles to CommonJS: check first that `pnpm gates build` and one Vitest spec load them.
- [x] `packages/shared/config/src/repository/`: the codes of `design.md`, "Failures" (`as const` object and its union).

Environment (`apps/api/src/app/`)

- [x] Test first: `parseEnv` with `DOCKET_GITHUB`, `DOCKET_GITHUB_TOKEN`, `DOCKET_REPOSITORIES` and `DOCKET_LISTEN_HOST` (`design.md`, "Environment"). Every error names the variable and does not contain the value.

Tables

- [x] The schemas `repository` and `item_snapshot`, then `pnpm --filter @docket/api db:generate`. Integration spec: the migrations run on an empty database, and on a database where `runMigrations` ran before with the journal of the skeleton (no entries); a second run changes nothing.

Live gateway (`apps/api/src/modules/github/`, a risky path)

- [x] The test helper: a local HTTP server that plays GitHub (`design.md`, "Tests"). It records method, path and headers of each request; after every test a shared check fails for any method but `GET`.
- [x] Test first: the client. Page by page (`design.md`, "Reading one repository": a page with 100 entries always leads to the next one, also after a 304; an empty page ends the list), ETag sent, 304 as "not changed", `GET` only (the hook through the factory), each kind of failure, the three cases of `limitEndsAt`, the time limit of a request, no retry.
- [x] Test first (with PostgreSQL): `github.repository.ts`, the store of the answers, the reading time and the failure.
- [x] Test first: the reading of one repository (add `updated_at` to `pullSchema`): the merged list of the window, items that did not change are not asked for, a failed reading keeps the stored data as it was.
- [x] Test first: when GitHub is asked: only on a request, older than a minute, one reading for two requests, the pause until the limit ends, the wait of 8 seconds, one bad repository next to a good one.
- [x] `github.module.ts` picks the gateway by `DOCKET_GITHUB`. The fixture gateway stays the default and touches neither database nor network.

Answer of the queue

- [x] Test first: `readAt` may be `null` and each repository has `failure` (`design.md`, "The answer"), in the port, both gateways, `queue-input.types.ts` (`RepositoryMerges`), `queue.service.ts` and the DTOs. The recorded data answers `failure: null`.
- [x] Integration spec through HTTP on the real `AppModule` in live mode, with PostgreSQL and the local GitHub: the scenarios of "Repository that cannot be read" and "Reading GitHub on demand".
- [x] Integration spec: search the token (`operations`, "The token stays in the API"). See it fail once with a temporary line that logs the raw error of octokit; do not commit that line.
- [x] Generated client: `pnpm gates build`, then `pnpm --filter @docket/adapter-backend-api generate:client`; commit both generated directories. A second run after the commit changes nothing (`client-drift`).

Screen (only what a repository without a reading time needs)

- [x] Test first (`packages/surfaces/src/queue/`): `getOldestReadAt` skips `null`; the line "Not read yet"; the message about no merges names only repositories that were read. Texts in `en` and `uk` together.
- [x] Look at the two states ("Not read yet" with rows, and alone) as `docs/ai/knowledge/visual-qa.md` says, in both themes and languages at 1440 and 412 px, with a mocked answer. The existing baselines do not change.

Live mode

- [x] Test first, through HTTP: in live mode every path answers 403 to another `Host`; the web app is served; an unknown path below `/api` is a 404 of the API. In fixture mode there is no such check and no web app. One function configures the application for `main.ts`, `emit-openapi.ts` and the tests.
- [x] `docker/Dockerfile`, the services of the profile `live` in `docker/docker-compose.yml`, the root scripts `compose:up` and `compose:down` (`design.md`, "Docker"). A spec reads the compose file: each published port is on `127.0.0.1`, the live database publishes none. Add `$TURBO_ROOT$/docker/**` to the inputs of `test` in `apps/api/turbo.json`.
- [x] Build the image and run it once **in fixture mode** under the own project name to see that it starts and applies the migrations; remove it afterwards. Never start the service `live` and never call port 4100. `docker compose … config` of the live profile needs `apps/api/.env`: do not create one.

Documents and proof

- [x] `apps/api/AGENTS.md`: how the owner starts and stops the live mode, the variables, the rights of the token (`design.md`, "Environment"), that no agent starts it, and what is no longer true ("today only with the fixture gateway", "There is no table yet"). `.env.example` may not be edited by an agent, so the names are written here.
- [x] Update the root `AGENTS.md` ("on recorded data, and no table"; `pnpm compose:up`; `pnpm ai:check` limits its size), `docs/architecture.md` ("API", "Data", "Reading GitHub", "Token and safety", "Running it"), `docs/ai/knowledge/testing.md` (the local GitHub), the first comment of `docker/docker-compose.yml`. Name them in the `Knowledge delta:` line of the PR body.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/queue/spec.md` with its Purpose ("Today it is an answer of the API on recorded data"), create `docs/specs/operations/spec.md` in the format of §9.1, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-docket-reads-real-repositories-from/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/api --force` and the same for `surfaces`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; `pnpm i18n:parity`; `pnpm check:pinned-versions`; then `pnpm gates` green on the last commit; hand its last line over for the PR body. `pnpm push` runs the e2e suite.
