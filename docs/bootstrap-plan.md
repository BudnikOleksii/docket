# From an empty repository to a product built by afk

The order of the work, what to record on the way, and what to wait for. The story texts are in [stories/](stories/README.md), the parts of the setup in [setup-transfer.md](setup-transfer.md).

## Order

| Phase | Who works | Result | Done when |
|---|---|---|---|
| 0. Prepare supertool | a worker of the supertool session, not the team lead | stories S1, S1b and S2: afk without the names of the project | S1 and S1b merged, one more supertool story ran through |
| 1. Skeleton | one session, by hand | an empty app with every gate, CI, the setup and the recorded data | the checklist below |
| 2. Trial story | afk in Docket | a tiny change goes from issue to merge | merged; its problems are in the log. It does not count in the numbers |
| 3. First screen | afk in Docket | D1, D2, D3: the list "Merged without you" on recorded data | the owner has looked at the screen |
| 4. Real data | afk in Docket | D4, D5: the queue of supertool and Docket | the owner uses it for a day, and the setup test gets its first conclusion |
| 5. Decisions | afk in Docket | page of a pull request, approve, answer, "seen", issue, settings | the brief is built; the two weeks of measuring start |

D1 and D2 do not depend on each other. One team lead takes them one after the other; a second one is not worth its load before the numbers of phase 3 are known.

## The skeleton

Built by hand, in this order, because each step proves the next one possible:

1. **The stack holds together.** `apps/web` with one route and the word "Docket", `apps/api` with a health endpoint, one Storybook story, one e2e spec. This is the first build with Vite 8, TanStack Router, TypeScript 7 and Storybook 11, so it comes before everything else.
2. **Gates:** oxlint, oxfmt, stylelint, type-check, Vitest, exact versions, commitlint, hooks.
3. **Layers:** the shared packages, the lint contour with its fixtures and no exceptions, `AGENTS.md` files that describe only what exists.
4. **Two languages** with one real key and the parity check.
5. **Database:** Docker, Drizzle, no table of the product.
6. **GitHub:** the public repository `docket`, CI with `ci-ok`, a ruleset like supertool's, squash merges only, the labels.
7. **afk**, after S1b is merged: the copied files, `afk.config.json`, the project profile, the manifest and `setup:check`, the narrowed `curl` permission.
8. **Recorded data** for the fixture gateway, `apps/api/fixtures/github/`.

Not in the skeleton: a component, a product endpoint, a table. Where a gate needs an example, the example is a test fixture.

**Risky paths of Docket** start as: migrations, the GitHub gateway and the decision module of the API, `scripts/afk/**`, `afk.config.json`, `setup-manifest.json`, `.claude/**`, `.github/**`, `.husky/**` and the gate scripts of supertool's list. The API contract and the generated client are left out: their only user is in the same repository, and `client-drift` checks them. Otherwise every API story would need an approval that tells nothing.

## What the test has to answer

| # | Expectation | Passes when | When it fails, it means |
|---|---|---|---|
| 1 | The scripts do not depend on the project | no difference in `scripts/afk` after D5 | the config lacks a value: fix it in supertool |
| 2 | The roles do not depend on the frontend framework | no edit of a role because of React or Vite | the profile lacks a section |
| 3 | A story runs alone | at least 4 of D1 to D5 merged without an intervention | see the categories below |
| 4 | It costs about as much as in supertool | median of D1 to D5 at most 12 USD without the review | the stories are too large, or the context is too thin in a new repository |
| 5 | A screen appears without product code by hand | D3 shows it | the skeleton was too small, or the design was not a sufficient input |
| 6 | The review finds what matters | at most one defect per story found after the merge | the reviewer lacks rules for this stack |

**For comparison,** the 25 stories supertool's team lead has worked on up to 2026-12-24: median 8.0 USD and 31 minutes of ticks per story, review not included. 13 of the 25 stopped for a person at least once. The last five cost 4 to 7 USD, took 13 to 20 minutes and had no such stop in the log; one of them (#230) was put on hold afterwards. They were small changes in a mature repository. D1 to D5 are larger, so the limit of 12 USD is a guess, not a forecast.

## What to record

`docs/setup-log.md` in Docket, one row for each **intervention**: anything the owner or an orchestrator session did because the setup could not go on alone or did something wrong.

| Date | Story | What happened | Who acted | Category | Minutes | What changed in the setup |
|---|---|---|---|---|---|---|

- **Categories:** script, role, permission, gate, environment, stack, unclear story, product decision.
- **Not an intervention:** `approved` on a risky path that the story announced; starting and stopping the loop; the owner's answer to a real product question. They are counted, but separately.
- **In supertool this includes the orchestrator session.** There it often helped a story along. Here such help is a row in the log, or the test proves nothing.
- **From the machine, not by hand:** cost, minutes, ticks and stops from `.afk/logs`; review rounds and findings from GitHub; the difference to supertool from `pnpm setup:pull`.
- **Three dates by hand:** first commit of the skeleton, first story merged, first screen the owner has seen.

A first conclusion follows after D5, on one page: the six rows with numbers, what was fixed in supertool, and whether the plugin (T-17) or another way of sharing is worth it now. It is in [setup-conclusion.md](setup-conclusion.md).

**Stop and think** when two stories in a row need an intervention of the same category, when a story reaches 30 USD, or when the skeleton does not build with the chosen versions.

## What is worth waiting for

The owner's hypothesis was: documents now, code after ARCH-10 and SDD-07. **The first half is right, the second mostly not.**

| In supertool | Wait? | Why |
|---|---|---|
| #229, end of SDD-12 | done | merged on 2026-12-24 |
| S1 | done | merged on 2026-12-24 (#252) |
| **S1b** | **only for step 7 of the skeleton** | the tests of the afk scripts fail with the config of Docket |
| DEBT-10, lint for `scripts/afk` | no | it rewrites many lines of the same files, so it must not run at the same time as S1. S1 is small and goes first; Docket pulls the result of DEBT-10 later |
| S2 | better, not required | without it Docket starts with edited roles, and the difference is recorded |
| ARCH-10 | no | it removes exceptions in the apps and the old shell. What Docket takes, the rules and the shared layer, has no exceptions today. Docket starts with an empty list |
| ARCH-09 | no | it fills `widgets` and `surfaces` in supertool. The rules for them exist; Docket will be the first to use some of them, so expect to fix a rule |
| SDD-07, the product manager role | no | the first stories are written. The role is then tested on the second feature |
| AI-10, cost analytics | no | the logs hold what the test needs |

What speaks against starting in parallel is attention, not technology: two projects ask the same owner, and both runners share one Claude account and one machine. So D1 starts on a day when supertool has no story in work that waits for the owner.

## Keeping it stoppable

`touch .afk/STOP` stops the runners of one checkout. With two projects there are two files. The daily limit is 150 USD in each.
