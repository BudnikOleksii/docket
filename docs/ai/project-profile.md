# Project profile

The facts of this repository that the afk roles need. The roles name a section of this file instead of the fact.

## Ports and visual QA

| What | Port |
|---|---|
| Web app | 4000 |
| API | 4001 |
| Storybook | 4006 |
| Live mode, started by the owner only | 4100 |
| e2e browser | 4200 |
| APIs of the e2e tests that approve, comment or mark | from 4300 |
| Development database | 5442 |
| e2e database | 5443 |

Never call port 4100: it can write to GitHub in the name of the owner.

To start the app from a worktree, which has no environment file, each step from the root of the worktree:

1. `pnpm gates build`.
2. `docker compose -p afk-<agent-id> -f apps/e2e/docker-compose.yml up --detach --wait postgres`.
3. The API, in the background: `PORT=4001 DATABASE_URL=postgres://docket:docket@127.0.0.1:5443/docket_e2e node apps/api/dist/main.js`. These are the constants of `apps/e2e/src/constants/environment.ts`.
4. The web app, in the background: `pnpm --filter @docket/web preview`. It proxies `/api` to 4001.

There is no sign-in. GitHub data comes from the recorded files in `apps/api/fixtures/github/`, never from the network.

Afterwards run `pnpm servers:stop` from the worktree: it stops what listens on 4000, 4001 and 4006 and was started in this worktree, and leaves every other process. Do not use `kill`: the bash guard refuses it in an unattended run. Then `docker compose -p afk-<agent-id> down --volumes` and `pnpm docker:clean --project afk-<agent-id>`.

## Generated files

| File | Generator |
|---|---|
| `pnpm-lock.yaml` | `pnpm install --no-frozen-lockfile` |
| `packages/shared/core/src/api-contract/`, `packages/adapters/backend-api/src/generated/` | `pnpm generate:client` |
| `apps/web/src/routeTree.gen.ts` | `pnpm gates build` |
| `apps/api/src/database/migrations/` | the next section |

## A conflict in the migrations

Git reports a conflict only in `meta/_journal.json` and in a `meta/<NNNN>_snapshot.json` with the same number; the `<NNNN>_<name>.sql` files have different names, so both stay without a conflict. The folder is `apps/api/src/database/migrations`.

1. `git diff --name-only --diff-filter=A origin/main -- apps/api/src/database/migrations` lists the `.sql` files and snapshots that only this branch has. Note any hand-written SQL in them, then `git rm` each one.
2. Take `meta/_journal.json` and each conflicting snapshot from `main` with `git show origin/main:<path> > <path>`. This also drops the journal entries of this branch. Then `git add` the folder.
3. `git diff --stat origin/main -- apps/api/src/database/migrations` prints nothing: the folder is the one of `main`.
4. Resolve the schema files, run `pnpm --filter @docket/api db:generate`, and put the hand-written SQL into the new migration. After `git add` the same `git diff` shows one new `.sql`, one new snapshot and the changed journal.

## Documents

| What | Where |
|---|---|
| How the system is built, the capabilities | `docs/architecture.md` |
| Decisions | `docs/decisions.md` |
| Rules of one package | the `AGENTS.md` next to it |
| Requirements of a story | the GitHub issue, nothing else |
| Look of the screens | `docs/design/README.md` and `docs/design/mockups/` |
