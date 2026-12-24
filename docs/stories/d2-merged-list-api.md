# The API lists what was merged and why it may need a look

## What

The first part of the queue: `GET /api/queue` returns the merged pull requests of the last seven days, grouped by day. Each has the reasons why the owner may want to look at it, or is quiet. The data comes from recorded files. No token and no network are used.

## Scope

In: the port `GitHubGateway` with its fixture implementation, the parser of afk markers and `afk-data`, the rules for merged pull requests, the endpoint, OpenAPI and the generated client, the living spec `docs/specs/queue/spec.md`.

Out: the live gateway, the database, items that wait for the owner, the web app.

## Behaviour

1. The answer has one entry per day with at least one merge, the newest first: the date, the number of merges, the rows with a reason and the quiet pull requests. A day is a calendar day in the time zone that the request names; an unknown zone gets 400.
2. **Question not answered:** the PR body has unticked boxes outside sections whose heading contains "test plan", "visual qa", "checklist" or "evidence". The reason carries the number and the text of the first one.
3. **A user can notice it:** the PR changes an existing file `docs/specs/<name>/spec.md`, except `operations`, and at least one file outside `docs/`. The reason carries the names.
4. **Differs from the story:** the latest review of the merged commit has an item with the status `deviated`. The reason carries the item ids.
5. **Merged past the review:** there is no review of the merged commit, or its verdict is `changes`.
6. A pull request with several reasons is one row with all of them, in the order 2, 4, 5, 3. Rows of a day are sorted by their first reason in that order, then by number.
7. A pull request of a dependency bot is always quiet.
8. A marker counts only when its author is in `humans` of the repository's `afk.config.json`. Any other comment that looks like a marker is ignored.
9. A review whose `afk-data` has an unknown version or cannot be read gives the row the reason "The review cannot be read". Such a pull request is never quiet.

## Acceptance criteria

- [ ] Behaviours 1 to 9 have tests.
- [ ] On the recorded files the answer is: #196 with 10 questions and "a user can notice it"; #190 with 8, #195 with 7, #201 with 3, #203 with 2 questions; #204, #226 and #228 only "a user can notice it"; #131 "merged past the review"; #165, #219, #222 and #224 quiet.
- [ ] A contract test formats a review marker and a story review with the scripts in `scripts/afk` and reads them with the parser. It fails when a key or the version changes there.
- [ ] A text of a PR is returned as text. A test with HTML in a question shows that nothing interprets it.
- [ ] `client-drift` is green.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta for `queue` is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- The recorded files are in `apps/api/fixtures/github/`, put there with the skeleton. For the rules 4 and 9 they have no example: write small ones by hand in the tests.
- "Today" is a parameter of the rules, so that the tests and the fixture mode do not depend on the date.
