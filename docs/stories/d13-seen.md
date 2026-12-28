# The API keeps what the owner has looked at

Blocked by D8b and D10 (put the issue numbers here)

## What

Docket keeps what the owner has looked at in its own database: the ticked questions of a merged pull request, and a row without questions that is marked as seen. `GET /api/queue` then puts such a row among the quiet ones of its day. No screen: the ticks and the button are D13b.

## Scope

In: `PUT` and `DELETE /api/items/:owner/:repo/:number/seen/:itemKey`, the table `seen_mark` with its migration, the marks in the answers for the queue and for a merged pull request, the generated client, the living specs `decisions`, `queue` and `item`.

Out: every screen, creating an issue and the issue number in a mark, "Mark all as fine" (there is none on purpose), rows older than seven days, any request to GitHub that is new.

It adds a migration, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. A question of a merged pull request can be ticked, and the tick can be taken back. Each question in the answer for the pull request has its key and says whether it is ticked. The row in the queue has the number of its questions and how many are ticked.
2. A row with questions counts as seen when each question is ticked. It cannot be marked as a whole. Any other row can.
3. A seen row stands among the quiet pull requests of its day and is marked as seen there, so that it differs from one that never had a reason. It keeps its reasons on its own page. Bringing it back removes all its marks, also its ticks.
4. A tick belongs to the text of the question. When the body of the pull request changes, the ticks of unchanged questions stay. A new question brings the row back, also a row that was marked as a whole.
5. Two questions with the same text in one pull request have ticks of their own.
6. The marks survive a restart, and do not depend on what is stored about GitHub: they are still there after that was deleted and read again.
7. Doing the same twice is a success and changes nothing. A key that the pull request does not have, a pull request that is not merged or not kept by Docket, a quiet pull request that was never a row, and the mark of a whole row that has questions are refused, and nothing is stored.
8. The checks on writing requests of #30 hold here too. Nothing is sent to GitHub.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] On the recorded files ticking the 10 questions of #196 moves it among the quiet ones of 2026-12-23, and bringing it back gives a row with 0 of 10.
- [ ] The migration runs on an empty database and on the one of the story before.
- [ ] Without a mark the queue and the page look as today: no visual baseline changes.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `docs/architecture.md` has the plan: a question key is a hash of its text.
- The questions come from `apps/api/src/modules/queue/question-list.ts`, the days from `queue-days.ts`.
- Test data and types in `packages/` may change for the new fields.
- With recorded data the marks are in the database as well, unlike an approval, which changes only the memory.
