# Project skills

Every directory in `.claude/skills/` has exactly one entry in `skills-lock.json`, and the reverse. `pnpm ai:check` fails when they do not agree. The copies come from supertool; `setup-manifest.json` says which ones may not be edited here.

| Skill | Source | Why |
|---|---|---|
| `afk-preamble`, `afk-team-lead`, `afk-code-reviewer` | supertool | the roles of afk |
| `create-pr`, `review-comments` | supertool | open a pull request; work through its comments |
| `grilling`, `handoff` | `mattpocock/skills`, commit in `skills-lock.json` (MIT) | test a plan with questions; hand a session over |

`.claude/**` is a risky path: a change waits for the owner's `approved`.
