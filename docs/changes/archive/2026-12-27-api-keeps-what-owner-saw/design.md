# Design

## The answer

`PUT` and `DELETE /api/items/:owner/:repo/:number/seen/:itemKey`. A success is 204, also when nothing had to change. A refusal is `{ code }`. The first that fits:

| `code` | Status | When |
|---|---|---|
| `ITEM_NOT_KNOWN` | 404 | a repository that Docket does not read, or no pull request with this number in its data: an unknown number, `abc`, an issue, one closed without a merge, one older than what Docket keeps |
| `NOT_MERGED` | 409 | an open pull request |
| `NOT_A_ROW` | 409 | a merged one without a reason, whatever the key is |
| `KEY_NOT_KNOWN` | 404 | neither the key of the whole row nor of one of its questions |
| `HAS_QUESTIONS` | 409 | only `PUT`: the key of the whole row, and the row has questions |

`DELETE` with the key of the whole row brings the row back: it removes every mark of the pull request, ticks included, so it is allowed for a row with questions. `DELETE` with the key of a question takes one tick back.

## Keys

- The whole row has the key `row`.
- A question has the SHA-256 of its text in hex, 64 characters. The text is the one of the answer (`getQuestionList`). The heading and the place are not in it, so moving a question keeps its tick.
- The second question with the same text gets `-2` after the hash, the third `-3`, in the order of the body. Equal texts cannot be told apart in any other way: when the first of two is deleted, the other one takes over its key and its tick.

## Seen

A row is a merged pull request with at least one reason.

- With questions it is seen when each of them is ticked. A mark of the whole row does not count here; it stays stored. That is how a new question brings back a row that was marked as a whole.
- Without questions it is seen when the whole row is marked. Ticks of questions that are gone do not count. So a row whose boxes were all ticked on GitHub, and that still has another reason, is not seen until it is marked.
- Marks of questions that are gone stay stored: when the text returns, its tick does too. Bringing the row back removes them as well.
- A merge without a reason is never "seen", whatever is stored.

`isSeen` is also in the answer for the merged pull request: its page cannot know otherwise whether a row without questions was marked. `tickedCount` stands in the reason "question not answered" next to `questionCount`, so row and page have the same numbers. `firstQuestion` stays the first question, ticked or not.

## Where the code is

`modules/seen` has the table and a service without rules. `queue` asks it for the marks and applies the rules; `item` gets them through `QueueService`. The routes are in `modules/decision`, which uses `queue` for the findings and `seen` for the write. So there is no circle: `decision` → `queue` → `seen`. The table `decision` gets no row: it holds the attempts to change GitHub.

## No request to GitHub

`fetchItem` reads GitHub when its data is older than a minute and may wait 8 seconds. A mark must not: it takes the stored data, for which the gateway gets a way without a reading. The page was made from the same data, so its keys fit, and marking works while GitHub does not answer.

## Table

`seen_mark`: `owner`, `name`, `number`, `item_key`, `marked_at`; the first four are the primary key.

- No reference to `repository` or `item_snapshot`: these are a cache, and a delete there would take the marks along.
- `owner` and `name` are stored in lower case, because GitHub does not tell names apart by their case and the spelling in `DOCKET_REPOSITORIES` may change.
- `PUT` is one insert that does nothing on a conflict, `DELETE` one statement. Two requests at the same time need no lock.
- `marked_at` is the clock of the API. The issue number of `docs/architecture.md` comes with the story that needs it.

The queue and the page of a merge now need the database on recorded data too. When it does not answer, the answer is an error: rows without their marks would look like lost ticks.

## The generated client

The check on writing requests wants the media type JSON on `PUT` and `DELETE` too, but the generated client removes `Content-Type` when a call has no body. So both routes declare a JSON body that is an empty object, and the web app will send `{}`. The API ignores what is in it, and a request without a body passes as well when it has the media type.
