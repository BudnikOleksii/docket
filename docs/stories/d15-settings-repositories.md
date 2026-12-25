# The owner chooses the repositories on a settings screen

Blocked by D10 (put the issue numbers here)

## What

The list of repositories comes from an environment variable. This story moves it to a screen: add, remove, and see whether each one can be read.

## Scope

In: `GET`, `POST` and `DELETE /api/repositories`, the page `/settings`, the links Queue and Settings in the top bar, the empty state of the queue, the living spec `repositories`.

Out: theme and language, the state of the token, limits, notifications.

It changes how the gateway gets its repositories, a risky path, so its PR waits for the owner's `approved`.

## Behaviour

1. The page lists each repository with the time of its last reading and what is wrong with it, if anything is, in the words of the queue.
2. A repository is added as `owner/name` or as its address on GitHub. Docket first reads it once. Without access or without a valid `afk.config.json` it is not added, and the field says why.
3. The same repository in other letter case is not added twice.
4. Removing asks once and says that nothing changes on GitHub. Its items leave the queue at once. What was marked as seen is still there when it is added again.
5. Without a repository the queue shows one sentence and "Add a repository".
6. At the first start with an empty list the repositories of `DOCKET_REPOSITORIES` are added once. After that only the screen decides.
7. With recorded data the list can be read, and adding says that it needs the live mode.

## Acceptance criteria

- [ ] Behaviours 1 to 7 have tests.
- [ ] The adding is tested against the local GitHub: no access, no config, a broken config, a repository that was renamed.
- [ ] The e2e suite opens the settings from the queue and shows the recorded repository.
- [ ] Visual QA in both themes and both languages at 1440 and 412 px, compared with the mockup; differences are named in the PR body. No axe violation and no sideways scroll.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder with the spec delta is archived in the same PR (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- No mockup for the settings: `docs/design/README.md`, "Settings". The empty state is in `states.html`.
