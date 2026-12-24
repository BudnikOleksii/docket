# Decisions

One row for each decision taken after the skeleton: what was decided, why, and by whom. The ones before it are in [open-questions.md](open-questions.md). `T-…` numbers in the afk files and the lint rules belong to supertool.

| # | Date | Decision | Why | By |
|---|---|---|---|---|
| D-01 | 2026-12-24 | The GitHub gateway lives in `apps/api/src/modules/github/`, the decision module in `apps/api/src/modules/decision/`; both are risky paths | the [bootstrap plan](bootstrap-plan.md#the-skeleton) names them without a path, and `afk.config.json` needs one | Plan by the owner, paths by the skeleton session |
| D-02 | 2026-12-24 | The list of capabilities in [architecture.md](architecture.md#capabilities) | the spec writer may not invent one | Proposed by the skeleton session |
