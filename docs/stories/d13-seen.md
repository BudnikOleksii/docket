# What the owner has looked at leaves the queue

Blocked by D8b and D10 (put the issue numbers here)

## What

The owner ticks the questions of a merged pull request one by one, or marks a row without questions as seen. The row then moves into the quiet line of its day. GitHub does not change.

## Scope

In: `PUT` and `DELETE /api/items/…/seen/:itemKey`, the table `seen_mark` with its migration, the ticks on the page, "Seen" in the queue and on the page, the living spec `decisions`.

Out: creating an issue, "Mark all as fine" (there is none on purpose), rows older than seven days.

It adds a migration, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. Each question on the page has a checkbox. The page and the row say how many are ticked, for example "2 / 10".
2. A row with questions leaves when each question is ticked. It has no "Seen" button. Any other row has one.
3. A seen row stands in the quiet line of its day, marked as seen, and can be brought back from there. After that its ticks are gone.
4. A tick belongs to the text of the question. When the body of the pull request changes, the ticks of unchanged questions stay, and a new question brings the row back.
5. Two questions with the same text in one pull request have ticks of their own.
6. The marks survive a restart and do not depend on what is stored about GitHub.
7. A tick is shown at once. When it cannot be saved, it goes back and the page says so.
8. The checks on writing requests of D10 hold here too. Nothing is sent to GitHub.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] On the recorded files ticking the 10 questions of #196 moves it into the quiet line of its day.
- [ ] The migration runs on an empty database and on the one of the story before.
- [ ] The e2e suite marks one row as seen and brings it back.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockups: `merged.html`, and the rows of `queue.html`.
- `docs/design/README.md` wants no optimistic update for a decision. A tick is not one: it stays in Docket and can be taken back.
