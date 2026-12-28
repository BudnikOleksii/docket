# The owner ticks questions and marks a row as seen

Blocked by D13 (put the issue numbers here)

## What

The owner ticks the questions of a merged pull request one by one, or marks a row without questions as seen. The row then moves into the quiet line of its day and can be brought back from there. The API does all of it since D13.

## Scope

In: the feature `item-mark-seen`, the ticks and the button "Seen" on the page of a merged pull request, the progress and "Seen" in the queue, the seen rows in the quiet line, the living specs `decisions`, `queue` and `item`.

Out: a change of the API, creating an issue, "Mark all as fine" (there is none on purpose), rows older than seven days.

## Behaviour

1. Each question on the page has a checkbox. The page and the row say how many are ticked, for example "2 / 10".
2. A row with questions leaves when each question is ticked. It has no "Seen" button. Any other row has one, in the queue and on its page.
3. A seen row stands in the quiet line of its day, marked as seen, and can be brought back from there. After that its ticks are gone.
4. A tick is shown at once. When it cannot be saved, it goes back and the page says so.
5. When a row leaves the queue or comes back, the focus stays at a place that makes sense, and the queue does not jump.

## Acceptance criteria

- [ ] Behaviours 1 to 5 have tests.
- [ ] The e2e suite ticks the questions of a recorded row, marks another one as seen and brings it back. It leaves nothing behind that another test sees.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockups: `docs/design/mockups/merged.html`, and the rows of `queue.html`.
- `docs/design/README.md` wants no optimistic update for a decision. A tick is not one: it stays in Docket and can be taken back.
- The marks are in the database, which all tests of the e2e suite share, also those with an API of their own (`own-api.ts`).
