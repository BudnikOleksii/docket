# Decisions and open questions

"Owner" is the owner's word. "Proposed" is decided by the research session and can be overturned.

## Decided

| # | Decision | By |
|---|---|---|
| 1 | The first version is the attention queue: "waits for your decision" and "merged without you" | Owner, 2026-12-24 |
| 2 | The main goal is to test the afk setup by letting it build an app; a useful tool is the second goal | Owner, 2026-12-24 |
| 3 | Repositories: supertool and this tool, no work repositories | Owner, 2026-12-24 |
| 4 | By hand only what afk cannot run without: the empty skeleton, the gates, CI, the afk scripts and roles. The design system, the API and the screens are stories. The orchestrator session writes no product code, and every manual intervention is recorded | Owner, 2026-12-24 |
| 5 | The first 3 to 5 stories are written by this session; the next feature goes to the product manager role (SDD-07) once it exists. Nothing waits for SDD-07 | Owner, 2026-12-24 |
| 6 | The app writes decisions to GitHub: `approved` or a comment on a waiting PR; "seen" or an issue for a merged one. The first story only reads. The afk runner keeps merging | Owner, 2026-12-24 |
| 7 | The app starts no reviews | Owner, 2026-12-24 |
| 8 | No sign-in: the app is local and has one user | Owner, 2026-12-24 |
| 9 | afk must work with another stack, and this project should test that | Owner, 2026-12-24 |
| 10 | Stack: React with Vite instead of Next.js; NestJS, PostgreSQL, pnpm and Turborepo stay. The test proves independence of the frontend framework, not of TypeScript or pnpm | Owner, 2026-12-24 |
| 11 | afk becomes independent of the project in supertool first (1 or 2 stories, risky paths). Success: the afk scripts of both repositories are identical byte for byte | Owner, 2026-12-24 |
| 12 | The repository is called `docket` and is public. It is created on GitHub right before the skeleton | Owner, 2026-12-24 |
| 13 | Each project keeps its own daily cap of 150 USD, so up to 300 USD a day together | Owner, 2026-12-24 |
| 14 | "Send and let the agent continue" posts the comment and also removes `needs human` from the story ([architecture](architecture.md#writing-to-github)) | Proposed, agreed by the owner, 2026-12-24 |
| 15 | Fixture data is the default; real GitHub is a separate instance on port 4100 that only the owner starts ([architecture](architecture.md#token-and-safety)) | Proposed, agreed by the owner, 2026-12-24 |
| 16 | An API change alone needs no approval in Docket ([bootstrap plan](bootstrap-plan.md#the-skeleton)) | Proposed, agreed by the owner, 2026-12-24 |

## Proposed by the research session, 2026-12-24

They hold unless the owner says otherwise.

| # | Decision | Where |
|---|---|---|
| P4 | **Copies are kept equal by a manifest and a CI check**, supertool is the source. No template repository; a plugin after the results of the test | [setup transfer](setup-transfer.md#how-the-copies-stay-equal) |
| P5 | The first story is the merged list, not the waiting list | [brief](brief.md#first-version) |
| P6 | What makes a row and what is quiet | [brief](brief.md#why-a-row-is-in-the-queue) |
| P7 | No "Mark all as fine"; an item that rests on the author's word looks different | [design](design/README.md) |
| P8 | IBM Plex instead of Poppins, because Poppins has no Cyrillic | [design](design/README.md#design-system) |
| P9 | TanStack Router and Query, use-intl, octokit with REST | [architecture](architecture.md#libraries) |
| P10 | Server data lives in TanStack Query. supertool's rule "server first" cannot hold without Next.js | [architecture](architecture.md#layers-and-packages) |
| P11 | Work is tracked in GitHub issues only, without cards; decisions in `docs/decisions.md` | [setup transfer](setup-transfer.md#the-table) |
| P12 | The local folder `review-app` is renamed to `docket` before the skeleton, because worktrees keep absolute paths | |
| P13 | Branches start with `DOCKET-` | [story S1](stories/s1-afk-scripts-project-values.md) |

## Open

Nothing blocks the next step. Two things are asked when they come up:

- **Before the first live start:** the owner creates the token. The rights are in [architecture](architecture.md#token-and-safety).
- **Before the first approval through Docket:** supertool narrows its `curl` permission too. That is a small change on a risky path.

## Not verified

- No build was made with the chosen versions ([architecture](architecture.md#not-verified)).
- The rules of the queue were tried on supertool only, on four days, by a script that is not a part of Docket.
- The mockups were not tried with a screen reader, the keyboard or 200 % zoom.
- That S1 and S2 cover every bound place: S1 was checked with a search over all scripts, S2 only over the roles and `scripts/ops`.
- Whether two runners at once slow the gates down.
