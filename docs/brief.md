# Docket: product brief

Docket is a local web app that shows one person what needs their attention in repositories where agents write, review and merge the code. It answers two questions: **what waits for my decision**, and **what was merged without me that I should look at**.

The numbers come from [research/problem-evidence.md](research/problem-evidence.md). Decisions and who took them: [open-questions.md](open-questions.md).

## User

One person: the owner of the repositories. They do not review code line by line, because an agent does that. They decide what only they may decide, and want to know what changed. They come once or a few times a day, for minutes.

## Problem

- **Questions are merged without an answer.** 55 items addressed to the owner in 13 pull requests were never ticked.
- **An approval covers too much.** Of the 454 changed lines of a median approved PR, 29 are the reason why the approval is needed.
- **Nobody looks at what is merged automatically.** On 2026-12-23, 38 pull requests were merged. GitHub shows them as 38 equal rows.

## Principles

1. **Few rows, each with a reason.** A row says why it is here. What has no reason is one line: "26 quiet merges".
2. **The reason first, the diff second.** A PR page opens on the lines and items that need the owner, not on the whole diff.
3. **GitHub stays the source of truth.** Docket keeps nothing that would be lost with it, except what the owner has already looked at.
4. **A claim is not a proof.** Evidence that nobody verified looks different from evidence with a line of code.

## Scenarios

| # | Scenario | Result |
|---|---|---|
| 1 | Open Docket in the morning | "3 wait for you, 5 to look at, 20 quiet", the oldest waiting first |
| 2 | Approve a PR on a risky path | The risky lines, the verdict, the unverified items; then `approved` on exactly the commit that was shown |
| 3 | Decide on a deviation from a story | The requirement, what was built instead, the reason; accept it or answer with a comment |
| 4 | Unblock a story that stopped | The last report of the agent and its question; answer with a comment |
| 5 | Look at what was merged | What a user can notice, unanswered questions; mark as seen |
| 6 | Something merged is wrong | A remark becomes a GitHub issue that names the PR and the line |

## Why a row is in the queue

**Waits for you**

| Reason | Rule |
|---|---|
| Approval needed | the diff touches `riskyPaths` of `afk.config.json`, the reviewer passed the head commit, no valid `approved` |
| Deviation to accept | verdict with `wait=human` |
| Agent stopped | label `needs human` on an issue or a PR |
| Question to answer | label `needs input` |
| Thread to resolve | your review thread, after a push that followed your last comment |

**Merged without you**

| Reason | Rule |
|---|---|
| Question not answered | unticked boxes in the PR body, outside the sections about tests and evidence |
| A user can notice it | the PR changes an existing living spec (`docs/specs/*/spec.md`, except `operations`) and code |
| Differs from the story | an item with the status `deviated` |
| Merged past the review | no verdict for the merged commit, or the verdict is `changes` |

Everything else is quiet, dependency bots included.

**Tried on real data.** The rules above, run over the 109 PRs merged from 2026-12-21 to 2026-12-24:

| Day | Merged | Rows | Quiet |
|---|---|---|---|
| 12-21 (the reviewer role started this day; 17 rows are only "no verdict") | 28 | 18 | 10 |
| 12-22 | 39 | 12 | 27 |
| 12-23 | 38 | 12 | 26 |
| 12-24 (until noon) | 4 | 2 | 2 |

A first version of the rules also made a row of every item that rests on the author's word (`REPORT`) and of every change of a spec. It gave 21 rows on 12-23, because almost every story has such an item. The word of the author is therefore shown on the PR page and is not a reason for a row.

## First version

**In:** the queue and the PR page for one or more repositories with afk; the reasons above; `approved`, a comment, "seen", an issue from a remark; light and dark theme; English and Ukrainian; desktop and phone width.

**Out:** running reviews, merging, editing code, resolving threads, a full diff viewer with comments on lines (one link opens GitHub), costs and charts, measuring the reviewer, notifications, several users, sign-in, access from another device.

**First slice, read only:** the list "Merged without you" with the quiet line, then "Approval needed", then the PR page. The merged list comes first because it has rows every day, while the waiting list had two on the day this was written and may be empty for days.

## Is it useful?

Measured after two weeks of use, from Docket's own data and GitHub.

| Question | Useful | Not useful |
|---|---|---|
| Do questions still get lost? | none stays unanswered for more than two days after the merge (was 55 in 13 PRs) | the number does not fall |
| Is it where decisions are made? | more than half of the `approved` labels are set in Docket | the owner still opens GitHub first |
| Is "merged without you" worth reading? | at least one remark became an issue, and the list is cleared most days | the list is ignored, or everything is marked as seen without opening it |
| Is it short enough? | at most 12 rows on a day with 38 merges | the owner stops reading |

If two of the four fail, development stops. The test of the afk setup, the main goal of the project, is judged separately in [bootstrap-plan.md](bootstrap-plan.md).

## Risks

- **The waiting list may dry up.** The last three stories needed no approval. The merged list, and later the PRDs that always need one, must carry the tool.
- **Pull requests outside stories hold no structured data.** Their questions are free text in the body, so some are missed or shown in vain. In 12 of the 13 PRs with questions the heading named them clearly.
- **"A user can notice it" is a proxy.** A change of behaviour that did not update its spec stays quiet.
