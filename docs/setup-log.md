# Setup log

One row for each intervention: anything a person or an orchestrator session did because the setup could not go on alone or did something wrong. The form and the categories are in [bootstrap-plan.md](bootstrap-plan.md#what-to-record).

**Dates:** first commit of the skeleton 2026-12-24; first story merged: 2026-12-24 (#10, the trial story, in #11); first screen the owner has seen: not yet.

## Interventions

| Date | Story | What happened | Who acted | Category | Minutes | What changed in the setup |
|---|---|---|---|---|---|---|

None in the trial story #10.

## Trial story

#10, merged by the runner in #11 on 2026-12-24. It does not count in the numbers of D1 to D5.

| What | Value |
|---|---|
| Cost | 6.38 USD: team lead 5.47, code reviewer 0.91 |
| Time | 39 minutes from the start of the runners to the merge; 23 minutes of model ticks, 21 of them by the team lead |
| Ticks | 18, 7 of them with a model; none broken, none stopped for a person |
| Review rounds | one each: spec review, local review, code review. No must-fix finding, no fix round |
| Interventions | 0. Counted separately: an orchestrator session started and stopped the loop with the owner's permission |

What it showed. Only the first finding is fixed:

| Category | Finding |
|---|---|
| permission | `docs/ai/project-profile.md` tells a role to stop the servers it started, and `guard-bash.mjs` refuses `kill` in an unattended run. Refused twice, in `implement` and in `review`; no result was lost. Fixed: `pnpm servers:stop` stops only the servers of its own worktree, and the guard stays as it is. A finding for supertool. |
| environment | `docs/ai/knowledge/visual-qa.md` names `playwright-cli`, which is not installed on the machine. Both roles found another way to take the screenshots. |
| environment | The local reviewer reported Node 24.19.0, not the 26.15.1 of `.nvmrc`. The version was not checked before the runners started, so the cause may be the shell that started them. |
| role | The implementer did not see the new e2e tests fail before the change. |
| script | The code reviewer was in its backoff when the pull request came: it started 13 minutes after the pull request was opened, 11 minutes after CI was green. |
| script | The runner cannot stop after one story. The merge tick makes the next stories `ready`, and the next tick starts at once, so a watch script created `.afk/STOP` one second after the merge. |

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
| 2026-12-24 | `run-gates.mjs`, `scripts/ops` tests | One gate more, `setup:check`; the tests of `scripts/setup` run with those of `scripts/ops`. | New here. |
| 2026-12-24 | `check-i18n-parity.mjs` | Compares only the locale list; no labels of a language switcher. | No switcher yet. |
| 2026-12-24 | `check-ai-setup.mjs`, budget | A shorter exception list; its own size budget. | The list names paths of supertool in the code. |
| 2026-12-24 | CI, Dependabot, PR template | One variable in the environment, read-only permissions, no Docker section, a web-stack group, its own template. | Another stack; card numbers of supertool say nothing here. |
| 2026-12-24 | Skills, rules, commands left out | `feature-slice`, `slice-migration`, `vercel-composition-patterns`, `grill-me`, `next-navigation.md`, the command `fix-issue`. | Next.js, a migration that Docket does not have, or not in the transfer table. |
| 2026-12-24 | `packages/shared/lib` | Not created. | No story needs it yet; a package is created by its first story. |
| 2026-12-24 | `scripts/afk` | Nothing, except the own `repository.test.mjs`. Taken from `b447673f` (S1b). | As planned. |
| 2026-12-24 | afk needs a root `.env.example` | `afk:comment` reads this file before every post and fails without it. Docket keeps its variables in `apps/api/.env.example`, so the root file has no variables, only a comment. | The path is fixed in `redact.mjs`. A finding for supertool: the path belongs into the config, or a missing file means no names. |
| 2026-12-24 | The guard against `.env*` | The owner creates the root `.env.example` by hand: `guard-bash.mjs` stops an agent from writing any `.env*` file, examples included. | The rule is right for secrets, but a story that adds a variable (D4) will meet it too. |
| 2026-12-24 | `.claude/settings.json` | `curl` only to ports 4000 and 4001; without Notion and compose; the stamp name. | The live mode on 4100 will be able to approve. The rule matches a prefix, so it stops accidents, not intent. |
| 2026-12-24 | `afk.config.json` | Prefix `DOCKET-` and the risky paths of the bootstrap plan. | D2 builds the gateway, so its pull request waits for `approved`, although the story table said no. |
| 2026-12-24 | Manifest | `setup-manifest.json`, `pnpm setup:check` (a gate and a CI step), `pnpm setup:pull --from <checkout>`. | 630 files are locked, 49 are edited and listed with a reason. |
| 2026-12-24 | All roles | `TOOLS-<n>/` is `DOCKET-<n>/`, `@supertool/` is `@docket/`. `afk-preamble` and `afk-team-lead` have no other change. | Names of the project. |
| 2026-12-24 | `afk-implementer`: knowledge delta | The documents to update are those of `docs/ai/project-profile.md`, "Documents". | It named `target-architecture.md` and `docs/modernization/decisions.md`. |
| 2026-12-24 | `afk-implementer`: merge conflict | The generators and the steps for Drizzle migrations moved to the profile. The command for visual baselines is gone. | Facts of the project; Docket has no baselines. |
| 2026-12-24 | `afk-reviewer`: visual QA | Ports and the start of the app come from the profile. The sign-in as the seeded operator is gone. | It named 3000 and 3001; Docket has no sign-in. |
| 2026-12-24 | `afk-spec-writer`: sources | It reads the documents the story links to, not PRD files or cards. | Neither exists here. |
| 2026-12-24 | `afk-spec-writer`: capability | The list is in `docs/architecture.md`, "Capabilities". | It named `target-architecture.md`. |
| 2026-12-24 | `afk-spec-writer`, `afk-spec-reviewer`: slice migration | The step and its check are gone, "or card" too. | Docket has nothing to migrate and no cards. |
| 2026-12-24 | `afk-code-reviewer`: rules | Reads `docs/architecture.md` as the target; the examples of `[review]` and `[ci]` rules are those of Docket; the heading is "Hard rules". | It repeated the hard rules of supertool: money strings, reference repositories. |
| 2026-12-24 | `afk-code-reviewer`: requirements | The source is the issue only. | It looked for a card first. |
| 2026-12-24 | `afk-code-reviewer`: knowledge delta, not reviewed, example | `docs/architecture.md` and `docs/decisions.md`; without `docs/history/**`; the example of a missing file is `packages/shared/ui/AGENTS.md`. | Files that do not exist here. |
| 2026-12-24 | `phase-rules.md` | `docs/architecture.md` before a new dependency; "Where to look next" instead of "pattern authority". | The file and the section have other names. |
| 2026-12-24 | `create-pr`, `review-comments` | No cards and no CodeRabbit; other examples. | Not used here. |
| 2026-12-24 | `docs/sdd/spec.md` | The place of the decisions and the architecture, port 4000, the example of the risky paths, no capability has a file yet (this sentence is gone since #11). The decisions `T-…` are linked in supertool. | Bound lines. Section 2 still names `docs/product/prds/` and `pnpm afk:inbox`: they are planned parts of afk. |
| 2026-12-24 | `.claude/rules` | `react`, `i18n` and `styles` rewritten, one line of `javascript`. | Next.js, next-intl and the tokens of supertool. |

## Stack notes

- `pnpm-workspace.yaml` lists versions in `minimumReleaseAgeExclude`: they were younger than the age pnpm asks for on the day of the skeleton. Remove an entry when its version is old enough.
- Vite 8 names `sass ^1.70.0` as its peer and the repository uses sass 2: a warning on install, the same as in supertool.
- The API and the client package compile with TypeScript 6, because the NestJS build and the client generator do not run on 7.
