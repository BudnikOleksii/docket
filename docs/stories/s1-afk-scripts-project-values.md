# The afk scripts take the project values from the config

## What

The scripts in `scripts/afk` are to run in a second repository without a change. Today they name this project in five places: the branch prefix `TOOLS-` in `afk-loop.mjs`, `claim.mjs`, `requirements.mjs` and `pr-body.mjs`, and the path of the Storybook stories in `story-review.mjs`. This story moves these values into `afk.config.json`.

## Scope

In: `afk.config.json`, `scripts/afk/afk.config.schema.json`, the five scripts and their tests, the name in `scripts/afk/package.json`, `docs/sdd/spec.md` §5.

Out: the roles in `.claude/`, `scripts/ops`, a change of any value, the format of markers and of `afk-data`.

This story touches risky paths (`scripts/afk/**`, `afk.config.json`), so its PR waits for the owner's `approved`.

## Behaviour

1. `afk.config.json` has a required block `project` with `branchPrefix` (`TOOLS-`) and `storyTestPattern`, the glob of the stories that the `storybook` job runs as tests (`apps/storybook/src/stories/**/*.stories.tsx`).
2. With these values every script behaves as before: the same branches are read as story branches, and the same paths count as story tests.
3. With another prefix, for example `DOCKET-`, a branch `DOCKET-12/x` belongs to story 12 and a branch `TOOLS-12/x` to no story, in the claim, the requirements, the PR body and the merge step of the runner.
4. A prefix that is empty or has characters a branch name cannot have, and a missing `project` block, stop a script at the start with a message that names the key.
5. A message that names the branch form uses the prefix of the config.
6. The workspace package is called `afk`, without the scope of the repository.

## Acceptance criteria

- [ ] Behaviours 2 to 5 have tests, 3 with a prefix other than `TOOLS-` in each of the four places.
- [ ] A prefix with characters that mean something in a regular expression, for example `A.B-`, is matched literally, with a test.
- [ ] `git grep -nE "TOOLS-|supertool|apps/storybook" -- scripts/afk ':!*.test.mjs' ':!scripts/afk/testing' ':!scripts/afk/prototype' ':!scripts/afk/turbo.json'` prints nothing. `turbo.json` names an input path that is the same in both repositories.
- [ ] `docs/sdd/spec.md` §5 shows the block and says that a second repository changes the config only.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder is archived in the same PR and says `No behaviour change` (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- `convertGlobToRegExp` in `gates.mjs` already turns a glob of the config into a pattern.
- The runner reads the config of the main checkout once, at its start. The PR body says that the loop has to be started again after the merge.
