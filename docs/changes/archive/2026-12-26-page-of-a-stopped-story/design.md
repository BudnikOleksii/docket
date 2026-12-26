# Design

The answers stay as they are: `OpenIssueResponseDto` and `agentComment` of `ItemResponseDto` have everything the page needs. In the API only the description of `deviationList` changes.

## Where things are

| Piece | Place |
|---|---|
| the page of an open issue, its head and its deviations; the comment of the agent, which both pages use | `packages/surfaces/src/item/ui/`, namespace `itemPage` |
| the choice of the page by the state | `ItemContent`, instead of "not known" for `OPEN_ISSUE` |
| the link to #231 | a prop `ItemLink` of `ItemScreen`, as `QueueScreen` has it; the route gives the one of `apps/web/src/navigation/` |
| a line without links | `MarkdownLine` in `@docket/ui` |

On the page of a pull request the comment stands between `ItemHead` and the first `StoryReview`. It is shown when `agentComment` is not `null`: the API gives it only with the two reasons, so the page does not check the reason again.

## A line without links

The card is one link (`::after` of its title covers it), and a link in it would be a second target inside the first. So `MarkdownLine` gets an optional prop, and without it nothing changes for its callers.

`MarkdownTokens` has `isInLink` already, but it is not enough: it drops the check of the address, so `[c](javascript:…)` would become "c" and `[](https://…)` would disappear. The rule is: **decide as before, only leave out the `<a>`**. What a line shows as text is then the same with and without links.

## Deviations are not an `ItemList`

`ItemList` takes the text and the note of an item as plain strings. Here the text is a line of Markdown and the reason a whole Markdown text with lists. The surface gets its own small list with the look of `ItemList`, and `ItemList` does not change.

The text of a requirement is always one line, because the API joins its lines, so it is a `MarkdownLine`. Both the reason and the comment are a `MarkdownText` with `startHeadingLevel` 3, below the `h2` of their section.

## Every card has a page

After this story no waiting card leads to GitHub. `check-is-pull-request.ts` in `@docket/entities` has no caller left and goes away with its test. The function of the same name in `apps/api/src/modules/queue/story-link.ts` is another one and stays.

## Times

"Waits since" and the time of the comment are a date and time (`DATA_TIME_FORMAT`), as on the page of a merge. The card keeps its duration.

## Differences from the mockup, for the PR body

- The heading has the words of the card, "The agent stopped: A2 differs from the story", not "The agent asks about A2".
- "Waits since December 24 at 2:41 PM" instead of "Stopped 9 min ago"; the pull request has its title and not "is on hold", which the API does not say.
- The badge "Not met" is absent: the section has only open deviations. The reason of the agent stands below the requirement.
- "Open on GitHub" is in the head. There is no section "Everything else in this story", no panel and no second column.
