# Tasks

Story: #81

Where the test stands and why is in `design.md`. No agent runs `pnpm compose:up`, uses port 4100 or reads `apps/api/.env`.

- [x] `packages/adapters/backend-api/src/create-backend-api.ts`: export `DEFAULT_DECISION_TIME_LIMIT_MS`. Nothing else in a `src` directory changes, except the new test.
- [x] `packages/adapters/backend-api`: `yaml` `2.9.1` in `devDependencies` (the version of `apps/api`) with the lockfile, and a `turbo.json` like the one of `apps/api`, whose `test` has `$TURBO_ROOT$/docker/**` in its `inputs`. Without it Turbo replays an old result after a change of the compose file.
- [x] Test first (`packages/adapters/backend-api/src/live-stop-time.test.ts`): it reads `docker/docker-compose.yml` and expects `stop_grace_period` of the service `live` to be the exported limit plus 10 seconds, written in seconds (`70s`). See it fail because the service has no such value.
- [x] `docker/docker-compose.yml`: `stop_grace_period: 70s` for `live`, with a short comment that says why. The other services stay as they are.
- [x] Check that the scenario "Stopped during an approval or an answer" still has its tests, without a change to them: "the shutdown waits for it" in `apps/api/test/integration/live-approval-failures.integration.spec.ts` and in `live-comment-failures.integration.spec.ts`.
- [x] Documents: `docs/architecture.md`, "a running one is not stopped by the shutdown", and `apps/api/AGENTS.md`, live mode, say that Docker gives it 70 seconds. Name both in the `Knowledge delta:` line of the PR body.
- [x] For the PR body: Docker keeps the time to stop in the container since its creation. So the container that runs before this change still has 10 seconds when the owner stops or replaces it the first time.
- [x] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/decisions/spec.md`, then move this folder to `docs/changes/archive/<YYYY-MM-DD>-live-instance-stop-time/`.
- [x] Gates: `pnpm turbo run test --filter=@docket/adapter-backend-api --filter=@docket/api --force`, then `pnpm gates` green on the last commit; hand its last line over for the PR body.
