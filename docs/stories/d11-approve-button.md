# The owner approves from the page

Blocked by D7b, D10, D17 and D18 (put the issue numbers here)

## What

The page of a pull request that needs approval gets its main action: "Approve commit `0bf46d3`".

## Scope

In: the component `DecisionPanel`, the feature `item-approve`, the states of the button, the living spec `decisions`.

Out: comments and answers, "Show what changed" inside Docket (a link to the comparison on GitHub is enough).

## Behaviour

1. The button names the short commit that the page shows and sends its full SHA.
2. Nothing is shown as done before GitHub has confirmed. While it runs the button is disabled and a second click sends nothing.
3. After a success the queue opens, the card is gone, a message names what was approved, and the focus is on the next card or on the heading.
4. **When the head has moved,** nothing is approved. The page says which commit was read and which one is new, links to the difference, and the button waits until the review has passed the new commit.
5. When GitHub refuses, the reason stands next to the button with "Try again". When it is not known whether the label is set, the page says so and links to GitHub.
6. While GitHub does not answer, the page can be read and the button says that approving waits for GitHub.
7. There is no button when the pull request does not need approval.
8. From 1024 px the panel stays in view beside the diff. Below it is a bar at the bottom that covers no text.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] The e2e suite approves #229 on recorded data, also with the keyboard only.
- [ ] Stories in Storybook show each state of behaviours 2 to 6.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockups: the panel of `approve.html`; "The commit changed" and "An action failed" in `states.html`.
- "What needs approval" stays a rule of the API; the page only shows its answer.
