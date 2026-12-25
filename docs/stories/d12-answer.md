# The owner answers and the agent goes on

Blocked by D9c and D11 (put the issue numbers here)

## What

On the page of a stopped story or a question the owner writes an answer in Docket. One click posts it and lets the agent continue.

## Scope

In: `POST /api/items/…/comments` with `body` and `resume`, the feature `item-answer`, the comment on a pull request, the living spec `decisions`.

Out: editing or deleting a comment, attaching files, accepting a single deviation with its own button.

It adds writes to the gateway and the decision module, risky paths, so its PR waits for the owner's `approved`.

## Behaviour

1. The comment is posted as written and without a marker of afk, so that afk reads it as the word of the owner. A text that begins with a marker is refused.
2. On an issue with `needs human` the action is "Send and let the agent continue": the comment first, then the removal of the label. With `needs input` only the comment is posted.
3. On a pull request the action is "Comment". It never removes a label.
4. **When the comment is posted and the label stays,** the page says exactly that. "Try again" removes only the label and does not post the comment twice.
5. When nothing was posted, the typed text stays, with the reason next to the button. An empty text cannot be sent.
6. The typed text survives a refresh of the data and a visit to the queue in the same tab.
7. After a success the queue opens without the card, as after an approval.
8. Below 1024 px "Answer" or "Comment" opens a dialog that gets the focus and gives it back.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] The gateway test of D10 lists these two writes in addition, and nothing else.
- [ ] A contract test: after the comment `scripts/afk` counts it as the owner's.
- [ ] The e2e suite answers #230 on recorded data.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: the panel of `docs/design/mockups/stopped.html`.
- On a pull request afk removes `needs human` itself after `approved`.
