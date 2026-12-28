# A settings page shows the repositories

Blocked by D15 (put the issue numbers here)

## What

A page shows which repositories Docket reads and whether each one can be read. The top bar leads to it and back.

## Scope

In: the page `/settings` with the group of the repositories, the links Queue and Settings in the top bar of every screen, the living spec `repositories`.

Out: a change of the API, adding and removing, the empty state of the queue, theme and language, the state of the token.

## Behaviour

1. The page lists each repository with the time of its last reading and what is wrong with it, if anything is, in the words of the queue.
2. The top bar has Queue and Settings on every screen and marks the one that is open.
3. While the list loads, when it cannot be read and when it is empty, the page says so.
4. With recorded data the page shows the recorded repository and says that this is demo data.

## Acceptance criteria

- [ ] Behaviours 1 to 4 have tests.
- [ ] The e2e suite opens the settings from the queue, shows the recorded repository and goes back.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- No mockup for the settings: `docs/design/README.md`, "Settings". The top bar is in the mockups of the queue.
- The top bar changes on every screen, so visual baselines change too.
