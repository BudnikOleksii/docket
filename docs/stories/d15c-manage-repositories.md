# The owner adds and removes repositories on the settings page

Blocked by D15b (put the issue numbers here)

## What

The owner adds and removes repositories on the settings page, and an empty queue leads there. The API does all of it since #35.

## Scope

In: the feature `repository-manage` with the field and the question before a removal, the empty state of the queue, the living specs `repositories` and `queue`.

Out: a change of the API, theme and language, the state of the token.

## Behaviour

1. The owner types `owner/name` or the address on GitHub. While Docket reads the repository, the page says so. After that it is in the list.
2. When it is not added, the typed text stays and the field says why.
3. Removing asks once and says that nothing changes on GitHub. After that the repository is not in the list, and its items are not in the queue.
4. When a removal fails, the repository stays in the list and the page says so.
5. Without a repository the queue shows one sentence and "Add a repository", which leads to the settings.
6. With recorded data the page says that adding and removing need the live mode, and offers neither.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] The e2e suite shows the settings with recorded data and that nothing can be added there.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- No mockup for the settings: `docs/design/README.md`, "Settings". The empty state is in `docs/design/mockups/states.html`.
- `packages/shared/ui/src/dialog` exists, and `item-answer` uses it.
