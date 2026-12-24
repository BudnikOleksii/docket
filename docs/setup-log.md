# Setup log

One row for each intervention: anything a person or an orchestrator session did because the setup could not go on alone or did something wrong. The form and the categories are in [bootstrap-plan.md](bootstrap-plan.md#what-to-record).

**Dates:** first commit of the skeleton 2026-12-24; first story merged: not yet; first screen the owner has seen: not yet.

## Interventions

| Date | Story | What happened | Who acted | Category | Minutes | What changed in the setup |
|---|---|---|---|---|---|---|

## Carried over with changes

What had to be edited in a file taken from supertool while the skeleton was built, and why.

| Date | Part | What was changed | Why |
|---|---|---|---|
| 2026-12-24 | All files | The scope `@supertool/` is `@docket/`, `SUPERTOOL_*` variables are `DOCKET_*`, and the names of the lock, the stamp and the containers follow. Taken from commit `63835442`. | Another project on the same machine. |
| 2026-12-24 | Lint contour: Next.js | Removed `next-boundaries/*` and `configs/next.json`; the Next entries left `base.json`. | Docket has no Next.js. |
| 2026-12-24 | Lint contour: router | Added `router-boundaries/allowed-places` with a test and four fixtures: TanStack Router only where the route files and the shell are. | The same border that `next-boundaries` holds in supertool. |
| 2026-12-24 | Lint contour: `segment-imports` | The lists name use-intl and TanStack Query instead of the Next modules. | Another stack. |
| 2026-12-24 | Lint contour: `no-state-no-transport` | A surface may import from an `api` segment. | TanStack Query is the home of server data in Docket, not a server component. |
| 2026-12-24 | Lint contour: `package-map`, `shared-subpaths` | An app may import `@docket/ui`, but only `src/styles`. | The Vite entry loads the global style sheet; in supertool the shell does. |
| 2026-12-24 | Lint contour: lists | `architecture-limits.json` is `{}` and `countPropertyList` is empty. `money-tracker` stays only as an example in fixtures. | Docket starts without exceptions. |
| 2026-12-24 | Lint contour: left as it is | `auth-sdk`, `money-string`, `cookies`, `ui-vendors` and `frontend-location` guard nothing in Docket yet. Some messages still point to documents of supertool (`T-…`, `§…`). | A smaller difference is easier to update. The messages are a finding for supertool. |
| 2026-12-24 | Lint contour: `base-limits.mjs` | A base commit without `packages/lint-config` counts as a base with no limits, and every limit then counts as raised. | The CI of the first pull request failed: the script knew only a base that has the contour. A finding for supertool: any new project meets it. |
| 2026-12-24 | `e2e-run.mjs` | Ports 4000, 4001, 5443, 4200; the build gets only `DATABASE_URL`. | The ports and the environment are written in the script, not in a config. |
| 2026-12-24 | `changed-areas.mjs`, `turbo.json` | Without the path of the theme switcher. | No such file. |
| 2026-12-24 | `check-pinned-versions.mjs` | Without the check of Dockerfiles. | No Dockerfile yet. |
| 2026-12-24 | `run-gates.mjs` | Without `afk:specs`. | It comes back with step 7. |
| 2026-12-24 | `check-i18n-parity.mjs` | Compares only the locale list; no labels of a language switcher. | No switcher yet. |
| 2026-12-24 | `check-ai-setup.mjs`, budget | A shorter exception list; its own size budget. | The list names paths of supertool in the code. |
| 2026-12-24 | CI, Dependabot, PR template | One variable in the environment, read-only permissions, no Docker section, a web-stack group, its own template. | Another stack; card numbers of supertool say nothing here. |
| 2026-12-24 | `.claude/`, skills, `docs/ai/knowledge` | Not carried over yet. | Step 7. |
| 2026-12-24 | `packages/shared/lib` | Not created. | No story needs it yet; a package is created by its first story. |

## Stack notes

- `pnpm-workspace.yaml` lists versions in `minimumReleaseAgeExclude`: they were younger than the age pnpm asks for on the day of the skeleton. Remove an entry when its version is old enough.
- Vite 8 names `sass ^1.70.0` as its peer and the repository uses sass 2: a warning on install, the same as in supertool.
- The API and the client package compile with TypeScript 6, because the NestJS build and the client generator do not run on 7.
