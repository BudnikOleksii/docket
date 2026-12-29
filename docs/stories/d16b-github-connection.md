# The state of the connection to GitHub

Blocked by D16 (put the issue number here)

## What

The settings screen shows whether the token of the owner can do what Docket needs.

## Scope

In: the state of the GitHub connection in the API, its group on `/settings`, the living spec `repositories`.

Out: typing or showing the token, theme and language.

It reads more from GitHub through the gateway, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. The connection shows the login of the token and, for each repository, whether Docket can read and whether it can write. What Docket cannot find out without writing is called "not known", never "works".
2. A refused or missing token gets the sentence of the mockup: where to put a new one, and to restart Docket. The page never shows the token or a part of it.
3. With recorded data the group says that this is demo data.

## Acceptance criteria

- [ ] Behaviours 1 to 3 have tests.
- [ ] A test searches the answers of the API for the token and does not find it.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- No mockup for the settings: `docs/design/README.md`, "Settings". The sentence for a refused token is in `docs/design/mockups/states.html`.
- Docket sends no test write to learn a right.
