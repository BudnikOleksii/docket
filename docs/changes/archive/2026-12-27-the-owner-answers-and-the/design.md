# Design

## One rule of the queue changes

Behaviour 7 wants the card gone after every success. For an issue that follows from the label or from "Question to answer". A comment on a pull request changes no label, so its card would be back with the next reading. Therefore the queue gets the requirement "Answered pull request".

- It is computed from GitHub alone, so it also holds for a comment that was written there and after the database is lost.
- It fits afk: a comment of the owner on the pull request of a story changes the version of its requirements, the reviewer looks at the same head again, and its marked comment brings the card back. A pull request without a story has no such reviewer; its card stays away until a marked comment or a newer review follows. The owner has asked for something there, so that is the smaller harm than a card that comes back at once.
- Only the list of the queue uses it. `getPullRequestState` still gives the reason, so the page keeps its button to approve and `getApprovalCase` does not change.

## The answer of the API

`POST /api/items/:owner/:repo/:number/comments` with `{ body: string | null, resume: boolean }`.

| Status | Body | When |
|---|---|---|
| 200 | `{ isResumed }` | everything that was asked for is confirmed; `isResumed` says whether `needs human` was to be removed and is gone |
| 400, 403 | the ones of Nest | the body does not fit; "Who may write" |
| 404, 409, 502 | `{ code, commentState, labelState, gitHubFailureCode }` | a refusal or a failure |

| `code` | Status |
|---|---|
| `ITEM_NOT_KNOWN` | 404 |
| `CLOSED`, `NOT_AN_ISSUE`, `NOT_ANSWERED`, `COMMENT_NOT_VALID` | 409 |
| `GITHUB_FAILED` | 502 |

- `commentState` is about this request: with `body: null` it is `NOT_POSTED`. The page knows from the request that an earlier one posted the comment.
- `labelState` is about `needs human`: `NOT_KNOWN` when GitHub could not be read.
- The start of a marker and the largest length are constants in `@docket/config`, used by the pipe and by the page. A contract test compares the first with `scripts/afk/markers.mjs`. The spaces before it count too (`trimStart`), because nobody knows whether GitHub keeps them. The text itself is never trimmed.
- Whether a text is empty, begins with a marker or is too long is one function next to these constants. Empty means `/^[\p{White_Space}\p{Cc}\p{Cf}]*$/u`: `trim()` alone would let U+200B through. The length is `String.length`, never less than a count of code points, so it is the stricter of the two counts.
- 65,536 characters of JSON are more than the 100 kB that the parser of Nest takes. Its limit is raised in `configureApplication`, so the tests have it too; the check on writing requests stays before the parser.

## The steps

1. Write the row in `decision`.
2. Read the item and the config from GitHub, whatever the age of the stored data. `GET …/issues/{n}` tells an issue from a pull request and an open item from a closed one. Refuse, or go on. The parts come from `ItemReader`, for a pull request like in an approval. With `body: null` the order is: closed or not an issue is refused; then an issue without `needs human` now is a success (`isResumed: true`), with no write, and goes on with step 6; only while the label is set are the times of the comment and the label compared, for `NOT_ANSWERED`. This order is needed: `fetchIssue` reads the events only for an issue that has a stop label now, and often no comments either, so without the label there is nothing to compare.
3. With a text, post the comment. Only 201 with a readable comment is a confirmation. 3xx and 4xx mean not posted; no answer, 5xx and any other 2xx mean not known. A 404 is `ACCESS_DENIED`, because the item was just read.
4. The author must be in `humans`, else stop with `COMMENT_NOT_VALID`.
5. With `resume`, remove the label; 404 means that it is gone. When step 2 saw no label, no removal is sent, after a text too: there is nothing to remove, and a label set since then may be a new stop. A limit that a step meets is stored as the failure of the repository, as in an approval.
6. Store the item: the reading of step 2 with the confirmed comment and the labels as they are now: without `needs human` only when its removal is confirmed or step 2 saw none. When the label is `NOT_KNOWN`, it is stored as step 2 read it, so the issue still waits until a reading says otherwise. No further request, so a GitHub that stops answering cannot bring the card back. Its `readAt` is the time after the last write, so a reading of the queue that began before does not replace it (`setWhere` in `github.repository.ts`), and its `updated_at` stays the old one, so the next reading asks for the item again. Store after a partial success too. If storing fails, the answer stays and a log line names the item, as after an approval.

Comments and approvals of one item share the queue of `changePullRequest`, and the shutdown waits for them. The names of the new methods of the port are free.

## Only two writes in addition

The client is made for one request, like the one of an approval, in `create-octokit.ts`: from the repository, the number, the exact text (none with `body: null`) and the name of the label (none without `resume` and for a pull request). Its hook lets through only `POST /repos/{owner}/{repo}/issues/{number}/comments` with exactly `{ body }` and `DELETE /repos/{owner}/{repo}/issues/{number}/labels/{needs human}` without a body. `checkLabelName` holds for this name too. The two writes of an approval stay in their own client, and neither can do what the other does.

**Rights of the token.** Until now Pull requests: write was enough. A comment and a label on an *issue* probably need Issues: write as well. Read it again in GitHub's documentation, write the result into `apps/api/AGENTS.md` and `docs/architecture.md`, and say in the PR body that the owner has to widen the token. Without the right the page shows `ACCESS_DENIED` and "not posted".

## Table `decision`

The kind `COMMENT`, the results `POSTED` and `RESUMED` (a success with `body: null`), and `head_sha` may be null: a generated migration. The text is not in it.

## The page

| Part | Place |
|---|---|
| `commentOnItem({ owner, repo, number, body, resume })`, 60 seconds | port `BackendApi`, adapter |
| Mutation, drafts, state of the panel, form, dialog, `AnsweredMessage` | new slice `item-answer` in `@docket/features`, namespace `itemAnswer` |
| Next card, removal of the card and of the stored answer of the item | from `prepare-approve-mutation.ts` to the `api` segment of `item` in `@docket/entities`: a slice may not import another one |
| `Textarea`, `Dialog` | `@docket/ui`, without texts |
| Both actions in one panel | `ItemApproval` gets the other action as a prop and gives it to its `DecisionPanel`; the surface passes the answer in |

- The mutation follows the one of the approval: a key with the address, `networkMode: 'always'`, no retry, a guard that asks the cache before it sends, the attempts read from the cache. A rejected call means not known.
- **Drafts** are in memory, one object for the life of the tab, made by the route like `openDays` and passed down. No web storage: it has no port. So a reload of the tab loses the text; behaviour 6 does not ask for more. A draft goes in the mutation when the comment is `POSTED`, so also after the page went away.
- **After a partial success** the attempt that posted stays the base of the message, and a later one with `body: null` only changes what is said about the label. A new text sent from the field is a new comment.
- **Dialog:** the native `<dialog>` with `showModal()`: it makes the page inert, closes with Escape and gives the focus back, so no dependency is needed. jsdom may not know `showModal`; then its behaviour is tested in the `play` function and in e2e. Field and dialog show the same draft, and only the open dialog has its own field in the document.
- `last-approval.ts` and the prop `approval` of the queue become one last decision, an approval or an answer; focus and place of the queue are shared.

The name of the label is not in the answer of the API, so the texts say "the label that stops the agent" where the mockup has `needs human`.
