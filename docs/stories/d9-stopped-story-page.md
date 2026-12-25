# The page of a stopped story shows what the agent asks

Blocked by D7b and D8b (put the issue numbers here)

## What

A card "Agent stopped" or "Question to answer" of an issue opens a page in Docket: what the story asked for, what is not met, and the last report of the agent with its options. It only reads.

## Scope

In: `GET /api/items/…` for an open issue, its variant of the page, the link from the cards, the last report on the page of an open pull request, Markdown blocks, the living specs `item` and `queue`.

Out: answering, the text of the whole issue, closed issues.

## Behaviour

1. The page names the issue, since when it waits, and its open pull request with a link to the page of D6, if there is one.
2. For each open deviation the page shows the requirement with its id and the reason the agent gave. The ids are the ones of the card.
3. The page shows the last report of the agent in full. For "Question to answer" it shows the last comment of an agent before the label.
4. Comments that are not by a login in `humans` are not shown. The marker line is never shown.
5. Paragraphs, lists, headings, code blocks and links of the report are shown as such, with the limits of D8b for HTML, links and images. A heading in the report never becomes a heading level above the one of its section.
6. Without a deviation and without a report the page says so and links to the issue on GitHub.
7. The page of an open pull request with the reason "Agent stopped" or "Question to answer" shows the same report or comment above its other sections, by the rules of 3 to 5. For "Agent stopped" it is the report whose first sentence the card shows, so it may come from the issue of the story. For "Question to answer" it is the last comment of an agent on the pull request before the label, and when there is none, the last one on the issue of the story before the label.

## Acceptance criteria

- [ ] Behaviours 1 to 7 have tests.
- [ ] On the recorded files #230 shows `A2` with its text, the report with its three options, and the link to #231.
- [ ] A test holds a question with `needs input`, because no recorded item has one.
- [ ] A test holds a stopped pull request whose last report is on its issue, and one whose last report is on the pull request. The same two cases are tested for a pull request with `needs input`.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Mockup: `docs/design/mockups/stopped.html`, without the panel. The line about the verdict of #231 is a part of the report.
- `scripts/afk/requirements.mjs` numbers the items of a story; the rule has to be written again and compared in a contract test, as for the risky files.
