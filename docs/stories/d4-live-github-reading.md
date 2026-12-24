# Docket reads real repositories from GitHub

Blocked by D2 (put the issue number here)

## What

The queue shows recorded files. This story adds the live gateway: it reads the repositories of the owner through the GitHub REST API, keeps the last answer in PostgreSQL and reads again only what may have changed. It never writes to GitHub.

## Scope

In: the live implementation of `GitHubGateway` (read only), the tables `repository` and `item_snapshot` with their migration, the state of each repository in the answer of `GET /api/queue`, the live mode of `docker/docker-compose.yml`, the living specs `queue` and `operations`.

Out: every write to GitHub, the settings screen, items that wait for the owner. The list of repositories comes from an environment variable for now.

This story adds a migration, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. `DOCKET_GITHUB` is `fixture` (the default) or `live`. `live` without a token stops the API at the start with a message that names the variable, not its value.
2. The live gateway sends only `GET` requests. The port has no method that writes.
3. GitHub is asked when a request for the queue comes and the data is older than one minute. Two requests at the same time cause one reading.
4. A request repeats the ETag of the last answer. A 304 keeps the stored data and counts as fresh.
5. When GitHub does not answer, refuses the token or has no requests left, the queue is built from the stored data and says for each repository what is wrong, since when, and when the limit ends if that is the reason.
6. One repository that cannot be read does not empty the other ones.
7. The token is in no answer, no log line and no error of the API.
8. In live mode the API listens on `127.0.0.1:4100` only, answers only to the host `127.0.0.1:4100` and serves the built web app. Any other `Host` gets 403.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests. The gateway is tested against a local server that plays GitHub; no test needs a token or the network.
- [ ] A test fails the build when the live gateway sends anything but `GET`.
- [ ] A test searches the logs and the answers of a failed run for the token and does not find it.
- [ ] The migration runs on an empty database and on the one of the skeleton.
- [ ] `apps/api/AGENTS.md` says how the owner starts the live mode and which rights the token needs. No agent starts it.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec deltas is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- octokit throws a `RequestError` with `status` 304 for an unchanged answer. That is not a failure.
- Do not ask for a token and do not read a `.env` file.
