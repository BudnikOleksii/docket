# The queue screen shows what was merged without the owner

Blocked by D1 and D2 (put the issue numbers here)

## What

The first screen of Docket: the list "Merged without you" from `GET /api/queue`, with a quiet line for each day. It only reads. The design is in `docs/design/README.md`, the mockups are `queue.html`, `queue.uk.html` and `states.html`.

## Scope

In: the route `/`, the surface `queue`, the entity `item`, the top bar, the language and theme from the system, messages in both locales, an e2e spec and the visual baselines of this screen.

Out: "wait for you", "Seen", the page of a pull request, settings. The link of a row goes to GitHub for now.

## Behaviour

1. Days are headings with the number of merges. "Today" and "Yesterday" are words, older days are dates in the language of the screen.
2. A row shows the number, the first reason as its title and one line of detail: the first question in quotes, or the title of the pull request. Other reasons follow in the detail line.
3. A row with questions shows how many there are. No button does something that is not built yet.
4. The quiet line shows its number and opens into a list of titles with links.
5. The screen loads with a skeleton. With no merges in seven days it says so and names the repositories it checked. When the API does not answer, it says so and offers "Try again"; data that was loaded before stays on the screen.
6. The top bar shows how old the data is. The data is refreshed once a minute while the tab is visible, and never while it is hidden.
7. Texts from GitHub stay in their own language and are marked with `lang="en"` for a screen reader.

## Acceptance criteria

- [ ] Behaviours 2 to 6 have tests.
- [ ] Numbers use the plural rules of the language: 1, 2, 5, 21 and 26 quiet merges in Ukrainian have a test.
- [ ] An e2e spec opens the screen on the recorded data, opens a quiet line with the keyboard and finds a pull request in it.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockups; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta for `queue` is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The mockup shows "0 / 10" and "Seen". Both belong to a later story.
