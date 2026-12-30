# Tasks

Story: #104

The decisions that are not obvious are in `design.md`; the texts are in the delta. Every message lands in `en` and `uk` together. No agent starts the live mode or calls port 4100: the API is tested with the local GitHub, the page with answers made by hand. `apps/api/src/modules/github/` is a risky path.

Codes (`packages/shared/config/src/connection/`)

- [ ] The codes of `design.md`, "The answer": what is known about reading and about writing. Writing has no code that says that it works.

Gateway

- [ ] `test/helpers/local-github.ts`: answers `GET /user` with `tokenLogin` and `GET /repos/{owner}/{name}/branches`, and gives `GET /repos/{owner}/{name}` the keys `permissions` and `archived`, which a test can change. The default is a role that may write.
- [ ] Test first (`connection-reader.spec.ts`): the table of `design.md`, "What a check asks", one row after the other: the login, each part of the reading, the role, an archived repository, a refused token at the first and at a later request, a limit, no answer. Every request is a `GET`. Then `connection-reader.ts` and its schemas in `github-response.schema.ts`; `repositorySchema`, which an adding uses, stays as it is.
- [ ] Take the check for a limit of any repository out of `RepositoryAdder.checkMayAsk` into a function that the connection uses too; the tests of the adding stay green and unchanged.
- [ ] Test first (`live-github-gateway.spec.ts`): `fetchConnection` sends nothing during a limit, keeps a limit that it meets for the next adding, ends after `maxWaitMs` with what it knows, stops at the shutdown, and stores nothing in `repository`. Then the method in `GitHubGateway`, `LiveGitHubGateway` and `GitHubService`.
- [ ] Test first (`fixture-github-gateway.spec.ts`): the connection of recorded data. Then the method in `FixtureGitHubGateway`.

Module `connection` (`apps/api/src/modules/connection/`)

- [ ] Test first: the service and the controller with `GET /api/connection` and its DTOs in OpenAPI.
- [ ] Integration specs (`live-connection.integration.spec.ts`, and one for recorded data with a closed database port) for the scenarios of "The state of the connection to GitHub".
- [ ] `token.integration.spec.ts`: the scenario "Search for the token", with the answer of every status it names, and the captured output of the process. The interceptor repeats the token in the body and in a header, as the tests there do.

Generated client, port and adapter

- [ ] `pnpm generate:client`; commit the generated files. A second run changes nothing.
- [ ] Test first (`create-backend-api.test.ts`): `fetchConnection` asks `GET /api/connection` and returns the answer; an error and no answer within 10 seconds reject; the signal of the caller ends the request. Then `BackendApi` in `@docket/core` and the adapter.

Page

- [ ] Test first (`packages/entities/src/repository/api/`): the query of the connection: its key has the names in the list, and it has no interval (`design.md`, "When the page asks").
- [ ] Test first (`SettingsScreen.connection.test.tsx`), one scenario of the two requirements of the page after the other, with the texts in both languages. Then `ConnectionSection` between `RepositorySection` and `PreferenceGroups`, with the login and the names through `GithubNames`, and the messages in the namespace `settings`.
- [ ] Give the stand-ins of the API in the other settings tests and in `packages/surfaces/test/` the new method. Tests that list the headings or the list items of the whole page change only by the new group and stay as strict; none is weakened.

Browser (`apps/e2e`)

- [ ] `settings.spec.ts`: with the recorded data the group "GitHub" says that this is demo data, in English and in Ukrainian.
- [ ] The group changes the 8 pictures `settings-*`: write them again as `apps/e2e/AGENTS.md` says, look at each, and run `pnpm --filter @docket/e2e test:e2e --build src/specs/settings.spec.ts` and `… src/specs/settings-look.spec.ts`. No other picture changes.
- [ ] Visual QA (`docs/ai/knowledge/visual-qa.md`) in both themes and both languages at 1440 and 412 px: recorded data, and with answers made in the browser: a login with three repositories (reading works, no access, not known; one long name), a refused token compared with `docs/design/mockups/states.html`, GitHub that does not answer, the API that does not answer, loading. axe and the sideways scroll on each. Hand the differences from the mockup over for the PR body.

Documents and proof

- [ ] Update `docs/architecture.md` ("API": the route; "Reading GitHub": what a check asks, and that a limit stops it; "Not verified": the meaning of `permissions` for a fine-grained token was not tried), `docs/design/README.md` ("Settings", if it says something else), the root `AGENTS.md` (what the settings show), `apps/api/AGENTS.md` (the module and the reader), `AGENTS.md` of entities and surfaces. Name them in the `Knowledge delta:` line of the PR body.
- [ ] Archive (`docs/sdd/spec.md` §9.3): apply the delta to `docs/specs/repositories/spec.md`, whose purpose then also names the state of the connection, and move this folder to `docs/changes/archive/<YYYY-MM-DD>-the-state-of-the-connection/`.
- [ ] Gates: `pnpm turbo run test --filter=@docket/api --filter=@docket/config --filter=@docket/adapter-backend-api --filter=@docket/entities --filter=@docket/surfaces --force`; `pnpm lint:arch` with `packages/lint-config/architecture-limits.json` unchanged; then `pnpm gates` green on the last commit; hand its last line over for the PR body.
