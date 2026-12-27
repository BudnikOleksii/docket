# packages/entities

`@docket/entities`: what Docket knows about one thing, today the slice `item` (a pull request or an issue). Import exactly `src/<slice>/<segment>/<File>`; there is no barrel file.

- `src/item/api/`: query options for TanStack Query. A port arrives as a parameter. The refresh of every screen (once a minute, no retry, also when the machine is offline) is in `refresh-options.ts`. `prepareItemKey` and `QUEUE_KEY_START` are for a feature that changes the stored answers. `leaveQueue` (`leave-queue.ts`) is what follows a decision that GitHub confirmed: the card goes, the old answer of the item goes with its page, and it returns which card gets the focus.
- `src/item/lib/`: pure functions about the age of the data and the time an item waits.
- `src/item/ui/`: the rows of a merged pull request, the card of an item that waits (`WaitingCard`), the texts of their reasons, and what every screen says about old data (`AgeBar`, `ApiFailure`, `RepositoryFailure`), namespace `item`. They take data, and the link to a page of Docket, through props.
- **A text from GitHub is plain text inside an element with `lang="en"`** (`github-language.ts`), whatever the language of the screen. The exceptions are a question of a merged pull request and the sentence of a report on a card, which are a `MarkdownLine` in such an element; the card is a link, so its line has no links.
- **A plain text from GitHub goes through `MarkedText` of `@docket/ui`**, so that a hidden character is a mark. In a message, ids are a part of a translated sentence that goes through it whole; names and paths fill an empty tag with `GithubNames`.
- `test/ItemLink.tsx` stands for the link of the app. Tests take the real messages of `apps/web/messages/` through `test/read-messages.ts`. A package may not import an app, so the file is read from disk; `turbo.json` makes a change of a message run the tests again.
