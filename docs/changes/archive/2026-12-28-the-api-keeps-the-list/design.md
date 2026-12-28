# Design

## The answers

| Route | Success |
|---|---|
| `GET /api/repositories` | 200 `{ isRecorded, repositoryList }`, each entry a `CheckedRepositoryDto` as in the queue |
| `POST /api/repositories` `{ repository }` | 200 with the `CheckedRepositoryDto` that was added |
| `DELETE /api/repositories/:owner/:name` with the body `{}` | 204, also when it was not in the list, as for a mark |

`GET` gives what is stored and never asks GitHub. An entry that was not read yet has `readAt: null` and `failure: null`.

A body that does not fit is a 400, as for a comment. A refusal is `{ code, repository, gitHubFailureCode }`:

| `code` | Status | When | `repository` | `gitHubFailureCode` |
|---|---|---|---|---|
| `RECORDED_DATA` | 409 | Docket shows recorded data; for `POST` and `DELETE` | `null` | `null` |
| `ALREADY_LISTED` | 409 | the repository is in the list, maybe under another name | `{ owner, name }` as it is in the list | `null` |
| `GITHUB_FAILED` | 502 | the reading failed | `null` | why, a `RepositoryFailureCode`: `ACCESS_DENIED`, `CONFIG_NOT_READABLE`, … |

An error of the database is a plain 500, as today.

## What the owner types

`owner/name`, or `https://github.com/owner/name`. Around it spaces are ignored; in an address also the letter case of the host, `http`, a missing scheme, `www.`, a slash or `.git` at the end, and everything from `?` or `#`, because GitHub itself adds `?tab=readme-ov-file`. An address of something inside the repository (`…/pull/5`) and one of another host are a 400.

## Tables

The list is a part of `repository`, whose rows already have the name and what was read:

- `listed_at`, `null` for a row that is not in the list. It is also the order of the list, so no two entries may have the same time: the import and an adding take the present time, but at least one millisecond after the latest `listed_at` in the list. Neither uses `now()` of the database, which is the same for every row of one transaction. Whoever reads the list sorts by `listed_at`, then `id`; `id` alone is wrong, because the import reuses stored rows. `null` is right for every row of today, so what is only stored from earlier readings is not listed.
- `github_id` (`bigint`), the id that GitHub gives a repository for good; `null` until it is known.
- Two partial unique indexes over the rows with a `listed_at`: lower-case owner and name, and `github_id`.

A new table `repository_import` has at most one row, with the time of the import. An empty list does not say whether there was an import, so it needs a place of its own.

A removal sets `listed_at` to `null`, empties what was read (`answers`, `read_at`, the failure) and deletes the snapshots. The row stays: its `github_id` finds the marks when the repository comes back under a new name.

## The first start

In one transaction: insert the row of `repository_import`; when it was there, stop. Otherwise list each entry of `DOCKET_REPOSITORIES` in its order, on the stored row of that name in any letter case if there is one, so the update to this version needs no new reading. The row is written also without the variable: "at the first start" means that a variable which is added later changes nothing.

It runs in `main.ts` before the API accepts requests, and an error of the database stops the start, as it does for the migrations.

## Adding

Addings run one after the other (`TaskQueue`), and the shutdown stops a running one, which then adds nothing. One adding:

1. Refuse with `ALREADY_LISTED` when the name is in the list in any letter case. GitHub is not asked.
2. Refuse with `LIMIT_REACHED` while a limit lasts, because it belongs to the token: the one of any listed repository, or the latest end that the gateway keeps in its memory. It notes there every limit that a reading, a change or an adding meets. The memory is needed because a failed adding stores nothing and a removal empties the row. Only addings look at it; readings and changes keep the rule of today, the limit of their own repository. After a restart only the stored limits are known, which is accepted.
3. `GET /repos/{owner}/{name}`. The reading client follows the 301 of a renamed repository, so `id` and `full_name` are the ones of today. A 404 is `ACCESS_DENIED`, as in the first request of a reading.
4. Ask the same for each stored row without a `github_id` and keep it (below). Any other status from 400 to 499 than a limit or a refused token (403, 404, 410, 451) means that this row is another repository: the old name of the one from step 3 would have led to it. The row keeps no id, and the adding goes on. In every other case nobody knows, so the adding is refused with the code of the failure: no answer, 500 and above, a limit, a refused token, or a success whose body cannot be read. The status decides, not the code, because `ANSWER_NOT_READABLE` stands for a 410 and for a body that cannot be read.
5. Refuse with `ALREADY_LISTED` when the id or the name of today is in the list.
6. Read the repository completely with `RepositoryReader` under its name of today, without stored answers and with the window of the queue. Its failure is the answer; nothing is stored.
7. Move the marks from the other names of this id (below).
8. In one transaction: the row with id, name of today, answers and `listed_at`, and its items.

It is a complete reading and not only access and config, because the story says "reads it once", and the entry then has its time at once. A first reading of a large repository can take longer than the 8 seconds of the queue; the answer waits for its end. Who gave up waiting finds it in the list or can try again.

The name of today is stored because a write does not follow a redirect: with an old name no approval would work.

## One repository, two names

Letter case is not enough. GitHub answers for an old name too, and names from `DOCKET_REPOSITORIES` are listed without asking GitHub.

- The first reading of an entry without a `github_id` begins with `GET /repos/{owner}/{name}` and keeps the id. Its failure is the failure of the reading, a 404 is `ACCESS_DENIED`. Later readings do not repeat it.
- When another entry has this id already, one of them leaves the list: the one stays whose name is the `full_name` of today, otherwise the one that had the id first. So two names in the variable become one entry at the first reading.
- `seen_mark` and `created_issue` are kept by name. When a repository is added under a name that differs from the one it had here, or one of two entries leaves, they move to the name that stays. The move is before the step that lists it, and doing it twice changes nothing, so a failure in between loses nothing. A mark or a number that is there already stays. `modules/seen` owns both tables and does it; the gateway gets it as a function.

Not solved: when GitHub gives an old name to a new repository, Docket cannot tell its marks from the ones of the old one until the old one was added under its new name. An entry in the list also keeps its name when the repository is renamed later, as today.

## A removal during a reading

The reading is not stopped; it loses its effect:

- An answer for the queue or an item looks into the list after it waited, not only before. The queue does it once, after all its readings ended or their 8 seconds passed, and takes the list and the stored data in one read-only transaction. A look after each single reading is not enough: with `owner/old,owner/new` the first could be taken into the answer before the second finds the same id.
- `saveReading` and `saveFailure` write only when the row is in the list and its `read_at` is not newer than the beginning of the reading. The second condition is for a repository that was removed and added again while the old reading ran.

An approval, an answer or a new issue that runs already is not stopped: the owner decided it before the removal. One that still waits in the queue of changes finds the repository gone and is refused as for an item that is not known.

## A change takes its place before it waits

`IssueService.run` relies on the order of the queue of changes: of two creations for one question the first request must be the first in the queue too, because the second one waits, inside its own place, for the end of the first. Today `runChange` finds the repository in memory and enters the queue in the same tick. With a query before `changeQueue.run` the second could overtake the first. Then each waits for the other for good, with every other change of the item and the shutdown behind them.

So `runChange` awaits nothing before `changeQueue.run`:

- The key of the queue is owner, name and number of the request, owner and name in lower case. So two spellings share one place, and the key does not need the list. A repository that is not in the list takes a place too, which costs nothing.
- The list is read as the first step inside the queued task. Without the repository the task ends with `undefined` and `change` is not called, as today. Otherwise the change gets the name as it is in the list, and the log uses that name.

`modules/decision` stays as it is.
