# packages/entities

`@docket/entities`: what Docket knows about one thing, today the slice `item` (a pull request or an issue). Import exactly `src/<slice>/<segment>/<File>`; there is no barrel file.

- `src/item/api/`: query options for TanStack Query. A port arrives as a parameter. The refresh of the queue (once a minute, no retry, also when the machine is offline) is set here.
- `src/item/ui/`: the rows of a merged pull request, the card of an item that waits (`WaitingCard`) and the texts of their reasons, namespace `item`. They take data through props.
- **A text from GitHub is plain text inside an element with `lang="en"`** (`github-language.ts`), whatever the language of the screen.
- Tests take the real messages of `apps/web/messages/` through `test/read-messages.ts`. A package may not import an app, so the file is read from disk; `turbo.json` makes a change of a message run the tests again.
