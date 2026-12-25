# Design

## The answer

```
repositoryList: [{ owner, name,
  readAt: "2026-12-24T12:58:00Z" | null,
  failure: null | { code, since, limitEndsAt: "2026-12-24T13:40:00Z" | null } }]
```

- `readAt` is the time when the last successful reading **began**: a change after that moment may be missing. `null`: never read completely.
- `readAt: null` with `failure: null` means that the first reading still runs.
- `since` is the first failed reading with this code after the last success. It stays while the code stays.

## Failures

| `code` | When |
|---|---|
| `GITHUB_NOT_ANSWERING` | no connection, no answer in 5 seconds, 5xx |
| `TOKEN_REFUSED` | 401 |
| `LIMIT_REACHED` | 429; 403 with `x-ratelimit-remaining: 0`, with `retry-after`, or with a message about a rate limit |
| `ACCESS_DENIED` | any other 403, and 404 of the list of pull requests |
| `CONFIG_NOT_READABLE` | `afk.config.json` is missing or does not fit the schema |
| `ANSWER_NOT_READABLE` | anything else, for example an answer that does not fit the schema |

`limitEndsAt` is the first that fits, as GitHub documents it: `retry-after`; `x-ratelimit-reset`, only when `x-ratelimit-remaining` is `0`; one minute from now. With requests remaining, `x-ratelimit-reset` is the end of the hourly window and says nothing about a secondary limit. The list of pull requests is read before the config, so a 404 of the config means the file and not the repository.

## Reading one repository

1. `GET /repos/{owner}/{repo}/pulls?state=closed&sort=updated&direction=desc&per_page=100`, page by page until the oldest `updated_at` of a page is before `mergedSince`. A merge never is newer than `updated_at`, so nothing is missed. The entries have every field of `pullSchema`: no request per pull request. `pullSchema` gets `updated_at`, which this list and step 3 need.
2. `GET /repos/{owner}/{repo}/contents/afk.config.json`, base64, from the default branch.
3. For each pull request merged in the window: `…/pulls/{n}/files` and `…/issues/{n}/comments`, 100 per page. They are skipped when the stored `updated_at` is the same **and** the item was read at least a minute after it. `updated_at` has whole seconds, so a comment in the same second would be lost otherwise.

- Every request with a stored answer sends its ETag. A stored answer is `{ etag, hasNextPage, data }`, kept per list in the order of its pages, with `data` cut down by the zod schema. So a 304 of any page gives its data.
- **The next page is asked for when the page has 100 entries, or when its `Link` header named one** (`hasNextPage`, for a 304 the stored one). An empty page ends the list and is stored like any other. The ETag covers only the body: a full page that got a successor still answers 304, and a 304 has no `Link` header, so a stored "no next page" is never trusted for a full page. The entries are counted as GitHub sent them. The list of pull requests also ends at `mergedSince`, and the files end after page 30, because GitHub gives at most 3000.
- At most 10 requests of a repository at a time.
- **All or nothing:** a reading is saved in one transaction at its end. A failed one changes only the failure, so the stored data always is one complete reading and `readAt` is true for all of it.
- A pull request may move between two pages while they are read. Items are unique by number, and the next reading sees the changed first page.

## When

- A repository is read when a request comes, its `readAt` is more than one minute old and no `limitEndsAt` lies ahead. Asking on during a limit can get the token blocked. After any other failure the next request asks again, so "Try again" works.
- One running reading per repository, shared by all requests (a promise in memory; there is one process). A repository's failure is caught there and never rejects the answer.
- A request waits at most 8 seconds, then it answers from the stored data and the reading goes on. The browser gives up after 10 seconds, and a first reading can take longer. At shutdown a running reading is aborted and awaited before the pool closes.
- A change of `DOCKET_REPOSITORIES` leaves the rows of a removed repository; the answer names only the listed ones.

## Tables

| Table | Columns |
|---|---|
| `repository` | id, owner, name (unique together), added at, answers (`jsonb`: list pages and config), read at, failure code, failed since, limit ends at |
| `item_snapshot` | repository id and number (key), head SHA, updated at, merged at, read at, answers (`jsonb`: pages of files and comments, and the pull request) |

Both are a cache of public answers and never hold the token. Data read from `jsonb` goes through the schema again; what no longer fits counts as not stored.

## Modules

- `github.repository.ts` is the only file that touches Drizzle. The live gateway and the client stay internal in `modules/github/`; `GitHubService` stays the public face.
- **The client is the only user of octokit** and has one public method, a conditional `GET`. One internal factory builds the octokit instance with a hook that throws before any request with another method, also for one added later. The client gets its instance only from this factory, and the test of the hook calls the factory and sends a `POST` with the instance.
- octokit's own `retry` and `throttle` are switched off (`{ enabled: false }`): they repeat a request and can wait for the end of the limit. `request.timeout` does nothing with fetch, so each request gets `AbortSignal.timeout`.
- **No error of octokit leaves the client.** It becomes a failure code there. `RequestError` hides the header, but its `cause` and the message of GitHub are foreign text and may repeat the token. A log line has the repository, the code and the HTTP status, nothing else. octokit gets a silent `log`.
- The address of GitHub and the time limits are a provider with constants, which a test overrides. They are no environment variable: it would send the token to any address.

## Environment

| Variable | Value |
|---|---|
| `DOCKET_GITHUB` | `fixture` (default) or `live` |
| `DOCKET_GITHUB_TOKEN` | required in live mode, trimmed, without spaces inside; not read in fixture mode |
| `DOCKET_REPOSITORIES` | required in live mode: `owner/name,owner/name`, no duplicates |
| `DOCKET_LISTEN_HOST` | `127.0.0.1` (default) or `0.0.0.0`; read in live mode only; set only by the compose file |

- Live mode always uses the port 4100 and ignores `PORT`, because `apps/api/.env` has `PORT=4001` for development.
- The token is fine-grained, only for the listed repositories, with read access to Contents, Issues and Pull requests (Metadata comes with them). The write rights of `docs/architecture.md` wait for the story that writes.

## Live instance

- The `Host` check is a middleware in front of everything, also of the static files: exactly `127.0.0.1:4100`, else 403.
- `@nestjs/serve-static` serves `apps/web/dist` in live mode only; its catch-all leaves out `/api`.

## Docker

- One image: a build stage for the web app and the API, a run stage with Node of `.nvmrc`, a user that is not root and the same relative paths (`apps/api/dist`, `apps/api/fixtures`, `apps/web/dist`). `.dockerignore` already keeps `.env` out; the build needs the public placeholder of `DATABASE_URL`.
- The services `live` and `live-postgres` have the profile `live`, so `db:up` starts only the development database, as today. `live-postgres` has its own volume and no published port.
- `live` publishes `127.0.0.1:4100:4100`, sets `DOCKET_GITHUB`, `DATABASE_URL` and `DOCKET_LISTEN_HOST`, and takes the token and the repositories from `env_file: ../apps/api/.env`. Tried with Compose 5.8.1: a missing file stops `up` of `live`, so it cannot start in a worktree, and does not disturb the development database.
- **`0.0.0.0` inside the container is needed:** Docker forwards a published port to the network interface of the container, where a server on its loopback is not reachable. On the machine only `127.0.0.1:4100` is open.
- `compose:up` names the service `live`; `compose:down` names the two live services and does not touch the development database or a volume.

## Tests

- The local GitHub is a `node:http` server on a free port, with answers set per test: body, ETag (304 when `if-none-match` fits), status, headers, delay. No recorded file is needed.
- The age of the data is tested with a fake `Date` only; the timers stay real, because HTTP and PostgreSQL need them.
- The token test captures stdout, stderr and all answers. The local GitHub repeats the `authorization` header in the message of its errors, and one case breaks the connection.
