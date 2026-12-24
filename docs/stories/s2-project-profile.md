# The roles and the machine scripts read a project profile

Blocked by S1 (put the issue number here)

## What

The afk roles and the scripts in `scripts/ops` are to be the same files in a second repository. Today the roles name ports, the Drizzle steps, generated files and `docs/modernization`, and the scripts name a lock directory, a stamp file, Docker names and ports. This story puts the facts of the project in two places: `docs/ai/project-profile.md` for the roles, the block `project` of `afk.config.json` for the scripts.

## Scope

In: a new `docs/ai/project-profile.md`; `.claude/skills/afk-*`, `.claude/agents/afk-*`; `scripts/ops/{machine-lock,push-stamp,docker-clean-selection,docker-clean,e2e-run,changed-areas}.mjs`; `scripts/check-ai-setup.mjs`, `scripts/check-i18n-parity.mjs`; `scripts/afk/notify-macos.mjs`; the config and its schema; the stamp name in `.claude/settings.json`; `docs/sdd/spec.md`.

Out: a change of what a role does, a change of any port or name, `packages/lint-config`, `.github/workflows/ci.yml`, the skill `create-pr`.

This story touches risky paths (`.claude/**`, `scripts/afk/**`, `scripts/ops/changed-areas.mjs`), so its PR waits for the owner's `approved`.

## Behaviour

1. `docs/ai/project-profile.md` has these sections: ports and how to start the app for visual QA; generated files and their generators; steps for a conflict in database migrations; where decisions, requirements and architecture live.
2. The role files point to the section by its heading instead of naming the fact. The rule itself ("regenerate, never merge by hand") stays in the role.
3. The scripts of the scope read names, ports and the path map from the config. With the values of today they do what they did.
4. The title of a notification starts with the name of the project.
5. `pnpm docker:clean` leaves the Playwright images of versions listed under `project.keptPlaywrightVersions` alone. The list is empty today.

## Acceptance criteria

- [ ] `git grep -nE "supertool|300[01]|[Dd]rizzle|docs/modernization|apps/(api|storybook)" -- .claude/skills/afk-* .claude/agents/afk-*` prints nothing except the examples of paths in the review format of `afk-code-reviewer`, which the PR body lists.
- [ ] `git grep -n supertool -- scripts/ops ':!*.test.mjs' ':!scripts/ops/package.json'` prints nothing.
- [ ] Behaviours 3, 4 and 5 have tests, 3 with other names and ports than today's.
- [ ] `pnpm ai:check` is green, and the size budget does not grow.
- [ ] One story is run by the team lead after the merge without a stop that the changed roles caused; the orchestrator session notes it on this issue.
- [ ] `pnpm gates` is green in the last commit of the branch; the PR body gives its last line.
- [ ] The change folder is archived in the same PR and says `No behaviour change` (`docs/sdd/spec.md` §9.2).
- [ ] The PR body has a true `Knowledge delta:` line.

## Notes for the agents

None of them is a requirement of this story.

- An edit under `.claude/**` may be denied in a background agent. Do not look for another way: report the files, and the orchestrator session makes these edits.
