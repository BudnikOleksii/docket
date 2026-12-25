# apps/api

NestJS API. Listens on `127.0.0.1` only; every route starts with `/api`.

- **Layers:** controller → service → repository, one directory per module in `src/modules/`. Only a repository gets `DRIZZLE`.
- **Every injected parameter needs `@Inject(...)`**, and an injected class must not be `import type`: the tests compile with SWC.
- **`modules/github`:** the port `GitHubGateway` with a fixture and a live gateway; `DOCKET_GITHUB` picks one. Another module uses `GitHubService`.
  - `github-client.ts` is the only user of octokit and only reads: `create-octokit.ts` refuses every method but `GET`. No error of octokit leaves the client, because its text may repeat the token.
  - `live-github-gateway.ts` decides when GitHub is asked, `repository-reader.ts` reads one repository completely or not at all, `item-reader.ts` the parts of one item that may have changed (it checks the head of an open pull request after its files), `github.repository.ts` stores the answers.
- **`modules/queue`:** `GET /api/queue`. The rules are pure functions: the current time and the time zone are parameters. `queue-days.ts` lists the merges, `waiting-list.ts` what waits for the owner; `scripts/afk` is the model of the second, and no code is imported from there. The answer names every checked repository with the time its data was read (`readAt`, from the gateway, never the clock). A reason is a code of `@docket/config` with values, never a sentence.
- **`modules/item`:** `GET /api/items/:owner/:repo/:number`, one open pull request with the diffs of its risky files, a merged one with its questions and changed specs, or an open issue with its open deviations; `state` tells the three forms apart. An open pull request and an issue also have the comment of the agent that the reason is about. It asks `QueueService`, so page and card come from the same rules: `getMergeFindings` gives the reasons of a merge together with what they count. `waiting-details.ts` of the queue gives the deviations and that comment, `requirement-list.ts` the requirements of a story; `story-review.ts` reads the items of the review; `prepare-review-item-list.ts` here makes their proofs, claims, groups and order. Every 404 has the code `ITEM_NOT_KNOWN`.
- A DTO of two modules is in `src/shared/dtos/`.
- **Environment:** `src/app/env.schema.ts` is the only reader of `process.env`. Its errors name a variable, never its value.
- **Database:** Drizzle. A table goes into `src/database/schemas/<name>.schema.ts`, then `pnpm --filter @docket/api db:generate` writes the migration into `src/database/migrations/`. Never edit a migration by hand. `main.ts` applies them at the start. Tables: `repository`, `item_snapshot`, both a cache of public answers without the token.
- **OpenAPI:** the build writes `openapi.json` (git-ignored). `HealthController.check` becomes the operation `healthCheck`. After a change of a route or a DTO run `pnpm generate:client` and commit the result.
- **Application:** `configureApplication` sets the prefix and, in live mode, the `Host` check; `main.ts`, `emit-openapi.ts` and the tests call it.
- **Tests:** unit specs next to the code; `test/integration/*.integration.spec.ts` boot the real `AppModule`, and the one that needs the database starts PostgreSQL with Testcontainers and needs Docker. `test/contract/` compares the rules of the queue with `scripts/afk`: its output goes to our parser and on to the items of the answer, both judge the same risky files, and both read the same requirements with the same hashes from the text of a story; `turbo.json` makes a change there run the tests again.
- **Recorded GitHub data:** `fixtures/github/`, described in its `README.md`. The fixture gateway reads it; its current time is the time of the recording.
- **Live mode, only for the owner; no agent starts it or calls port 4100.** From the main checkout:
  1. Make a fine-grained token for the listed repositories only, with read access to Contents, Issues and Pull requests (Metadata comes with them), and no write access.
  2. Add `DOCKET_GITHUB_TOKEN=<token>` and `DOCKET_REPOSITORIES=owner/name,owner/name` to `apps/api/.env`.
  3. `pnpm compose:up`, then open `http://127.0.0.1:4100`; `localhost` gets 403. `pnpm compose:down` stops it and keeps the data.
  - `docker/docker-compose.yml` sets `DOCKET_GITHUB=live`, the database and `DOCKET_LISTEN_HOST=0.0.0.0`, which only a container needs: the port is published on `127.0.0.1`. Live mode ignores `PORT`.
- This package compiles with TypeScript 6 (`catalog:nest-ts6`); the rest of the repository uses 7.
