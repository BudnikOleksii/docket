# Docket: architecture

How the first version is built. Product: [brief.md](brief.md), screens: [design/README.md](design/README.md), who decided what: [open-questions.md](open-questions.md).

## The shape

```mermaid
flowchart LR
  B["Browser<br>React + Vite"] -->|same origin, /api| A["NestJS API"]
  A --> D[("PostgreSQL")]
  A --> P{{GitHubGateway}}
  P -->|live| G[GitHub REST]
  P -->|fixture, the default| F[recorded files]
```

- **Why an API at all:** the browser must never hold a token that can approve, and "seen" needs a place that GitHub does not offer.
- **Why PostgreSQL:** the product alone would be fine with SQLite. PostgreSQL stays because the owner keeps supertool's backend stack, and migrations are a part of the afk setup worth testing.
- **Docket does not run or merge anything.** It reads GitHub, computes the reasons and writes what the owner clicks.

## Layers and packages

The layers, segments and import rules of supertool stay. A package is created by the first story that needs it, not in advance.

| Package | Holds in the first version |
|---|---|
| `apps/web` | Vite entry, thin route files, messages |
| `apps/api` | modules `queue`, `item`, `decision`, `seen`, `repository`, `connection`; the GitHub gateway in `src/modules/github`; DTOs of two modules in `src/shared/dtos` |
| `apps/storybook`, `apps/e2e` | as in supertool |
| `packages/shared/core` | the problem of a request to the API (`ApiProblem`), port interfaces, API contract types |
| `packages/shared/config` | routes, locales, themes, limits, reason codes, how often a screen refreshes |
| `packages/shared/ui`, `packages/shared/lib` | design system; strict context |
| `packages/adapters/backend-api` | the generated client behind the `BackendApi` port; the one place that tells apart why a request failed: no answer, an error status, or an answer that cannot be read; gives up a request after 10 seconds, and an approval or a comment, which is many requests to GitHub, after 60 |
| `packages/adapters/key-value-store` | texts by key in `localStorage`, behind the port `KeyValueStore`; the only user of the browser storage ([D-07](decisions.md)). What the browser refuses to store stays in memory until the page is reloaded. One exception: a small script in `apps/web/index.html` reads the stored theme before the first paint; a test of `app-shell` runs it on what the adapter stored |
| `packages/adapters/error-reporter` | the only user of `console` |
| `packages/app-shell` | composition root, query client, `IntlProvider`, the state of the theme and the language; the ports and this state reach a surface as a prop, through the context of the router. A link to another screen is a prop too: the route passes a component of `apps/web/src/navigation` |
| `packages/entities` | `item` (reasons, proofs), `repository` |
| `packages/features` | `item-approve`, `item-answer`, `item-mark-seen`, `issue-create`, `repository-manage` |
| `packages/surfaces` | `queue`, `item`, `settings` |

No `widgets`, no `env` adapter: the web app has one origin and no environment.

**What changes because Next.js is gone**

| In supertool | In Docket |
|---|---|
| Server components read through ports | TanStack Query is the only home of server data (`entities/*/api`, `surfaces`) |
| Server actions return `ActionState` | a mutation in the `api` segment of the feature; a failed request stays an `ApiProblem` until the text |
| `next-intl` with locale routes | `use-intl`, the chosen language behind the port `KeyValueStore`, no locale in the address |
| `next-boundaries/*` lint rules | a rule that keeps `@tanstack/react-router` in `apps/web` and one `lib` directory |

## Capabilities

The behaviour of the product is written down per capability in `docs/specs/<capability>/spec.md` ([format](sdd/spec.md)). The list is fixed; a new one is added here first.

| Capability | Covers |
|---|---|
| `queue` | what is in the queue and why, and the screen that shows it |
| `item` | the page of one pull request or issue |
| `decisions` | approve, answer, mark as seen, create an issue |
| `repositories` | which repositories are read, and the settings |
| `design-system` | themes, language and the behaviour of the shared components |
| `operations` | what starting and watching the API depends on: health, environment, live mode |

## API

| Route | Does |
|---|---|
| `GET /api/queue?timeZone=` | waiting items, days with rows and quiet lists, the state of each repository. Today the items that wait (`waitingList`, the oldest first, one reason each), the days with what was merged, and each checked repository with the time its data was read and what is wrong with it (`readAt` and `failure`, both may be `null`). The reason "question not answered" says how many questions are ticked (`tickedCount` next to `questionCount`); a seen row stands in the quiet list with `isSeen: true`. `timeZone` is required and decides what a day is |
| `GET /api/items/:owner/:repo/:number` | everything the page shows, with the head SHA. `state` says which form it has. An open pull request (`OPEN`): its reason, the review of its head, what that review says about each requirement of the story (`storyReview`, with the group and the proofs of each), the counts and the risky files with their diffs (`patch`, `null` when GitHub sends none). A merged one (`MERGED`) that Docket still keeps: the time of the merge, its merge commit on the base branch (`mergeCommitSha`, `null` for data stored before Docket kept it), the reasons of its row in the queue, every open question with its heading, its key, whether it is ticked and the issue that was created from it (`issueNumber`), whether the row is seen (`isSeen`), the issue that was created from the whole row (`issueNumber`), the changed specs with the address of their diffs, the same review parts and the counts (`lineCount` is `null` for data stored before line counts). It asks for the repository of the item only. An open issue (`OPEN_ISSUE`): its reason and since when it waits, its open pull request, and each open deviation with the text it was written for (`null` when that text is not known) and the reason of the agent; the list is also empty when the comments were not read, because the issue has neither a waiting label nor an open pull request. An open issue and an open pull request have `agentComment`: the last report when an agent stopped, the last comment before the label when there is a question. Anything else gets 404 with `ITEM_NOT_KNOWN` and, when Docket reads the repository, its state |
| `POST …/approvals` `{ headSha }` | sets `approved` for exactly this commit and answers 200 only after GitHub confirmed it. A refusal is 404 (`ITEM_NOT_KNOWN`), 409 (`HEAD_MOVED`, `CLOSED`, `NOT_REVIEWED`, `NOTHING_TO_APPROVE`, `APPROVAL_NOT_VALID`) or 502 (`GITHUB_FAILED`), with the head that GitHub named last, whether the label is on the pull request now (`labelState`) and what GitHub refused (`gitHubFailureCode`). The page of the pull request sends it; without a readable answer it says that the label is not known |
| `POST …/comments` `{ body, resume }` | posts `body` as it is as a comment of the owner, then, with `resume`, removes `needs human` from the issue; 200 with `isResumed` only after GitHub confirmed both. `body: null` with `resume` only removes the label, for a comment of an earlier attempt. A text that is empty, begins with `<!-- afk:` or has more than 65,536 characters is a 400. A refusal is 404 (`ITEM_NOT_KNOWN`), 409 (`CLOSED`, `NOT_AN_ISSUE`, `NOT_ANSWERED`, `COMMENT_NOT_VALID`) or 502 (`GITHUB_FAILED`), with what happened to the comment (`commentState`), to the label (`labelState`) and what GitHub refused (`gitHubFailureCode`) |
| `PUT`, `DELETE …/seen/:itemKey` | marks what the owner has looked at in a merged pull request, only in the database: with the key of a question its tick, with the key `row` a row without questions as a whole. `DELETE` with `row` brings the row back and removes all its marks, also ticks. 204, also when nothing changed. It uses the stored data and sends nothing to GitHub. A refusal is 404 (`ITEM_NOT_KNOWN`, `KEY_NOT_KNOWN`) or 409 (`NOT_MERGED`, `NOT_A_ROW`, `HAS_QUESTIONS`). Both take a JSON body that is an empty object, because the generated client sends the media type only with a body. Both screens use it |
| `POST …/issues` `{ itemKey, title, body }` | creates an issue in the repository of a merged pull request with exactly this title and text and without a label, then stores its number and marks the question, or with the key `row` a row without questions. 200 with `issueNumber` only after GitHub confirmed it. It uses the stored data and does not read GitHub. A title that is empty or has more than 256 characters, and a text that no comment may have, is a 400. A refusal is one of a mark (`PUT …/seen/:itemKey`), 409 (`ISSUE_EXISTS`), 502 (`GITHUB_FAILED`) or 500 (`NOT_STORED`: the issue exists, its number is not kept), with what happened to the issue (`issueState`), the number that is known (`issueNumber`) and what GitHub refused (`gitHubFailureCode`). The page of the merged pull request uses it |
| `GET /api/repositories` | the list of repositories in the order in which they were added, each with the time of its last complete reading and what is wrong with it (`readAt` and `failure`, as in the queue), and whether the data is recorded (`isRecorded`). It gives what is stored and never asks GitHub. The page `/settings` shows it and uses the next two routes |
| `POST /api/repositories` `{ repository }` | adds `owner/name` or an address on GitHub. The repository is read completely first, and is in the list only after that, with the name of today; 200 with its entry. Another text is a 400. A refusal is 409 (`RECORDED_DATA`, `ALREADY_LISTED` with the entry that is there in `repository`) or 502 (`GITHUB_FAILED` with the code of the failure in `gitHubFailureCode`). The answer waits for the end of the reading, which can take longer than the 8 seconds of the queue |
| `DELETE /api/repositories/:owner/:name` | takes it out of the list, in any letter case, with everything that was read of it, and leaves the marks. 204, also when it was not there; 409 (`RECORDED_DATA`). It takes an empty object as its body, like a mark |
| `GET /api/connection` | what the token can do, asked of GitHub at every request: its login, and for each repository of the list what is known about reading (`WORKS`, `NO_ACCESS`, `NOT_KNOWN`) and writing (`NO_ACCESS`, `NOT_KNOWN`, never that it works). 200 also when GitHub refuses the token: then there is a `failureCode` of the queue, no login and no repository. It is not a part of `GET /api/repositories`, which has to work while GitHub does not answer. The page `/settings` shows it |

The API returns a reason as a code with values, `{ code: 'APPROVAL_NEEDED', riskyLineCount: 104, riskyKindList: ['AGENT_RULES'], riskyDirectoryList: [] }`; the text lives in both locales of the web app. OpenAPI and the generated client work as in supertool, with the same drift check.

## Data

| Table | Holds | Lost with the database |
|---|---|---|
| `repository` | the list of repositories: a row is in it when it has `listed_at`, which is also its place. Owner, name, the id that GitHub gives it for good (`github_id`, `null` until it is known); the answers for the lists of pull requests and issues and the config (`jsonb` with ETags), the time of the last complete reading, the failure. A removal empties `listed_at` and what was read and leaves the row, because its `github_id` finds the marks when the repository comes back under another name. Two partial unique indexes over the listed rows allow each name, in any letter case, and each id once | the list, typed again in a minute |
| `repository_import` | at most one row: when the repositories of `DOCKET_REPOSITORIES` were added. An empty list does not say whether that was done | the variable is read once more |
| `item_snapshot` | the answers for one merged or open pull request or one open issue (`jsonb` with ETags), head SHA, times; an open item has no merge time and an issue no head | nothing, it is a cache |
| `seen_mark` | owner and name in lower case, number, key of a question or `row`, time of the mark. No reference to a table above, so the marks stay when those are emptied; also used with recorded data | what was looked at |
| `created_issue` | owner and name in lower case, number, key of a question or `row`, number of the issue that was created from it, time. Not a column of `seen_mark`, because a mark that is taken back is deleted and the number has to stay; without a reference, as there | which questions have an issue: a second one could be created |
| `decision` | one row for each attempt: kind (`APPROVAL`, `COMMENT`, `ISSUE`), item, SHA of the request (only for an approval), time, result (`APPROVED`, `POSTED`, `CREATED`, `RESUMED` when only the label was removed, or the code of the refusal; `UNFINISHED` when the API stopped in the middle) | only the usefulness numbers of the brief |

A question key is the SHA-256 of its text, so editing the PR body does not move ticks to other questions. The second question with the same text gets `-2` after it, the third `-3`. A row with questions is seen when each is ticked, whatever else is marked, so a new question brings it back. The queue and the page of a merge need the database, also with recorded data: when it does not answer, they are an error, because rows without their marks would look like lost ticks.

## Reading GitHub

- **Reasons are computed by Docket** from pull requests, issues, labels, comments and `afk.config.json` on the default branch (`riskyPaths`, `humans`, label names).
- **afk data is parsed strictly.** The marker line and the `afk-data` JSON go through a zod schema with the version in it. An unknown version becomes a visible row. As in afk, a marker counts only when its author is in `humans`.
- **A contract test keeps both sides together:** Docket's repository holds the same `scripts/afk`, so a test formats a marker and a story review with those scripts and feeds them to Docket's parser. Another one gives the same files to both rules for risky paths. A change of the format in afk then fails in Docket's CI.
- **The worst mistake is an extra row or a missing one.** The gates of afk stay the judge of what may be merged.
- **Refresh on demand:** the web app asks once a minute while the tab is visible; the API asks GitHub only when its data is older than that. Requests carry ETags (four exceptions, two below, the check of the connection, and the reads of an item during an approval or a comment), and a 304 does not count against the limit of 5,000 an hour. The first read asks for the files and the comments of each pull request merged in the window, then only for the ones that changed. Open items are a part of the same reading: files and comments of each open pull request, comments and label events of an open item with a label that matters, comments of a story with an open pull request, and the pushes of a branch (`/activity`, needs only Contents read) when `approved` is set. The open lists are read before the closed one, so a merge in between is not lost.
- **Files and head belong together.** GitHub gives the files of the current head, whatever head the list named. So after the files of an open pull request were asked for, its head is read again, without an ETag, because that answer is not stored. When the head moved, files and comments are read again, for at most three heads; after that the reading fails. The other request without an ETag: files that were stored before Docket kept diffs are read once more, because a 304 would keep them without diffs.
- **The page of an item uses the reading of the queue** with the same window of merges: a reading deletes the stored merges outside its own window. U+0000 in an answer becomes U+FFFD, because `jsonb` cannot store it.
- **A reading is complete or it changes nothing.** It is saved in one transaction, and a failure only adds its code and time, so the stored rows stay on the screen. One repository that fails does not touch the others.
- **A request waits at most 8 seconds** for a reading, then it answers with the stored data; the browser gives up after 10.
- **A limit stops the requests** until the end that GitHub names, or for one minute. octokit's own retry and throttling are off.
- **The repositories come from the list in the database.** `DOCKET_REPOSITORIES` only fills it at the first start in live mode, before the API accepts requests and without asking GitHub; later starts ignore the variable. The queue looks into the list once more after all its readings, in one transaction with the stored data, so a repository that was removed meanwhile is not in the answer, and a reading that began before the removal stores nothing.
- **One repository can have two names,** because GitHub answers for an old name too. So the first reading of an entry whose `github_id` is not known begins with `GET /repos/{owner}/{name}`. When another entry has the same id, one of them leaves the list, and `seen_mark` and `created_issue` of its name move to the one that stays. `repository-identity.ts` makes every change of the list, one after the other.
- **An adding** (`repository-adder.ts`) asks for the id and the name of today, then for the id of every stored row that has none, since one of them can be the same repository. When nobody can know that, it is refused; an answer from 400 to 499 that is about the repository means that it is another one. Then it reads everything once and stores it together with the entry. Addings run one after the other, and the shutdown stops a running one.
- **An adding respects every limit** that Docket knows of, the ones in the list and the latest one that any request met since the start (`limit-memory.ts`), because a limit belongs to the token. Readings and changes look only at the one of their own repository.
- **The check of the connection** (`connection-reader.ts`) asks `GET /user`, then for each repository, five at a time, the repository and one entry of its branches, issues and pull requests, which are the three rights that Docket reads with. It uses no ETag and stores nothing. It respects a limit like an adding, and a limit or a refused token that it meets stops the requests that are not sent yet. After 8 seconds it answers with what it knows. Three repositories are 13 requests, so the page does not ask once a minute.
- **Whether the token can write is never said to work:** no answer to a `GET` tells it, and Docket sends no write to try. Only a refused or an archived repository is known to have no write access. `permissions` of a repository is not used ([D-08](decisions.md)).

## Writing to GitHub

`approved` counts in afk when the label event is newer than the push of the head. A push between the owner's look and the label would therefore approve code nobody saw. So:

1. Read the head. If it is not the `headSha` the page showed, refuse with `HEAD_MOVED`. Then read everything the reason "approval needed" depends on, and refuse when it is not the reason now.
2. Remove an old `approved`, then add it, so that there is a new label event.
3. Read the head and the rest again. It is a success only when the head is the same, the label is there and it counts by the rule of afk. Otherwise remove the label, once, and say why: the owner can simply try again.
4. Store this reading, so that the card is gone at once. A reading of the queue that began before it does not replace it.

GitHub has no way to bind a label to a commit, so a gap of about a second remains around 2 and 3. It is harmless: afk also wants a passed review of the new head, and that cannot exist yet.

- When GitHub gives no answer to a write, nobody knows whether it happened. The answer then says `NOT_KNOWN`, also when the removal finds no label, because the addition may still arrive.
- An issue gets no label, so no agent starts on it alone. One question, or one row, never gets two issues that Docket knows of: its number is stored together with the mark, and a request that comes while another one for the same question runs sends nothing and takes over its end. After an answer that says `NOT_KNOWN` or `NOT_STORED` Docket has no number, so the next request is a new decision of the owner.
- A change takes its place in the queue of its item, by the name in its request in lower case, **before** it looks into the list of repositories. With a look before that, the second of two creations of one issue could overtake the first, and each would wait for the other for good.
- Approvals, comments and new issues of one item run one after the other, a running one is not stopped by the shutdown (Docker gives the live instance 70 seconds for it: the 60 that the page waits, and 10 more), and nothing is sent during a limit except the removal of a label that was just added.
- `needs human` on an approved pull request is no longer "agent stopped" when the approval is newer: afk removes that label itself.
- A comment is posted **without** a marker, because only an unmarked comment is the owner's word for afk.
- `needs input` needs only the comment. `needs human` on an issue needs the comment, then the removal of the label. The two are not one step on GitHub: when the comment is posted and the label stays, the page says exactly that, and another attempt only removes the label. It does so only when the last word on the issue is still the owner's, so it never lifts a newer stop.
- A pull request that the owner has commented on after its reason began leaves the queue until an agent answers. On a pull request with risky paths afk removes `needs human` itself after `approved`.

## Token and safety

Without a sign-in the danger is not another person but **another program on this machine**: a web page in the browser, or an agent that builds Docket.

| Danger | Answer |
|---|---|
| Token leaks to the browser or the logs | only the API reads it, from a git-ignored `.env`; never in an answer; no text of a GitHub error is logged |
| Token can do too much | fine-grained, only these repositories: Contents, Issues and Pull requests read. Pull requests also write, for `approved` and a comment on a pull request, and Issues write, for a comment on an issue, the removal of `needs human` and a new issue. The client that reads refuses every method but `GET`. An approval, a comment and a new issue each have a client of their own: the first lets through only the two writes of `approved` on that pull request, the second only this one comment and the removal of `needs human` on that item, the third only one issue with this title and this text in that repository, also no redirect |
| A web page calls the API | listens on `127.0.0.1`; live mode checks `Host`. Every request that writes needs JSON, the header `X-Docket-Request: 1`, which a foreign page cannot send because CORS is off, and exactly the `Origin` of the web app; otherwise 403 before anything is read |
| **An agent sets `approved` through Docket** | below |

`approved` is for the human only, and `.claude/settings.json` lets agents run `curl -s http://localhost:*` without a question. So:

1. **The fixture gateway is the default.** Development, tests, e2e and visual QA never see a token. `DOCKET_GITHUB=live` without a token does not start.
2. **The live instance is separate:** its own port 4100, started only by the owner from the main checkout. Agents work in worktrees, where the `.env` does not exist.
3. **The live instance answers only to `127.0.0.1:4100`,** not to `localhost`, so the allowed `curl` does not reach it by accident.
4. **The permission is narrowed** to the ports 4000 and 4001 in `.claude/settings.json` of Docket. supertool has the same line and needs the same change before the first live decision.

This stops accidents and shortcuts, not an agent that tries hard: it runs as the same user as the owner, today as well.

## Running it

| Mode | Command | Address | GitHub |
|---|---|---|---|
| Development | `pnpm dev` | web 4000 (proxies `/api`), API 4001, Storybook 4006 | fixture |
| e2e | `pnpm test:e2e` | web 4000, API 4001, browser 4200, database 5443 | fixture |
| Live | `pnpm compose:up` | 4100, the API serves the built web app | live |

The development database is on 5442, the live one has no open port. The live API runs in a container and listens there on `0.0.0.0`, because Docker forwards a published port to the network interface of the container; on the machine only `127.0.0.1:4100` is open. Docker names start with `docket-`. These ports were free on 2026-12-24 and do not meet supertool's 3000, 3001, 6006, 3200 and 5433.

## Libraries

| For | Choice | Instead of | Why |
|---|---|---|---|
| Build | Vite 8.4.6 | | owner's decision; Storybook already uses Vite |
| Routes | TanStack Router 1.172.1 | React Router | typed parameters and search, routes in files |
| Server data | TanStack Query 5.108.9 | plain `fetch` in effects | refresh, cache and error states are its job |
| Texts | use-intl 4.16.2 | i18next | the same message format and hooks as next-intl, so the i18n rules and the parity check stay |
| Markdown | marked 18.4.4, only its lexer | react-markdown | gives tokens, which become React elements, so no HTML is made and nothing needs a sanitizer; no dependencies |
| GitHub | octokit 5.0.7, REST | `gh`, GraphQL | typed; ETags work with REST; no login of the machine is borrowed |
| Static files in live mode | @nestjs/serve-static 12.1.2 | nginx | one process, one origin |
| Fonts | @fontsource IBM Plex Sans 5.3.1, Mono 5.3.2 | Google Fonts | no request to the outside, has Cyrillic |

Everything else (NestJS 12, Drizzle, zod, Base UI, SCSS modules, oxlint, Vitest, Playwright) is at supertool's versions. Versions are from npm and behaviour from the current docs, both read on 2026-12-24. octokit throws an error for 304, so the gateway has to catch it.

## Not verified

- **No build was made with this set.** The skeleton session tries Vite 8, the TanStack Router plugin, TypeScript 7 and Storybook 11 together first.
- Whether `drizzle-kit` and `@hey-api/openapi-ts` behave with TypeScript 7 in Docket as they do in supertool.
- The exact rights of the token on a real label, a real comment and a real issue. GitHub's docs name them; nobody tried.
- Whether GitHub shows the event of a new label at once in `/issues/{n}/events`. If it comes late, a correct approval ends as `APPROVAL_NOT_VALID`, and its label is removed again.
- Whose rights `permissions` of a repository shows, the ones of the user or of the token. So Docket does not use the field.
- `GET /user`, the branches and the other reads of the check of the connection with a real fine-grained token. GitHub's docs say that `GET /user` needs no permission; nobody tried.
- Whether one minute of refresh is right in daily use.
