# The API keeps the list of repositories

Blocked by D10 (put the issue numbers here)

## What

The list of repositories comes from an environment variable. This story moves it into the database of Docket and gives the API what a screen needs: read the list, add, remove. No screen: the page is #90, adding and removing on it is #91.

## Scope

In: `GET`, `POST` and `DELETE /api/repositories`, the gateway reads the repositories of this list, a migration if one is needed, the generated client, the living specs `repositories` and `operations`.

Out: every screen, theme and language, the state of the token, limits, notifications.

It changes how the gateway gets its repositories, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. The list names each repository with the time of its last reading and what is wrong with it, if anything is, with the codes of the queue. It says whether the data is recorded.
2. A repository is added as `owner/name` or as its address on GitHub. Docket first reads it once. Without access or without a valid `afk.config.json` it is not added, and the answer says why.
3. The same repository is not in the list twice, also not in other letter case or under a name it had before.
4. After a removal its items are not in the next answer for the queue, also when a reading was running. Nothing changes on GitHub. What was marked as seen is still there when it is added again.
5. At the first start the repositories of `DOCKET_REPOSITORIES` are added once. After that only the list decides: a restart brings back nothing that was removed, also not when the list is empty. A repository that is only stored from earlier readings does not appear in it.
6. In the live mode Docket also starts without `DOCKET_REPOSITORIES`. Without a repository the answer for the queue is empty and not an error.
7. With recorded data the list can be read. Adding and removing are refused with a code that says so.
8. The checks on writing requests of #30 hold here too. No answer and no log line has the token.

## Acceptance criteria

- [ ] Behaviours 1 to 8 have tests.
- [ ] The adding is tested against the local GitHub: no access, no config, a broken config, a repository that was renamed.
- [ ] If there is a migration, it runs on an empty database and on the one of the story before.
- [ ] No visual baseline changes.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Today `github.module.ts` gives `DOCKET_REPOSITORIES` to `LiveGitHubGateway`. The table `repository` is a cache and keeps the rows of repositories that are no longer named.
- `seen_mark` has no reference to that table, `item_snapshot` is deleted with it.
