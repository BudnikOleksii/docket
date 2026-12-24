# Decisions

One row for each decision taken after the skeleton: what was decided, why, and by whom. The ones before it are in [open-questions.md](open-questions.md). `T-…` numbers in the afk files and the lint rules belong to supertool.

| # | Date | Decision | Why | By |
|---|---|---|---|---|
| D-01 | 2026-12-24 | The live implementation of `GitHubGateway` lives in `apps/api/src/modules/github/live/` and is a risky path; its port and the fixture implementation are not | the live one will hold the token; the fixture one can do no harm, and D2 would otherwise wait for an approval | Proposed by the skeleton session |
| D-02 | 2026-12-24 | The list of capabilities in [architecture.md](architecture.md#capabilities) | the spec writer may not invent one | Proposed by the skeleton session |
