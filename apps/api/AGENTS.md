# apps/api

NestJS API. Listens on `127.0.0.1` only; every route starts with `/api`.

- **Layers:** controller → service → repository, one directory per module in `src/modules/`. Only a repository gets `DRIZZLE`.
- **Every injected parameter needs `@Inject(...)`**, and an injected class must not be `import type`: the tests compile with SWC.
- **`modules/github`:** the port `GitHubGateway`, today only with the fixture gateway. Another module uses `GitHubService`.
- **`modules/queue`:** `GET /api/queue`. The rules are pure functions: the current time and the time zone are parameters. The answer names every checked repository with the time its data was read (`readAt`, from the gateway, never the clock). A reason is a code of `@docket/config` with values, never a sentence.
- **Environment:** `src/app/env.schema.ts` is the only reader of `process.env`. Its errors name a variable, never its value.
- **Database:** Drizzle. A table goes into `src/database/schemas/<name>.schema.ts`, then `pnpm --filter @docket/api db:generate` writes the migration into `src/database/migrations/`. Never edit a migration by hand. `main.ts` applies them at the start. There is no table yet.
- **OpenAPI:** the build writes `openapi.json` (git-ignored). `HealthController.check` becomes the operation `healthCheck`. After a change of a route or a DTO run `pnpm generate:client` and commit the result.
- **Tests:** unit specs next to the code; `test/integration/*.integration.spec.ts` boot the real `AppModule`, and the one that needs the database starts PostgreSQL with Testcontainers and needs Docker. `test/contract/` feeds the output of `scripts/afk` to the parser of the queue; `turbo.json` makes a change there run the tests again.
- **Recorded GitHub data:** `fixtures/github/`, described in its `README.md`. The fixture gateway reads it; its current time is the time of the recording.
- This package compiles with TypeScript 6 (`catalog:nest-ts6`); the rest of the repository uses 7.
