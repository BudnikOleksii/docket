# Design

## The answer

`GET /api/queue` gets `waitingList` next to `repositoryList` and `dayList`:

```
{ repository, number, title, url, waitingSince, reason }

reason: { code: 'APPROVAL_NEEDED', riskyLineCount, riskyKindList, riskyDirectoryList }
      | { code: 'DEVIATION_TO_ACCEPT', itemIdList }
      | { code: 'AGENT_STOPPED', itemIdList, reportSentence: string | null }
      | { code: 'QUESTION_TO_ANSWER' }
```

- The codes are `WAITING_REASON_CODE` and `RISKY_KIND` in `packages/shared/config/src/queue/`, apart from `REASON_CODE`: a merged row and a card never share a reason, and both `switch` statements stay exhaustive.
- `oneOf` with a discriminator, like `QueueRowDto`.

## Rules (`apps/api/src/modules/queue/`, pure functions)

- **`scripts/afk` is the model:** `gates.mjs` (risky files, fork), `labels.mjs` (approval, answered input), `markers.mjs` (who wrote a comment). The API cannot import them, so the rules are written again and the contract tests compare.
- **Risky files:** the names of a file are `filename` and `previous_filename`, as in `readRisk`. The lines of a file (`additions + deletions`) count once, also when both names are risky. All files on risky paths count, tests too, because the gates treat them alike.
- **Kinds:** `.claude/**`, `scripts/afk/**`, `afk.config.json` and `.mcp.json` are agent rules and scripts; a path with a directory `migrations` is a database migration; else the directory. A file moved out of a risky path is judged by its old name. Order: the two kinds, then the directories by alphabet, each once.
- **The verdict** is the one of the marker, as in the gates. A `pass` whose `afk-data` cannot be read still needs approval: an extra card is better than a missing one.
- **Latest review** is the function that the merged rows use (`getLatestReview`); it moves out of `merge-reasons.ts`. It must also give the time of the comment. `parseReviewMarker` gets `wait`.
- **A comment is unmarked** only when it does not start with `<!-- afk:`. A broken marker is not a word of the owner, as in `parseMarker`.
- **A report** with the key `at` in its marker is the note of a released claim ("Claimed by team-lead-1. …") and is left out.
- **An open deviation** is not defined by afk, so this story does it: no word of the owner after it. The hash `of` is not checked, because that needs the parser of story items.
- **First sentence:** drop the marker and headings, take the first paragraph, join its lines, then `Intl.Segmenter` with `granularity: 'sentence'`.
- **No label event** although the label is there: "since" is the creation of the item. The item must not vanish. For `needs input` it is then not answered, as in afk.
- **Story and pull request:** drop the issue when one of its pull requests has an earlier reason; drop a pull request when its issue has the same or an earlier one. So two pull requests of one story never hide each other.

## Gateway

`fetchMergedList` becomes one method that returns the merges and the open items of each repository, from one reading and with one `readAt`. The config of a repository goes along: `humans`, the three label names, `riskyPaths`, the branch prefix.

- `afkConfigSchema` requires `labels.approved`, `labels.needsHuman`, `labels.needsInput` and `riskyPaths`, as the schema of afk does. `project.branchPrefix` is optional, because the recorded config is older than that key. Without it no pull request belongs to an issue.
- The fixture gateway reads `issue.json`, `events.json` and `activity.json` too. The recorded files do not change.

### Requests in live mode, in addition to today's

| Request | For |
|---|---|
| `/pulls?state=open&sort=created&direction=asc` | open pull requests with labels, draft, head and base |
| `/issues?state=open&sort=created&direction=asc` | open issues; entries with `pull_request` are dropped |
| `/pulls/{n}/files`, `/issues/{n}/comments` | each open pull request |
| `/issues/{n}/comments` | open issues with one of the two labels, and the open story of an open pull request |
| `/issues/{n}/events` | open items with `approved`, `needs human` or `needs input` |
| `/activity?ref=refs/heads/{branch}` | the push time, for an open pull request with `approved` that is not from a fork; one page of 100 is enough, as in afk |

- The config is read before the items, because it names the labels. The first list keeps the rule "404 means no access".
- **The open lists are read before the closed one.** A pull request merged in between is then in both and not in none; the merged one wins.
- An unchanged item is not read again, except when a part it needs now is missing, for example after a label was renamed in the config.
- At most 10 requests of a repository at a time, as today.

### Table

`item_snapshot` holds open items as well: `merged_at` becomes nullable (generated migration), and `head_sha` too, because an issue has none. The `jsonb` answers are a union of a merged pull request, an open pull request and an open issue. Rows stored before this story still parse.

## Screen

- `WaitingCard` in `packages/entities/src/item/ui/`; the list and the heading in `packages/surfaces/src/queue/ui/`.
- `h1` is the waiting part, `h2` "Merged without you", `h3` the days. Before the first answer `h1` is "Queue".
- The waiting time is computed in the browser with the clock of the page, like the age. Zero parts are left out, minutes are dropped from one day on.
- "Not read yet" stays the line for a repository without data. "Could not be read" names those with older data and a failure, and only when nothing waits; the general message about a failed repository is another story.
- Differences from the mockup to name in the PR: 325 lines and not 104 (the mockup leaves the tests out), "The agent stopped" and not "The agent asks about", the sentence of the report instead of "Its pull request #231 is on hold", no "Review passed", links to GitHub, no navigation.
