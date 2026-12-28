# The API creates a GitHub issue from a question

Blocked by D12, D13 and D13b (put the issue numbers here)

## What

When something merged is wrong, Docket can create a GitHub issue from the question, and the question then counts as handled. No screen: the dialog is #89.

## Scope

In: `POST /api/items/…/issues`, the number of the issue in the database with its migration, the number and the merge commit in the answer for a merged pull request, the generated client, the living specs `decisions`, `queue` and `item`.

Out: every screen, labels and assignees, issues for a line of the diff, editing or closing the issue later.

It adds a write to the gateway and a migration, both risky paths, so its PR waits for the owner's `approved`.

## Behaviour

1. A request names a question of a merged pull request, or the whole row when it has no questions, and has a title and a text. The issue is created in the repository of the pull request with exactly this title and text, and without a label, so that no agent starts on it alone.
2. After GitHub has confirmed, the answer has the number of the issue. The question counts as ticked, a row without questions as seen, and the row leaves by the rule of #33.
3. The answer for a merged pull request has its merge commit, and the number of the issue at each question, or at the row, that has one. The merge commit may be missing for data that was stored before.
4. One question never gets two issues that Docket knows of: a second request, also one that comes while the first runs, creates nothing. Taking the tick back or bringing the row back leaves the number where it is.
5. When GitHub refuses, nothing is marked and the answer says why. When it is not known whether the issue exists, the answer says that, and nothing is marked. When the issue exists but Docket could not keep its number, the answer says so with the number.
6. What #33 refuses is refused here too, and so is an empty title or text, one that is too long for GitHub, and a text that begins like a marker of afk. Then nothing is sent to GitHub.
7. Each attempt is kept like an approval and a comment. The checks on writing requests of #30 hold here too, and no answer and no log line has the token.
8. With recorded data nothing is sent to GitHub, and the answers are the same.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] The gateway test lists this write in addition, and nothing else.
- [ ] The migration runs on an empty database and on the one of the story before.
- [ ] Without an issue the queue and the page look as today: no visual baseline changes.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The refusals of #33 are in `apps/api/src/modules/decision/mark.service.ts`, the write of a comment is the nearest example.
- Bringing a row back deletes all its rows in `seen_mark` today.
- Whether the issue becomes a story is decided on GitHub.
