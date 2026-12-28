# Design

## The answer

`POST /api/items/:owner/:repo/:number/issues` with `{ itemKey, title, body }`. `itemKey` is the key of a question, or `row`. A success is 200 with `{ issueNumber }`, as for a comment: nothing gets an address of its own in Docket.

A body that does not fit is a 400 and no attempt. A refusal is `{ code, issueState, issueNumber, gitHubFailureCode }`. The first that fits:

| `code` | Status | When | `issueState` | `issueNumber` |
|---|---|---|---|---|
| `ITEM_NOT_KNOWN`, `NOT_MERGED`, `NOT_A_ROW`, `KEY_NOT_KNOWN`, `HAS_QUESTIONS` | as for a mark | as for a mark (`PUT`), in the same order | `NOT_CREATED` | `null` |
| `ISSUE_EXISTS` | 409 | this question, or this row, has an issue | `NOT_CREATED` | the one it has |
| `GITHUB_FAILED` | 502 | GitHub did not create it, or nobody knows; `gitHubFailureCode` says why | `NOT_CREATED` or `NOT_KNOWN` | `null` |
| `NOT_STORED` | 500 | the issue exists, and the database did not take its number | `CREATED` | the new one |

`issueState` is what this request did, like `commentState`. `gitHubFailureCode` is `null` except with `GITHUB_FAILED`. An error of the database before the request to GitHub is a plain 500, as today.

## The steps

One request runs in the place of its pull request in the queue of changes (`TaskQueue`), so creations of one pull request run one after the other and the shutdown waits for them:

1. Write the row of the attempt in `decision`.
2. A request that came while another one for the same key ran takes over its end (below).
3. Check the row and the key on the **stored** data, by the code of the mark: GitHub is not read. The page was made from the same data.
4. Refuse when the key has an issue.
5. Refuse during a limit of requests, then send the one write.
6. Store the number and the mark in one transaction.
7. Write the result of the attempt.

| GitHub | Means |
|---|---|
| 201 with a readable number | created |
| 3xx, 4xx | `NOT_CREATED`. A 404 is `ACCESS_DENIED`; a limit is also kept for the queue, as for a comment. 410 (issues are switched off) and 422 have `ANSWER_NOT_READABLE`, as for the other writes: a code of their own needs a text on every screen |
| 5xx, no answer in time, a broken connection, 201 that cannot be read | `NOT_KNOWN`; nothing is sent again |

## A request while the first runs

Waiting is not enough. When the first ends with `NOT_KNOWN` or `NOT_STORED`, Docket has no number, and the waiting one would create a second issue. So the service remembers what runs for each key (repository in lower case, number, item key). A request that finds one waits for it and sends nothing: `ISSUE_EXISTS` with the number after a success, otherwise the same refusal as the first. A request that comes after the end is a new decision of the owner, who has read the answer, and may create one.

## Table

`created_issue`: `owner`, `name`, `number`, `item_key`, `issue_number`, `created_at`; the first four are the primary key, owner and name in lower case, no reference to the cache, as in `seen_mark`.

- It is not a column of `seen_mark`, as `docs/architecture.md` once planned: a row there **is** the mark, and taking a tick or a row back deletes it. The number has to stay.
- The number is inserted without `on conflict`: a second number for a key must fail and not vanish. The mark is inserted as today, so a tick that is there keeps its time.
- `issue_number` is not unique: recorded data counts from the start again after a restart.
- The table is owned by `modules/seen`, because number and mark are written together.

## Merge commit

`merge_commit_sha` of GitHub, the commit on the base branch. The living spec already says "merged commit" for the last commit of the branch (`headSha`), so the new one is called "merge commit" and `mergeCommitSha`.

It is optional in the schema of what is stored, and `null` in the answer without it. Data from before gets no extra request: the lists have ETags, so it stays `null` until the pull request changes or leaves the seven days. It belongs only to the schema of a merged pull request. For an open one GitHub gives a test merge there, which changes with every push to the base, and each change would store the item again.

## Recorded data

The number is one more than the highest number that is recorded or was created since the start, so the first is 232. The created issue is not a part of the recorded items: it has no label, so it would have no card in live mode either.
