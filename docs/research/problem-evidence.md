# Problem: evidence

Status: evidence behind the owner's decision of 2026-12-24 (see "Decision").

Source: `BudnikOleksii/supertool`, read on 2026-12-24: all pull requests and comments through the GitHub API, and the afk runner logs of 2026-12-20 to 2026-12-24. "PRs" below are merged, not by a bot, and newer than #54 (137 of them), unless a line says otherwise.

## What already works

| Need | Covered by | Evidence |
|---|---|---|
| Find defects in a diff | afk code reviewer | 131 reviews on 90 PRs; 26 reviews on 24 PRs asked for changes |
| Check a story against its requirements | story items and the computed verdict | 14 reviews with `afk-data`: 159 items, 156 `done` |
| Keep small findings from getting lost | the orchestrator session, by hand | sample of 24 of the 212 nits of final reviews: 16 fixed, recorded or moot, 7 need no code change, 1 still open |

The third row disproves the first guess of this research, that nits get lost. The sample is systematic (every ninth nit), checked against `main` at `1df9ca61`.

## What is not covered

1. **Items that wait for the owner's word are merged without it.** 13 PRs were merged with 55 unticked items addressed to the owner: 30 visible changes, 18 deviations from the card, 6 direct questions, and 1 deviation from a story. Biggest: #163, #190, #195, #196. (35 more unticked boxes are test-plan notes and are not counted.) The owner confirmed on 2026-12-24 that most of them passed unseen.
2. **An approval covers far more than the part that needs it.** 34 PRs got `approved` after a reviewer `pass`. The median PR changes 454 lines, of which 29 are on risky paths. #163 changes 5,519 lines in 286 files, 27 of them hand-written on a risky path, and was approved 3 minutes after the `pass`. The median wait from `pass` to `approved` is 4.5 minutes; five PRs waited 5 to 16 hours. Risky paths are today's list, so older PRs are slightly undercounted.
3. **Some evidence is only the author's word.** 15 of the 159 items rest on `REPORT`: the reviewer repeats a claim that it did not verify, usually visual QA. The status is still `done`.
4. **Nobody measures the reviewer.** It cost 148.72 USD of 352.11 USD in these days. Three weakened tests passed review (#205 restored them), a regression was merged as a nit (#195, fixed in #209), and two PRs that were green alone broke `main` together (#199). There is no list of such misses.
5. **Repeated findings are not seen as repeated.** Six reviews carry the same nit, that the visual QA does not name the checkout it ran on.

## Counter-evidence

- The flow of decisions gets smaller. Stories 15 to 17 (#224, #226, #228) needed no approval, and the runner merged them. When the cards move to issues, visible behaviour is agreed before the code exists.
- What grows instead is the number of changes merged without anyone looking, and PRD pull requests, which always need `approved`.
- supertool already plans an inbox script (SDD-10) and a cost report (AI-10).
- Only supertool has afk data. No other repository checked had a pull request since April 2026 (checked: the four most recently pushed ones).

## Decision (owner, 2026-12-24)

- **The problem is real**, and the first version is the **attention queue**: "waits for your decision" and "merged without you". Measuring the reviewer comes later.
- **The main goal is to test the afk setup** by letting it build an app. A script would not do that. A useful tool is the second goal.
- Usefulness sets the scope; the test of the setup sets the quality and the process.
- Repositories: supertool and this tool. No work repositories.

## Facts about the setup (read from the code, for the transfer document)

- The branch prefix `TOOLS-` is hard-coded in `scripts/afk/{afk-loop,claim,requirements,pr-body}.mjs`; the owner's login is only in `afk.config.json`.
- The machine lock `devserver` lives in the git directory of the repository (`scripts/ops/machine-lock.mjs`), so two repositories do not see each other's lock, while both would use port 3000.
- The daily cap is summed from the logs of one checkout (`.afk/logs`), so two repositories have two caps of 150 USD.
- Only the reviews of stories hold structured data (`afk-data`). In other PRs the items for the owner are free text in the body.
