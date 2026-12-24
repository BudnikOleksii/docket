# Story texts

Each file is the body of one GitHub issue: the first line is the title, the rest is the body. An issue of Docket gets the labels `story` and `ready`, or `blocked` and a line `Blocked by #…`.

S1 is merged (#252, 2026-12-24).

**S1, S1b and S2 never get `ready`.** They change the code that runs the team lead, and in supertool that is not work for the team lead (the owner's rule in DEBT-10, 2026-12-21). A worker of an interactive session does them.

| File | Repository | Needs | Risky path |
|---|---|---|---|
| [s1-afk-scripts-project-values.md](s1-afk-scripts-project-values.md) | supertool | | yes |
| [s1b-afk-tests-own-config.md](s1b-afk-tests-own-config.md) | supertool | S1 | yes |
| [s2-project-profile.md](s2-project-profile.md) | supertool | S1 | yes |
| [d1-ui-foundation.md](d1-ui-foundation.md) | docket | the skeleton | no |
| [d2-merged-list-api.md](d2-merged-list-api.md) | docket | the skeleton | yes, the GitHub gateway |
| [d3-queue-screen.md](d3-queue-screen.md) | docket | D1, D2 | no |
| [d4-live-github-reading.md](d4-live-github-reading.md) | docket | D2 | yes, a migration |
| [d5-waiting-items.md](d5-waiting-items.md) | docket | D3, D4 | no |

**After them, without a text yet:** the page of a pull request (read only); approve at a commit; answer and let the agent continue; "seen" and the questions; an issue from a remark; settings. The product manager role (SDD-07) writes them if it exists by then. The API of these stories is sketched in [../architecture.md](../architecture.md#api).
