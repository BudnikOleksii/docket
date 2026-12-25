# Design

## The answer

`GET /api/items/:owner/:repo/:number`, module `item`:

```
200 { repository: CheckedRepositoryDto, number, title, url, headSha,
      reason: WaitingReasonDto | null,
      headReview: { state: 'PASSED' | 'CHANGES_REQUESTED' | 'NOT_READABLE', createdAt } | null,
      fileCount, lineCount,
      riskyFileList: [{ path, previousPath | null, group: 'RULES' | 'CODE' | 'TESTS',
                        addedCount, deletedCount, patch | null, url }] }
404 { code: 'ITEM_NOT_KNOWN', repository: CheckedRepositoryDto | null }
```

- The codes are in `@docket/config`, next to those of the queue. The numbers of a group and of the other files are sums in the browser; nothing is sent twice.
- `number` in the address is a string for the API, so that `abc` is a 404 like every unknown item. Both answers are in the OpenAPI document.
- `reason` is what the rule for one pull request gives (`getPullRequestState`, with its story). Whether the queue hides the card behind its story does not matter here.
- `headReview` comes from `getLatestReview`, so a review of an older commit never counts. A `pass` whose `afk-data` is broken is `PASSED`, as in "approval needed".
- `url` of a file: `<repository on GitHub>/blob/<headSha>/<path>`, each part of the path encoded; for the status `removed` it is `<url of the pull request>/files`.
- The API sends the raw `patch`. Parsing it is a matter of showing it.

## API modules

`api-boundaries/module-isolation` lets a module import only the module class and the services of another one. So:

- `QueueService` gets a public method for one open pull request. It uses the existing pure rules and returns the state of the repository, the pull request, reason, review and risky files. `ItemService` turns this into the answer (groups, addresses).
- `getRiskySummary` and the page take their files from one function, so behaviour 3 holds by construction.
- DTOs that both modules need (`WaitingReasonDto` and its parts, `CheckedRepositoryDto`, `RepositoryFailureDto`, `QueueRepositoryDto`) move to `apps/api/src/shared/dtos/`, a place the lint rules already know. Class names stay, so the contract of the queue does not change.
- **The start of the window of merges stays one value in `QueueService`.** A reading deletes stored items outside the window it gets, so another window for items would empty the queue.

The port `GitHubGateway` gets a second method for one repository, with the same `mergedSince`; it gives nothing for a repository that Docket does not read. In live mode it uses the same `refresh`, so readings are shared.

## Files and head

The list of open pull requests names the head, and `/pulls/{n}/files` is a later request that always gives the files of the current head. A push in between gives a mix. So whenever `ItemReader` reads files:

1. Read all pages of files.
2. Read `/pulls/{n}` without an ETag. When its head is the one before step 1, the files belong to it.
3. Otherwise take this newer pull request (head, labels, title) and start again, at most three times in all. After that the reading fails with `ANSWER_NOT_READABLE`.

Files are asked for with their stored ETags in every try (except as in "Stored answers"). Only step 2 never has one: its answer is not stored. An open pull request whose files are not read again gets no step 2.

When step 2 shows that the pull request was closed or merged meanwhile, only its head matters: this reading still treats it as open, and the next one corrects it.

Label parts are read after that, for the settled head. The commit in `contents_url` of a file is no alternative: for a deleted file it is the base (seen on #21 of this repository). It costs one request for each changed open pull request.

## Stored answers

- `openFileListSchema` gets an optional `patch`; the port gives `addedCount`, `deletedCount` and `patch: string | null`.
- Rows stored earlier have no `patch` and are not told apart from "GitHub sends none". So the answers of an open pull request get a marker, optional in the schema, that says the files were read with diffs. Without it `ItemReader` neither keeps the files nor sends their ETag: a 304 would keep them without diffs for ever.
- The marker is optional because `prepareStoredRepository` throws away the time of a repository when one row does not parse. An update must not empty the queue while GitHub is down. No migration is needed.
- U+0000 is replaced when the answer is parsed: `jsonb` rejects it, and one such line would stop every reading of the repository.

## Browser

- **`DiffFile`** is in `@docket/ui` with its parser of a unified diff next to it, built on `Disclosure`. It holds no text: the row of a hunk and the case without a diff come from the caller. New tokens from `docket.css`: `diff-add`, `diff-add-gutter`, `diff-del`, `diff-del-gutter`, and the width of the wide page.
- **Links.** Entities and surfaces may not import the router, and there is no `@docket/lib` yet. The route gives its surface a link component as a prop, typed by props of its own; in `apps/web` it is a `Link` with a typed route, in a test a plain `a`. A plain `a` in the app would load the page anew and lose the place in the queue.
- **Same place.** `scrollRestoration` of the router with `getScrollRestorationKey`: the path for `/`, the key of the history entry for everything else. So the link and the back button both restore the queue, and a page opened from it starts at the top. The query of the queue is kept while the app is open (`gcTime`), because a queue that loads again has no height to scroll in.
- **Shared with the queue.** Two surface slices may not import each other. The top bar goes to `@docket/ui` without texts, with a width; the age, the waiting time and the messages of a failed API go to the slice `item` of `@docket/entities`, with their messages in the namespace `item`. The age of the review uses the function of the waiting time, so page and card both say 44 minutes.
- **Port:** `fetchItem` resolves to one of the two answers above; only the 404 with `ITEM_NOT_KNOWN` counts as an answer, every other error rejects.

## Differences from the mockup, for the PR body

325 lines and not 104; rules before code; every file of rules and code open; no second column, because the decision panel comes later; no section with claims, no remarks of the reviewer; no navigation in the top bar; "Diff on GitHub" instead of "Open on GitHub".

The baselines show the window, not the whole page: the diff of #229 is many screens long.
