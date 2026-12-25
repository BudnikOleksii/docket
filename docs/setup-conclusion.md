# First conclusion of the setup test

Written on 2026-12-25, after D5, as the [bootstrap plan](bootstrap-plan.md#what-the-test-has-to-answer) asks. The numbers are from the [setup log](setup-log.md).

**In short:** the setup works in a second repository with another frontend. afk built five stories in two days, and every intervention in the log is a product decision, none a defect of the setup. One tick did crash halfway (D2); the next one finished the work. It costs more than expected. The conclusion is preliminary: the owner has not yet used the queue on real GitHub data for a day, which the plan puts before it.

## The six expectations

| # | Expectation | Result | Numbers |
|---|---|---|---|
| 1 | The scripts do not depend on the project | **passed** | Of the 62 files of `scripts/afk` one differs, `repository.test.mjs`, which is own by design. It took changes in supertool first: S1, S1b and the path of the env example. |
| 2 | The roles do not depend on the frontend framework | **passed** | No role was edited because of React or Vite. Six files of the roles and `docs/sdd/spec.md` still differ, in the places of documents, ports, migrations and the sign-in. In `.claude/rules` three files were rewritten for the stack and one line of a fourth; they are not roles. |
| 3 | A story runs alone, at least 4 of 5 | **on the edge** | D1, D3 and D5 had no intervention. D2 has two rows in the log, D4 one. D4 was the owner's answer to a real product question, which the plan does not count: then it is 4 of 5. Counted as logged, it is 3 of 5. |
| 4 | Median of at most 12 USD without the review | **failed** | 13.66 USD; only D2 (8.67) was below 12. With the review 17.44. Ticks of the team lead: median 41.5 minutes. supertool had 8.0 USD and 31 minutes. |
| 5 | A screen appears without product code by hand | **passed** | D3 came from the issue, the mockups and the roles. |
| 6 | At most one defect per story found after the merge | **passed so far** | One in five stories: the must-fix `A3` of D2, which the review had found before the merge. Weak evidence, because nobody has used the screen on real data. |

## What the cost says

| Phase, D1 to D5 | USD | Share |
|---|---|---|
| implement | 24.85 | 37 % |
| spec and its review | 22.14 | 33 % |
| local review | 12.85 | 19 % |
| fix | 3.82 | 6 % |
| claim and pull request | 3.09 | 5 % |

- The stories were large: 44 to 128 files each, and 1,150 to 3,900 new lines without documents, JSON and generated files, about half of them tests. The plan called the limit a guess for this reason. That size is the cause is likely, not proven.
- A third goes into the text before the code. A smaller story does not make this part much smaller, so cutting stories in half may not halve the cost.
- The reviews earn their place: the code review had six must-fix findings before the merge, in four of the five stories, after the local review had passed the same code. Two were forbidden comments, the others missing or partial tests.

## What came back to supertool

| Finding in Docket | State |
|---|---|
| The tests of the scripts read the config of the repository | fixed (S1b) |
| The path of the env example was fixed in the code | fixed, in Docket since #21 |
| `playwright-cli` was not installed | fixed, in Docket since #21 |
| A role could not see a test fail on old code: the guard refuses the way back | fixed with a scratch worktree, in Docket since #21 |
| The code reviewer starts up to 29 minutes late | fixed in supertool #291, **not pulled yet** |
| The tick that finishes a story can crash halfway | open, supertool #290 |
| Roles and machine scripts name ports and documents (S2) | open; 14 of the 52 files that differ wait for it |
| `pnpm servers:stop`, and a base commit without the lint contour | only in Docket, not proposed there yet |
| The runner cannot stop after one story | only a watch script on this machine |

## Plugin or not

**No plugin now. Keep the copy with the manifest.** Decided by the owner on 2026-12-25: a plugin only after everything is built and tested.

- A plugin carries skills, agents and hooks. It does not carry CI, `scripts/afk` and the lint rules; the last two are most of the 694 files in the manifest.
- T-17 waits for stable roles. Between the two versions that Docket took, on two days in a row, 12 commits of supertool changed `scripts/afk`, `.claude` or `scripts/ops`.
- The copy held in its first real update (#21): 74 files came as they are, 16 were merged by hand. The update was merged 17 minutes after #20; its review cost 4.64 USD.
- The work by hand is what hurts, and S2 removes a part of it. A plugin would not.

Look at it again when an update brings no change of a role, or when a third repository wants the setup.

## What to do next

1. **The owner uses the live mode for a day.** Only this can confirm rows 3 and 6. Then this page gets its final word.
2. Pull supertool again for #291 when the work there is ready (the owner, 2026-12-25). Check whether the loop without a session (#261) replaces the watch script.
3. S2 in supertool, before the next larger update.
4. Cut the stories of phase 5 smaller, one behaviour group each, and compare the median again. Keep 12 USD as the limit until then.
