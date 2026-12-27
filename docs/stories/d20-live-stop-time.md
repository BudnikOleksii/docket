# The live instance has time to end an approval or an answer

## What

Docker gives the live instance 10 seconds to stop and then ends it. The API waits for a running approval or answer, but that can take longer: each request to GitHub may take 5 seconds. When the owner runs `pnpm compose:down`, or `pnpm compose:up` for a new version, a comment can be posted while its label stays, and nobody is told. The live instance gets enough time to end what it has begun.

## Scope

In: the service `live` in `docker/docker-compose.yml`, a test of its value, the living spec `decisions`.

Out: a change of the API or the web app, the other services, the limit of 60 seconds that the page waits.

## Behaviour

1. When Docker stops the live instance, a running approval or answer has 70 seconds to end. That is the 60 seconds that the page waits for an answer, and 10 more.
2. Without a running approval or answer the instance stops as fast as today.

## Acceptance criteria

- [ ] A test reads `docker/docker-compose.yml` and fails when the service `live` has no time to stop, or one that is not longer than the limit of the page.
- [ ] No file of `apps/api/src`, `apps/web/src` or `packages/*/src` changes, except to export the limit of the page for the test.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The setting of Compose is `stop_grace_period`.
- The API waits already: `beforeApplicationShutdown` in `live-github-gateway.ts`, with a test in `live-comment-failures.integration.spec.ts` and one in `live-approval-failures.integration.spec.ts`. So behaviour 1 needs no new test of the API.
- The limit of the page is `DEFAULT_DECISION_TIME_LIMIT_MS` in `packages/adapters/backend-api/src/create-backend-api.ts`.
- Measured on 2026-12-27 with the image of `docker/Dockerfile`, recorded data and a stop time of 70 seconds: without a running request the container ended in less than a second, with the exit code 0. So behaviour 2 holds without a change.
- Only the owner starts the live instance. Do not run `pnpm compose:up`, do not use port 4100 and do not read `apps/api/.env`.
- The story has no change that a user sees on a page, so it needs no visual QA.
