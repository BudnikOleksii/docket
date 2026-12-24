# The tests of the afk scripts do not depend on the config of the repository

## What

Since #252 the scripts in `scripts/afk` take the project values from `afk.config.json`. Their tests do too: `createTestConfig` in `scripts/afk/testing/fixtures.mjs` starts from the config of the repository, while the tests use branches like `TOOLS-1/x` and the risky paths of supertool. In a second repository with its own config the same test files fail: 128 of 751 with the prefix `DOCKET-` and a shorter list of risky paths. This story gives the tests a config of their own.

## Scope

In: `scripts/afk/testing/`, `scripts/afk/*.test.mjs`, `docs/sdd/spec.md` §5 if it describes the tests.

Out: every script that is not a test, `afk.config.json`, the lint findings of DEBT-10.

This story touches a risky path (`scripts/afk/**`), so its PR waits for the owner's `approved`.

## Behaviour

1. The tests take their config from a fixed file in `scripts/afk/testing/`, not from `afk.config.json`.
2. Tests about the values of this repository are in one file, `scripts/afk/repository.test.mjs`: the prefix, the owner, the budgets and the risky paths of `afk.config.json`, the story glob of Storybook, the root scripts that `ci.yml` runs. A second repository writes its own version of this file and takes all others unchanged.
3. Every check that exists today still exists.

## Acceptance criteria

- [ ] With `branchPrefix` `DOCKET-` and `riskyPaths` without `**/api-contract/**`, `**/openapi.json`, `apps/api/src/auth/**`, `packages/adapters/auth/**` and `packages/adapters/backend-api/src/generated/**` in `afk.config.json`, only tests in `repository.test.mjs` fail. The PR body shows the output; the changed config is not committed.
- [ ] The number of tests is not smaller than on `main`, and no expectation is weakened.
- [ ] The fixed config matches `afk.config.schema.json`, with a test.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder is archived in the same PR and says `No behaviour change` (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- Tried in a copy of `main` at `63835442`: reading a JSON file in `createTestConfig` instead of calling `loadConfig()` leaves two failures of 128, both in `config.test.mjs` and both about the values of this repository.
