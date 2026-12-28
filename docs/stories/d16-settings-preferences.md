# Theme, language and the state of the connection

Blocked by D15 and D15b (put the issue numbers here)

## What

The settings screen gets its other half: the theme, the language, and whether the token of the owner can do what Docket needs.

## Scope

In: the adapter `preferences`, two groups on `/settings`, the state of the GitHub connection in the API, the living specs `design-system` and `repositories`.

Out: typing or showing the token, more languages.

It reads more from GitHub through the gateway, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. The theme is system, light or dark, the language is English or Ukrainian. A choice works at once on every screen and stays after a reload. Without a choice the system and the browser decide, as today.
2. The page never flashes in the wrong theme while it loads.
3. When the browser does not allow storage, the choice works until the tab is closed, and nothing breaks.
4. The connection shows the login of the token and, for each repository, whether Docket can read and whether it can write. What Docket cannot find out without writing is called "not known", never "works".
5. A refused or missing token gets the sentence of the mockup: where to put a new one, and to restart Docket. The page never shows the token or a part of it.
6. With recorded data the group says that this is demo data.

## Acceptance criteria

- [ ] Behaviours 1 to 6 have tests.
- [ ] A test searches the answers of the API for the token and does not find it.
- [ ] The e2e suite changes the theme and the language and reloads.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The sentence for a refused token is in `docs/design/mockups/states.html`.
- Docket sends no test write to learn a right.
