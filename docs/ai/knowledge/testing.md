# Testing recipes

Long-form companion of the root `AGENTS.md` (hard rule 5: tests ship in the same change as the behaviour).

## What runs where

| Kind | Where | Tool |
|---|---|---|
| API unit specs | `apps/api/src/**/*.spec.ts`, next to the code | Vitest + SWC |
| API integration specs | `apps/api/test/integration/<feature>.integration.spec.ts` | Vitest; with Testcontainers and Docker when the endpoint reads the database |
| Contract with the scripts of afk | `apps/api/test/contract/*.contract.spec.ts` | Vitest; runs `scripts/afk` and reads the result with Docket's parser |
| Unit and component tests of the packages | `src/**/*.test.ts(x)`, next to the code | Vitest |
| Story tests and the a11y gate | `apps/storybook/src/stories/` | Vitest browser mode; an axe violation fails |
| Lint rules | `packages/lint-config/**/*.test.mjs` and its fixtures | Vitest, `pnpm lint:arch:fixtures` |
| Repository scripts | `scripts/**/*.test.mjs` | Vitest |
| Browser flows | `apps/e2e/src/specs/` | Playwright in a pinned container |

`apps/web` has no Vitest: it holds only the entry, thin routes and messages. `packages/shared/ui`, `packages/entities`, `packages/features`, `packages/surfaces` and `packages/app-shell` run their component tests in jsdom with Testing Library; the next package with a React component takes the same `vitest.config.mts` and `vitest.setup.ts`. Tests of entities, features and surfaces show the real messages of both languages, read from `apps/web/messages/` by `test/read-messages.ts`, and get a plain object as the port. `packages/adapters/preferences` also loads the real `apps/web/index.html` in jsdom and runs its script. jsdom has no layout and applies no media query, so sizes and computed styles belong in the `play` function of a story. A story of a feature shows the real messages too: `.storybook/main.ts` reads them from the disk.

## Running

- One package: `pnpm --filter @docket/<name> test`. One file: `pnpm --filter @docket/<name> exec vitest run <file>`.
- Turbo caches `test`. When the run is your proof: `pnpm turbo run test --filter=@docket/<name> --force`. Never `pnpm --filter @docket/<name> test --force`: `--force` then reaches vitest, which rejects it.
- Do not run the whole `pnpm test:e2e` as an extra step. The job `e2e` of the pull request runs it when the change can affect the app; a push does not. Run one spec yourself when you wrote or changed it, or when the change is visible in the baselines: `apps/e2e/AGENTS.md`.

## API specs

- Nest finds a dependency by decorator metadata, so every injected parameter needs `@Inject(...)` and must not be an `import type`.
- One unit spec per controller and service. Mock the layer below, not the database driver.
- An integration spec boots the real `AppModule`. When the endpoint reads the database, it starts its own PostgreSQL container and applies the real migrations; otherwise the address of a closed port is enough. The examples are in `apps/api/test/integration/`. Go through HTTP.
- No test needs a token or the network. GitHub is the recorded files in `apps/api/fixtures/github/`, a small file written by hand next to the test, or the local GitHub.
- **The local GitHub** (`apps/api/test/helpers/local-github.ts`) is an HTTP server with open and closed items, labels, pushes, pages, ETags and 304. `useLocalGitHub` fails a test that sent anything but `GET`. `useWritableGitHub` allows exactly the two writes of an approval of `owner/demo` #5, body included, and plays them; `useAnswerableGitHub` allows the comments on an item and the removal of `needs human`, and `useDecidableGitHub` both. `useIssueGitHub` allows only new issues in `owner/demo` with a title and a text. `intercept` answers with a failure or a delay, and then a write did not happen (one that `holdAnswers` only holds did); `changeAfterRequest` changes GitHub right after a chosen request, for example with `push`; `rename` gives a repository another name and answers every address with the old one with a 301.
- `start` of `useLiveApp` and `useLiveQueue` goes through `startApplication` like `main.ts`, so it does the import of the first start: `repositoryNameList` fills an empty list, and a second `start` in the same test ignores it. `LiveApp.fetchRepositoryList`, `addRepository` and `removeRepository` use the list through HTTP.
- `useLiveApp().startRecorded()` starts recorded data with a real database. `LiveApp.approve`, `comment`, `createIssue`, `addRepository`, `removeRepository`, `markSeen` and `unmarkSeen` send the headers that a writing request needs.
- `useLiveQueue` (`test/helpers/live-queue.ts`) adds the real `AppModule` in live mode and PostgreSQL. Only `Date` is faked there, because HTTP and PostgreSQL need the real timers.

## Before you call it done

`pnpm gates` (`scripts/ops/run-gates.mjs`) runs formatting, the AI setup check, the setup check, i18n parity, `afk:specs check`, lint, stylelint, `lint:arch`, build, type-check and tests in two parallel streams, with `--force` and the placeholder environment of `ci.yml`, so it works in a fresh worktree. After a change in `packages/lint-config` also run `pnpm lint:arch:fixtures`. CI runs the same gates plus `client-drift`, the story tests and the e2e suite.
