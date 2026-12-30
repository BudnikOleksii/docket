# Decisions

One row for each decision taken after the skeleton: what was decided, why, and by whom. The ones before it are in [open-questions.md](open-questions.md). `T-…` numbers in the afk files and the lint rules belong to supertool.

| # | Date | Decision | Why | By |
|---|---|---|---|---|
| D-01 | 2026-12-24 | The GitHub gateway lives in `apps/api/src/modules/github/`, the decision module in `apps/api/src/modules/decision/`; both are risky paths | the [bootstrap plan](bootstrap-plan.md#the-skeleton) names them without a path, and `afk.config.json` needs one | Plan by the owner, paths by the skeleton session |
| D-02 | 2026-12-24 | The list of capabilities in [architecture.md](architecture.md#capabilities) | the spec writer may not invent one | Proposed by the skeleton session |
| D-03 | 2026-12-25 | Phase 5 of the plan is built next. Docket does not take over the functions of a review tool: it still starts no review ([open questions](open-questions.md), 7) | the review is done by afk; Docket shows what is left for the owner | Owner |
| D-04 | 2026-12-25 | The next `setup:pull` waits until the current work in supertool is ready | the setup there still changes daily | Owner |
| D-05 | 2026-12-25 | A plugin for afk only after everything is built and tested | the same | Owner |
| D-06 | 2026-12-26 | A comment in the code may give a reason, a limit of an outside system, the meaning of a value such as `null` or a guarantee that the signature does not show; one that says what the code does stays forbidden ([rule](../.claude/rules/javascript.md)) | the rule forbade every comment, the API alone has about 90 of this kind, and the reviewer judged such comments first as must-fix, later as a nit | Owner |
| D-07 | 2026-12-29 | The code uses `localStorage` and `sessionStorage` only through one adapter, `packages/adapters/key-value-store`, behind the port `KeyValueStore`. The architecture rules are the same files in Docket and in supertool: a change is made there first. The files of `adapter-boundaries/web-storage` come alone, as an exception to D-04 | the aim of the rule is to forbid the direct use, not the storage; different guards in two repositories drift apart | Owner |
| D-08 | 2026-12-30 | The settings do not use `permissions` of a repository to say what the token can do: writing is "no access" only when GitHub refuses the repository or it is archived, otherwise "not known". A missing token has no state on the page (#104) | nobody knows whether the field shows the rights of the user or of the token; without a token the live mode does not start | Owner |
