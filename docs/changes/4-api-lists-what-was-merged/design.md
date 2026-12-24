# Design

## The answer

```
GET /api/queue?timeZone=Europe/Kyiv

{ dayList: [{
    date: "2026-12-23", mergedCount: 7,
    rowList:   [{ repository: { owner, name }, number, title, url, mergedAt, reasonList: [reason, …] }],
    quietList: [{ repository: { owner, name }, number, title, url, mergedAt }] }] }
```

| `code` | Values |
|---|---|
| `QUESTION_NOT_ANSWERED` | `questionCount`, `firstQuestion` |
| `DIFFERS_FROM_STORY` | `itemIdList` |
| `REVIEW_NOT_READABLE` | none |
| `MERGED_PAST_REVIEW` | none |
| `USER_CAN_NOTICE` | `capabilityList` |

- A reason is a code with values and no sentence (`docs/architecture.md`, "API"). The sentences of the story are texts of the web app.
- `repository` is there because a number is unique only within a repository.
- `timeZone` is required. A default would put a merge on the wrong day without a sign. Valid is what `Intl.DateTimeFormat` accepts.

## Modules

- `api-boundaries/module-isolation` lets another module import only `*.module` and `*.service` files, also for types. So the port `GitHubGateway` (interface and token), the fixture implementation and the schemas of the files stay internal in `modules/github/`, and `GitHubService` is the public face. The rules declare the input type they need in `modules/queue/`; TypeScript compares the shapes where the service of the queue calls them.
- The port only reads: the merged pull requests of its repositories since `mergedSince`, and the current time.
- **Time.** The fixture gateway answers with a constant, `2026-12-24T13:00:00Z`, the recording time in `fixtures/github/README.md`. So the demo data does not age out of the window. The rules never read the clock.
- `mergedSince` is 8 days before now, which covers seven calendar days in every zone. The exact cut is made by calendar day in the rules, with arithmetic on dates and not on 24 hours.
- The files are read on the first request, not at the start: `emit-openapi.ts` boots the same `AppModule`. `fixtures/` has the same relative path from `src/modules/github/` and from `dist/modules/github/`, so `__dirname` works in both and nothing is copied into the build.

## Reading a PR body

A small line reader, no Markdown library: only headings, task items, code fences and HTML comments matter.

- A section reaches until the next heading of the same or a higher level, so `### Visual QA` under `## Evidence` is excluded twice, and `### Notes` under `## Test plan` once.
- The text of a box is the raw Markdown after `[ ]`, with indented or lazy continuation lines joined by a space.

## Reading a review

- The merged commit is `head.sha` of the pull request. `merge_commit_sha` is the squash commit on `main`, which no reviewer has seen.
- The marker is the first line of the comment, as in `scripts/afk/markers.mjs`. A login is compared without case, as there. The newest review is the last by `created_at`, then by id. Every `kind=review` counts, whatever its role: a PRD has the PRD reviewer.
- `afk-data` is the last line that starts with `<!-- afk-data:`. afk writes it at the end, after the free text of the reviewer, which could quote such a line.
- Not readable is: `afk-data` that is not JSON, has another version than 1 or lacks a required key; a marker with `story` and no `afk-data`; a marker whose `verdict` is neither `pass` nor `changes`. A review outside a story has no `afk-data`, and that is normal (#190).
- An unknown additional key does not make a review unreadable. supertool may add one before Docket knows it, and then each of its merges would be a row.
- The story gives no place for "cannot be read" in the order of the reasons. It takes the place of `DIFFERS_FROM_STORY`: it stands for the answer that could not be read, and the two never occur together.

## Contract test

- It calls `formatMarker` of `scripts/afk/markers.mjs`, and `evaluateStoryReview` with `renderStoryReview` of `scripts/afk/story-review.mjs`, on a story with a done, a deviated and an amended item, a note and a must-fix finding. The parser reads the result.
- It also compares the keys of the raw JSON with the keys the schema knows. The parser ignores an unknown key, so without this a new or renamed optional key would stay unnoticed.
- The scripts have no types. The test imports them with `await import(url)`, where `url` is a variable made with `pathToFileURL`. Tried on this branch: it passes in Vitest and in `tsc` without a suppression.
- Turbo hashes only the files of the package. Without `scripts/afk/**` in the inputs of `test` a change there would replay the old green result, and the test would not fail when it must.
