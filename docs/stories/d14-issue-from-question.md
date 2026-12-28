# A question becomes a GitHub issue

Blocked by D12, D13 and D13b (put the issue numbers here)

## What

When something merged is wrong, the owner turns the question into an issue without leaving Docket. The question then counts as handled.

## Scope

In: `POST /api/items/…/issues`, the feature `issue-create` with its dialog, the number of the issue in `seen_mark`, the living spec `decisions`.

Out: labels and assignees, issues for a line of the diff, editing the issue later.

It adds a write to the gateway, and perhaps a migration, both risky paths, so its PR waits for the owner's `approved`.

## Behaviour

1. "Issue" next to a question opens a dialog with a title and a text that can be changed. The text already names the pull request, its merge commit and the question word for word.
2. The issue is created in the repository of the pull request, without a label, so that no agent starts on it alone.
3. After GitHub has confirmed, the question shows the number of the issue as a link and counts as ticked. The row leaves by the rule of D13.
4. When GitHub refuses, the dialog stays open with the text and the reason. When it is not known whether the issue exists, it says so and links to the issues of the repository.
5. A second click while the first one runs creates nothing. A question that has an issue shows the link and no button.
6. A merged row without questions has "Issue" on its page too, with a text that names only the pull request.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] The gateway test lists this write in addition, and nothing else.
- [ ] The e2e suite creates an issue from a question of #196 on recorded data.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: the buttons in `docs/design/mockups/merged.html`; the dialog has none.
- Whether the issue becomes a story is decided on GitHub.
