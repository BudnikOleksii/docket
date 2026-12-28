# The owner makes an issue from a question on the page

Blocked by D14 (put the issue numbers here)

## What

When something merged is wrong, the owner turns the question into an issue on the page of the pull request, without leaving Docket. The API does all of it since #34.

## Scope

In: the feature `issue-create` with its dialog, "Issue" and the link to the issue on the page of a merged pull request, the living specs `decisions` and `item`.

Out: a change of the API, "Issue" in the queue, labels and assignees, issues for a line of the diff, editing the issue later.

## Behaviour

1. "Issue" next to a question opens a dialog with a title and a text that can be changed. The text already names the pull request, its merge commit and the question word for word.
2. After GitHub has confirmed, the dialog closes. The question shows the number of the issue as a link instead of the button, and counts as ticked.
3. When GitHub refuses, the dialog stays open with the text and the reason. When it is not known whether the issue exists, it says so and links to the issues of the repository.
4. While the issue is being created, a second click creates no second one.
5. A merged row without questions has "Issue" on its page too, with a text that names only the pull request and its merge commit. With an issue it counts as seen.

## Acceptance criteria

- [ ] Behaviours 1 to 5 have tests.
- [ ] The e2e suite creates an issue from a question of #196 on recorded data. It leaves nothing behind that another test sees.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: the buttons in `docs/design/mockups/merged.html`; the dialog has none. `packages/shared/ui/src/dialog` exists, and `item-answer` uses it.
- `docs/design/README.md`: a decision has no optimistic update.
- The marks are in the database; `own-api.ts` gives a test its own.
