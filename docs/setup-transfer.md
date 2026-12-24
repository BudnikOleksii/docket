# What Docket takes from supertool, and how

Read on 2026-12-24 in supertool at `1df9ca61`. Line counts are without tests unless said otherwise. The decisions are in [open-questions.md](open-questions.md).

## In short

- **The afk scripts are almost free of the project.** 5,869 lines, of which five name a branch prefix or a path of supertool. After one story in supertool they can be the same files in both repositories.
- **The roles are bound in about 25 lines:** ports, Drizzle, paths, the places of the documents. A project profile takes these lines out.
- **The most work is in the lint rules and the documents,** not in afk: 206 files of `lint-config` name the package scope, most of them fixtures.
- **Copy the files, and let CI prove that they are still the same.** No template repository, no plugin, no shared package for now.

## The table

"Same" means byte for byte, checked by CI. "Same after rename" means equal once `@supertool/` is read as `@docket/`. "Own" means written for Docket.

| Part | How | What is bound today |
|---|---|---|
| `scripts/afk/**` | **Same**, after S1 (merged) and S1b; only `repository.test.mjs` is own | `TOOLS-` in `afk-loop.mjs:70`, `claim.mjs:33`, `requirements.mjs:22`, `pr-body.mjs:62`; the Storybook path in `story-review.mjs:34`; the package name |
| `afk.config.json` | Own values, same schema | `humans`, `riskyPaths`, limits |
| `.claude/skills/afk-*`, `.claude/agents/afk-*` | **Same**, after story S2 | ports 3000 and 3001, Drizzle steps, generated paths, `docs/modernization/**` as the source of cards and decisions |
| `docs/sdd/spec.md` | **Same**, after S2 | 16 of 446 lines |
| `scripts/ops`: `ci-ok`, `constant-list`, `check-pinned-versions`, `guard-bash`, `push`, `pre-push`, `run-gates` | **Same**, after S2 | next to nothing |
| `scripts/ops`: `machine-lock`, `push-stamp`, `docker-clean*`, `e2e-run`, `changed-areas` | **Same**, after S2 | lock and stamp names, Docker prefix, ports, the database address, the path map |
| `scripts/check-ai-setup.mjs`, `check-i18n-parity.mjs` | **Same**, after S2 | two allowed missing paths; the places of two constants |
| `packages/lint-config` | Same after rename, minus the Next rules | `package-map.mjs`; `next-boundaries/*` (3 rules); parts of `cookies`, `segment-imports`, `no-state-no-transport` |
| `packages/stylelint-config`, `typescript-config` | Same after rename | the Next preset of TypeScript |
| `.claude/rules`: `javascript`, `typescript`, `react`, `styles`, `i18n`, `storybook` | Own copy, edited | examples and paths in 1 to 4 lines each |
| `.claude/settings.json`, `hooks/format.sh`, `.husky`, `commitlint`, `.oxlintrc.json`, `.oxfmtrc.json`, `.lintstagedrc.mjs` | Own copy, edited | the stamp file name; the `curl` line gets ports ([architecture](architecture.md#token-and-safety)) |
| `.github/workflows/ci.yml`, `dependabot.yml`, the actions | Own copy, edited | names, environment, seed |
| Skills `create-pr`, `review-comments`, `grilling`, `handoff` | Copy | `create-pr`: branch names |
| `feature-slice` skill | Later, rewritten | its templates are server actions of Next |
| `docs/ai/knowledge/{testing,visual-qa,ports,skills}.md` | Own, same headings | packages, ports, commands |
| `AGENTS.md` files | Own | everything |
| **Left behind** | | `next-navigation.md`, `slice-migration`, `story-cycle`, `docs/modernization/**`, `docs/history/**`, CodeRabbit (its removal is planned as AI-09), better-auth, the money and date rules, all product code |

**One thing Docket does not have:** cards. In supertool a requirement may be a modernization card. In Docket every piece of work is a GitHub issue, and decisions live in `docs/decisions.md`.

## Three stories in supertool

The owner chose to fix this at the source, so that the comparison proves something. The texts are in [stories/](stories/README.md).

- **S1, the scripts:** a block `project` in `afk.config.json` with the branch prefix and the test path of the stories. After it no file in `scripts/afk` names supertool, except the package name, which becomes `afk`.
- **S1b, the tests of the scripts:** found on 2026-12-24 after S1 was merged. The tests read the config of the repository, so with the config of Docket 128 of 751 fail. With a fixed test config only those about supertool's own values are left.
- **S2, the roles and the machine scripts:** a file `docs/ai/project-profile.md` with the ports, commands, generated files and document places. The roles read it instead of naming them. `scripts/ops` reads its names and ports from the same `project` block.

All touch risky paths, so each needs the owner's `approved`. S1 is enough to start the skeleton, S1b is needed before its step 7; without S2 Docket begins with edited copies of the roles and the difference is recorded as a result of the test.

## How the copies stay equal

| Way | For | Against | |
|---|---|---|---|
| **Copy with a manifest** | works for scripts, skills, agents and documents; a change is an ordinary PR | somebody has to pull updates | **chosen** |
| Template repository | a quick start | a one-time copy, no updates later; brings all product code of supertool | no |
| npm package or git submodule | real versions | skills and agents must lie in `.claude/`; a submodule breaks worktrees and hooks more easily | no |
| Claude Code plugin | made for skills, agents and hooks | does not carry `scripts/afk`, CI or lint; T-17 waits until the roles are stable, and the setup changed in 55 commits in four days (12-20 to 12-23) | later, with the results of this test |

**The mechanism, about 100 lines of script:**

1. `setup-manifest.json` in Docket lists the files that are "same" or "same after rename", with the supertool commit and a hash each.
2. `pnpm setup:check` runs in CI and fails when such a file was edited in Docket. It needs no network.
3. `pnpm setup:pull` compares with a local checkout of supertool and prepares the update as one PR.
4. **Direction: supertool first.** A defect of afk found in Docket becomes a `papercut` issue in supertool, is fixed there and pulled. In an emergency Docket may differ: the manifest gets an entry with the reason and the issue, and `setup:check` prints it every time.

Pull once a week or when a fix is needed, not after every merge.

## Two projects on one machine

| Shared thing | What happens | What to do |
|---|---|---|
| Ports | Docket has its own 4000 row ([architecture](architecture.md#running-it)) | nothing |
| Machine lock | the lock lives in the git directory of one repository, so two repositories do not see each other | fine for ports. For the load: watch the duration of the gates; if they get more than half as slow again, move the lock directory into the home folder and share a lock `heavy` |
| Docker names | selected by prefix | `docket-` |
| **Playwright image** | `docker:clean` removes images of other Playwright versions, so it would remove the image of the other project | keep one version in both, or let the script keep a list |
| Docker build cache | shared, the old part may be pruned by either | costs time only |
| Daily limit | summed per checkout from `.afk/logs` | 150 USD each, the owner's decision: up to 300 USD a day |
| Claude and GitHub limits | one account for both | 5,000 GitHub requests an hour for the owner's login, shared with `gh` of all agents; Docket's token belongs to the same user, so it uses the same 5,000 |
| Notifications | both say "afk" | the message starts with the project name (S2) |
| `.afk/STOP` | stops the runners of one checkout | two files to touch; written into the start plan |

## Found in supertool on the way

Not changed, only noted, because another session works there:

1. **Ukrainian text has no font of its own.** Poppins has no Cyrillic, so names and texts fall back to another font. It is visible in the visual baselines.
2. **`Bash(curl -s http://localhost:*)`** in `.claude/settings.json` allows any method on any local port. Harmless today, not once Docket can write.
3. **`docker:clean` and a second project** with another Playwright version, see above.
