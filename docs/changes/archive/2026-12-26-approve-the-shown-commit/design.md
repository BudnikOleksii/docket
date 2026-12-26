# Design

## The answer

`POST /api/items/:owner/:repo/:number/approvals` with `{ "headSha": "<40 hex characters>" }`.

| Status | Body | When |
|---|---|---|
| 200 | `{ headSha }` | GitHub confirmed the approval of this commit |
| 400 | the one of Nest | the body has no full SHA |
| 403 | the one of Nest | "Writing requests" below |
| 404, 409, 502 | `{ code, headSha, labelState, gitHubFailureCode }` | a refusal or a failure |

| `code` | Status | Meaning |
|---|---|---|
| `ITEM_NOT_KNOWN` | 404 | a repository that Docket does not read, not a number of an item, or no pull request with it; GitHub says the same when the token lost its access |
| `HEAD_MOVED` | 409 | the head is another commit; `headSha` is the new one |
| `CLOSED` | 409 | merged or closed |
| `NOT_REVIEWED` | 409 | it needs approval, but the latest review of the head is missing or did not pass |
| `NOTHING_TO_APPROVE` | 409 | no risky path, a draft, a fork, a foreign author, or approved already |
| `APPROVAL_NOT_VALID` | 409 | GitHub set the label, but afk would not count it: the token belongs to a login outside `humans`, or the push of the head is not known |
| `GITHUB_FAILED` | 502 | GitHub did not do a step; `gitHubFailureCode` says why, a code of `REPOSITORY_FAILURE_CODE` |

- `headSha` is the head that GitHub named last, `null` when it named none.
- `labelState` is `SET`, `NOT_SET` or `NOT_KNOWN`: is `approved` on the pull request now, valid or not. When GitHub could not even be read, it is `NOT_KNOWN`.
- `gitHubFailureCode` is `null` without a failure. It can stand next to any code: `HEAD_MOVED` with `labelState: SET` and `ACCESS_DENIED` means that the removal was refused.

## The steps

1. Read the pull request and the config, and stop with `HEAD_MOVED` when the head is not `headSha`, then with `CLOSED`. The config comes first because the answer needs the name of the label for `labelState`. Read files, comments, events and pushes, compare the head again, and stop when the approval case is not "needed".
2. If `approved` is on it, remove it. A 404 means that it is gone already.
3. Add `approved`.
4. Read the head again, then the parts again. It is a success only when the head is still `headSha`, the label is there and the approval case is "approved".
5. Store this reading of the pull request.

- **After step 3 was sent, everything but a success removes the label again**, except a clear refusal of the addition (3xx, 4xx) that left no label, with one attempt, also during a limit and when the add got no answer. So no label stays on a commit that Docket could not confirm, and the owner can simply try again. The story asks for this only when the head moved; for the other cases it leaves open what happens with the label.
- A push after the read of the head in step 4 needs no answer here: its time is newer than the label, so afk and the queue do not count the label.
- The label state after a write: 200 gives the new state; 3xx and 4xx leave the state as it was; no answer, 5xx and a 200 that cannot be read make it `NOT_KNOWN`. A removal after an unanswered add that gets 404 leaves it `NOT_KNOWN`, because the add may still arrive.

## What may be approved

One function in `modules/queue` gives the approval case. The first that fits:

1. nothing: a draft, a fork, an author outside `humans`, or no risky file;
2. not reviewed: the latest review of the head is not a `pass`;
3. approved: `checkIsApproved`;
4. needed.

"Approval needed" of the queue is the fourth. The function does not need the story of the pull request, because this reason comes before every other one. `modules/decision` gets it through `queue.service.ts`; the lint rule `module-isolation` allows only the service and the module file of another module, so types also go through there and through `github.service.ts`.

afk sets `needs human` on pull requests that wait for approval and removes it itself after `approved`. Until then the queue would show the card as "agent stopped". So the queue follows the guard `human-approved` of `scripts/afk/labels.mjs`: a valid approval that is newer than the last `needs human` answers it.

## The gateway

`changePullRequest({ owner, name, number }, change)` gives `undefined` for a repository that Docket does not read. Otherwise it calls `change` with an object that has `read()`, `readHead()`, `removeApproved()`, `addApproved()` and `store()`. The steps are in `decision.service.ts`; the gateway knows nothing about reviews. Exact names are free.

- The first `read()` asks `GET …/pulls/{n}` without an ETag and never uses the minute of the cache. The parts come from `ItemReader.fetchOpenPull`, which already keeps files and head together; the config keeps its ETag. No list of the repository is read, so the time does not grow with the repository.
- Approvals of the same pull request run one after the other; the second one then finds "approved".
- **A reading of the queue may run at the same time.** It must not put the old labels back, so the upsert of an item gets a condition: a row is replaced only by a reading that did not begin earlier (`setWhere` on `read_at`).
- While a stored limit has not ended, nothing is sent and the failure is `LIMIT_REACHED`. A limit that the approval meets is stored as a failure of the repository.
- An approval gets no abort signal of the shutdown; the shutdown waits for it. Each request still has its time limit.
- If the item cannot be stored after GitHub confirmed, the answer stays a success and a log line names the item.

## Only two writes

- The reading client does not change. A second octokit instance is made for one approval, from the repository, the number and the label name. Its `before` hook lets through only `DELETE /repos/{owner}/{repo}/issues/{number}/labels/{name}` without a body and `POST /repos/{owner}/{repo}/issues/{number}/labels` with exactly `{ labels: [name] }`, compared as whole strings, and only with the base address of GitHub. Everything else throws there.
- `create-octokit.ts` stays the only place that makes an instance.
- `request.redirect` is `manual`: otherwise fetch would repeat a `POST` at the address of a 307. octokit does not throw for a 3xx, so the client takes only 200 with a list of labels; anything else is `ANSWER_NOT_READABLE`.
- The name comes from `labels.approved` of the config and goes through `encodeURIComponent`. An empty name would make the address that removes all labels, and `.` or `..` changes the path. These three are `CONFIG_NOT_READABLE` before anything is written.
- A 404 for the `POST` is `ACCESS_DENIED`. No text of GitHub leaves the client, as today.

## Writing requests

A middleware for every method but `GET`, `HEAD` and `OPTIONS`, on every address, before the body is parsed. It needs all three, else 403:

- the media type `application/json` (parameters like `charset` are fine);
- the header `X-Docket-Request: 1`. Another origin cannot send it without a preflight, and the API answers none: CORS stays off;
- an `Origin` that is exactly the one of Docket: `http://127.0.0.1:4100` in live mode, `http://localhost:4000` or `http://127.0.0.1:4000` in fixture mode (the web server of `pnpm dev` and of the e2e suite; its proxy keeps the header).

This does not stop a program on this machine that sets the headers by hand; "Token and safety" in `docs/architecture.md` says what does.

## Table `decision`

`id`, `kind` (`APPROVAL`), `owner`, `name`, `number`, `head_sha` (the one of the request), `started_at` (the clock of the API), `result`.

- `result` is `APPROVED` or the `code` of the answer. The row is written with `UNFINISHED` before the first request to GitHub and gets its result at the end, so a crash or a lost database leaves a trace. If the row cannot be written, nothing is sent and the answer is 500. If only the result cannot be written, the answer of GitHub counts and a log line says it.
- An attempt is a request that passed the checks and the 400, for a repository that Docket reads and a whole positive number that fits the column. Others get no row: their address is any text.
- No reference to `repository`: recorded data has no row there.

## Recorded data

The gateway keeps the changed labels and their events in a map of its own, with the first login of `humans` as the actor and its own current time, which is newer than the recorded pushes. It is gone after a restart. The head never moves. `POST` is therefore safe for agents on port 4001.

## Rights of the token

Read on 2026-12-26 in "Permissions required for fine-grained personal access tokens": both label endpoints are listed under Issues (write) and under Pull requests (write), marked as working with any one of them. So **Pull requests: write** in place of read is the only addition; Issues and Contents stay read. Nobody tried it with a real token.
