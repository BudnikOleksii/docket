# Design

## The answer

`GET /api/connection` answers 200 with `{ isRecorded, login, failureCode, repositoryList }`, also when GitHub refuses the token: that is the state it was asked for.

| Key | Value |
|---|---|
| `login` | the login of the token; `null` with recorded data or with a `failureCode` |
| `failureCode` | a `RepositoryFailureCode`: why nothing is known; otherwise `null` |
| `repositoryList` | `{ owner, name, reading, writing }` in the order of the list, with the names of the list; empty when `login` is `null` |
| `reading` | `WORKS`, `NO_ACCESS` or `NOT_KNOWN` |
| `writing` | `NO_ACCESS` or `NOT_KNOWN` |

It is a route of its own and not a part of `GET /api/repositories`, which promises not to ask GitHub and has to work while GitHub does not answer.

## What a check asks

All with the client that refuses everything but `GET`, without stored ETags, and with nothing stored.

1. `GET /user`, which needs no permission of a fine-grained token (GitHub's documentation of the endpoint). Any failure ends the check with its code.
2. For each repository, at most five at a time, `GET /repos/{owner}/{name}`. 403 or 404: neither reading nor writing.
3. When it was found, one entry of each kind that Docket reads: `/branches?per_page=1` (Contents), `/issues?per_page=1`, `/pulls?per_page=1`. These three rights are the ones in `docs/architecture.md`, "Token and safety".

| What GitHub answers | `reading` | `writing` |
|---|---|---|
| 403 or 404 for the repository | `NO_ACCESS` | `NO_ACCESS` |
| all three parts are read | `WORKS` | by the next table |
| 403 or 404 for one of them | `NO_ACCESS` | by the next table |
| anything else for one of them (500, no answer, a limit, 410, a body that cannot be read) | `NOT_KNOWN`, unless another part is `NO_ACCESS` | by the next table |
| anything else for the repository | `NOT_KNOWN` | `NOT_KNOWN` |

A 401 at any request makes the whole answer `TOKEN_REFUSED`: the token was withdrawn meanwhile. A 403 of a limit is a limit, as `github-error.ts` decides today.

| The repository | `writing` |
|---|---|
| `archived` is true | `NO_ACCESS` |
| everything else | `NOT_KNOWN` |

`/branches` and not `afk.config.json`: a missing file and a missing right can both be a 404, and an empty repository still has a list of branches. What is wrong with the config stands at the repository in the list already.

`mapWithLimit` gives its results in the order in which they finish, and starts nothing more after a failure. So the reader puts each result back at the place of its repository in the list, and what goes wrong with one repository is a result and not an error, apart from a refused token.

## Why writing never works

`permissions` of a repository is not read, as the owner decided on the story (C1): nobody knows whether it shows the rights of the user or of the token. So it can prove neither that writing works nor that it does not, and the schema of the answer does not have it. One test sends `permissions` without `push` and `triage` and expects `NOT_KNOWN`.

No answer to a `GET` names the write rights of a fine-grained token. The scopes of a classic token would be in a header, but Docket is made for a fine-grained one, so a classic one is `NOT_KNOWN` too. An earlier approval proves nothing either: the token may be another one since.

## Limits and time

- A limit belongs to the token. While one lasts that Docket knows of, the check sends nothing and answers `LIMIT_REACHED`, by the same rule as an adding. A limit that the check meets goes into `LimitMemory`, and the requests of the check that have not been sent yet are not sent.
- The check ends after `maxWaitMs` (8 seconds), because the page gives up after 10. What has no answer then is `NOT_KNOWN`; without the login it is `GITHUB_NOT_ANSWERING`.
- A failure is logged like every other one: a label, the code and the status, never a text of GitHub.

## When the page asks

With three repositories a check is 13 requests, and none of them can be a 304. So it does not follow the refresh of once a minute. The query takes `REFRESH_OPTIONS` without the interval: it runs when the page opens or its tab becomes visible with an answer older than a minute. The names of the list are a part of its key, so an answer that was asked for with another list is not shown. The repositories in the answer are the ones of the list of the API at that moment. It waits for the list, so an API that does not answer is said once and not twice.

The key alone is not enough: after an adding and a removal within a minute it is the old key, whose answer still counts as fresh. So every successful adding or removal also invalidates all connection queries, by the start of their key. The place is `resetAnswers` in `packages/features/src/repository-manage/api/stored-answers.ts`: `applyAdding`, `applyRemoval` and `settleAttempts` (a change whose answer got lost) all go through it. It is `invalidateQueries` and not `resetQueries`, so an answer for the same names stays on the page until the new one comes. This can start a request for the old key just before the page changes to the new one; the signal ends it, so a test counts the requests for the new list and not every request.

## A missing token

The page has no state for it. With `DOCKET_GITHUB=live` the API does not start without a token and names the variable (`operations`, "Live without a token"; `docs/architecture.md`, "Token and safety"), so there is no page. Without the live mode the data is recorded, and the group says so.
