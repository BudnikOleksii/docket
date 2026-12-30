# Docket

A local attention queue for repositories that a coding agent works in. pnpm + Turborepo monorepo: a React app built by Vite, a NestJS API, PostgreSQL. It runs on one machine for one user, without a sign-in. The GitHub repository is **public**: commit nothing internal, no token and no personal data.

This file says what is where and which file to read for which task. Today it has three screens: the queue (what waits for the owner and what was merged), the page of an item, and the settings, which show the repositories that Docket reads and what the token can do there, and where the owner adds and removes them (only in live mode) and chooses the theme and the language. An open pull request shows what the review says about the story and the lines on risky paths, a merged one the questions that nobody answered and the changed specs, an open issue which requirement is not met and what the agent asks. It reads GitHub, or recorded files, which is the default. An open pull request that needs it has a button that approves exactly the commit on the page. On an issue that waits, and on every open pull request, the owner can also write a comment; on an issue where the agent stopped, sending it also removes the label that stops the agent. From a question of a merged pull request, or from a row without questions, the owner can create an issue in a dialog. Docket writes nothing else to GitHub. On a merged pull request the owner ticks the questions, or marks a row without questions as seen; both are kept only in the database of Docket and can be taken back.

## Map

```
apps/
  web/          Vite entry, thin route files, messages                    → apps/web/AGENTS.md
  api/          NestJS API, owns PostgreSQL                               → apps/api/AGENTS.md
  storybook/    component playground, story and a11y tests                → apps/storybook/AGENTS.md
  e2e/          Playwright suite in a pinned browser container            → apps/e2e/AGENTS.md
packages/
  shared/core/     @docket/core: API contract types, ports, pure primitives; also used by the API
  shared/config/   @docket/config: locales, themes and message namespaces; also used by the API
  shared/ui/       @docket/ui: tokens, fonts, global styles, components  → packages/shared/ui/AGENTS.md
  adapters/backend-api/  @docket/adapter-backend-api: the generated API client behind the port `BackendApi`
  adapters/key-value-store/  @docket/adapter-key-value-store: the browser storage behind the port `KeyValueStore` → packages/adapters/key-value-store/AGENTS.md
  entities/        @docket/entities: the slices `item`, `repository`     → packages/entities/AGENTS.md
  features/        @docket/features: the slices `item-approve`, `item-answer`, `item-mark-seen`, `issue-create`, `repository-manage` → packages/features/AGENTS.md
  surfaces/        @docket/surfaces: one slice per screen                → packages/surfaces/AGENTS.md
  app-shell/       @docket/app-shell: ports and provider tree            → packages/app-shell/AGENTS.md
  lint-config/     oxlint configs and the architecture rules              → packages/lint-config/AGENTS.md
  stylelint-config/  typescript-config/
docker/         the development database, the live instance
scripts/afk/    the runner and the state scripts of afk, the same files as in supertool
scripts/        gates, CI change detection, push checks, machine lock, i18n parity, checks of the setup
docs/           brief, architecture, design, decisions, stories, afk contract (sdd), knowledge for agents (ai)
```

`docs/architecture.md` names more packages (`lib`, more adapters). A package is created by the first story that needs it, together with its `AGENTS.md`. The lint rules for them exist already.

Dependency direction: `core` → `config` → `lib` → `ui` → `entities` → `features` → `surfaces` → `app-shell` → `apps/web`. Adapters import only `core`, and only `app-shell` imports adapters. `apps/api` imports `core` and `config` only. `apps/web` takes only `src/styles` from `ui`.

## Commands

Node 26.15.1 (`.nvmrc`); pnpm switches itself to the pinned version.

```bash
pnpm install
pnpm --filter @docket/api db:up   # the development database on :5442 (db:down removes the container, not the data)
pnpm compose:up         # the live mode on :4100, started by the owner only; compose:down stops it
pnpm dev                # web :4000 (proxies /api), API :4001, Storybook :4006; needs apps/api/.env, see .env.example there
pnpm gates              # every gate below with the environment of CI, in two parallel streams
pnpm build | type-check | test | lint | lint:arch | lint:arch:fixtures | stylelint | fmt:check
pnpm i18n:parity        # en and uk have the same keys
pnpm ai:check           # this setup: size budget, dead paths, AGENTS/CLAUDE pairs
pnpm setup:check        # the files taken from supertool are unchanged; lists every intended difference
pnpm afk:loop <role>    # started by the owner, or by a session the owner told to; --dry-run --once shows what it would do
pnpm generate:client    # build the API, then regenerate the contract types and the client
pnpm test:e2e           # normally run by the pull request; by hand one spec, see apps/e2e/AGENTS.md
pnpm playwright-cli     # a browser for captures, see docs/ai/knowledge/visual-qa.md
pnpm push               # architecture rules when the change needs them, then the push
```

- One package: `pnpm --filter @docket/<name> <script>`.
- Turbo replays cached results. When a gate is your proof, use `pnpm gates` or add `--force`.

## Hard rules

The tag says who watches the rule: a CI job or only the reviewer.

1. **The browser never holds a GitHub token**, and the API never returns or logs one. `[review]`
2. **The API is reached only through the generated client.** A hand-written `fetch` to `/api/*` is a defect. `[ci: arch-contour]`; a stale client fails `[ci: client-drift]`
3. **Repositories are the only layer that touches the database**: controllers → services → repositories. `[ci: arch-contour]`
4. **Every user-facing string lands in both locales in the same commit.** `[ci: i18n-parity]`
5. **Tests ship in the same change as the behaviour.** `[review]`
6. **Exact dependency versions only**, and no eslint or prettier: this repository uses oxlint and oxfmt. `[review]`
7. **No entry in `packages/lint-config/architecture-limits.json`.** The list of exceptions is empty and stays empty. `[review]`

## Conventions

- Files and directories are kebab-case; a component file and its test, story and style sheet are PascalCase.
- Tests sit next to the code: `*.spec.ts` in the API, `*.test.ts(x)` elsewhere.
- A constant used by more than one package lives once, in `@docket/config`.
- Commits are conventional commits. Branches are `DOCKET-<issue>/<kebab-description>`. `main` receives squash merges of pull requests only.
- Never push with `--no-verify`. Remove the containers you created; never touch others.
- supertool is the source of this setup. A file with the mode `same` or `renamed` in `setup-manifest.json` is changed there first and comes with `pnpm setup:pull`; why something had to differ is in `docs/setup-log.md`.

## Where to look next

| If you are about to…                     | Read                                                    |
| ---------------------------------------- | ------------------------------------------------------- |
| Understand the product or a term         | `docs/brief.md`                                         |
| Add a package, a dependency or a pattern | `docs/architecture.md`                                  |
| Build something a user sees              | `docs/design/README.md` and the mockups next to it      |
| Check who decided what, or decide        | `docs/decisions.md`, before it `docs/open-questions.md` |
| Write or run a test                      | `docs/ai/knowledge/testing.md`                          |
| Look at a screen                         | `docs/ai/knowledge/visual-qa.md`                        |
| Work as an afk role                      | `docs/sdd/spec.md` and `docs/ai/project-profile.md`     |
| Take a story                             | the GitHub issue; its first text is in `docs/stories/`  |

A PR that changes how the system is built updates the document that describes it, and says so in a line `Knowledge delta:`. A rule never describes something that does not exist.
