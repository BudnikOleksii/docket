# Design

## One place that tells the cases apart

Only the adapter sees the status, so the adapter decides, and everything above it takes the decision over. The port still rejects, but always with one error class.

`packages/shared/core/src/primitives/api-problem/api-problem.ts`:

- `API_PROBLEM_KIND` (`NO_ANSWER`, `ERROR_STATUS`, `NOT_READABLE`) and the union `ApiProblem`; only `ERROR_STATUS` has a `status`.
- `class ApiProblemError extends Error` with a readonly `problem`. It never holds the body of an answer, the address or its text.
- `getApiProblem(error: unknown): ApiProblem` gives the `problem` of such an error and `NO_ANSWER` for anything else, which is what the page says today.

It is in `primitives` and not next to the port, because the `lib` segment of a slice may import only `core/src/primitives` and `@docket/config`, and an adapter may import only `core`.

## The rule in the adapter

One function in `packages/adapters/backend-api/src/` runs every request of `createBackendApi`. It takes the call, a check of a good answer and, where there is one, a check of a refusal. It replaces the `try`/`catch` of each method.

| What the generated client gives | Result |
|---|---|
| the signal of the caller is aborted | the same error again, unchanged: TanStack Query gave the request up itself |
| no `response` | `NO_ANSWER` |
| a `response`, and the error is an `Error` other than a `SyntaxError` (the time limit or the connection ended it while the body was read) | `NO_ANSWER`, also with an error status |
| a `response` that is not `ok`, with a refusal that the check knows | the refusal, as today |
| a `response` that is not `ok`, with anything else | `ERROR_STATUS` with `response.status` |
| a `response` that is `ok`, and a `SyntaxError` or data that the check does not accept | `NOT_READABLE` |

With `throwOnError: false` the client returns `error` and `response` together, so neither an interceptor nor a change of the generated files is needed. For an error status `error` is the parsed body or its text, never an `Error`. For `NO_ANSWER` the original error may be the `cause`, so that the tests can still see `TimeoutError`.

**Reads get a check too.** Today a 200 with HTML or an empty body reaches the screen as data and breaks it. The check is as small as the ones of the writes: the three lists of a queue, `state` of an item, `repositoryList` and `isRecorded` of the list and of the connection. It does not validate the entries.

**A removal knows only `RECORDED_DATA`**, the one refusal that `DELETE /api/repositories/…` has. Today another code becomes a refusal and the page then says "does not answer"; it becomes an `ERROR_STATUS`. The type `RemoveRepositoryAnswer` is narrowed to match, and the branch for other codes in `use-removal.ts` goes.

## The sentence

`packages/entities/src/item/ui/ApiProblemText.tsx` shows the sentence of an `ApiProblem` from the namespace `item`. A slice may show the text that an entity component brings along (`.claude/rules/i18n.md`), so the three sentences exist once per language. The status goes into the message as a string, so no locale formats it as a number.

What stands next to it becomes a whole sentence of its own, as in `RepositoryFailure`: two sentences with a space between them, never parts of one sentence.

| Place | Today | After |
|---|---|---|
| `ApiFailure` (queue, item, list) | `noAnswer`, `olderData` | the sentence, then `repositoryFailure.dataOf` when there is a time |
| `ConnectionFailure` | `apiNotAnswering` | the sentence, then "The state of the connection is not known." |
| `FailureAlert`, `AnswerAlert`, `IssueAlert` | `refusal.noAnswer`, `reason.noAnswer` | the sentence as the first line; the other lines do not change |
| `MarkAlert` | `failure.noAnswer` | "The change was not saved.", then the sentence |
| `RepositoryAdding`, `RemovalAlert` | `notKnown` | the sentence, then the rest of today's text |

The old keys go from both languages. The visible words for "no answer" stay exactly the same.

## How the problem gets there

- Queries: `error` of `useQuery`, through `getApiProblem`, next to `isError`.
- Mutations of approving, answering, creating, adding and removing: `error` in the state of the mutation cache, which the hooks already read. The attempt gets the problem next to `refusal: undefined`.
- Marks: `sendMark` returns the problem instead of `noAnswer`. `getShownFailure` still treats only a refusal in its special way.

**The connection while it is checked again.** Without any earlier answer TanStack Query sets `error`, `status` and `fetchFailureReason` back at the start of the next request (`query.ts` of 5.108.9), and only `errorUpdateCount` shows that there was a failure. So `use-connection.ts` keeps the message but would lose its reason, also after the page was left and opened again. `prepareConnectionQuery` therefore remembers the last error of the query in a `WeakMap` by the `Query` (`client` of the query function finds it), which lives as long as `errorUpdateCount` does; `attempts.ts` has the same pattern. A component state would be empty after the way back, and a second cache entry could be collected earlier. An aborted request is not remembered.
