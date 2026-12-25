# The page of a stopped story shows what the agent asks

Blocked by D9 and D9b (put the issue numbers here)

## What

A card "Agent stopped" or "Question to answer" opens a page in Docket: what the story asked for, what is not met, and the last report of the agent with its options. It only reads. The API returns all of it since D9.

## Scope

In: the variant of the page for an open issue, the report on the page of an open pull request, the link from the cards, the stop reason on the card, a change of `MarkdownLine` in `@docket/ui` for behaviour 7, the description of `deviationList` in the contract, the living specs `item`, `queue` and `design-system`.

Out: any other change of the API, answering, the text of the whole issue, closed issues.

## Behaviour

1. The page names the issue, since when it waits, and its open pull request with a link to the page of it, if there is one.
2. For each open deviation the page shows the requirement with its id and the reason the agent gave. When the API does not know the text of the requirement, the page says so and links to the issue.
3. The page shows the last report of the agent in full, or for "Question to answer" the comment with the question, with its time and a link to it on GitHub.
4. The report is shown with `MarkdownText`. Its headings stand below the heading of their section.
5. Without a deviation and without a report the page says that Docket found none, not that there is none, and links to the issue on GitHub. Docket does not read the comments of an issue that has neither a waiting label nor an open pull request.
6. The page of an open pull request with the reason "Agent stopped" or "Question to answer" shows the same report or comment above its other sections.
7. The sentence of the report on a card of the queue shows bold, italic and code as such. A link in it is only text, because the card is a link itself.

## Acceptance criteria

- [ ] Behaviours 1 to 7 have tests.
- [ ] On the recorded files #230 shows `A2` with its text, the report with its three options, and the link to #231. Its card shows `A2` as code, without the backticks.
- [ ] A test holds a question with `needs input`, because no recorded item has one, and a stopped pull request with a report.
- [ ] The living spec `item` and the description of `deviationList` name the limit of behaviour 5: an empty list can also mean that the comments were not read.
- [ ] The e2e suite opens #230 from the queue and goes back; it has a visual baseline of the page.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `MarkdownLine` always renders a link as a link today. `docs/specs/design-system/spec.md` describes it.
- Mockup: `docs/design/mockups/stopped.html`, without the panel. The line about the verdict of #231 is a part of the report.
